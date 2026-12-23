#!/usr/bin/env python3
"""Read-only production gates. Never sets secrets, creates events, or charges cards."""
import argparse
from datetime import datetime, timezone, timedelta
import json
import os
from pathlib import Path
import subprocess
import sys

PROJECT = 'ysghtkallwuoodwqgkjm'
ROOT = Path(__file__).resolve().parents[1]
# Keep this ordered tuple exactly in sync with the FLEXS deployment loop in deploy-backend.sh.
# Includes push-delivery (O12/Web Push, PR #67 merged 2026-12-23 on Matt authorization; no DB apply by this merge).
FUNCTIONS = (
    'create-checkout-session',
    'stripe-webhook',
    'takatak-attribution-worker',
    'takatak-opportunity-intake',
    'delete-account',
    'ai-assist',
    'lead-call',
    'lead-call-status',
    'lead-call-inbound',
    'account-phone',
    'send-emails',
    'push-delivery',
)
SECRETS = {'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'}
# The TAKATAK link is optional for launch (owner item O8): its absence is reported, it does not stop a deployment.
OPTIONAL_SECRETS = {'ADS_FLEXS_SERVICE_TOKEN', 'FLEXS_WORKER_TOKEN', 'TAKATAK_FLEXS_INTEGRATION_ID', 'TAKATAK_FLEXS_OPPORTUNITY_SECRET', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'}
# Exact reviewed O10 release set. Future releases must update this set after separate review.
RELEASE_MIGRATIONS = ('20261206001000', '20261206002000', '20261210010000')
BASELINE_MIGRATION = '20261201030000'
EXPECTED_MIGRATION_COUNT = 78

class ReadinessError(Exception):
    pass

def api(token, path, query=None):
    if not token or '\n' in token or '\r' in token:
        raise ReadinessError('Supabase management token is missing or invalid. Use secure environment settings.')
    config = 'header = ' + json.dumps('Authorization: Bearer ' + token) + '\nheader = "Content-Type: application/json"\n'
    # The HTTP status is appended on its own last line: it says why a request failed without showing any body.
    command = ['curl', '--silent', '--show-error', '--max-time', '30', '--write-out', '\n%{http_code}', '--config', '-']
    if query is not None:
        command += ['--request', 'POST', '--data-binary', json.dumps({'query': query})]
    command += [f'https://api.supabase.com/v1/projects/{PROJECT}/{path}']
    result = subprocess.run(command, input=config, text=True, capture_output=True)
    body, _, status = (result.stdout or '').rpartition('\n')
    if result.returncode or not status.isdigit() or not status.startswith('2'):
        reason = {'401': 'Supabase does not accept the access token (HTTP 401): it is wrong, incomplete, expired or revoked.',
                  '403': 'Supabase accepts the access token but refuses this project to it (HTTP 403): the token belongs to an account without access to the project, or lacks the permission.',
                  '404': 'Supabase does not find this project for the access token (HTTP 404).',
                  '429': 'Supabase is rate-limiting the requests (HTTP 429); try again in a few minutes.'}.get(status, f'HTTP status {status}.' if status.isdigit() and status != '000' else 'No answer from Supabase.')
        raise ReadinessError('Management request failed. ' + reason + ' Credentials and remote response bodies were withheld.')
    try:
        return json.loads(body)
    except ValueError:
        raise ReadinessError('Unexpected management response; readiness is unverified.') from None

def check_history(rows, versions, deployed=False):
    if not isinstance(versions, list) or not versions:
        raise ReadinessError('Invalid or empty local migration inventory.')
    if any(not isinstance(version, str) or len(version) != 14 or not version.isdigit() for version in versions):
        raise ReadinessError('Invalid local migration version; expected a 14-digit timestamp.')
    if len(set(versions)) != len(versions):
        raise ReadinessError('Duplicate local migration versions detected.')
    if len(versions) != EXPECTED_MIGRATION_COUNT:
        raise ReadinessError(f'Expected exactly {EXPECTED_MIGRATION_COUNT} local migration files for this release.')

    local = set(versions)
    release = set(RELEASE_MIGRATIONS)
    if not release.issubset(local):
        raise ReadinessError('The exact O10 release migration files are missing from this checkout.')
    if not isinstance(rows, list) or not rows:
        raise ReadinessError('Invalid or empty remote migration history response.')

    remote_versions = []
    for row in rows:
        if not isinstance(row, dict) or not isinstance(row.get('version'), str):
            raise ReadinessError('Invalid migration history response.')
        version = row['version']
        if len(version) != 14 or not version.isdigit():
            raise ReadinessError('Invalid remote migration version; expected a 14-digit timestamp.')
        remote_versions.append(version)
    if len(set(remote_versions)) != len(remote_versions):
        raise ReadinessError('Duplicate remote migration versions detected.')

    applied = set(remote_versions)
    unknown = applied - local
    if unknown:
        raise ReadinessError('Remote migration versions are absent from this checkout. Reconcile remote changes before deployment.')
    if BASELINE_MIGRATION not in applied:
        raise ReadinessError('Remote migration history does not contain the expected pre-release baseline.')

    pending = sorted(local - applied)
    if deployed:
        if pending:
            raise ReadinessError('Release migrations remain unapplied after deployment.')
        if not release.issubset(applied):
            raise ReadinessError('The exact O10 release migrations are not recorded as applied.')
    elif set(pending) != release:
        raise ReadinessError('Pending migration set differs from the exact approved O10 release. Stop and reconcile history before deployment.')
    return pending


def check_backup(payload, now):
    # Contract verified from Supabase CLI v2.75.0 generated Management API types.
    if not isinstance(payload, dict):
        raise ReadinessError('Invalid backup response.')
    physical = payload.get('physical_backup_data') or {}
    latest = physical.get('latest_physical_backup_date_unix') if isinstance(physical, dict) else None
    if payload.get('pitr_enabled') is True and isinstance(latest, int) and not isinstance(latest, bool):
        try:
            restored_at = datetime.fromtimestamp(latest, timezone.utc)
            if now-timedelta(hours=48) <= restored_at <= now+timedelta(minutes=5):
                return 'Recent physical recovery point recorded'
        except (ValueError, OverflowError, OSError):
            pass
    backups = payload.get('backups', [])
    if not isinstance(backups, list):
        raise ReadinessError('Invalid backup listing.')
    for backup in backups:
        if not isinstance(backup, dict) or backup.get('status') != 'COMPLETED':
            continue
        inserted_at = backup.get('inserted_at')
        if not isinstance(inserted_at, str):
            continue
        try:
            timestamp = datetime.fromisoformat(inserted_at.replace('Z', '+00:00'))
            if timestamp.tzinfo is not None and now-timedelta(hours=48) <= timestamp <= now+timedelta(minutes=5):
                return 'Completed backup within 48 hours recorded'
        except (TypeError, ValueError):
            pass
    raise ReadinessError('No recent completed backup or PITR recovery point was verified. Create and verify recoverability before schema changes.')

def check_secrets(rows):
    if not isinstance(rows, list):
        raise ReadinessError('Invalid secret metadata response.')
    names = {row.get('name') for row in rows if isinstance(row, dict) and isinstance(row.get('name'), str)}
    missing = SECRETS - names
    if missing:
        raise ReadinessError('Missing server-secret names: ' + ', '.join(sorted(missing)))
    # Presence cannot establish correctness, length, expiry, or remote acceptance.
    absent = sorted(OPTIONAL_SECRETS - names)
    note = '; optional names not set: ' + ', '.join(absent) if absent else ''
    return 'Required server-secret names exist; values and live validity were not inspected' + note

def check_functions(rows):
    if not isinstance(rows, list):
        raise ReadinessError('Invalid function metadata response.')

    deployed = set()
    for row in rows:
        if not isinstance(row, dict):
            raise ReadinessError('Invalid function metadata row.')
        slug = row.get('slug')
        if not isinstance(slug, str) or not slug or slug != slug.strip():
            raise ReadinessError('Invalid function metadata slug.')
        if slug in deployed:
            raise ReadinessError('Duplicate function metadata row for function: ' + slug)
        if slug not in FUNCTIONS:
            raise ReadinessError('Unexpected function in project inventory: ' + slug)
        deployed.add(slug)
        if row.get('status') != 'ACTIVE' or row.get('verify_jwt') is not False:
            raise ReadinessError('Inactive or mismatched authentication settings for function: ' + slug)

    missing = [name for name in FUNCTIONS if name not in deployed]
    if missing:
        raise ReadinessError('Missing expected function(s): ' + ', '.join(missing))
    return f'All {len(FUNCTIONS)} expected functions are ACTIVE with verify_jwt=false'

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify-deployed', action='store_true')
    args = parser.parse_args()
    token = os.environ.get('SUPABASE_ACCESS_TOKEN', '')
    if not token:
        raise ReadinessError('SUPABASE_ACCESS_TOKEN is not configured. Supply it securely; do not paste credentials in chat.')
    versions = [path.name.split('_', 1)[0] for path in sorted((ROOT/'supabase/migrations').glob('*.sql'))]
    pending = check_history(api(token, 'database/query', 'SELECT version FROM supabase_migrations.schema_migrations ORDER BY version'), versions, args.verify_deployed)
    print(f'Migration history checked for the declared FLEXS project; {len(pending)} release migrations pending.')
    print(check_backup(api(token, 'database/backups'), datetime.now(timezone.utc)))
    print(check_secrets(api(token, 'secrets')))
    if args.verify_deployed:
        print(check_functions(api(token, 'functions')))
        checks = api(token, 'database/query', """SELECT
          to_regprocedure('public.admin_attribution_health()') IS NOT NULL AS integration_health,
          to_regprocedure('public.admin_retry_attribution(uuid)') IS NOT NULL AS integration_retry,
          to_regprocedure('public.create_support_ticket(text,text,text,uuid)') IS NOT NULL AS support,
          to_regprocedure('public.search_marketplace_leads(jsonb,integer,integer)') IS NOT NULL AS search,
          NOT has_table_privilege('authenticated','public.takatak_attribution_outbox','SELECT') AS outbox_private,
          NOT has_function_privilege('authenticated','public.fulfill_credit_purchase(uuid,text,text,integer,integer,text)','EXECUTE') AS payment_private,
          (has_function_privilege('service_role','public.reconcile_credit_reversal(text,text,text)','EXECUTE')
           AND NOT has_function_privilege('authenticated','public.reconcile_credit_reversal(text,text,text)','EXECUTE')
           AND NOT has_function_privilege('anon','public.reconcile_credit_reversal(text,text,text)','EXECUTE')) AS reversal_service_only,
          NOT has_function_privilege('anon','public.admin_attribution_health()','EXECUTE') AS health_private,
          to_regprocedure('public.register_push_subscription(text,text,text)') IS NOT NULL AS push_register,
          to_regprocedure('public.revoke_push_subscription(text)') IS NOT NULL AS push_revoke,
          (has_function_privilege('authenticated','public.register_push_subscription(text,text,text)','EXECUTE')
           AND NOT has_function_privilege('anon','public.register_push_subscription(text,text,text)','EXECUTE')
           AND has_function_privilege('authenticated','public.revoke_push_subscription(text)','EXECUTE')
           AND NOT has_function_privilege('anon','public.revoke_push_subscription(text)','EXECUTE')) AS push_rpc_auth_only,
          (has_table_privilege('authenticated','public.push_subscriptions','SELECT')
           AND NOT has_table_privilege('authenticated','public.push_subscriptions','INSERT')
           AND NOT has_table_privilege('authenticated','public.push_subscriptions','UPDATE')
           AND NOT has_table_privilege('authenticated','public.push_subscriptions','DELETE')) AS push_subscriptions_read_only,
          NOT has_table_privilege('authenticated','public.push_outbox','SELECT') AS push_outbox_private""")
        expected = {'integration_health','integration_retry','support','search','outbox_private','payment_private','reversal_service_only','health_private','push_register','push_revoke','push_rpc_auth_only','push_subscriptions_read_only','push_outbox_private'}
        if not isinstance(checks, list) or len(checks) != 1 or set(checks[0]) != expected or not all(value is True for value in checks[0].values()):
            raise ReadinessError('Remote RPC or privilege checks failed. Keep the current frontend until resolved.')
        print('Critical RPCs and privilege boundaries verified. Real Auth, Stripe, worker scheduling, and TakaTak delivery still require staging checks.')
    else:
        print('Read-only deployment gates passed. No schema, function, secret, or customer data was changed.')

if __name__ == '__main__':
    try:
        main()
    except ReadinessError as error:
        sys.exit(str(error))
