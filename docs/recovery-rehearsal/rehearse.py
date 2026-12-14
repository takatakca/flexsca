#!/usr/bin/env python3
"""Synthetic-only PostgreSQL dump/restore rehearsal. Never connects to production."""
import hashlib
import json
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

FILES = {"fixture.dump", "roles.sql", "attachment.txt"}
SCOPE = "SYNTHETIC_ONLY_NOT_O10_PROOF"
ROLES = "CREATE ROLE fixture_reader NOLOGIN; CREATE ROLE fixture_other NOLOGIN;\n"
SEED = """
CREATE SCHEMA fixture;
CREATE TABLE fixture.purchase (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant name NOT NULL,
    cents integer NOT NULL CHECK (cents > 0)
);
CREATE TABLE fixture.ledger (
    purchase_id bigint PRIMARY KEY REFERENCES fixture.purchase(id),
    credits integer NOT NULL CHECK (credits > 0)
);
CREATE TABLE fixture.attachment (
    purchase_id bigint PRIMARY KEY REFERENCES fixture.purchase(id),
    object_name text NOT NULL
);
INSERT INTO fixture.purchase(tenant,cents) VALUES
    ('fixture_reader',100),('fixture_other',200);
INSERT INTO fixture.ledger VALUES (1,3),(2,6);
INSERT INTO fixture.attachment VALUES (1,'attachment.txt');
ALTER TABLE fixture.purchase ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_only ON fixture.purchase FOR SELECT
    USING (tenant = current_user);
GRANT USAGE ON SCHEMA fixture TO fixture_reader,fixture_other;
GRANT SELECT ON fixture.purchase TO fixture_reader,fixture_other;
"""
QUERIES = {
    "purchases": ("SELECT id,tenant,cents FROM fixture.purchase ORDER BY id", "1|fixture_reader|100\n2|fixture_other|200"),
    "ledger": ("SELECT purchase_id,credits FROM fixture.ledger ORDER BY purchase_id", "1|3\n2|6"),
    "attachment": ("SELECT purchase_id,object_name FROM fixture.attachment", "1|attachment.txt"),
    "sequence": ("SELECT last_value FROM fixture.purchase_id_seq", "2"),
    "rls": ("SELECT relrowsecurity FROM pg_class WHERE oid='fixture.purchase'::regclass", "t"),
    "reader": ("SET ROLE fixture_reader; SELECT id FROM fixture.purchase ORDER BY id", "1"),
    "other": ("SET ROLE fixture_other; SELECT id FROM fixture.purchase ORDER BY id", "2"),
    "no_write": ("SELECT has_table_privilege('fixture_reader','fixture.purchase','INSERT')", "f"),
    "no_ledger_read": ("SELECT has_table_privilege('fixture_reader','fixture.ledger','SELECT')", "f"),
    "foreign_key": ("SELECT count(*) FROM pg_constraint WHERE contype='f' AND conrelid='fixture.ledger'::regclass", "1"),
}


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify_bundle(directory, manifest, now):
    if not isinstance(manifest, dict):
        raise ValueError("invalid manifest object")
    checksums = manifest.get("sha256")
    if manifest.get("scope") != SCOPE or not isinstance(checksums, dict) or set(checksums) != FILES:
        raise ValueError("wrong scope or incomplete bundle")
    created_at = manifest.get("created_at")
    if not isinstance(created_at, str):
        raise ValueError("invalid manifest timestamp")
    stamp = datetime.fromisoformat(created_at)
    if stamp.tzinfo is None or not now - timedelta(hours=48) <= stamp <= now:
        raise ValueError("stale or invalid fixture timestamp")
    for name in sorted(FILES):
        if not (directory / name).is_file() or sha256(directory / name) != manifest["sha256"][name]:
            raise ValueError("missing or changed fixture file")


def expect_rejected(directory, manifest, now):
    try:
        verify_bundle(directory, manifest, now)
    except (ValueError, KeyError, TypeError):
        return
    raise AssertionError("invalid fixture was accepted")


def main():
    if len(sys.argv) != 1 or os.geteuid() == 0:
        raise SystemExit("Run as an unprivileged user, without arguments.")
    # Only installed, matching PostgreSQL binaries. No network installation.
    required = ("initdb", "pg_ctl", "psql", "pg_dump", "pg_restore")
    candidates = sorted(Path("/usr/lib/postgresql").glob("*/bin"),
                        key=lambda p: tuple(int(s) for s in p.parent.name.split(".")), reverse=True)
    bindir = next((p for p in candidates if all((p / x).is_file() for x in required)), None)
    if bindir is None:
        raise SystemExit("No complete local PostgreSQL toolchain; rehearsal not performed.")

    with tempfile.TemporaryDirectory(prefix="flexs-o10-", dir="/tmp") as temp:
        root = Path(temp)
        # Ignore inherited PGHOST/PGSERVICE/credentials, and every production variable.
        env = {"PATH": "/usr/bin:/bin", "HOME": str(root), "LC_ALL": "C", "TZ": "UTC"}
        started = []

        def pg(exe, *args, **kwargs):
            return subprocess.run([str(bindir / exe), *map(str, args)],
                                  env=env, cwd=root, check=True, text=True, **kwargs)

        def connection(socket, database="fixture"):
            return ["-h", str(socket), "-p", "55432", "-U", "fixture_admin", "-d", database, "-w"]

        def sql(socket, statement, database="fixture"):
            return pg("psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1",
                      *connection(socket, database), "-c", statement,
                      capture_output=True).stdout.strip()

        def cluster(name):
            data = root / (name + "-data")
            socket = root / (name + "-socket")
            socket.mkdir(mode=0o700)
            pg("initdb", "-D", data, "--username=fixture_admin", "--auth=trust",
               "--no-locale", "--encoding=UTF8", stdout=subprocess.DEVNULL)
            started.append(data)
            pg("pg_ctl", "-D", data, "-l", root / (name + ".log"),
               "-o", f"-c listen_addresses='' -c unix_socket_directories={socket} -c unix_socket_permissions=0700 -p 55432",
               "-w", "start", stdout=subprocess.DEVNULL)
            assert sql(socket, "SHOW listen_addresses", "postgres") == ""
            sql(socket, "CREATE DATABASE fixture", "postgres")
            return socket

        def snapshot(socket):
            result = {name: sql(socket, query) for name, (query, _) in QUERIES.items()}
            for name, (_, expected) in QUERIES.items():
                if result[name] != expected:
                    raise AssertionError(f"unexpected synthetic result: {name}")
            return result

        try:
            source = cluster("source")
            destination = cluster("destination")
            bundle = root / "bundle"
            bundle.mkdir(mode=0o700)
            (bundle / "roles.sql").write_text(ROLES, encoding="utf-8")
            (bundle / "attachment.txt").write_bytes(b"FLEXS synthetic attachment. No customer data.\n")
            sql(source, ROLES)
            sql(source, SEED)
            expected = snapshot(source)
            pg("pg_dump", *connection(source), "--format=custom", "--file", bundle / "fixture.dump")
            now = datetime.now(timezone.utc)
            manifest = {"scope": SCOPE, "created_at": now.isoformat(),
                        "sha256": {name: sha256(bundle / name) for name in sorted(FILES)}}
            (bundle / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
            # Read the on-disk manifest, rather than trusting the generating object.
            manifest = json.loads((bundle / "manifest.json").read_text(encoding="utf-8"))
            verify_bundle(bundle, manifest, datetime.now(timezone.utc))

            expect_rejected(bundle, [], now)
            expect_rejected(bundle, dict(manifest, sha256=[]), now)
            expect_rejected(bundle, dict(manifest, created_at=None), now)
            expect_rejected(bundle, dict(manifest, scope="production"), now)
            expect_rejected(bundle, dict(manifest, created_at=(now-timedelta(hours=49)).isoformat()), now)
            expect_rejected(bundle, dict(manifest, created_at=(now+timedelta(minutes=1)).isoformat()), now)
            bad = root / "bad"
            shutil.copytree(bundle, bad)
            (bad / "fixture.dump").write_bytes(b"corrupt")
            expect_rejected(bad, manifest, now)
            (bad / "fixture.dump").write_bytes((bundle / "fixture.dump").read_bytes())
            (bad / "attachment.txt").unlink()
            expect_rejected(bad, manifest, now)

            # Roles are cluster-global, deliberately restored separately from the DB.
            pg("psql", "-X", "-q", "-v", "ON_ERROR_STOP=1", *connection(destination),
               "-f", bundle / "roles.sql")
            pg("pg_restore", *connection(destination), "--exit-on-error", "--single-transaction",
               bundle / "fixture.dump")
            assert snapshot(destination) == expected
            objects = root / "destination-objects"
            objects.mkdir(mode=0o700)
            shutil.copyfile(bundle / "attachment.txt", objects / "attachment.txt")
            assert sha256(objects / "attachment.txt") == manifest["sha256"]["attachment.txt"]
            # Restored identity sequence must continue at the next value.
            assert sql(destination, "INSERT INTO fixture.purchase(tenant,cents) VALUES ('fixture_reader',300) RETURNING id") == "3"
            print("SYNTHETIC ONLY — PostgreSQL " + sql(destination, "SHOW server_version"))
            print("PASS: 10 source/restore SQL checks; attachment SHA-256; sequence next value; 8 invalid bundles rejected.")
            print("No production backup, no customer records, no external notifications. O10 remains gated.")
        finally:
            for data in reversed(started):
                # Only clusters created in the private temporary directory above.
                subprocess.run([str(bindir / "pg_ctl"), "-D", str(data), "-m", "fast", "-w", "stop"],
                               env=env, cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


if __name__ == "__main__":
    main()
