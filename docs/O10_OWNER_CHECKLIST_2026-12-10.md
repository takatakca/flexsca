# O10 owner checklist: replace the Supabase token (2026-12-10)

For the owner (Matt). The agent cannot do this: it must not see or print the token. Nothing here was run by the agent.

## Why
The last "Deploy FLEXS backend" run (2026-12-06) failed with Supabase HTTP 403. The token in GitHub is not accepted by Supabase. Two migrations (`20261206001000_credit_and_notification_receipts`, `20261206002000_reconcile_credit_reversal`) and the new `stripe-webhook` are therefore not online. Verified read-only on 2026-12-10: the live migration list ends at `20261201030000`, and the 11 Edge Functions are unchanged (`stripe-webhook` v9).

## Facts from `.github/workflows/deploy-backend.yml`
- The job runs in the GitHub environment `production`. The secret named `SUPABASE_ACCESS_TOKEN` is read from there (an environment secret overrides a repository or organisation secret of the same name). `SUPABASE_DB_PASSWORD` must also exist: the first step fails if either is empty.
- Trigger: `workflow_dispatch`, and any push to `main` that touches `supabase/**`, `scripts/backend-readiness.py`, `scripts/deploy-backend.sh` or the workflow file. Notes-only and docs-only pushes do not start it.
- Target: only the FLEXS project `ysghtkallwuoodwqgkjm`. Never run it against a TAKATAK database.

## Steps (owner)
1. In Supabase (account that owns project ALKAO `ysghtkallwuoodwqgkjm`): Account, Access Tokens, create a new personal access token. Give it a clear name (for example `flexs-github-deploy-2026-12`). Copy it once; do not paste it in chat, email, notes or an issue.
2. No manual timestamp handoff is required before the guarded run: `scripts/backend-readiness.py` queries Supabase Management API `database/backups` itself and refuses schema changes unless it sees either a COMPLETED backup or PITR recovery point within 48 hours. If that automatic check fails, stop and inspect Dashboard › Database › Backups before doing anything else.
3. In GitHub: organisation takatakca, repository `flexsca`, Settings, Environments, `production`, Environment secrets: update `SUPABASE_ACCESS_TOKEN` with the new token. If the secret also exists at repository or organisation level, update it there too, or delete the stale copy, so nothing old remains.
4. Check that `SUPABASE_DB_PASSWORD` exists in the same place (name only; its value is not needed).
5. Revoke the old token in Supabase.
6. Tell the agent only: "O10 ready". Do not send the token or database password. The guarded workflow will prove the recovery point itself before any schema change.

## What the agent does next (no further input)
Follows `docs/POST_DEPLOY_PROOF_RUNBOOK.md`: read-only baseline, one "Deploy FLEXS backend" run. The readiness step first proves a backup/PITR recovery point <=48 h via the Management API and stops before SQL if it cannot. After success, read-only check that both December-6 migrations and the new `stripe-webhook` version are online, rolled-back proof `scripts/live-reports-agreements-check.sql` (expected: every value true, `agreements=1`, `reports=2`), live-site check, signed notes. On any failure it stops and reports; it does not retry in a loop.

## Not part of O10
PR 63 (`rls_auto_enable()` revoke) and the plan in `docs/SECURITY_ADVISOR_PLAN_2026-12-10.md` stay separate owner decisions. O5, O2, O6, O7, O8, O11, O12, O13 are unchanged.
