"""Read-only proof for FLEXS web releases from #65 onward.

Run python3 docs/verify_public_release.py against flexs.ca, or pass
--artifact PATH to inspect a downloaded flexs-website ZIP offline.
Exit 0 = all three features found, 1 = version mismatch, 2 = unable to check.
No sign-in, form submission, endpoint credentials or writes are required.
"""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
import time
import urllib.error
import urllib.request
import zipfile

ORIGIN = "https://flexs.ca"
MAX_BYTES = 5 * 1024 * 1024
SIGNALS = {
    "Index": b"home-service-option-",
    "ServiceFlowModal": b"remote_service_accepted",
    "LeadDetail": b"lead-location-heading",
}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class Entry(HTMLParser):
    def __init__(self):
        super().__init__()
        self.names = set()

    def handle_starttag(self, tag, attrs):
        src = dict(attrs).get("src") or ""
        if tag == "script" and re.fullmatch(r"/assets/index-[a-zA-Z0-9_-]+\.js", src):
            self.names.add(src[1:])


def limited(stream):
    body = stream.read(MAX_BYTES + 1)
    if len(body) > MAX_BYTES:
        raise ValueError("Unexpectedly large response")
    return body


def public_file(path):
    if path != "index.html" and not re.fullmatch(r"assets/[\w-]+\.js", path):
        raise ValueError("Unexpected asset path")
    # A unique query prevents an intermediary from replaying a stale HTML or hashed bundle.
    resource = "/" if path == "index.html" else "/" + path
    url = ORIGIN + resource + "?__flexs_release_check=" + str(time.time_ns())
    request = urllib.request.Request(url, headers={
        "User-Agent": "FLEXS-Release-Verification/1.0",
        "Cache-Control": "no-cache, no-store, max-age=0",
        "Pragma": "no-cache", "Expires": "0", "Accept-Encoding": "identity",
    })
    with urllib.request.build_opener(NoRedirect).open(request, timeout=15) as response:
        if response.status != 200:
            raise ValueError("Unexpected response status")
        return limited(response)


def verify(read):
    parser = Entry()
    parser.feed(read("index.html").decode("utf-8"))
    if len(parser.names) != 1:
        raise ValueError("Expected one Vite entry point")
    entry = parser.names.pop()
    print("Entry", entry)
    bundle = read(entry).decode("utf-8")
    ok = True
    for component, marker in SIGNALS.items():
        names = set(re.findall(
            r"""(?:\./|assets/)(""" + component + r"""-[\w-]+\.js)["']""",
            bundle,
        ))
        if len(names) != 1:
            raise ValueError("Cannot resolve a unique chunk for " + component)
        path = "assets/" + names.pop()
        chunk = read(path)
        if b"<html" in chunk[:300].lower():
            raise ValueError("Expected JavaScript, received HTML at " + path)
        present = marker in chunk
        ok = ok and present
        print("PASS" if present else "MISSING", path, marker.decode())
    return 0 if ok else 1


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--artifact", type=Path)
    args = cli.parse_args()
    try:
        if args.artifact is None:
            print("Public site", ORIGIN)
            return verify(public_file)
        print("Offline ZIP", args.artifact.name)
        with zipfile.ZipFile(args.artifact) as archive:
            def read_zip(name):
                with archive.open(name) as stream:
                    return limited(stream)
            return verify(read_zip)
    except (OSError, ValueError, KeyError, zipfile.BadZipFile, urllib.error.URLError) as error:
        print("INCONCLUSIVE", str(error), file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
