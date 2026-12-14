## CONTINUE FLEXS — AFTER — 2026-12-13 23:40 HNE — ChatGPT successor

**Conclusion: public frontend has recent passing live evidence; FLEXS is still NO-GO for 100% LIVE because O10 and owner acceptance gates remain.** This note supersedes earlier statements that the #70 guard was unchanged: a tested candidate now exists on the existing draft PR branch only. No reset and no duplicate PR.

### Verified current state
- Main HEAD `ed2c1a0b29e5f463835d21a4866368a69ff5fc5d` is documentation-only. Exact-head Marketplace run [#49213106462](https://github.com/takatakca/flexsca/actions/runs/49213106462) completed SUCCESS 24/24. This is CI, not a deployment.
- Existing PR #70 branch `codex/flexs-o10-readiness-parity-2026-12-13`, head `96eb4e8bfd85f72fddbcfa37c476d8c37346db8c`: [exact-head CI #49212805488](https://github.com/takatakca/flexsca/actions/runs/49212805488) SUCCESS 24/24. PR [#70](https://github.com/takatakca/flexsca/pull/70) remains OPEN/DRAFT/UNMERGED, mergeable=true. Candidate adds exact 77-file canonical/unique migration inventory, baseline `20261201030000`, exact pending pair `20261206001000` + `20261206002000`, 77/77 post-deploy check, and controlled rejection of non-string backup timestamps. PR body updated. No main or production code changed; separate owner approval is still required before merge.
- Public live check [#49198826349](https://github.com/takatakca/flexsca/actions/runs/49198826349) completed SUCCESS 10/10 on `https://flexs.ca`. Job log says “All live checks passed”, confirms `assets/index-BUJIau9F.js`, three release markers PASS, `/services/plumbing`, `/auth/forgot-password`, and 20 Laval plumbing businesses. The direct Web reader in this session was unavailable; this is not evidence of an outage. Public content/SEO read-only evidence is in `docs/LIVE_PUBLIC_AUDIT_2026-12-13.md`.
- Fresh read-only Supabase state: organization `takatakca` plan Pro/shared; ALKAO `ysghtkallwuoodwqgkjm` ACTIVE_HEALTHY, PostgreSQL 17.11.0.003; 75/77 migrations, latest applied `20261201030000`; missing exactly the two O10 migrations; 11/11 Edge Functions ACTIVE with `verify_jwt=false`; `stripe-webhook` v9; `push-delivery` absent. No owner-approved FLEXS isolation, complete authenticated Free-compatible restore-tested recovery <=48h, authorized PAT, or release approval. Last backend attempt #48813625919 stopped HTTP 403 before SQL; not retried.
- Competitor check refreshed against official public pages: SoumissionRenovation.ca, RénoAssistance and HomeStars. Full findings and sources in `docs/COMPETITOR_HOMESTARS_REVIEW.md`.
- FLEXS review migration `20261007051000_verified_customer_reviews.sql` requires confirmed email, customer ownership of the request, and an accepted quote; it limits one review per request and blocks provider self-review. It does not prove work completion or quality. Keep labels precise and obtain O6 legal review before changing “verified” wording.
- SEO correction from the 23:18 HNE public audit: robots.txt references valid `/sitemap.xml`; the two `sitemap_index` aliases are unreferenced 404 routes; no robots meta defaults to index/follow. The earlier “soft-404/missing robots meta” item was a false positive. No SEO fix is justified on this evidence; O13 still governs hosting/DNS/publish-path changes.

### Remaining owner gates
O10: Matt must approve the Free-only isolation boundary from shared ALKAO and an existing private no-cost runner/storage plus a complete authenticated recovery method restored and verified <=48h on a PG17.11-compatible target. Only then may the authorized PAT be configured privately and one exact SHA/trigger/rollback owner be approved. No plan change, downgrade, transfer, new paid service or paid PITR. Other gates remain O13 hosting authority, O2 first independent customer sale, O5 two-phone/Twilio test, O6 legal FR/EN review, O7 real devices/stores/iOS, O8 optional integration keys, O11 flex.ca decision, O12 VAPID and real-device push, PR #63 RLS decision, and written cutover approval.

No email, external message, purchase, payment, secret access/change, SQL, migration, production backup/export/restore, merge, workflow dispatch, deployment, plan change, reset, DNS/hosting change, or action on inntime.ca/Délices d'Aden. No 100% LIVE certification.

## CONTINUE FLEXS — AFTER — 2026-12-13 23:23 HNE — ChatGPT

**Conclusion: current main CI green; public pages reachable; project still NO-GO 100% LIVE on owner gates.** Documentation/read-only work only. No reset.

### Exact current code/CI state
- Main SHA `f3c167f2f822b4c6cbfc4556624981d94cf558a2`; Marketplace run [#49211955200](https://github.com/takatakca/flexsca/actions/runs/49211955200) COMPLETED/SUCCESS 24/24, exact SHA. All 24 steps succeeded: typecheck, lint, unit tests, readiness tests, Sherbrooke directory tests, shell syntax, build, browser, CSP, built-browser, Deno check and Stripe runtime test. This is CI, not production deployment.
- PRs #63/#67/#69/#70/#71 remain OPEN/DRAFT/UNMERGED. #69 exact-head CI [#49196302116](https://github.com/takatakca/flexsca/actions/runs/49196302116) SUCCESS 24/24; it adds the English/French credit-use/no-guaranteed-job disclosure after cost/balance and before unlock. No pricing, wallet, Stripe or backend change. It is not LIVE.
- O10 exact-release preflight: 16 synthetic fixtures on verbatim pure-function excerpts from #70's readiness blob, 16/16 observed behaviors (8 accepts, 7 controlled rejections, 1 unhandled AttributeError that stops). The findings and exact release stop-set are in `docs/O10_FREE_ONLY_RECOVERY_DECISION.md`. No code or guard changed. Before any separately authorized release, require nonempty, canonical 14-digit, unique local/remote migration sets; exact pending set `{20261206001000,20261206002000}`; after release exact 77/77 identity equality, not just counts. A stricter guard change needs separate approval.

### Fresh live read-only state
- Supabase organization `takatakca` remains Pro/shared; ALKAO `ysghtkallwuoodwqgkjm` ACTIVE_HEALTHY, PostgreSQL 17.11.0.003, 75 migrations through `20261201030000`; the two O10 migrations are absent; 11/11 Edge Functions ACTIVE; `stripe-webhook` v9; `push-delivery` absent. No owner-approved FLEXS isolation, complete Free-compatible recovery, real restored <=48h recovery point, authorized PAT or exact release approval. Last backend attempt #48813625919 stopped HTTP 403 before SQL; not retried.
- Public fetch returned FLEXS home and Plumbing EN/FR, `/healthz` body `ok`, `/robots.txt`, `/sitemap.xml` and all five child sitemap documents. The fetch tool did not expose origin HTTP status headers or served bundle SHA; no full Auth/payment journey was tested.
- SEO correction: robots.txt points to the valid `/sitemap.xml` index. Child sitemaps report 186 page URLs and directory shards 40,000 / 40,000 / 40,000 / 35,634; output is capped at 5,000 directory URLs per shard, so not a full crawl/dedupe. `/sitemap_index.xml` and `/sitemap-index.xml` are unreferenced aliases that fall through to app 404; not a sitemap defect. Plumbing has no explicit robots meta; default behavior is index/follow. The previous “sitemap_index soft-404 / missing robots meta” item was a false positive; no fix is warranted on this evidence. O13 still blocks hosting/DNS/SEO-output changes.

### Direct competitor — Bark Canada
- Bark's Canada help centre says lead credit cost is visible before contact, standard rate $2.70/credit (package-dependent), credits purchased on/after 1 Nov 2025 expire after 3 months, unused credits are non-refundable, and auto top-up is optional.
- Its “Get Hired” Starter Pack return is one-time and conditional: credits used, no Customer Contract, three days after the last lead redemption. Correct leads that simply do not respond or do not produce a job do not normally qualify for a return under Bark's professional terms.
- FLEXS Help and Pro Terms show lead cost before unlock, individual wallet-credit returns after review, and finality once purchased credits are delivered; no expiry rule was found in the reviewed Help/Pro Terms, so do not infer that credits expire or never expire.
- Keep FLEXS's existing model and #69 disclosure. Matt/O6 must confirm the actual expiry/refund rule and FR/EN wording before commercial copy changes. Do not copy Bark's price, three-month expiry, auto top-up or guarantee. Full comparison: `docs/COMPETITOR_BARK_REVIEW.md`.

### Remaining owner gates / next action
- O10: Matt confirms strict Free-only and the FLEXS isolation boundary from shared ALKAO; approves an existing private no-cost runner/storage and complete authenticated, actually restored <=48h recovery. Only then privately configure the authorized PAT, verify DB-secret presence without reading values, and approve one exact release SHA/trigger/rollback owner.
- O13: resolve Coolify vs FTPS/MochaHost authority before DNS, hosting or SEO changes.
- O2 first independent customer purchase; O5 Twilio/two-phone; O6 legal FR/EN; O7 devices/stores/iOS; O8 optional keys; O11 flex.ca; O12 VAPID/native push; #63 RLS decision; written cutover approval remain. Keep all PRs draft until their individual gates clear.
- GitHub readiness register #72 updated with the current SHA, exact CI, preflight, public audit, competitor review and owner blockers: https://github.com/takatakca/flexsca/issues/72

No email, purchase, payment, external send, secret access/change, SQL, migration, production backup/export/restore, plan change, merge, dispatch, deployment, DNS change, reset or action on inntime.ca / Délices d'Aden. No 100% LIVE certification.

## Current O10 status — Free-only recovery decision (2026-12-13 HNE)

**NO-GO 100% LIVE.** The owner requirement is Supabase Free only, but live read-only state shows the shared `takatakca` organization is Pro and ALKAO contains other products. No plan change or downgrade is authorized. The production guard accepts only Management API physical/PITR or completed backup evidence <=48 h; it does not accept a manual Free-tier logical dump. A single CLI dump is not complete recovery (Auth/Storage/extensions, data and roles need separate treatment; Storage object bytes are outside the DB dump). See [O10_FREE_ONLY_RECOVERY_DECISION.md](O10_FREE_ONLY_RECOVERY_DECISION.md).

Read-only baseline: ALKAO ACTIVE_HEALTHY, PG 17.11.0.003, 75/77 migrations, 11/11 functions ACTIVE, stripe-webhook v9, push-delivery absent; last backend run #48813625919 HTTP 403 before SQL. PR #70 24/24 and PR #71 synthetic 5/5 + Marketplace 24/24; both remain drafts, not production proof. Latest scheduled public smoke check #49198826349 SUCCESS. No merge, production backup, SQL, migration, deployment, secret access or paid service.

---

## FLEXS — FINAL AFTER CHECKPOINT — 2026-12-13 21:20 HNE — ChatGPT

**Conclusion: NO-GO 100% LIVE.** Reprise and implementation completed to the safe, non-production boundary. No reset.

### Code work completed (draft PRs only)
- PR #69: adds the existing credit-use/no-guaranteed-job disclosure beside the final lead-unlock action and an FR translation regression assertion. CI #49196302116, exact head `dd6d8712211a41413f0bef558c6ced345c80f0ba`: SUCCESS 24/24 (typecheck, lint, unit/readiness tests, build, browser, CSP, Deno). OPEN/DRAFT/UNMERGED; compare to current main: +3/-5 commits; GitHub currently reports mergeable=true. No pricing, wallet, Stripe or backend change.
- PR #70: readiness guard now checks the exact ordered 11 deployed FLEXS functions, rejects malformed/missing/duplicate/unexpected rows, requires ACTIVE and literal `verify_jwt=false`, and tests exact order/uniqueness against the real deploy loop. O12-only `push-delivery` is explicitly excluded. CI #49196835921, exact head `37038e84d59fff231d38d5787a9b36f14a945e44`: SUCCESS 24/24, including browser-built and Deno checks. OPEN/DRAFT/UNMERGED; compare to current main: +2/-3; GitHub currently reports mergeable=true. No deploy or production effect.
- PR #63: OPEN/DRAFT/UNMERGED, +5/-178 vs current main; proposed RLS/`rls_auto_enable()` decision remains owner-only.
- PR #67: OPEN/DRAFT/UNMERGED, +24/-19 vs current main; O12 Web Push. Diff includes backend/deploy workflows, deploy script/readiness guard and `push-delivery`; do not merge/cherry-pick wholesale.
- Main `f514dd55` is 11 commits ahead of application baseline `12f9c405`, with 7 changed files, all documentation only. Main application baseline CI #48864564636 SUCCESS 24/24. Notes-triggered main Marketplace run #49196698544 was cancelled by concurrent runs; this is not an application test failure. No application code was changed on main.

### Live verification — read-only
- ALKAO `ysghtkallwuoodwqgkjm`: ACTIVE_HEALTHY, PostgreSQL 17.11.0.003.
- Live migrations: 75 through `20261201030000`; repository has 77. Missing live migrations: `20261206001000`, `20261206002000`.
- Live Edge Functions: exact 11/11 expected inventory, all ACTIVE and `verify_jwt=false`; no unexpected/missing function; `push-delivery` absent.
- Live `stripe-webhook` v9 still uses old `reverse_credit_purchase` behavior. Main handler calls `reconcileReversal` / RPC `reconcile_credit_reversal`. The two migrations required for the new path are absent from live.
- Latest/only backend deployment run remains #48813625919, job 150083323550: HTTP 403 on the first Supabase Management API request, before SQL. No later backend deployment run found. No authorized ALKAO PAT or <=48 h completed/PITR recovery proof verified.
- Shared-project ALKAO advisors observed 2026-12-14T02:15:39Z: 3 SECURITY DEFINER view ERRORs, 5 anon-callable and 44 authenticated-callable SECURITY DEFINER functions, 40 informational RLS-enabled/no-policy findings, 1 pg_net-in-public warning; performance: 85 unindexed foreign keys, 67 auth-RLS initplan, 84 unused indexes, 17 multiple-permissive-policy warnings. This project is shared with other products; do not attribute all findings to FLEXS or apply blanket fixes without owner review.
- Public check #49059091122: SUCCESS 10/10 at 2026-12-13 02:58 UTC, correct bundle marker and three #65 markers. Last direct HTTP proof in Drive: 2026-12-13 16:36 HNE; homepage, /healthz, /services/plumbing, robots.txt, sitemap.xml and five child sitemaps HTTP 200. /sitemap_index.xml is a soft-404 HTTP 200; plumbing page lacks robots meta/X-Robots. New direct fetch attempts in this session failed at the tool/network layer; do not infer outage or claim a later HTTP result.
- O10 deploy workflow #48813625919 did not reach SQL. No production changes.

### Direct Québec competitor — RénoAssistance
- Consumer journey: free/no-obligation intake, advisor support, up to three quotes, assisted comparison and follow-up after contractor selection.
- Their public 360° screening describes criminal-record, current-insurance, licence, solvency and customer-experience checks, a verification report and ongoing checks (the page says RBQ licence checks can be daily).
- Contractor FAQ: no membership or annual fee; contractor pays only after winning a project, as a percentage; up to three contractors may bid on one project.
- FLEXS remains self-service with credit-based lead unlock. PR #69 adds a clear credit/no-guaranteed-job disclosure at the point of action without changing the business model.
- Further trust opportunity: expose source, scope and checked-at date for each public-register/credential datum. Not implemented: O6 legal review and evidence are required before a "verified" label. Customer photos also remain gated by private storage, malware scanning, quotas, retention, access controls and consent.

### Owner gates / exact next steps
1. O10: owner privately installs an ALKAO-authorized Supabase Management PAT in GitHub Environment `production` → `SUPABASE_ACCESS_TOKEN`, then confirms O10 READY. Guarded workflow must prove a completed/PITR-valid recovery point <=48 h before SQL. No token in chat/logs.
2. Only after O10 READY and separate written release authorization: review/merge the isolated #70 readiness fix, run the guarded backend deploy once, verify 77/77 migrations, webhook version/source parity, 11 functions and post-deploy advisors. No manual SQL or retry.
3. O12: owner VAPID private key + public build key, HTTPS device opt-in/delivery/opt-out/revoke proof; keep separate from O10 and #67.
4. O5 two real phones/Twilio; O6 legal review FR/EN; O7 real devices/stores/iOS; O2 first independent customer purchase evidence (no operator purchase); O11 flex.ca decision; O13 authoritative hosting path decision (Coolify vs FTPS); O8 optional keys; owner decision PR #63; written cutover approval.
5. Public SEO: fix /sitemap_index soft-404 and missing robots meta only after confirming authoritative publish path under O13.

### Safety boundary
No email, external send, purchase/payment, disconnection, account/secret change, migration, production write, workflow dispatch, merge or deployment. No action on inntime.ca. PRs remain drafts. **FLEXS is not 100% LIVE** until the owner gates and post-deploy proof are complete. Signature: ChatGPT text only.

---

# FLEXS — current live status and handoff
**Checkpoint: 2026-12-13, evening HNE. Status: NOT 100% LIVE; owner-gated.** Reprise from the existing project record; no reset.

## Verified in this pass
- Repository: [takatakca/flexsca](https://github.com/takatakca/flexsca), default branch `main`; application verification baseline before note synchronization was `12f9c405128a11e8eec9402093fa878e4265bf35`; all subsequent main changes in this pass are documentation-only; the current HEAD is the final note commit containing this checkpoint, with no application-code changes.
- Main Marketplace checks [#48864564636](https://github.com/takatakca/flexsca/actions/runs/48864564636), job `150264381970`: SUCCESS, 24/24 steps.
- Scheduled public Live check [#49059091122](https://github.com/takatakca/flexsca/actions/runs/49059091122), job `150906167151`: SUCCESS, 10/10 steps; `scripts/live-check.mjs` and all three #65 release markers passed. Run time: 2026-12-13 02:58 UTC.
- Latest direct public evidence in the Drive handoff (2026-12-13 16:36 HNE): `https://flexs.ca/`, `/healthz`, `/services/plumbing`, `robots.txt`, `sitemap.xml` and all five child sitemaps returned HTTP 200. The canonical `sitemap.xml` is correct. `/sitemap_index.xml` is a soft-404 (HTTP 200 with the app's 404 page); the plumbing page had no robots meta/X-Robots header. A fresh direct fetch from this session was unavailable (web fetch internal error; local runtime DNS resolution failed); this is not evidence of a site outage. Do not claim a newer HTTP check than 16:36 HNE.
- PR [#63](https://github.com/takatakca/flexsca/pull/63): OPEN, DRAFT, unmerged; head `1f0d4e85699c49cd766ae244a27e687e579d2e93`, 4 files, +144/-0; exact-head Marketplace run [#48683366103](https://github.com/takatakca/flexsca/actions/runs/48683366103), job `149639725139`: SUCCESS, 24/24. Documentation-only RLS/security analysis; owner decision remains open.
- PR [#67](https://github.com/takatakca/flexsca/pull/67): OPEN, DRAFT, unmerged; head `873f97450434eb4f37504047f6f085f92bae1cc8`, 22 files, +1113/-16; exact-head Marketplace run [#48848065278](https://github.com/takatakca/flexsca/actions/runs/48848065278), job `150205772488`: SUCCESS, 24/24. Web Push code is not deployed; no VAPID key/device delivery proof.
- Shared Supabase project ALKAO (`ysghtkallwuoodwqgkjm`) is `ACTIVE_HEALTHY`, PostgreSQL 17.11. Live migration history: 75, through `20261201030000`; main contains 77 SQL migrations. Missing live versions: `20261206001000` and `20261206002000`. Eleven Edge Functions are ACTIVE; `stripe-webhook` remains v9; `push-delivery` is absent.
- Latest guarded backend deployment [#48813625919](https://github.com/takatakca/flexsca/actions/runs/48813625919), job `150083323550`: FAILURE at the first Supabase Management request, HTTP 403, before SQL. No later backend deployment appears in the latest Actions listing. O10 remains NO-GO; no valid <=48h recovery proof is evidenced here.
- Fresh Supabase security/performance checks are project-wide for the shared ALKAO database, not attributable solely to FLEXS: 3 critical SECURITY DEFINER views; 5 anon-callable and 44 authenticated-callable SECURITY DEFINER functions; 1 `pg_net` extension in `public`; 40 informational RLS-enabled/no-policy findings. Performance advisories: 67 auth-RLS initplan, 17 multiple-permissive-policy, 85 unindexed-FK and 84 unused-index findings. Health check returned no findings. No blanket remediation was applied; PR #63 and owner review remain.
- Competitor review refreshed: HomeStars Canada. Official public sources and product comparison are appended to `docs/COMPETITOR_HOMESTARS_REVIEW.md`.

## Remaining owner gates — do not bypass
1. **O10:** Matt privately configures an ALKAO-authorized Supabase Management PAT in GitHub Environment `production` → `SUPABASE_ACCESS_TOKEN`, then confirms “O10 ready”. The guarded workflow must prove a completed/PITR-valid recovery point <=48 h before any SQL. Do not request, read or paste secrets.
2. **O10 post-deploy:** only after O10 readiness and explicit authorization, run the guarded deployment once; verify both missing migrations, webhook/source parity, advisors and the approved reports/agreements proof. No direct SQL or manual production workaround.
3. **O12/A8:** after O10, owner-managed VAPID private key in ALKAO Edge Function secrets and public build key; real HTTPS opt-in, delivery, opt-out and revocation test. PR #67 stays draft/unmerged until separately approved. Native push is O7.
4. **O5:** Twilio/MIMT credentials and two real phones; third-party phone must be refused.
5. **O6:** owner/legal review of French and English legal pages and professional terms.
6. **O7:** Apple/Google developer accounts, real Android device test, Mac/iOS build and store proof.
7. **O2:** observe/reconcile the first independent customer credit purchase; no operator purchase.
8. **O11:** owner decision on parked `flex.ca` domain.
9. **O13:** governance decision on one authoritative hosting/deployment path (Coolify vs duplicate FTPS); public release mismatch is no longer the active incident. Do not remove credentials/routes or change DNS without owner decision.
10. **O8:** optional AI/TAKATAK/Turnstile keys only if those features are enabled.
11. **PR #63:** owner yes/no on the proposed `rls_auto_enable()` privilege change; no revoke applied.
12. Written production cutover approval remains outstanding.

## Safety and scope
No application code, feature branch or PR was edited; all GitHub writes in this pass were the requested documentation-only note commits on main. No merge, migration, deployment, workflow dispatch, production write, secret read/write, backup/restore, payment/purchase, email/external send, reset, sign-out or account change occurred. This is a read-only audit plus requested documentation synchronization. **FLEXS is not certified 100% LIVE.** Next action is O10 owner readiness, not another deploy attempt.

---

# FLEXS project status

## Final clean A8 update — December 11, 2026 UTC

**A8 code is clean and CI-complete, but not deployed.** Final draft PR #67 (`codex/flexs-web-push-final`) contains exactly 22 Web Push implementation/deployment/test files, no running-note files, and is mergeable against the moving note-only main. Exact-head Marketplace checks #48685624877 completed SUCCESS on head `5b3cf4eb317c4a3e7cd191692c6b623c89da3d4c`. Drafts #64 and #66 are closed unmerged. Production remains unchanged pending O10/O12.

## Finalization update — December 10, 2026, after 23:57 UTC

**Public application release VERIFIED LIVE; project still not 100% complete because backend/device/owner gates remain.** Third attempt of Live site check #48670260746 completed SUCCESS: all public routes, signed-out auth gates, reminder return, security headers, EN/FR first HTML, directory and request wizard passed. Release identity now serves `assets/index-BUJIau9F.js` and all three #65 markers. The earlier O13 serving mismatch is no longer an active outage; O13 now means only the owner governance decision about retaining/removing the duplicate FTPS vs Coolify deployment path. Backend ALKAO remains unchanged: migrations end at `20261201030000`, two Dec-6 migrations are pending, 11 Edge Functions are ACTIVE and `stripe-webhook` is v9. Drafts #64 and #66 were closed without merge and superseded by final clean draft PR #67, which contains exactly the 22 Web Push implementation/deployment/test files and no running-note files. Exact-head Marketplace checks #48685624877 completed SUCCESS on `5b3cf4e`. O10 and O12 remain hard gates; no production DB/function/VAPID/device/payment change.

## Finalization update — December 10, 2026, 23:49 UTC

**Status: NOT 100% LIVE; O13 serving path is now an active reliability incident.** A fresh read-only Supabase audit confirms ALKAO is ACTIVE_HEALTHY on organization `takatakca` Pro; live history ends at `20261201030000`, so only the two Dec-6 credit/reversal migrations plus the draft Web Push migration remain absent. Eleven Edge Functions are ACTIVE and `stripe-webhook` is still v9; reminder/email retry cron jobs are active every five minutes; `credit_purchases=0`, `lead_purchases=2`. Main Marketplace checks #48674518061 succeeded. A read-only rerun of public check #48670260746 then failed 13 checks: mixed public routes rendered with zero headings, two signed-out private routes did not redirect, reminder return failed and first-HTML fetch timed out, while host security headers, directory data and the request wizard still passed. This intermittent result follows the earlier 29/29 generic route pass with an old bundle, strengthening O13: inspect the actual Coolify resource/revision and routing before any further publish attempt. PR #64 remains green/draft/not deployed; O10/O12 remain. PR #63 now contains direct catalog proof for `rls_auto_enable()` at commit `9dc268a`; no revoke applied. No payment, schema, secret, host or completion-email mutation.

## Finalization update — December 10, 2026, 23:17 UTC

**Status: NOT 100% LIVE.** Second FTPS deployment succeeded, but its exact new entry file `https://flexs.ca/assets/index-BUJIau9F.js` returns nginx 404. FTPS reports the file unchanged on its target. Public check #48670260746 (unique query/no-store) still serves old `index-BuKnDbyb.js`; three #65 release markers absent; 29 ordinary URL checks pass. O13 is an owner-only serving-root/Coolify/DNS-routing decision; no DNS/host/db changes or repeat upload performed. A8 PR #64 CI is fully green (#48668994309) but remains draft/not deployed pending O10/O12. O10 deploy #48652718332 remains Supabase HTTP 403 before SQL. No payments; no completion email.

## Finalization update — December 10, 2026, 23:16 UTC

**Status: NOT 100% LIVE.** PR #65 is merged and its build artifact is correct, but two post-FTPS public release checks (#48669949758 and #48670260746) still fetch the old served bundle `index-BuKnDbyb.js`; the latter uses unique per-resource nonce/no-store. 29 general live checks pass, release marker verification fails. O13 now clearly requires owner inspection of the actual Coolify serving resource, source branch and running revision; no DNS, hosting route or database change was made. A8 PR #64 is draft/open but all Marketplace checks #48668994309 passed; no push deployed or real device proof. Backend O10 remains Supabase HTTP 403 before SQL in #48652718332. Owner actions O10/O12/O13/O5/O6/O7/O8/O11/O2/written cutover remain open. No purchases/payments; completion email not sent.

## Finalization update — December 10, 2026, 22:58 UTC

**Status: PARTIAL; website live deployment re-verified, backend/product not certified 100%.** Website workflow [#48666831840](https://github.com/takatakca/flexsca/actions/runs/48666831840) succeeded on app commit 20beb03 after FTPS upload; homepage and `/services/plumbing` returned HTTP 200. PR #65 is merged and its CI passed. PR #64 remains draft, its corrected latest head 94c0f34 has CI #48667232710 queued; VAPID secrets/device test and deployment remain outstanding. Backend deploy #48652718332 still returns HTTP 403 before SQL; no database/function change. O10/O12/O13/O5/O6/O7/O8/O11/O2 and cutover approval remain open. Google Drive connector unavailable. No payment or completion email.

## Finalization verification — December 10, 2026 (America/Toronto)

**Status: PARTIAL; not certified 100% LIVE.** See [FINALIZATION_AUDIT_2026-12-10.md](FINALIZATION_AUDIT_2026-12-10.md) for complete evidence and competitor benchmark.

- Main CI [#48653801013](https://github.com/takatakca/flexsca/actions/runs/48653801013) succeeded on application code at HEAD 7b8558d. Public-site check [#48652726888](https://github.com/takatakca/flexsca/actions/runs/48652726888) succeeded on ce88dca; only note files changed afterward.
- Latest backend deploy [#48652718332](https://github.com/takatakca/flexsca/actions/runs/48652718332) failed at guarded deploy with Supabase HTTP 403. Two December-6 migrations remain absent; stripe-webhook remains v9. No SQL/function deployment completed.
- PR #63 is the only open PR; draft/docs-only and awaiting owner decision on rls_auto_enable(). No open issues found.
- O13 hosting origin, O10 authorized token + backup proof, O5 Twilio, A8/O12 Web Push, O6 legal review, O7 mobile store/device, O11 flex.ca, O8 optional credentials and written cutover approval remain unresolved.
- No production, code, secret, payment, signing, account, domain, external-send or deletion action was performed. Google Drive connector unavailable; no retries.

Last reviewed: 2026-12-10. Repository: [takatakca/flexsca](https://github.com/takatakca/flexsca). Main branch: `main`. The sections below this one are the history, oldest facts last reviewed on the date each carries.

## Website deployment — December 6, 2026

PR #62 (`e28338c`) is merged. The website workflow built and uploaded the frontend via its configured FTPS path; the workflow's immediate live check returned HTTP 200 for the homepage and `/services/plumbing`. The full read-only Live site check was triggered after deployment. The current repository still has a hosting-origin ambiguity: owner notes say Coolify, while the FTPS deployment path is also active. See O13 and [DEPLOYMENT.md](DEPLOYMENT.md); no DNS or host credentials were changed.

## Production audit — December 6, 2026

Read-only inspection of ALKAO confirms 75 migrations applied and two approved migrations pending: `20261206001000` and `20261206002000`. Eleven Edge Functions are ACTIVE; `stripe-webhook` remains v9 and does not contain the new `reconcile_credit_reversal` path. The two cron jobs for reminders and email retries are active every five minutes. Read-only aggregate count: zero credit purchases and zero purchase/reversal postings.

The GitHub backend deployment [47590992117](https://github.com/takatakca/flexsca/actions/runs/47590992117) stopped before SQL with HTTP 403. Although the Supabase connector can read ALKAO, the available tools do not expose the Management API backup listing required by the deployment gate, so a recent completed backup/PITR point could not be verified. No migrations or webhook were deployed.

Twilio inbound call function is ACTIVE v1 but its source returns 503 `Not configured` without the Twilio auth token and from-number. O5 remains owner-blocked.

Supabase Advisors still report three SECURITY DEFINER views as critical. Their definitions and privileges were inspected; they are deliberately restricted projections, read-only to anon/authenticated, and `leads_safe` is not selectable by anon. The findings are documented as an intentional design with residual review, not reported as a clean advisor result. See [production audit](PRODUCTION_AUDIT_2026-12-06.md).

## Competitive review — December 6, 2026

One direct competitor was reviewed: [Bark.com Canada](https://www.bark.com/en/ca/how-it-works/sellers/). Its public pages document live matching leads, a professional mobile app, direct phone/email contact, and customer comparison of profiles, reviews and websites. FLEXS already has quote comparison, verified relationship reviews, Quebec business listings, agreements and completion/report flows. The main verified gap is opt-in device push for new matching leads and important updates; the FLEXS UI and release docs explicitly say device push is not enabled. The evidence-based comparison and implementation scope are in [COMPETITOR_BARK_REVIEW.md](COMPETITOR_BARK_REVIEW.md).

A8 is now tracked for the Web/PWA push implementation; O12 tracks secure VAPID configuration after code and the backend deployment gate. No push service was activated and no notification was sent in this review.

## Release verification — December 5, 2026

[PR #59](https://github.com/takatakca/flexsca/pull/59) merged as `6065367`. The website [deploy](https://github.com/takatakca/flexsca/actions/runs/47590992111) and [live checks](https://github.com/takatakca/flexsca/actions/runs/47591086831) passed. Production serves `send-emails` v10 and `create-checkout-session` v9. Both bundles were read back and matched the merged source. The cron jobs for reminders and email retries run every five minutes. A November 30 reminder was found in the inbox. Native push delivery on a locked device remains unverified.

The backend workflow stopped before SQL with HTTP 403. ALKAO contains 75 of the 77 migrations. The two December 6 UTC migrations and matching webhook await deployment. The read-only check found zero purchase rows. An independent customer may make the first sale at any time. See `docs/TASK_QUEUE.md` for the operator follow-up.

## Snapshot — 2026-11-30

**Live and verified**

- https://flexs.ca is served by Coolify from the repository's Dockerfile and updates a few minutes after each merge to `main`. Security headers, real 404s and the sitemaps (156 pages, 155,634 business pages) are checked by `npm run check:live`, which passes.
- Backend: Supabase project ALKAO (`ysghtkallwuoodwqgkjm`), shared with the ticketing product. Nine Edge Functions deployed.
- Site in French and English; request wizard, quotes side by side, professional and customer areas, owner dashboard, directory.
- Email: custom SMTP (`mail.flexs.ca`, port 465) is set for sign-in emails and for notification emails since 2026-11-30. One notification email was accepted by the mail server the same day. The six FLEXS sign-in templates are set. SPF, DKIM and DMARC exist (DMARC added by the owner on 2026-11-30).
- Stripe: the secret key and the webhook signing secret are entered since 2026-11-30; the webhook refuses unsigned calls.

**Not proven yet**

- That an email reaches the inbox (the owner has to look).
- First customer sale: observe and reconcile a customer-initiated transaction after launch. All operator validation is free of purchases and subscriptions.
- Calls: Twilio keys not entered; the feature stays hidden.
- Android app on a real phone; iOS has never been compiled (needs a Mac). Store accounts do not exist yet.
- French text and legal pages have not been read by a native editor or a lawyer.

**Open work**: see [TASK_QUEUE](TASK_QUEUE.md). Live log: `00-FLEXS-START-HERE.md` and `WORKLOG.md`.

## History: state on 2026-10-16

**Not 100% complete; not verified as deployed to production.** Existing React/TypeScript/Vite marketplace and Supabase backend are preserved. PR #1 delivered the marketplace release and was merged. PR #3 delivered the signed TAKATAK/R2F lead-projection adapter and was merged on 2026-10-14 (merge SHA `33bec04a3ef3e249ba5e0fa6ccb82ee0906993ee`). Intake hardening commit `be61369802b770ca7f89a89d5b7d1374b141d73e` bounds streamed requests to 18,000 bytes, and subsequent commit `2a6747052b8b427cd7a7f1642fd97191088a3ca6` extracts the HMAC verifier and adds real cryptographic tampering, expiry, and identity-binding tests.

New native intake protection at feature commit `f7df3757f25f2df6b2b8c75549bf4ef5bbd88f6c`, plus the explicit deployment-history gate update `2dd00443654c40b0422550afc62c534cac1731b0`: the SQL RPC now rejects identical anonymous requests within ten minutes under the existing per-email advisory lock; the browser offers safe duplicate/quota guidance without revealing prior lead IDs. PGlite regression tests verify duplicate rejection and changed project descriptions; remaining CAPTCHA and genuine phone verification are not implemented. [Marketplace checks #38624276910](https://github.com/takatakca/flexsca/actions/runs/38624276910) succeeded on the anti-duplicate migration and client-feedback release.

The previously completed [Marketplace checks run #38610800042](https://github.com/takatakca/flexsca/actions/runs/38610800042) passed the CI suite for `961340d5`. Newer code CI: [Marketplace checks #38622879746](https://github.com/takatakca/flexsca/actions/runs/38622879746), for `2a674705`; verify its final conclusion before claiming the code fully checked. Do not reuse older successful runs as evidence for later code.

The [backend deployment #38610629598](https://github.com/takatakca/flexsca/actions/runs/38610629598) failed **before schema changes**: GitHub Actions environment `production` does not supply `SUPABASE_ACCESS_TOKEN`; `SUPABASE_DB_PASSWORD` was also empty in logs. The connected Supabase account did not have access to project `vcaphsvudlseemkalawz`. No deployed migration, function version, Stripe transaction, TAKATAK callback, or website release was verified. A public website request from this agent environment did not produce a usable response; hosting, DNS, TLS and deployed build remain **unverified**, not assumed down.

## Delivered implementation areas (code, not live certification)

- Mobile-first public intake, customer workspace and professional opportunity, response and reminder flows.
- Supabase Auth and tenant/role protections; credit unlock, Stripe checkout and webhook code.
- Reviews, private support tickets, admin controls and opaque TAKATAK attribution with leased delivery.
- TAKATAK/R2F signed, consent-gated inbound opportunity projection; category pricing controlled by FLEXS; deduplicated provenance.
- GitHub CI for typecheck, lint, database/unit tests, build, synthetic browser checks, Deno checks and visual evidence.
- Guarded GitHub Actions backend promotion requiring a recent recovery point, known migration history, required secrets and active functions.

Latest UI improvement: `435242bc` and `07dd6258` convert the customer contact step into an accessible form that accepts Enter-key submission, presents associated validation errors, and is exercised in the Playwright smoke suite. [Marketplace checks #38624925575](https://github.com/takatakca/flexsca/actions/runs/38624925575) succeeded on `07dd6258`: 77 Vitest/PGlite tests, TypeScript/lint, Python release gates, build, Playwright keyboard test and Deno checks all passed. No claim of live promotion is made.

## Service-area matching update — 2026-10-15

Code merged to `main`: `f45a96ffb69b82890b08a9cd3aeda3fe1b5a642f` adds private, owner-managed service city/province preferences and an opt-in PostgreSQL search restriction. `a02b603ecb116a9becf4dee23e1b79acaa948878` removes a misleading static map and inactive reason selector, corrects privacy copy, and tests province-specific restrictions. The API uses `auth.uid()` under invoker rights, does not accept a provider ID or matching city from the caller, and keeps already-contacted leads visible. This is normalized city/province matching, **not** geospatial radius/drive-time matching or automated service-category onboarding. Browser persistence test commit `ad7a14e025c3d19c77fd86d4ffd90f46178f10eb` adds a full UI fixture for saving and reloading service area preferences. The final [Marketplace checks #38735165455](https://github.com/takatakca/flexsca/actions/runs/38735165455) **passed** on that SHA: 78 Vitest/PGlite tests, TypeScript, ESLint, Python readiness tests, build, browser smoke/visual evidence and Deno typechecks/runtime tests. Production Supabase project access remains denied and no backend deployment was confirmed.

## Private request documents — 2026-10-16

Pushed additive private Storage and metadata migration `20261016190000_private_request_attachments.sql`. The bucket is private with 8 MB maximum files and a PDF/JPEG/PNG MIME allowlist. `request_attachments` metadata and object policies restrict writes/deletion to the request's verified customer owner and downloads to that owner or professionals whose lead was legitimately unlocked. The UI is integrated into `CustomerRequest` and contacted `LeadDetail`; downloads use authenticated Storage, **not public URLs**. Static types, PGlite role tests, upload/reload browser fixtures and deployment-history gates are included. Latest functional commit: `796445c763f77a0ab56c1f28d2486067bc3b1823` (customer-route Playwright upload/reload test). [Marketplace checks #38944358593](https://github.com/takatakca/flexsca/actions/runs/38944358593) **completed successfully**: 82 Vitest/PGlite tests, TypeScript, ESLint, production build, Python release gates, browser fixtures including the customer private-file flow and Deno checks passed.

**Not live-certified.** The Supabase connection still cannot administer project `vcaphsvudlseemkalawz`, backend workflow failed credential validation before deploying SQL, and frontend hosting remains unverified. An operational malware scan/quarantine workflow, server-authoritative per-request quota, orphan-object cleanup/retention and end-to-end real-account Storage acceptance are outstanding gates before activating private documents in production.

## Backend live in ALKAO, hosting and mobile preparation — 2026-11-13

**Backend is deployed and verified.** On the owner's instruction FLEXS now runs in the existing Supabase project **ALKAO** (`ysghtkallwuoodwqgkjm`, ca-central-1, organization `takatakca`), shared with the ticketing product (`ticketing_*` tables, billets.promohavana.ca). The old Lovable project `vcaphsvudlseemkalawz` is abandoned: it is outside the owner's accounts.

- All 50 migrations applied in one transaction after a rolled-back dry run; history recorded in `supabase_migrations.schema_migrations`. 41 FLEXS tables, 51 categories, buckets `provider-media` and `request-attachments`. The 48 ticketing tables were not changed.
- Four Edge Functions deployed and ACTIVE (version 1).
- ALKAO's Data API had no exposed schema. With the owner's approval it now exposes `public`. Ticketing tables give anonymous callers "permission denied" and give a signed-in non-member zero rows (checked live).
- `https://flexs.ca/**` and `https://www.flexs.ca/**` added to the Auth redirect allow-list. Site URL left as the ticketing value.
- Live checks with temporary data, all removed afterwards: anonymous category read; anonymous cannot read leads, profiles, wallets, messages, admin tables; request submission and 10-minute duplicate rejection; sign-up creates profile, 20 welcome credits and 7 statuses; marketplace search hides contact details; unlocking spends credits and reveals the contact; built site loads categories from the live backend in a browser with no errors.

**Fixed while verifying:** sign-up used to give every new account seven fake UK demo leads (fake names, emails, phone numbers). Migration `20261113080000_remove_signup_sample_leads.sql` removes that and stops anonymous callers running internal helper functions. The About page (invented London head office, international hubs, staff perks), the Affiliate page (promised "$100/£80" payouts for a programme that does not exist) and invented testimonials with a "4.89/560" rating on service pages were replaced or removed.

**Still not done:** website is not hosted (flexs.ca answers 403 from an Apache server; Coolify deployment is an owner action, see DEPLOYMENT). Stripe secrets are not set, so buying credits fails. TAKATAK integration secrets are not set. Auth email uses Supabase's built-in sender, limited to 2 emails per hour and sharing ALKAO's templates and site URL: a custom SMTP sender is required before launch. No administrator exists in `platform_admins`. No store build exists.

**Shared-project consequences to know:** FLEXS and the ticketing product share one login table; any new ticketing staff account also gets a FLEXS profile and wallet. Supabase advisor reports three FLEXS views as security-definer (intended privacy-filtered projections, covered by tests) and leaked-password protection off.

Also on branch `claude/hosting-and-mobile-apps`: Coolify `Dockerfile` and nginx config, web-app manifest and icons, Capacitor 8 Android and iOS projects. See [MOBILE_APPS](MOBILE_APPS.md) and [DEPLOYMENT](DEPLOYMENT.md).

## Mobile build, account deletion, AI drafting, TAKATAK-V1 check — 2026-11-13 (second session part)

Signed: Claude (Claude Code cloud). Live-state source of truth: `00-FLEXS-START-HERE.md` on `main`.

- **Android app compiled** for the first time (debug APK and unsigned release bundle, `ca.flexs.app`, target SDK 36). Not yet run on a device. iOS still needs a Mac.
- **Account deletion** is live: migration `20261113090000_account_deletion`, Edge Function `delete-account`, UI in Account settings. Live test with a temporary account passed (401 / 400 / 200, all rows removed, old session rejected). Administrators and logins that belong to the ticketing product are refused.
- **AI drafting** is deployed but **off**: migration `20261113100000_ai_assist_usage`, Edge Function `ai-assist` (Anthropic SDK, model `claude-opus-5-5`, low effort, server-side fallback on a policy decline). It writes a first quote message for a request the professional has unlocked. Drafts only, 20 per day per account, customer name, email, phone and address are never sent to the model, the customer's text is treated as data. The "Draft with AI" button is hidden until the function secret `ANTHROPIC_API_KEY` is set in ALKAO. **No real generation has been run**: there is no key. The guards were tested live (401, 400, 503 `not_enabled`, status `enabled:false`).
- **Why not TAKATAK AI Nexus yet:** `takatak-v1` has no service-to-service AI endpoint for child apps today (`/api/takbot/run` is same-origin and needs a TAKATAK workspace session; `/api/ai/*` serves TAKATAK's own gateway token). When Nexus exposes a versioned adapter, replace the provider call inside `ai-assist` and keep the same FLEXS contract.
- **TAKATAK-V1 link:** FLEXS's attribution sender matches `takatak-v1` `/api/integrations/ads/flexs/events` (path, Bearer `ADS_FLEXS_SERVICE_TOKEN` of 32+ characters, the four event types, `{ok:true}` reply). To go live: set the same `ADS_FLEXS_SERVICE_TOKEN` on both sides, set `FLEXS_WORKER_TOKEN` and `TAKATAK_BASE_URL` in ALKAO, and schedule the worker. `takatak-v1` has no sender yet for FLEXS's opportunity intake.
- **Screen audit by OCR:** 26 screens pass on the live backend. Fixed from it: old name "FLEX'S" (4 files) and a 16 px sideways overflow on Settings.
- Checks on the branch: 92 tests, typecheck, lint, readiness tests, build, 29 browser scenarios, Deno type-check of the new functions.

## Known remaining obligations

Production credentials, migration reconciliation, backups/restore confidence, deployment and real-system verification are **P0**. TAKATAK outbound counterpart and professional lifecycle event delivery are not complete. Shared TAKATAK Auth has no approved cross-project session exchange. Roadmap gaps include abuse/CAPTCHA and phone validation, professional service areas, private attachments, external notifications, account data lifecycle, subscriptions and further UX/accessibility checks. None is falsely marked complete.

See [TASK_QUEUE](TASK_QUEUE.md), [DEPLOYMENT](DEPLOYMENT.md), [DECISIONS](DECISIONS.md), [AGENT_HANDOFF](AGENT_HANDOFF.md), [FLEXS_RELEASE](FLEXS_RELEASE.md) and [FLEXS_PRODUCT_ROADMAP](FLEXS_PRODUCT_ROADMAP.md).
