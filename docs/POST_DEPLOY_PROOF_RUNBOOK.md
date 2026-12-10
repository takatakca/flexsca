# Post-deploy proof runbook (ready to run once O10 is cleared)

Do not start until the owner has replaced the Supabase token in the GitHub secret of the takatakca organisation and given a backup/PITR proof of 48 h or less. Nothing below was run on production in advance.

## 0. Before
- `gh api repos/takatakca/flexsca/pulls` shows at most one open PR; main CI green.
- Baseline (read-only): live migrations list has the 3 December-1 migrations and not the 2 December-6 ones; 11 Edge Functions active (`stripe-webhook` v9, `lead-call-inbound` v1).

## 1. Deploy
- `gh workflow run "Deploy FLEXS backend" --repo takatakca/flexsca --ref main`, then poll `gh api repos/takatakca/flexsca/actions/workflows/377124607/runs?per_page=1`.
- Expected: success. A 403 again means the token is still wrong: stop and report, do not retry in a loop.

## 2. Migrations (read-only)
- Live list now includes `20261206001000` (credit_and_notification_receipts) and `20261206002000` (reconcile_credit_reversal), recorded under their own numbers.
- Edge Functions: `stripe-webhook` version above 9; the other functions unchanged.
- Advisor check: no new security warnings beyond those listed in `docs/MIGRATION_VERIFICATION_2026-12-08.md`.

## 3. Prove Signaler + ententes online
- Run `scripts/live-reports-agreements-check.sql` in the Supabase SQL editor (or with the management API if approved). It creates throw-away users and data and always ends with an error that rolls everything back; the error text carries the result.
- Pass criteria from the script header: every `=true`, `agreements=1`, `reports=2`.
- Optional receipts proof: `scripts/background-receipt.sql` and `scripts/first-credit-receipt.sql` follow the same rolled-back pattern; read their headers first.

## 4. After
- `CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/live-check.mjs` passes.
- Record in `WORKLOG.md`, `00-FLEXS-START-HERE.md` and the Drive folder: workflow run id, migration list, proof output (no secrets).
- Send the completion email only on the owner's order.

## Not part of this run
`rls_auto_enable()` revoke (PR 63) and O5/O2/O6/O7/O8/O11/O12/O13 stay owner decisions.
