# Post-deploy proof runbook — O10 release gate (current, 2026-12-13 HNE)

**NO-GO; no execution authorized.**

## Free-only recovery constraint — blocking override (2026-12-13 HNE)

The current owner instruction is **Supabase Free only; no paid plan or PITR add-on**. Live read-only state shows the shared `takatakca` organization is already Pro and ALKAO is shared with other products. This pre-existing state is not Free-compliant. No plan change, downgrade, transfer or new project is authorized. Do not rely on Pro daily backups or paid PITR as a Free-compatible recovery point.

The current `check_backup()` gate accepts only Management API physical/PITR evidence or a completed backup record within 48 hours; it does not accept a manual logical-dump manifest or restore attestation. Supabase's Free guidance is manual CLI export/off-site backup, and the default `db dump` omits managed Auth/Storage/extension schemas, data and custom roles unless handled separately. Storage object bytes are separate. See [O10_FREE_ONLY_RECOVERY_DECISION.md](O10_FREE_ONLY_RECOVERY_DECISION.md). Keep O10 NO-GO until Matt approves a complete, authenticated, zero-cost recovery path and any separately reviewed fail-closed gate change. This section supersedes historical execution instructions below. A green PR, an HTTP 200, an ACTIVE function or a synthetic restore is not a production release. Do not merge, dispatch, apply SQL, alter secrets, hosts or send any notification without the required explicit approval. No operator purchase, paid service, email or external send. Do not touch inntime.ca or Délices d'Aden.

## A. Release scope and automatic triggers

Read the exact changed paths and current workflow definitions again at release time. Verified today against the five current draft PRs and main workflow filters:

| Draft | Head | Purpose | Backend on merge to main | Website on merge to main |
| --- | --- | --- | --- | --- |
| #63 | 1f0d4e85 | RLS analysis/proposed SQL under docs only | No | No |
| #67 | 873f9745 | O12 Web Push | Yes | Yes |
| #69 | dd6d8712 | Credit disclosure | No | Yes |
| #70 | 86751ac3 | O10 11-function guard and Deno coverage | Yes | Yes |
| #71 | 0244e316 | Synthetic recovery rehearsal, workflow file | No | Yes |

"Yes" means a matching push event can start a workflow, not that an upload or a live deployment succeeds. Website currently ignores Markdown, docs, Supabase, Android and iOS paths; workflow and script files are not ignored. Backend matches supabase/**, scripts/backend-readiness.py, scripts/deploy-backend.sh and .github/workflows/deploy-backend.yml. Coolify may have an independent trigger; its configuration is unverified. Concurrency serialization is not duplicate prevention.

The previous "at most one open PR" rule is obsolete: keep all five drafts and approve exactly one explicit release scope. #67 overlaps #70 on .github/workflows/deploy-backend.yml, .github/workflows/marketplace-checks.yml, scripts/backend-readiness.py and scripts/test-backend-readiness.py. Do not merge/cherry-pick #67 wholesale; preserve O10 changes and review/test O12 separately. O12 push-delivery and its migration are excluded from O10. #71 is not required to merge for O10; its successful draft CI is already evidence of the synthetic test.

## B. Owner readiness packet — all required before an authorized production change

| Gate | Required non-secret evidence | Current status |
| --- | --- | --- |
| Target and scope | Matt's written confirmation of FLEXS scope on shared ALKAO; other products unaffected; exact reviewed PR and SHA | Pending approval |
| Credentials | Owner privately binds an ALKAO-authorized PAT as production/SUPABASE_ACCESS_TOKEN and checks SUPABASE_DB_PASSWORD exists; do not request, copy, reveal, rotate or revoke any values/other scopes | Unproved; last run #48813625919 HTTP 403 before SQL |
| Recovery | Real recoverable point <=48 h and verified isolated restore through an owner-approved zero-cost Free-compatible path; private reference only. Synthetic PR #71 is not production proof. | Unproved; current guard does not accept a manual Free-tier dump |
| Budget | Strict Free-only owner requirement. Live organization is pre-existing Pro and ALKAO is shared; this is not Free-compliant. No paid PITR, plan change, downgrade, transfer or new project without Matt's decision. Approve a zero-cost FLEXS isolation/recovery path. | BLOCKED — owner decision |
| Deployment authority | Matt confirms serving origin and what happens on BOTH automatic workflows and any Coolify hook, single authorized release and stop/rollback owner | O13 / approval pending |
| Candidate | #70 exact head 86751ac3, Marketplace #49201668052 24/24; recheck current main and candidate, conflict state and CI before release | Draft CI proven, release not authorized |

Synthetic #71: recovery #49203171265 5/5 and Marketplace #49203171168 24/24 on 0244e316. This is PostgreSQL 16 synthetic only, not ALKAO PostgreSQL 17 recovery. For a real logical recovery, only on owner-authorized private isolated infrastructure: include permitted roles/schema/data, Auth dependencies, Storage objects separately, extensions/cron configuration and Edge Functions/config inventory; encrypt and authenticate the recovery artifacts, verify digests, compare scope, counts, privileges, sequences, restore time and application-critical checks. Disable outbound effects, live credentials and scheduled jobs on the restore target. Never put real dumps, secrets, customer records or recovery credentials into this public repo, public CI artifacts or Drive notes. A manifest/hash alone is not an authenticated restoration proof. The existing readiness guard accepts only its existing Management API completed backup/PITR evidence; any alternate logical-backup gate must be separately reviewed, tested and explicitly approved. Do not weaken or bypass it. Do not buy backup/PITR or downgrade the shared organization.

## C. Read-only baseline and one release (only after separate approval)

1. Re-fetch exact main/candidate refs, current changed files, workflow paths, open draft list and exact-head CI. Compare all 77 repository migration versions with ALKAO migration history: the expected pending set for this release is exactly 20261206001000 and 20261206002000, no unexpected/historical versions. Current direct evidence: 75/77, last 20261201030000, 11 functions ACTIVE, stripe-webhook v9, push-delivery absent. Stop if any unexpected drift, ambiguity, stale recovery, missing approval or secret gate. Owner confirms recoverability before SQL.
2. Before approving merge, map both push-triggered deployment workflows and the actual hosting hook. A merge of #70 can already start backend and website jobs concurrently. If the release is approved and merge triggers the backend, observe that exact run tied to the merged SHA; **do not also dispatch manually**. A dispatch is a separate action requiring explicit approval only when the intended automatic run did not start, and only after checking there is no queued, waiting, running or completed deployment for that release. No automatic retries. If the two publication paths cannot be controlled safely, stay NO-GO.
3. The current backend script validates credentials and recovery, links only the declared ALKAO project, performs CLI dry-run then push and deploys all 11 functions, then rechecks the inventory/RPCs. An independent read-only check of the exact pending set and approved scope is required before execution: do not treat the broader historical allowlist or a successful dry-run alone as exact release approval. No bypass by manual SQL or direct function deployment.
4. After the approved deployment, verify all 77 migration versions, no extra or pending versions, webhook v9 replaced by the intended source with reconcile_credit_reversal, all 11 function slugs and ACTIVE/auth metadata, compare all deployed entrypoints and shared dependencies to reviewed source where available. Redeploying all functions may increment their versions; do not require the other ten version numbers to remain unchanged. Source parity is not established by version number alone. Verify RPC signatures and least-privilege execution, compare security advisors with baseline and stop on unexpected changes. Do not change shared ALKAO security findings wholesale.
5. Only with explicit permission for that specific production proof, review scripts/live-reports-agreements-check.sql for side effects (including triggers/network/cron) before execution. Expected all checks true, agreements=1, reports=2 and rollback; a rollback alone cannot undo external effects. If safe execution cannot be guaranteed, remain blocked and use synthetic evidence instead. No test account signup, email, SMS, payment, purchase, refund or external webhook event by the operator. O2 remains first independent customer sale, observed read-only after it occurs. Reconcile only authorized real receipt/reminder references privately; no PII in notes.
6. Verify public URL, response status, title, served release marker/SHA (or explicitly unavailable), obvious errors and HNE timestamp; run read-only live check with all expected markers, not just HTTP 200. Record exact job IDs and results, public and backend evidence separately. If any failure, stop; retain existing approved frontend/host configuration and have Matt decide recovery. No unilateral restore or rollback, no claim "without loss" if new writes could exist. Record in START-HERE, WORKLOG and Google Drive. No completion email.

## D. Evidence form (fill with private evidence references, not data)

| Evidence | Observed |
| --- | --- |
| Owner-approved target / scope / SHA / window / stop authority | PENDING |
| Authorized token readiness (name/presence only) | PENDING |
| Actual recovery point UTC / age / scope / restore evidence reference | PENDING |
| Both deployment triggers and serving origin resolved | PENDING |
| Exactly one approved backend run + conclusion | PENDING |
| 77/77 migration identities and 11/11 source/auth checks | PENDING |
| Post-release privilege/advisor checks and approved functional proof | PENDING |
| Current public title/status/SHA/markers/HNE | PENDING |

O5/O6/O7/O8/O11/O12/O13, O2 and PR #63/cutover decisions remain independent. A successful #70 or #71 test is not an authorization. Older notes below are retained solely as historical evidence, not executable directions.

---

## Historical public-release observations (read-only history)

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


## O12 Web Push — separate draft acceptance criteria (not live evidence)

O12 approved for merge by Matt 2026-12-23 (PR zero, gates lifted); this merge alone applies no migration and sends no notification. Candidate migration `20261210010000` must be reviewed separately. Candidate `push-delivery` must be ACTIVE with the intended authentication metadata and private worker authorization; owner-managed VAPID configuration is not authorization to send. Verify account-owned subscriptions, read-only client table access, authenticated-only registration/revocation RPCs and private outbox. No production notification or migration is authorized by this note. Preserve all O10 recovery and exact inventory gates above. Historical PR observations follow for provenance only; they are not execution instructions or current proof.

> ## 2026-12-10 23:57 UTC — public release recovered and verified
> 
> - Third read-only attempt of [Live site check #48670260746](https://github.com/takatakca/flexsca/actions/runs/48670260746) completed **SUCCESS**. All public routes, signed-out auth gates, reminder return, security headers, first-HTML EN/FR metadata, directory lookup and request wizard passed.
> - The release identity step now serves `assets/index-BUJIau9F.js` and all three PR #65 markers pass: `home-service-option-`, `remote_service_accepted`, `lead-location-heading`.
> - This closes the active #65 serving mismatch: the intended application release is publicly served. The earlier two failed/mismatched attempts remain useful evidence of propagation/origin instability. O13 still has a separate owner governance decision only if Matt wants one deployment path formally retired; do not remove FTPS/Coolify credentials or routes without that decision.
> 
> ## 2026-12-10 23:17 UTC — Direct public asset 404 after second FTPS upload
> 
> - The second deployment job log [#48669479079](https://github.com/takatakca/flexsca/actions/runs/48669479079/job/149591379329) built the correct asset `dist/assets/index-BUJIau9F.js`, uploaded 216 files / 6,387,703 bytes and stated `File content is the same, doing nothing: assets/index-BUJIau9F.js` at 23:11:22Z. The resulting public URL `https://flexs.ca/assets/index-BUJIau9F.js` was directly checked at 23:14 HNE and returned **404 Not Found with an nginx footer** (recorded in the latest master note and DEPLOYMENT.md).
> - The subsequent no-cache/nonce public check [#48670260746](https://github.com/takatakca/flexsca/actions/runs/48670260746) also failed the release marker test: public entry remains `assets/index-BuKnDbyb.js`; old chunks `Index-BpCQ2dgY.js`, `ServiceFlowModal-B4UdJA5B.js`, `LeadDetail-Du-Acpfz.js` miss the three PR #65 markers. All 29 generic live checks pass, so this is a document-root/origin/revision mismatch, not general site reachability.
> - **O13 owner action:** compare the FTPS remote directory (where the action says the new hashed file is unchanged) with the actual public document root and the active Coolify resource/image serving `flexs.ca`; inspect DNS/reverse-proxy routing, source branch and running revision. Correct deployment path only after confirming the serving origin. Do not upload again, alter DNS/routes, change database settings, or remove either publish path in this agent pass. No direct Coolify admin control/session is available here.
> 
> ## Website public release mismatch — 2026-12-10 23:16 UTC
> 
> - After two successful FTPS website runs (#48666831840 and #48669479079), the generated release ZIP #16466527588 was verified offline with all three PR #65 feature markers.
> - Public Live checks #48669949758 and #48670260746 passed all 29 generic URL/security/content checks but failed the release-bundle identity check. The anti-cache run #48670260746 uses unique query parameters and no-store headers and still sees `index-BuKnDbyb.js`, not the artifact entry `index-BUJIau9F.js`. See DEPLOYMENT.md for exact old/new chunks and hashes.
> - This is an O13 serving-origin blocker. Owner must inspect the active Coolify resource/revision and verify public DNS/origin; do not change DNS, host routes or DB settings from this runbook. A successful HTTP 200 is not release proof unless marker check passes.
> 
> # Post-deploy proof runbook (ready to run once O10 is cleared)
> 
> Last re-verified read-only: 2026-12-10: Dec-6 credit/reversal migrations and Dec-10 Web Push migration absent online; 11 pre-push Edge Functions active, stripe-webhook v9. Main CI #48653801013 passed; Live site check #48652726888 passed on app SHA ce88dca (only running notes changed afterward). Latest Deploy #48652718332 (2026-12-10) failed with Supabase HTTP 403. PR #63 and draft PR #64 are open; PR #65 was merged at 20beb03. Nothing was successfully applied to the backend production database/functions. **Website is separate:** deployment #48666831840 succeeded via FTPS on app SHA 20beb03 and post-upload public HTTP checks returned 200 for the homepage and `/services/plumbing`.
> 
> Do not start until the owner has replaced the Supabase token in the GitHub secret of the takatakca organisation and given a backup/PITR proof of 48 h or less. Nothing below was run on production in advance.
> 
> ## 0. Before
> - `gh api repos/takatakca/flexsca/pulls` shows at most one open PR; main CI green.
> - Baseline (read-only): live migrations list has the 3 December-1 migrations and not the 2 December-6 ones; 11 Edge Functions active (`stripe-webhook` v9, `lead-call-inbound` v1).
> 
> ## 1. Deploy
> - `gh workflow run "Deploy FLEXS backend" --repo takatakca/flexsca --ref main`, then poll `gh api repos/takatakca/flexsca/actions/workflows/377124607/runs?per_page=1`.
> - Expected: success. A 403 again means the token is still wrong: stop and report, do not retry in a loop.
> 
> ## 2. Migrations (read-only)
> - Live list now includes `20261206001000` (credit_and_notification_receipts), `20261206002000` (reconcile_credit_reversal), and `20261210010000` (web_push_notifications), recorded under their own numbers.
> - Edge Functions: `stripe-webhook` version above 9; `push-delivery` ACTIVE with `verify_jwt=false` and guarded by the private worker secret; the other functions unchanged.
> - Advisor check: no new security warnings beyond those listed in `docs/MIGRATION_VERIFICATION_2026-12-08.md`.
> 
> ## 3. Prove Signaler + ententes online
> - Run `scripts/live-reports-agreements-check.sql` in the Supabase SQL editor (or with the management API if approved). It creates throw-away users and data and always ends with an error that rolls everything back; the error text carries the result.
> - Pass criteria from the script header: every `=true`, `agreements=1`, `reports=2`.
> - Optional receipts proof: `scripts/background-receipt.sql` and `scripts/first-credit-receipt.sql` follow the same rolled-back pattern; read their headers first.
> 
> ## 4. After
> - `CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/live-check.mjs` passes.
> - Record in `WORKLOG.md`, `00-FLEXS-START-HERE.md` and the Drive folder: workflow run id, migration list, proof output (no secrets).
> - Send the completion email only on the owner's order.
> 
> ## Stop rules
> - Deploy fails (403 or any error): stop, record the run id and the error text, do not relaunch in a loop, do not touch production by hand.
> - Proof script shows any `false`, or counts other than `agreements=1`, `reports=2`: stop, record the output, open no fix without reading it.
> - Never print or paste tokens; never use the service key to create live test accounts outside the rolled-back script.
> 
> ## Exact order of read-only checks (steps 0 and 2)
> 1. `gh api repos/takatakca/flexsca/pulls --jq '.[]|"\(.number) \(.draft) \(.title)"'`
> 2. `gh api "repos/takatakca/flexsca/actions/runs?branch=main&per_page=2" --jq '.workflow_runs[]|"\(.head_sha[0:7]) \(.status) \(.conclusion) \(.name)"'`
> 3. Supabase `list_migrations` and `list_edge_functions` for project `ysghtkallwuoodwqgkjm`; `get_advisors` (security) only to compare with `docs/MIGRATION_VERIFICATION_2026-12-08.md`.
> 
> ## Result template (fill after the run, no secrets)
> | Check | Expected | Observed |
> |---|---|---|
> | Deploy run id and conclusion | success | |
> | Migration `20261206001000` online | present | |
> | Migration `20261206002000` online | present | |
> | `stripe-webhook` version | above 9 | |
> | `push-delivery` | ACTIVE; not configured until owner VAPID secrets are supplied | |
> | Push subscription tables | subscriptions account-owned/read-only to clients; outbox not selectable by authenticated | |
> | Other 10 Edge Functions | versions and hashes unchanged | |
> | Advisor security findings | no new item vs `docs/SECURITY_ADVISOR_PLAN_2026-12-10.md` | |
> | Proof script `live-reports-agreements-check.sql` | every value true, `agreements=1`, `reports=2` | |
> | `scripts/live-check.mjs` | All live checks passed | |
> 
> ## Who runs the proof script
> The script inserts throw-away `auth.users` rows inside one transaction that always ends with an error, so nothing remains. Run it in the Supabase SQL editor by the owner, or by the agent only through an approved read/write channel for that single script (the Bash `sb.query` path stays refused). No live test account is created through the service key. The receipts scripts (`background-receipt.sql`, `first-credit-receipt.sql`) are read-only reconciliations that need a real reminder id or a real Stripe receipt; skip them unless the owner supplies one.
> 
> ## Not part of this run
> `rls_auto_enable()` revoke (PR 63) and O5/O2/O6/O7/O8/O11/O12/O13 stay owner decisions.
> 
