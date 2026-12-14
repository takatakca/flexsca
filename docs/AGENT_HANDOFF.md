## CONTINUE FLEXS — AFTER — 2026-12-14 09:12 HNE — ChatGPT successor

**NO-GO for 100% LIVE.** The public frontend smoke and exact-main CI pass, but the live backend is not in source/schema parity and owner gates remain closed. Full evidence: [docs/O10_LIVE_PARITY_AUDIT_2026-12-14.md](docs/O10_LIVE_PARITY_AUDIT_2026-12-14.md).

- Main HEAD at this note: b1ba189298a9500c6809c30c51cc88046bfc0d9b; exact Marketplace run [#49304805323](https://github.com/takatakca/flexsca/actions/runs/49304805323) COMPLETED/SUCCESS. This is CI, not deployment.
- Public Live site check [#49198826349](https://github.com/takatakca/flexsca/actions/runs/49198826349), attempt 3 / job 151668347157, SUCCESS: 20 public routes, auth gating, CSP/security headers, EN/FR canonical/title, 20 Laval plumbing businesses, wizard opening and three release markers. No exact hosting-origin/image digest or real transaction is certified. Local direct curl DNS failed; no outage is inferred.
- ALKAO is ACTIVE_HEALTHY / PG17.11.0.003 but only 75/77 migrations are applied; the exact missing pair is 20261206001000 and 20261206002000. 11 functions ACTIVE, push-delivery absent, stripe-webhook v9. Deployed bundle uses reverse_credit_purchase; main handler requires reconcile_credit_reversal, which is absent in production. Backend attempt #48813625919 failed HTTP 403 before SQL; not retried.
- O10: strict Free-only conflicts with the existing Pro/shared organization; complete authenticated zero-cost <=48h PG17.11 restore proof and owner release approval are absent. O13: owner must choose Coolify vs FTPS/MochaHost, origin and rollback authority. PR #67/#73 remain draft/non-mergeable; #73 has no exact-head CI.
- No app code, secrets, SQL, migrations, merge, deployment, workflow dispatch, purchase, email, external send, reset or logout. No action on BesoinAvocat or Revenu Québec.
- Next: owner approves Free-only FLEXS isolation + existing private zero-cost runner/storage + complete authenticated restore-tested <=48h PG17.11 path; then private authorized PAT and one exact release SHA/trigger/stop/rollback approval; resolve O13. Other gates O2/O5/O6/O7/O8/O11/O12/#63/cutover remain.

## CONTINUE FLEXS — AFTER — 2026-12-14 00:47 HNE — ChatGPT successor

**NO-GO 100% LIVE.** Fresh bounded verification; no application/production change and no duplicate PR.

- Main checkpoint `8501a2277ac0402c61c6b603da6ff29097423b4a` Marketplace #49218546713 SUCCESS 24/24. Documentation-only claim commit `86e578d52b2ddf133498ce594874c69bb61c1fe0` Marketplace #49221167946 SUCCESS 24/24.
- Last public live check remains #49198826349 SUCCESS 10/10 with `index-BUJIau9F.js` and all three release markers. Direct fresh GET via the current web reader is unavailable; no fresh HTTP status or outage is claimed.
- PR #63/#67/#69/#70/#71 remain OPEN/DRAFT/UNMERGED. #70 exact CI #49212805488 SUCCESS 24/24. #71 exact Marketplace #49218861408 SUCCESS 24/24 and synthetic #49218861460 SUCCESS on PostgreSQL 16.16 only; not ALKAO/PG17.11 recovery.
- Backend #48813625919 still fails HTTP 403 before SQL; no retry. Latest documented ALKAO state: shared Pro org, ACTIVE_HEALTHY PG17.11.0.003, 75/77 migrations (missing 20261206001000 and 20261206002000), 11/11 ACTIVE, webhook v9, push-delivery absent.
- O10 remains blocked by the Free-only isolation + complete authenticated <=48h PG17.11-compatible actual restore requirement, authorized PAT and separate exact-release/rollback approval. O13 remains blocked by owner selection of Coolify vs FTPS/MochaHost, origin and rollback authority.
- Other owner gates: O2/O5/O6/O7/O8/O11/O12/#63/cutover. Competitor research is already retained; do not repeat or alter credit economics.
- Next step is owner O10/O13 evidence, not another synthetic test, merge or deployment. No email, purchase, reset, secret, SQL, migration, export/restore, dispatch, deploy, DNS/hosting change or external send.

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

## Successor handoff — O10 Free-only recovery blocker (2026-12-13 HNE)

Read [O10_FREE_ONLY_RECOVERY_DECISION.md](O10_FREE_ONLY_RECOVERY_DECISION.md) before any further O10 work. The prior “configure PAT then run” step is incomplete under the user's strict Free-only requirement: the live `takatakca` organization is pre-existing Pro and ALKAO is shared; the current guard only accepts Management API physical/PITR or completed backup evidence <=48 h, not a manual Free-tier logical dump. No plan change, downgrade, transfer, paid PITR, real backup, production restore or gate bypass is authorized.

Matt must first decide the Free-only FLEXS isolation boundary and approve an existing private no-cost runner/storage plus a complete authenticated, restore-tested recovery method. Only after that may the authorized PAT be configured privately and one release SHA/trigger/rollback owner be approved. Never ask for or paste secret values in chat. Current baseline: 75/77 migrations, 11 functions ACTIVE, webhook v9; last backend attempt #48813625919 HTTP 403 before SQL. #70 and #71 remain draft; synthetic #71 is PostgreSQL 16.16 only.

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

# CURRENT HANDOFF — FLEXS — 2026-12-13 evening HNE
**Project is NOT 100% LIVE.** Continue from the existing main/Drive checkpoint; do not reset or redo completed work.

Application verification baseline before documentation-only synchronization was `12f9c405128a11e8eec9402093fa878e4265bf35`; all subsequent main changes in this pass are documentation-only; the current HEAD is the final note commit containing this checkpoint, with no application-code changes. Main Marketplace CI #48864564636 is 24/24. Scheduled live check #49059091122 is 10/10 and validates the #65 public bundle markers. Latest direct public verification recorded in Drive is 16:36 HNE: homepage, /healthz, plumbing, robots and sitemap children HTTP 200; /sitemap_index.xml is a soft-404. Current ChatGPT runtime could not make a newer direct fetch, so 16:36 is the last direct evidence.

Open PRs are only #63 (draft RLS/security documentation, exact-head CI green) and #67 (draft Web Push, exact-head CI green). Neither is merged or deployed. ALKAO is shared with ticketing: 75/77 migrations, two Dec-6 migrations missing, 11 functions ACTIVE, webhook v9, push-delivery absent. Latest backend run #48813625919 failed HTTP 403 before SQL; O10 NO-GO. Fresh Supabase security/performance advisories are shared-project-wide; no blanket fix.

**Next exact step:** Matt privately configures an ALKAO-authorized Management API PAT in GitHub production `SUPABASE_ACCESS_TOKEN` and says “O10 ready”. The guarded workflow must prove a completed/PITR-valid recovery point <=48 h before SQL. Do not request/read the secret or retry deployment before owner readiness. After O10, separately approve post-deploy proof and O12 VAPID/device delivery/opt-out/revocation. Remaining owner gates: O5 two phones, O6 legal review, O7 app stores/devices/iOS, O2 first independent customer sale observation, O11 flex.ca domain decision, O13 Coolify-vs-FTPS authority decision, O8 optional keys, PR #63 RLS decision and written cutover approval.

No application-code, feature-branch or PR edit occurred; all GitHub writes in this pass were the requested documentation-only note commits on main. No merge, migration, deploy, workflow dispatch, production write, secret access, backup/restore, payment, email, external send, reset, sign-out or account change occurred in this pass. No completion claim.

---

## 2026-12-10 23:17 UTC — Direct public asset 404 after second FTPS upload

- The second deployment job log [#48669479079](https://github.com/takatakca/flexsca/actions/runs/48669479079/job/149591379329) built the correct asset `dist/assets/index-BUJIau9F.js`, uploaded 216 files / 6,387,703 bytes and stated `File content is the same, doing nothing: assets/index-BUJIau9F.js` at 23:11:22Z. The resulting public URL `https://flexs.ca/assets/index-BUJIau9F.js` was directly checked at 23:14 HNE and returned **404 Not Found with an nginx footer** (recorded in the latest master note and DEPLOYMENT.md).
- The subsequent no-cache/nonce public check [#48670260746](https://github.com/takatakca/flexsca/actions/runs/48670260746) also failed the release marker test: public entry remains `assets/index-BuKnDbyb.js`; old chunks `Index-BpCQ2dgY.js`, `ServiceFlowModal-B4UdJA5B.js`, `LeadDetail-Du-Acpfz.js` miss the three PR #65 markers. All 29 generic live checks pass, so this is a document-root/origin/revision mismatch, not general site reachability.
- **O13 owner action:** compare the FTPS remote directory (where the action says the new hashed file is unchanged) with the actual public document root and the active Coolify resource/image serving `flexs.ca`; inspect DNS/reverse-proxy routing, source branch and running revision. Correct deployment path only after confirming the serving origin. Do not upload again, alter DNS/routes, change database settings, or remove either publish path in this agent pass. No direct Coolify admin control/session is available here.

2026-12-10 23:16 UTC | ChatGPT | FLEXS | NOT 100% LIVE — serving-origin mismatch + Supabase O10 | Verified current main `ae497f6e425d6981d0bbf3c98cc2e5566e32c51e`. **Public #65 release mismatch is now reproduced after TWO successful FTPS deployments:** website run [#48666831840](https://github.com/takatakca/flexsca/actions/runs/48666831840) succeeded on app SHA `20beb03c9b4dbb1a460209175679d0765f5da44d`; later website run [#48669479079](https://github.com/takatakca/flexsca/actions/runs/48669479079) succeeded on main `0d0bc3c898b1301e0fcc3029f5ca84dd56976a48` (workflow/docs-only change). Second uploaded artifact #16466527588 SHA-256 `8f4f35056c33f2ef910a3f6b99d91867bea7ed8994a513b6ef01f405510a5625`; offline inspection shows the intended entry `index-BUJIau9F.js` and chunks `Index-D4DLpiar.js`, `ServiceFlowModal-BQRkQ_KI.js`, `LeadDetail-rSqDuIY4.js`, with all three #65 markers present. However, post-upload Live site check [#48669949758](https://github.com/takatakca/flexsca/actions/runs/48669949758) still reported all 29 general checks pass but the public bundle mismatch; a further check [#48670260746](https://github.com/takatakca/flexsca/actions/runs/48670260746), after hardening `docs/verify_public_release.py` with a unique per-resource query nonce plus `no-store`/`Pragma: no-cache`, again passed the 29 general checks and failed release identity with the SAME public entry `assets/index-BuKnDbyb.js` and missing chunks `Index-BpCQ2dgY.js`, `ServiceFlowModal-B4UdJA5B.js`, `LeadDetail-Du-Acpfz.js`. This proves HTTP reachability/FTPS upload are not proof that the current app is served. **O13 owner action:** inspect the actual Coolify resource serving `flexs.ca`, confirm its source repo/branch, running revision and latest successful build; compare with main/app commit #65 `20beb03` and redeploy the correct app there only after owner confirmation. Keep DNS, host routes, current database settings and both deployment paths unchanged. No connected Coolify control in this session; dashboard access was previously unavailable. Do not keep repeating FTPS uploads until the serving origin is identified.

**Web Push A8:** draft PR [#64](https://github.com/takatakca/flexsca/pull/64) remains OPEN + DRAFT, branch `codex/flexs-web-push`, head `a35deb3df119939e189329bd2d45c16efe381a8c`, mergeable. Latest full Marketplace CI [#48668994309](https://github.com/takatakca/flexsca/actions/runs/48668994309) completed SUCCESS across typecheck, lint, unit/database/readiness tests, browser, CSP, browser-built, visual audit and Deno check/test. It is **not deployed**: no migration/function install, no VAPID secrets/public key configured, no device enrolled, no push sent. O12 remains owner-only: VAPID secret/public build key and real HTTPS device opt-in, delivery, opt-out and revocation proof; native push remains O7.

**Backend O10:** guarded Deploy [#48652718332](https://github.com/takatakca/flexsca/actions/runs/48652718332) failed in `scripts/deploy-backend.sh` at the first Supabase Management request with HTTP 403: Supabase accepts the token but refuses the ALKAO project or required permission. The failure is before `db push`/SQL; no production migration/function was changed. Owner must create a Management API personal access token `sbp_…` on an account with ALKAO/`takatakca` organization access and set it privately in GitHub `Settings → Environments → production → SUPABASE_ACCESS_TOKEN`, then confirm backup/PITR ≤48 h and say “O10 ready”. Never paste credentials in chat; do not retry the guarded deployment until then.

Current `main` Marketplace checks [#48670260529](https://github.com/takatakca/flexsca/actions/runs/48670260529) were still running after typecheck/lint/unit/readiness/build, with browser checks underway at the last read. Open PRs remain #63 (separate RLS owner decision) and #64 (A8). PR #65 is merged but its public serving release is NOT verified. Other owner gates remain O5 Twilio/two-phone proof, O6 legal review, O7 stores/devices/iOS and native push, O8 optional keys, O11 flex.ca ownership decision, O2 independent first customer credit sale observation and written cutover approval. Drive connector unavailable; GitHub remains canonical. No purchases/payments/subscriptions, no customer submissions, no DNS/host/database setting changes, no completion email sent.

## 2026-12-10 — A8 Web/PWA Push implementation drafted (PR #64)

- **Scope:** A8 only. No overlap with PR #63 or other project chats. The existing in-app inbox, reminder cron and email outbox remain unchanged as fallbacks.
- **Branch / PR:** `codex/flexs-web-push`, draft [PR #64](https://github.com/takatakca/flexsca/pull/64). Current head `94c0f349fa3b5980bc78028e46570c46219f8aec`; branch contains the implementation, generated types, deployment wiring, privacy updates and tests. PR base was `8498dda1c37dbefa0ec63b5c35ce6213e7c8245e`; main is documentation-only relative to that base.
- **CI:** Marketplace checks run [#48662739344](https://github.com/takatakca/flexsca/actions/runs/48662739344) is in progress on the latest branch SHA. At last check `npm ci` was running; no typecheck, lint, unit/database, browser, CSP or Deno result is claimed yet.
- **Implementation:** consent switches (all false by default) for matching leads/messages/reminders; account-owned per-device subscriptions; private idempotent outbox and service-role worker; event preference recheck before send; generic EN/FR notifications and fixed internal navigation; transient retry and expired endpoint cleanup. Event matching and titles were checked against existing FLEXS migrations. Provider-facing payload uses only event kind, allowlisted path and opaque random outbox UUID; no lead ID, customer details, quote or message text.
- **Safety boundary:** changes are only on the draft branch. No migration/function deployed, no VAPID secret/public key configured, no device enrolled, no push sent, no DNS/hosting/origin change, and no production data touched. PR must not be merged or deployed until owner gates are cleared.
- **External blockers:** O10 remains blocked by Supabase HTTP 403 in deploy run #48652718332 before SQL. O12 needs owner-managed VAPID keys and a real opted-in HTTPS device test. O13 hosting origin decision remains open; O5 Twilio, O6 legal review, O7 mobile/store review, O8 optional provider keys, O11 flex.ca domain decision, O2 independent customer-sale observation, written cutover decision remain open. Native push remains O7.
- **Continuity:** Google Drive connector unavailable in this session; GitHub is the canonical handoff. No purchase/payment/subscription made. Completion email not sent because FLEXS is not 100% live-verified.

# FLEXS agent handoff

## 2026-12-10 finalization handoff — current verified state

Signed: ChatGPT (Matt's order). Full audit: [FINALIZATION_AUDIT_2026-12-10.md](FINALIZATION_AUDIT_2026-12-10.md).

- Exact repository takatakca/flexsca. At audit start, main HEAD was 7b8558d. Main CI #48653801013 succeeded; Live site check #48652726888 succeeded on ce88dca; compare confirms only running-note files changed after the check.
- Sole open PR is #63, draft/docs-only; its proposed rls_auto_enable() revoke remains an owner decision. No open issues.
- Backend Deploy #48652718332 failed HTTP 403 at deploy. Documented live ALKAO state remains 75 migrations (two Dec-6 pending), 11 active functions and stripe-webhook v9. O10 token and ≤48-hour backup/PITR proof are required before one guarded rerun. No live migration or function changed.
- Website check passes but hosting origin remains unresolved (Coolify vs FTPS; O13). O5 Twilio/SMS/calls are not configured; A8/O12 full Web Push/device proof remains outstanding. Android has not been phone-tested or published; iOS is not compiled. O6/O7/O8/O11 and written cutover approval remain owner items.
- Competitor reviews include 2026-12-10 public checks of Bark, HomeStars and RénoAssistance. Current code contains map/list, free-lead/spotlight filters, /services index and Pricing; phone label remains correctly “Phone provided”.
- No code, production, secret, purchase, signing, account, DNS, host, deletion or external-send action. Drive connector unavailable; logs remain in GitHub.

## 2026-12-06 finalization handoff — prior verified state

## 2026-12-06 finalization handoff — current verified state

Signed: Taktak. Read `00-FLEXS-START-HERE.md`, `WORKLOG.md`, `TASK_QUEUE.md`, `PROJECT_STATUS.md`, `PRODUCTION_AUDIT_2026-12-06.md`, and `COMPETITOR_BARK_REVIEW.md` before further work.

- PR #62 merged as `e28338c`: optional generic browser alerts for professionals while FLEXS remains open in a background tab. Explicit permission, per-account preference, generic payload, French/English and revocation. This is not Web Push/native push.
- Frontend deploy run [47689690503](https://github.com/takatakca/flexsca/actions/runs/47689690503) succeeded; full live check [47689871244](https://github.com/takatakca/flexsca/actions/runs/47689871244) succeeded.
- Bark.com Canada review: `docs/COMPETITOR_BARK_REVIEW.md`; full Web/PWA/native push remains A8/O12; Bark Enquiries is a second-wave opportunity.
- ALKAO is healthy, 75 migrations applied; migrations `20261206001000` and `20261206002000` remain pending; Stripe webhook v9 still uses old reversal logic. Do not deploy without the recent backup/PITR gate and an authorized O10 token.
- Twilio inbound function v1 is active but returns 503 until O5 secrets are configured. No SMS/call sent; zero purchases; first sale must be an independent customer.
- Three SECURITY DEFINER views flagged by Supabase Advisors were inspected as intentionally limited public projections; the advisor findings remain present and are not claimed as cleared.
- O13: hosting source-of-truth is ambiguous. Owner notes say Coolify; GitHub Actions has an active FTPS/Apache upload path. Do not remove either path or change DNS until Matt confirms.
- Remaining owner items: O10, O5, O2, O6, O7, O11, O12, O13. The project is not 100% certified while these remain open.

No purchases, subscriptions, Stripe key changes, emails, SMS or calls were made in this handoff.

— Taktak


Updated: 2026-10-16. Resume from [`AGENTS.md`](../AGENTS.md), [`TASK_QUEUE.md`](TASK_QUEUE.md), and this file before changing code.

## 2026-11-13 handoff (part 2) — Android build, account deletion, AI drafting, screen audit

Signed: Claude (Claude Code cloud). **Read `00-FLEXS-START-HERE.md` on `main` first; it has the dated log of every live change.**

Done on branch `claude/hosting-and-mobile-apps` (PR #6) and live in ALKAO: migrations `20261113090000` and `20261113100000`; Edge Functions `delete-account` and `ai-assist` (both ACTIVE v1). New files: `src/components/DeleteAccount.tsx`, `supabase/functions/_shared/ai-assist.ts`, `scripts/ocr-screen-audit.mjs`, `src/test/aiAssist.test.ts`. Changed: `QuoteComposer.tsx` (Draft with AI), `AccountSettings.tsx`, `HelpCenter.tsx`, name "FLEX'S" → "FLEXS", Settings overflow fix, CI and deploy scripts list six functions.

Android SDK is not in the repository. To rebuild in a cloud session: allow `dl.google.com`, `maven.google.com`, `plugins.gradle.org` (the `flexsca` cloud environment already does), install cmdline-tools, `platforms;android-36`, `build-tools;36.0.0`, then `./gradlew --max-workers=1 assembleDebug bundleRelease` (Maven Central rate-limits parallel downloads).

Next exact actions: owner merges PR #6, deploys on Coolify, sets Stripe / SMTP / `ANTHROPIC_API_KEY` / TAKATAK tokens. Agent: test the debug APK on a phone when one is available; iOS build on a Mac; verify one real AI draft once the key exists.

## 2026-11-13 handoff — Coolify hosting and mobile wrapper

**Branch:** `claude/hosting-and-mobile-apps` from `main` `e671c547`. Local checks before changes: typecheck, lint, 82 tests, build and 29 browser scenarios all passed.

**Done:** `Dockerfile`, `deploy/nginx.conf`, `.dockerignore` for Coolify; `public/manifest.webmanifest` and `public/icons/`; Capacitor 8 (`capacitor.config.ts`, `android/`, `ios/`, `assets/`, `scripts/generate-app-icons.mjs`); `src/lib/platform.ts`, `src/components/NativeAppBridge.tsx`, canonical-origin fixes in auth, checkout and profile-link code; `src/test/platform.test.ts`; `docs/MOBILE_APPS.md`.

**Backend (same session):** owner chose Supabase project ALKAO (`ysghtkallwuoodwqgkjm`). Applied all migrations through the Supabase management API (`POST /v1/projects/{ref}/database/query`, one transaction, dry run first), recorded history, deployed four functions through `/functions/deploy`, enabled Data API schema `public` with owner approval, added flexs.ca redirect URLs. `.env`, `supabase/config.toml` and scripts now reference ALKAO. Added migration `20261113080000_remove_signup_sample_leads.sql` (applied live) and a sign-up regression test (86 tests). Replaced false About/Affiliate content and invented testimonials.

**How access works:** cloud environment `flexsca` allows `api.supabase.com` with a saved access token injected by the session proxy, plus the ALKAO project host. No token is in the repository. `scripts/deploy-backend.sh` still expects the Supabase CLI and GitHub secrets and was not used.

**Never do:** alter or drop `ticketing_*` tables, the `alkao_private` / `alkao_meta` schemas, or the Auth site URL in ALKAO; they belong to the ticketing product.

**Exact next action:** owner deploys the website on Coolify and points DNS (DEPLOYMENT.md), sets Stripe secrets and SMTP (TASK_QUEUE first rows). Then run a test-mode purchase, a real sign-up with email confirmation, and bootstrap the administrator. Then in-app account deletion before store submission (MOBILE_APPS.md).

## 2026-10-16 handoff — private request attachments

**Repo/branch:** `takatakca/flexsca`, `main`. Starting HEAD `48b3a2d9e0d6725a6ac16291795ccf8675a05e33`; no open PRs and no unclaimed recent agent commits at start.

**Last feature code and task:** New private customer documents via Supabase Storage and RLS. Commits `06a1650937fd15c29e5ff1d19175b7362ab2dfc3` (schema/RLS), `963650a6bfd9225ec8282fde6e4acc6a7e8a37b3` (UI, corrected path regex), `d31c88fd`, `1fe306e7` (test fixes), `599e5484504f8108a15ed3069df1962051fbe522` (portable canonical UUID path checks) and `e77558f3274b62bca0641f1774131c0876200db6` (first browser upload fixture) and `796445c763f77a0ab56c1f28d2486067bc3b1823` (move upload scenario to the correct customer-request route). Latest functional SHA **`796445c7`**; the documentation SHA following it is the final `main` HEAD.

**Files changed:** `supabase/migrations/20261016190000_private_request_attachments.sql`, `src/integrations/supabase/types.ts`, `src/test/marketplace-database.test.ts`, `src/components/customer/RequestAttachments.tsx`, `src/pages/customer/CustomerRequest.tsx`, `src/pages/app/LeadDetail.tsx`, `scripts/backend-readiness.py`, `scripts/test-backend-readiness.py`, `scripts/browser-smoke.mjs`, `WORKLOG.md` and the five mandated operational docs plus roadmap.

**Checks executed / truthful result:** [Marketplace checks #38943662454](https://github.com/takatakca/flexsca/actions/runs/38943662454) passed completely on `599e5484` (schema/RLS, React UI, 82 tests, TS, lint, Python readiness, build, browser, Deno). The initial browser fixture failed on `e77558f3` because the scenario ran on the provider responses page; corrected in `796445c7`. [Marketplace checks #38944358593](https://github.com/takatakca/flexsca/actions/runs/38944358593) **passed**: 82 PGlite/Vitest tests, TypeScript, ESLint, Python release gates, Vite build, Playwright upload/reload scenario, visual evidence, Deno check and Deno Stripe tests. Earlier CI runs on intermediate feature commits failed due PGlite policy grant fixture and regex validation; those were fixed; do not confuse canceled/failed intermediate builds with current code. The GitHub backend deploy [#38943662288](https://github.com/takatakca/flexsca/actions/runs/38943662288) failed at secret validation before any deployment. No local production SQL/Storage changes were executed. Supabase get_project for `vcaphsvudlseemkalawz` was denied; host `flexs.ca` was not reachable from the constrained web tool (unverified, not automatically down).

**Known remaining blockers:** GitHub `production` secrets `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`, authorized Supabase project membership, recent restore point and valid remote migrations, real frontend host. Before enabling private attachments for customers, require genuine Storage policy acceptance with two customer/pro identities, scanning or quarantine of untrusted uploads, server-authoritative per-lead quota, orphan cleanup/retention, and operational audit. Do not expose secrets or stage live payment data.

**Current task / exact next action:** The latest [CI #38944358593](https://github.com/takatakca/flexsca/actions/runs/38944358593) is green. Continue the independent P1 security backlog: server-enforced upload quota, quarantine/malware screening strategy, object/metadata cleanup, deletion retention and RLS staging acceptance; or move to CAPTCHA/phone verification only with authorized service credentials. When authorized Supabase access arrives, reconcile remote schema/backup, apply pending migrations through guarded backend workflow, test Stripe/TAKATAK/Auth in test mode and verify real hosting/version. No external auto-restart orchestrator is configured here.

## 2026-10-15 active handoff — service-area matching

**Repository:** `takatakca/flexsca`, default `main`. No open PRs or additional commits by other agents were observed on 2026-10-15. The last known completed checks before changes were [#38624925575](https://github.com/takatakca/flexsca/actions/runs/38624925575), passing on `07dd6258`. Last observed starting `main` was `5ea9c743f9a6a125c6211b45d1fd18d20500ba8e`.

**Last task implemented:** Private service-area city/province with opt-in per-provider matching in SQL and profile UI. Code commit `f45a96ffb69b82890b08a9cd3aeda3fe1b5a642f`, refinement `a02b603ecb116a9becf4dee23e1b79acaa948878`. The current latest **functional** commit is `ad7a14e025c3d19c77fd86d4ffd90f46178f10eb` (browser persistence test). The final documentation commit comes afterward: check GitHub's `main` ref for its actual SHA.

**Files modified:** `supabase/migrations/20261015093000_provider_service_area_matching.sql`, `src/components/profile/LocationSection.tsx`, `src/hooks/useProviderProfile.ts`, `src/integrations/supabase/types.ts`, `src/test/marketplace-database.test.ts`, `scripts/backend-readiness.py`, `scripts/test-backend-readiness.py`, `scripts/browser-smoke.mjs`, `WORKLOG.md`, plus status, deployment, decisions, queue and this handoff.

**Actual verification executed via GitHub:** Code `f45a96ff` started [Marketplace checks #38734568840](https://github.com/takatakca/flexsca/actions/runs/38734568840); steps through npm build, TypeScript, lint, PGlite/Vitest, Python deployment-gate tests and browser fixtures passed on first observation, with Deno then running. Follow-up UI/province code `a02b603e` refined location privacy; browser fixture commit `ad7a14e025c3d19c77fd86d4ffd90f46178f10eb` proves a provider's service area preferences persist after reload (with intercepted APIs). Final [Marketplace checks #38735165455](https://github.com/takatakca/flexsca/actions/runs/38735165455) **succeeded**, with 78 Vitest/PGlite tests, TypeScript/lint, Python deployment checks, build, browser fixtures and Deno runtime checks. Code is validated; production remains blocked. Supabase get_project for `vcaphsvudlseemkalawz` returned **permission denied**. The backend attempt [#38734568845](https://github.com/takatakca/flexsca/actions/runs/38734568845) failed; no remote SQL/functions changed by that job. Public `https://flexs.ca` could not be opened by the search environment: frontend host/build/TLS remain unverified rather than declared offline.

**Blocking production accesses:** GitHub Actions `production` environment requires `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`; the connected Supabase account needs membership on the actual FLEXS project. Inspect existing server-side Stripe, worker and TAKATAK credentials in Supabase without displaying them. Real frontend hosting has not been identified.

**Current task / exact next action:** CI #38735165455 is green. Continue the next P1 task (server-side CAPTCHA/phone verification once real provider credentials can be securely configured, or private request attachments with verified RLS and storage security). Cross-product lifecycle callbacks require a verified TAKATAK contract. Do not deploy backend without migration history, recent restore point and secret gates. Promote frontend only after real backend success and hosting identification. No orchestrator to restart an ended session is currently established.

## Repository and last completed task

Repository `takatakca/flexsca`; default branch `main`; no open PRs were reported at session start. Existing PR #3 was merged as `33bec04a3ef3e249ba5e0fa6ccb82ee0906993ee`. Latest **feature code pushed**: `2a6747052b8b427cd7a7f1642fd97191088a3ca6` — after `be613698` added bounded 18 KB streaming and seven tests, this commit extracted the TAKATAK HMAC verifier and added eight live crypto tests covering tampering, time and event binding. Latest pre-handoff documentation commit was `38555ac6416c5c2f3d2f60551345b58836661912`. The last observed baseline commit before this session was `961340d5db434288bf7dcaa7e2b190fcfdb81e0d`. **This handoff file's own documentation commit comes afterward; use `git log -1 --format=%H main` or GitHub's main ref for the actual latest commit**, not the code SHA above.

## 2026-10-14 continuation — verified code changes

- Previously pending CI [#38622879746](https://github.com/takatakca/flexsca/actions/runs/38622879746) **succeeded** on `2a674705`.
- New work on `main`: `739a1c435ee3720c8a0e80711f06763436761c6c` claimed anti-duplicate intake; `f7df3757f25f2df6b2b8c75549bf4ef5bbd88f6c` adds additive PostgreSQL migration `20261014194000_guest_lead_deduplication.sql`, SQL/PGlite duplicate tests, customer-side allowlisted error feedback; `2dd00443654c40b0422550afc62c534cac1731b0` adds the migration to the backend history allowlist with Python regression check. Current Marketplace checks: [#38624276910](https://github.com/takatakca/flexsca/actions/runs/38624276910); final conclusion not yet verified when handoff prepared. This handoff docs commit comes after these feature SHAs; check the GitHub `main` ref for its exact latest SHA.
- Files modified this continuation: `supabase/migrations/20261014194000_guest_lead_deduplication.sql`, `src/test/marketplace-database.test.ts`, `src/lib/lead-intake.ts`, `src/pages/customer/JobContact.tsx`, `scripts/backend-readiness.py`, `scripts/test-backend-readiness.py`, and the five operational documents plus `WORKLOG.md`.
- Verified CI steps at time of document preparation: `npm ci`, TypeScript, lint, Vitest/PGlite tests, Python readiness tests, Bash script syntax, and Vite build have passed for `2dd00443`; browser, Deno and final conclusion must be checked. No direct local or production execution was performed. Read-only public `flexs.ca` could not be resolved from the constrained agent runtime; this does not prove that the public site is offline.
- Deployment: [backend attempt #38624276836](https://github.com/takatakca/flexsca/actions/runs/38624276836) failed at credential validation before any SQL/function mutation. The required GitHub `production` environment secrets remain unavailable to this run; do not request secret values in chat.
- **Exact next action:** confirm conclusion for Marketplace checks #38624276910. If failed, inspect the failing step and fix it in GitHub; otherwise resume the next independent P1 item from TASK_QUEUE. After authorized Supabase access is available, reconcile remote migrations, verify recent backup and server secrets, then use guarded backend deployment and staging checks. Do not promote frontend first.

## 2026-10-14 customer-form continuation

- Last completed feature commits: `435242bc4686a38756b3cff0e608591dd29bd250` (real keyboard-submittable contact form, accessible labels/errors, duplicate-submit guard) and `07dd62584a6bd4b7e0eca654dfd2c1d8b808b2c1` (`noValidate` so Zod messages are shown and browser smoke test submits with Enter). These are on `main`.
- Modified this segment: `src/pages/customer/JobContact.tsx`, `scripts/browser-smoke.mjs`, `WORKLOG.md` and operational docs. Current latest code SHA is `07dd62584a6bd4b7e0eca654dfd2c1d8b808b2c1`; **this handoff documentation commit follows it**, so re-read the main ref for the actual latest SHA.
- The anti-duplicate database/client release passed [Marketplace checks #38624276910](https://github.com/takatakca/flexsca/actions/runs/38624276910) in full. Latest keyboard form test [Marketplace checks #38624925575](https://github.com/takatakca/flexsca/actions/runs/38624925575) **completed successfully**: 77 Vitest/PGlite tests, TypeScript, lint, backend-readiness Python tests, production build, Playwright keyboard submission and visual artifact, and Deno checks passed. This is code verification, not deployed production evidence.
- Production [Deploy FLEXS backend #38624276836](https://github.com/takatakca/flexsca/actions/runs/38624276836) still failed before any schema/function changes at missing secret validation. Supabase project authorization/production GitHub secrets and verified frontend host are outstanding; no live deployed SHA was observed.
- **Next exact action:** the latest CI run #38624925575 is green. Continue remaining P1 requirements from TASK_QUEUE (CAPTCHA, phone verification, service area matching and TAKATAK lifecycle events once an agreed contract exists). Preserve FLEXS tenant isolation, migrate backend before live frontend, and record real environment evidence.

## Task in progress

Track [Marketplace checks #38622879746](https://github.com/takatakca/flexsca/actions/runs/38622879746) for the last feature commit; correct any failures. Once tests pass, resume issue #2 lifecycle callbacks only after locating and reviewing the real TAKATAK counterpart contract. Continue other P1 backlog independently of blocked deployment.

## Files changed in this session

- `supabase/functions/_shared/bounded-body.ts`, `supabase/functions/_shared/takatak-signature.ts` (both new); `supabase/functions/takatak-opportunity-intake/index.ts` (edited)
- `src/test/takatakBoundedBody.test.ts`, `src/test/takatakSignature.test.ts` (new); `src/test/takatakOpportunityIntake.test.ts` (edited)
- `WORKLOG.md`, `AGENTS.md`, `README.md`
- `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`, `docs/AGENT_HANDOFF.md`, `docs/DEPLOYMENT.md`, `docs/DECISIONS.md`

## Commands/checks and evidence

Used the connected GitHub API to read repo tree, main ref, recent commits, PRs, issues and workflow runs. The existing commit `961340d5` passed [Marketplace checks #38610800042](https://github.com/takatakca/flexsca/actions/runs/38610800042). New code/tests were pushed in two commits; the streaming-limit CI reached 68 passing unit tests and a passing Deno check before being superseded. The latest HMAC commit's current CI has passed TypeScript, lint, unit tests, backend readiness checks and build; its final conclusion must be checked. Inspect the run for its exact SHA instead of assuming success. Source code and tests were not run locally in this session. Deployment [#38610629598](https://github.com/takatakca/flexsca/actions/runs/38610629598) failed at credential validation before any database change. An attempt to access `https://flexs.ca` from the agent's web tool was inconclusive.

Recommended repeatable commands in an available checkout:

```sh
npm ci --no-audit --no-fund
npm run typecheck
npm run lint
npm test
python3 scripts/test-backend-readiness.py
npm run build
npm run test:browser
deno check --node-modules-dir=none --no-lock supabase/functions/create-checkout-session/index.ts supabase/functions/stripe-webhook/index.ts supabase/functions/takatak-attribution-worker/index.ts supabase/functions/takatak-opportunity-intake/index.ts
```

## Known blockers and real deployment state

- GitHub `production` environment was missing `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD`; **backend not deployed by the observed workflow**.
- Supabase connector did not authorize project `vcaphsvudlseemkalawz`; no remote database/function version could be checked or changed here.
- Deployment host/front-end pipeline for `flexs.ca` not confirmed; no live revision verified.
- Stripe live and staging webhooks, Auth emails, TAKATAK opportunity sender/callback and scheduler require real-world verification.
- Secrets must be configured in secure platform stores, **never in Git, Vite variables or a chat message**.

## Exact next action

Read GitHub `main` ref and the latest `Marketplace checks` run for code commit `2a674705`; fix failures if any. Check FLEXS Supabase management access and production environment binding **without displaying values**. If still blocked, continue task queue P1 items, recording commits and CI runs in this file. Only deploy after read-only schema/secret/recovery-point gates pass. An external orchestrator may restart future sessions if explicitly connected and configured; no persistent autonomous runner is claimed by this file.
