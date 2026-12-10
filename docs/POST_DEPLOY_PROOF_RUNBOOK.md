# Post-deploy proof runbook (ready to run once O10 is cleared)

Last re-verified read-only: 2026-12-10 (main audit started at 7b8558d): Dec-6 credit/reversal migrations and Dec-10 Web Push migration absent online; 11 pre-push Edge Functions active, stripe-webhook v9. Main CI #48653801013 passed; Live site check #48652726888 passed on app SHA ce88dca (only running notes changed afterward). Latest Deploy #48652718332 (2026-12-10) failed with Supabase HTTP 403. PR #63 remains the only open PR (draft). Nothing was successfully applied to production.

Do not start until the owner has replaced the Supabase token in the GitHub secret of the takatakca organisation and given a backup/PITR proof of 48 h or less. Nothing below was run on production in advance.

## 0. Before
- `gh api repos/takatakca/flexsca/pulls` shows at most one open PR; main CI green.
- Baseline (read-only): live migrations list has the 3 December-1 migrations and not the 2 December-6 ones; 11 Edge Functions active (`stripe-webhook` v9, `lead-call-inbound` v1).

## 1. Deploy
- `gh workflow run "Deploy FLEXS backend" --repo takatakca/flexsca --ref main`, then poll `gh api repos/takatakca/flexsca/actions/workflows/377124607/runs?per_page=1`.
- Expected: success. A 403 again means the token is still wrong: stop and report, do not retry in a loop.

## 2. Migrations (read-only)
- Live list now includes `20261206001000` (credit_and_notification_receipts), `20261206002000` (reconcile_credit_reversal), and `20261210010000` (web_push_notifications), recorded under their own numbers.
- Edge Functions: `stripe-webhook` version above 9; `push-delivery` ACTIVE with `verify_jwt=false` and guarded by the private worker secret; the other functions unchanged.
- Advisor check: no new security warnings beyond those listed in `docs/MIGRATION_VERIFICATION_2026-12-08.md`.

## 3. Prove Signaler + ententes online
- Run `scripts/live-reports-agreements-check.sql` in the Supabase SQL editor (or with the management API if approved). It creates throw-away users and data and always ends with an error that rolls everything back; the error text carries the result.
- Pass criteria from the script header: every `=true`, `agreements=1`, `reports=2`.
- Optional receipts proof: `scripts/background-receipt.sql` and `scripts/first-credit-receipt.sql` follow the same rolled-back pattern; read their headers first.

## 4. After
- `CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/live-check.mjs` passes.
- Record in `WORKLOG.md`, `00-FLEXS-START-HERE.md` and the Drive folder: workflow run id, migration list, proof output (no secrets).
- Send the completion email only on the owner's order.

## Stop rules
- Deploy fails (403 or any error): stop, record the run id and the error text, do not relaunch in a loop, do not touch production by hand.
- Proof script shows any `false`, or counts other than `agreements=1`, `reports=2`: stop, record the output, open no fix without reading it.
- Never print or paste tokens; never use the service key to create live test accounts outside the rolled-back script.

## Exact order of read-only checks (steps 0 and 2)
1. `gh api repos/takatakca/flexsca/pulls --jq '.[]|"\(.number) \(.draft) \(.title)"'`
2. `gh api "repos/takatakca/flexsca/actions/runs?branch=main&per_page=2" --jq '.workflow_runs[]|"\(.head_sha[0:7]) \(.status) \(.conclusion) \(.name)"'`
3. Supabase `list_migrations` and `list_edge_functions` for project `ysghtkallwuoodwqgkjm`; `get_advisors` (security) only to compare with `docs/MIGRATION_VERIFICATION_2026-12-08.md`.

## Result template (fill after the run, no secrets)
| Check | Expected | Observed |
|---|---|---|
| Deploy run id and conclusion | success | |
| Migration `20261206001000` online | present | |
| Migration `20261206002000` online | present | |
| `stripe-webhook` version | above 9 | |
| `push-delivery` | ACTIVE; not configured until owner VAPID secrets are supplied | |
| Push subscription tables | subscriptions account-owned/read-only to clients; outbox not selectable by authenticated | |
| Other 10 Edge Functions | versions and hashes unchanged | |
| Advisor security findings | no new item vs `docs/SECURITY_ADVISOR_PLAN_2026-12-10.md` | |
| Proof script `live-reports-agreements-check.sql` | every value true, `agreements=1`, `reports=2` | |
| `scripts/live-check.mjs` | All live checks passed | |

## Who runs the proof script
The script inserts throw-away `auth.users` rows inside one transaction that always ends with an error, so nothing remains. Run it in the Supabase SQL editor by the owner, or by the agent only through an approved read/write channel for that single script (the Bash `sb.query` path stays refused). No live test account is created through the service key. The receipts scripts (`background-receipt.sql`, `first-credit-receipt.sql`) are read-only reconciliations that need a real reminder id or a real Stripe receipt; skip them unless the owner supplies one.

## Not part of this run
`rls_auto_enable()` revoke (PR 63) and O5/O2/O6/O7/O8/O11/O12/O13 stay owner decisions.
