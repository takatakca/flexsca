#!/usr/bin/env bash
# Authorized deployment entry point. Backend only; preserves server secrets/data.
set -euo pipefail
# O12 draft contains an additional migration; never let the O10 deployment path apply it.
# A separately reviewed release entry point is required before O12 can be deployed.
if [[ -f "$(dirname "$0")/../supabase/migrations/20261210010000_web_push_notifications.sql" ]]; then
  echo 'NO-GO: O12 Web Push migration is present. Separate O10/O12 release approval and deployment path required.' >&2
  exit 1
fi
cd "$(dirname "$0")/.."
if [[ -z "${SUPABASE_ACCESS_TOKEN:-}" || -z "${SUPABASE_DB_PASSWORD:-}" ]]; then
  echo 'Deployment cannot start: secure SUPABASE_ACCESS_TOKEN and SUPABASE_DB_PASSWORD bindings are required.' >&2
  exit 1
fi
# The local cloud workspace and the CI runner use the same verified CLI version.
flexs_cli="${FLEXS_SUPABASE_CLI:-supabase}"
if ! command -v "$flexs_cli" >/dev/null 2>&1; then
  if [[ -x /workspace/.onboarding-tools/bin/supabase ]]; then
    flexs_cli=/workspace/.onboarding-tools/bin/supabase
  else
    echo 'Supabase CLI is unavailable. Install the validated version 2.75.0.' >&2
    exit 1
  fi
fi
[[ "$("$flexs_cli" --version)" == '2.75.0' ]] || { echo 'Use validated Supabase CLI 2.75.0.' >&2; exit 1; }
python3 scripts/backend-readiness.py
"$flexs_cli" link --project-ref ysghtkallwuoodwqgkjm --yes
"$flexs_cli" db push --linked --dry-run
"$flexs_cli" db push --linked --yes
for flexs_function in create-checkout-session stripe-webhook takatak-attribution-worker takatak-opportunity-intake delete-account ai-assist lead-call lead-call-status lead-call-inbound account-phone send-emails push-delivery; do
  "$flexs_cli" functions deploy "$flexs_function" --project-ref ysghtkallwuoodwqgkjm --use-api
 done
python3 scripts/backend-readiness.py --verify-deployed
