## 2026-12-10 23:57 UTC — public release recovered and verified

- Third read-only attempt of [Live site check #48670260746](https://github.com/takatakca/flexsca/actions/runs/48670260746) completed **SUCCESS**. All public routes, signed-out auth gates, reminder return, security headers, first-HTML EN/FR metadata, directory lookup and request wizard passed.
- The release identity step now serves `assets/index-BUJIau9F.js` and all three PR #65 markers pass: `home-service-option-`, `remote_service_accepted`, `lead-location-heading`.
- This closes the active #65 serving mismatch: the intended application release is publicly served. The earlier two failed/mismatched attempts remain useful evidence of propagation/origin instability. O13 still has a separate owner governance decision only if Matt wants one deployment path formally retired; do not remove FTPS/Coolify credentials or routes without that decision.

## 2026-12-10 23:17 UTC — Direct public asset 404 after second FTPS upload

- The second deployment job log [#48669479079](https://github.com/takatakca/flexsca/actions/runs/48669479079/job/149591379329) built the correct asset `dist/assets/index-BUJIau9F.js`, uploaded 216 files / 6,387,703 bytes and stated `File content is the same, doing nothing: assets/index-BUJIau9F.js` at 23:11:22Z. The resulting public URL `https://flexs.ca/assets/index-BUJIau9F.js` was directly checked at 23:14 HNE and returned **404 Not Found with an nginx footer** (recorded in the latest master note and DEPLOYMENT.md).
- The subsequent no-cache/nonce public check [#48670260746](https://github.com/takatakca/flexsca/actions/runs/48670260746) also failed the release marker test: public entry remains `assets/index-BuKnDbyb.js`; old chunks `Index-BpCQ2dgY.js`, `ServiceFlowModal-B4UdJA5B.js`, `LeadDetail-Du-Acpfz.js` miss the three PR #65 markers. All 29 generic live checks pass, so this is a document-root/origin/revision mismatch, not general site reachability.
- **O13 owner action:** compare the FTPS remote directory (where the action says the new hashed file is unchanged) with the actual public document root and the active Coolify resource/image serving `flexs.ca`; inspect DNS/reverse-proxy routing, source branch and running revision. Correct deployment path only after confirming the serving origin. Do not upload again, alter DNS/routes, change database settings, or remove either publish path in this agent pass. No direct Coolify admin control/session is available here.

## Website public release mismatch — 2026-12-10 23:16 UTC

- After two successful FTPS website runs (#48666831840 and #48669479079), the generated release ZIP #16466527588 was verified offline with all three PR #65 feature markers.
- Public Live checks #48669949758 and #48670260746 passed all 29 generic URL/security/content checks but failed the release-bundle identity check. The anti-cache run #48670260746 uses unique query parameters and no-store headers and still sees `index-BuKnDbyb.js`, not the artifact entry `index-BUJIau9F.js`. See DEPLOYMENT.md for exact old/new chunks and hashes.
- This is an O13 serving-origin blocker. Owner must inspect the active Coolify resource/revision and verify public DNS/origin; do not change DNS, host routes or DB settings from this runbook. A successful HTTP 200 is not release proof unless marker check passes.

# Post-deploy proof runbook (ready to run once O10 is cleared)

Last re-verified read-only: 2026-12-10: Dec-6 credit/reversal migrations and Dec-10 Web Push migration absent online; 11 pre-push Edge Functions active, stripe-webhook v9. Main CI #48653801013 passed; Live site check #48652726888 passed on app SHA ce88dca (only running notes changed afterward). Latest Deploy #48652718332 (2026-12-10) failed with Supabase HTTP 403. PR #63 and draft PR #64 are open; PR #65 was merged at 20beb03. Nothing was successfully applied to the backend production database/functions. **Website is separate:** deployment #48666831840 succeeded via FTPS on app SHA 20beb03 and post-upload public HTTP checks returned 200 for the homepage and `/services/plumbing`.

Do not start until the owner privately replaces the ALKAO-authorized PAT in GitHub environment `production` (`SUPABASE_ACCESS_TOKEN`), confirms O10 ready and explicitly authorizes this deployment. The guarded readiness check must verify a completed backup or recovery point no older than 48 hours before schema changes. A Pro plan alone is not recovery evidence. Nothing below was run on production in advance.

## 0. Before
- Inventory all open PRs and record number, draft status, head SHA, base SHA and merge status. The known independent drafts #63 (RLS decision) and #67 (Web Push) may coexist; an arbitrary PR count is not a deployment gate. Investigate unexpected or overlapping changes; never close or merge a PR just to meet a count. Verify CI on the exact authorized release SHA.
- Baseline (read-only): live migrations list has the 3 December-1 migrations and not the 2 December-6 ones; 11 Edge Functions active (`stripe-webhook` v9, `lead-call-inbound` v1).

## 1. Deploy
- Owner coordinates #67 merge only after O10 and separate authorization. The merge can trigger both deployments. Capture the exact authorized SHA and automatic run ID; do not dispatch a second deployment if one already exists. Otherwise the owner may authorize a single guarded run on main; poll that exact run ID.
- Expected: success. A 403 again means the token is still wrong: stop and report, do not retry in a loop.

## 2. Migrations (read-only)
- Live list now includes `20261206001000` (credit_and_notification_receipts), `20261206002000` (reconcile_credit_reversal), and `20261210010000` (web_push_notifications), recorded under their own numbers.
- Edge Functions: 12 expected after the separately authorized #67 release, including `push-delivery` ACTIVE with `verify_jwt=false` and its private worker-secret guard. Require `stripe-webhook` above baseline v9 with exact deployed source parity including the reconciliation handler and bundled dependencies. The deploy loop redeploys all expected functions: version increments alone are not regressions or proof of parity. Record per-function before/after versions, status, auth configuration and normalized source-file hashes against the authorized release, including shared dependencies; explain every intentional source change, investigate unexpected drift and run approved non-mutating regression checks. If deployed source cannot be retrieved, mark parity unverified rather than passing from metadata alone.
- Advisor check: no new security warnings beyond those listed in `docs/MIGRATION_VERIFICATION_2026-12-08.md`.

## 3. Prove Signaler + ententes online
- Run `scripts/live-reports-agreements-check.sql` in the Supabase SQL editor (or with the management API if approved). It creates throw-away users and data and always ends with an error that rolls everything back; the error text carries the result.
- Pass criteria from the script header: every `=true`, `agreements=1`, `reports=2`.
- Optional receipts proof: `scripts/background-receipt.sql` and `scripts/first-credit-receipt.sql` are read-only queries, not rollback-based writes. Use only existing authorized receipt identifiers, minimize recorded data, and do not send email or manufacture a payment.

## 4. After
- `CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/live-check.mjs` passes.
- Record in `WORKLOG.md`, `00-FLEXS-START-HERE.md` and the Drive folder: workflow run id, migration list, proof output (no secrets).
- No session or completion email is authorized in this tranche.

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
| Other 10 existing Edge Functions | ACTIVE; expected auth settings; source/dependency hashes match authorized SHA; version changes explained; regression evidence recorded | |
| Advisor security findings | no new item vs `docs/SECURITY_ADVISOR_PLAN_2026-12-10.md` | |
| Proof script `live-reports-agreements-check.sql` | every value true, `agreements=1`, `reports=2` | |
| `scripts/live-check.mjs` | All live checks passed | |

## Who runs the proof script
The script inserts throw-away `auth.users` rows inside one transaction that always ends with an error, so nothing remains. Run it in the Supabase SQL editor by the owner, or by the agent only through an approved read/write channel for that single script (the Bash `sb.query` path stays refused). No live test account is created through the service key. The receipts scripts (`background-receipt.sql`, `first-credit-receipt.sql`) are read-only reconciliations that need a real reminder id or a real Stripe receipt; skip them unless the owner supplies one.

## Not part of this run
`rls_auto_enable()` revoke (PR 63) and O5/O2/O6/O7/O8/O11/O12/O13 stay owner decisions.
