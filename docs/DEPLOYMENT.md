> **Current O10 override (2026-12-13):** This document is historical, not release authorization. Read [POST_DEPLOY_PROOF_RUNBOOK.md](POST_DEPLOY_PROOF_RUNBOOK.md) and [O10_FREE_ONLY_RECOVERY_DECISION.md](O10_FREE_ONLY_RECOVERY_DECISION.md) first. The current owner instruction is Supabase Free only, but live ALKAO is in a pre-existing shared Pro organization. Do not rely on Pro backups/PITR as a Free proof, do not change the shared plan, and do not execute the historical release steps until Matt approves a complete zero-cost recovery path and one release.

---

## Mobile and website deployment verification — 2026-12-14 00:45 HNE

- Main HEAD at the 00:45 HNE snapshot: `86e578d52b2ddf133498ce594874c69bb61c1fe0`; exact-head Marketplace run [#49221167946](https://github.com/takatakca/flexsca/actions/runs/49221167946) completed SUCCESS 24/24. This commit is documentation-only, not a new application release. Main subsequently advanced to `526fa1d028abfe7ae8ac4872bf3058a58f7f92f7` at 00:47 HNE via documentation-only changes to START-HERE, WORKLOG, AGENT_HANDOFF and TASK_QUEUE; this draft was not rebased or merged.
- Last file-changing FTPS deployment: [Deploy FLEXS website #48666831840](https://github.com/takatakca/flexsca/actions/runs/48666831840), 2026-12-10 on SHA `20beb03c9b4dbb1a460209175679d0765f5da44d`, SUCCESS. The FTP log reports 1.33 MB uploaded, 1.33 MB deleted and 3.68 kB replaced; its live-site step returned HTTP 200. The artifact digest and ID are in that run's log.
- Follow-up [Deploy FLEXS website #48669479079](https://github.com/takatakca/flexsca/actions/runs/48669479079) completed SUCCESS but was an idempotent no-op: 0 B uploaded, 0 B deleted, 0 B replaced; its live-site GET returned 200. Do not describe this follow-up as a new file-changing deployment.
- Latest recorded public browser verification: [Live site check #49198826349](https://github.com/takatakca/flexsca/actions/runs/49198826349), 2026-12-14 02:30 UTC, SUCCESS 10/10. Its log confirms `assets/index-BUJIau9F.js` and the three #65 release markers. It does **not** expose the exact served source SHA or prove which origin/image served it.
- GitHub compare from the actual file-changing deployment SHA `20beb03c9b4dbb1a460209175679d0765f5da44d` to the last live-smoke SHA `d6e9c34790ff166194b8ff23c15ed8579f1cdee3` is 96 commits / 15 changed paths: documentation plus the live-check workflow and public-release verification script; no application source path changed. The live smoke remains historical evidence, not a fresh HTTP check at this audit time.
- The latest observer-side direct GET attempts recorded at 00:38 HNE failed DNS resolution (curl exit 6 / HTTP 000); no HTTP response or server status was obtained. This is not evidence of a public outage.
- O13 remains **OWNER BLOCKED**: Coolify vs FTPS/MochaHost authority, actual origin, running revision/image digest, unique deployment trigger and rollback authority are not independently established. Keep DNS, hosting, credentials and both deployment paths unchanged until Matt selects the authoritative path.
- Website deployment workflow excludes Markdown/docs, Supabase, Android and iOS paths; the Android build workflow is manual-only; no iOS workflow exists. No mobile store submission or deployment was performed in this pass.

## Last direct HTTP evidence — 2026-12-13 16:36 HNE (historical, not current status)
The last direct public check recorded in the Google Drive coordination note at 16:36 HNE confirms GET/HEAD HTTP 200 for `/`, `/healthz`, `/services/plumbing`, `/robots.txt`, `/sitemap.xml` and all five child sitemaps. Homepage and plumbing responses carried HSTS, CSP, nosniff, frame-deny, referrer and permissions headers; `/healthz` is intentionally minimal. Canonical sitemap is `/sitemap.xml`; `/sitemap_index.xml` returns the app's 404 page with HTTP 200 (soft-404). The plumbing page had a canonical URL but no robots meta/X-Robots tag. The earlier public release check #49059091122 passed 10 steps; the later #49198826349 result is recorded in the newer section above.
**O13 remains an owner authority gate:** no current serving mismatch is established by the available smoke evidence, but Coolify vs FTPS/MochaHost, the actual origin, running image/revision digest and rollback authority are not proven. Confirm the single authoritative path before any DNS, host-route, credential or deployment-path change. The newer direct fetch attempt failed at the observer DNS layer; do not infer a server outage or claim a fresh HTTP result after 16:36 HNE.


## Direct file check — 2026-12-10 23:17 UTC

At 18:14 HNE on December 10, opening the [entry from the published ZIP](https://flexs.ca/assets/index-BUJIau9F.js) in Chrome returned **404 Not Found** with an nginx footer. At 18:11:22 HNE the [second FTPS log](https://github.com/takatakca/flexsca/actions/runs/48669479079/job/149591379329) reported the same path unchanged on the transfer target. This is a separate failure from the old home page reference. The footer does not identify the host.

On the existing resource, compare the host rule, application revision, image build and served document root. If the image was built independently, it may use different filenames. Use the [current public check](verify_public_release.py) and repeat the French and English keyboard checks below to certify the fix. No DNS change or additional FTPS upload follows from this observation.

## Post-FTPS release identity check — 10 December 2026, 23:16 UTC

- Two GitHub website deployments succeeded: [#48666831840](https://github.com/takatakca/flexsca/actions/runs/48666831840) on app SHA 20beb03 and [#48669479079](https://github.com/takatakca/flexsca/actions/runs/48669479079) on main SHA 0d0bc3c (workflow/docs-only relative to the app). The second artifact [#16466527588](https://github.com/takatakca/flexsca/actions/runs/48669479079) SHA-256 `8f4f35056c33f2ef910a3f6b99d91867bea7ed8994a513b6ef01f405510a5625` was inspected offline and contains the intended entry `index-BUJIau9F.js` and #65 chunks `Index-D4DLpiar.js`, `ServiceFlowModal-BQRkQ_KI.js`, `LeadDetail-rSqDuIY4.js`; all three release markers are present in the archive.
- First public identity check after the second FTPS upload [#48669949758](https://github.com/takatakca/flexsca/actions/runs/48669949758): 29 generic public checks passed, but release identity failed; live site returned old `assets/index-BuKnDbyb.js` and old chunks missing all three markers.
- Updated `docs/verify_public_release.py` in commit `ae497f6e425d6981d0bbf3c98cc2e5566e32c51e` to request a unique per-resource nonce with `no-store`, `Pragma: no-cache` and `Expires: 0`. The follow-up [#48670260746](https://github.com/takatakca/flexsca/actions/runs/48670260746) again passed the 29 generic checks and still fetched old entry `assets/index-BuKnDbyb.js`, with old `Index-BpCQ2dgY.js`, `ServiceFlowModal-B4UdJA5B.js`, `LeadDetail-Du-Acpfz.js`; none contains the expected #65 markers. Thus the old public bundle is not explained by a normal browser cache; the FTPS target is not the origin serving the public request, or a distinct stale origin/reverse-proxy configuration persists.
- **O13 owner action (required):** inspect the active Coolify resource for `flexs.ca`, verify repository, branch, running revision and last successful image/build, and compare it with merged app commit `20beb03c9b4dbb1a460209175679d0765f5da44d`. Confirm which origin DNS routes to and deploy the correct release to that serving resource after explicit owner review. Keep DNS, host routes, database settings and both current deployment paths unchanged until that review. No Coolify access/control was available to this agent. Do not mark #65 publicly released based on HTTP 200 alone.

# FLEXS deployment runbook

## Public release check — 10 December 2026, 18:05 HNE

[PR #65](https://github.com/takatakca/flexsca/pull/65) merged at [20beb03](https://github.com/takatakca/flexsca/commit/20beb03c9b4dbb1a460209175679d0765f5da44d). The [PR build](https://github.com/takatakca/flexsca/actions/runs/48664750150/job/149574738406) passed all 196 tests, both browser suites, the accessibility checks on 13 signed-in fixture screens, the CSP checks and the Deno checks. The signed-in scenarios use fixtures. They do not establish live data delivery.

The [website workflow](https://github.com/takatakca/flexsca/actions/runs/48666831840/job/149582093681) uploaded the site by FTPS and got HTTP 200. The uploaded ZIP and the public browser still differed after that check.

| What was checked | Website ZIP 16465493116 | Public browser after the FTPS check |
| --- | --- | --- |
| Entry | `index-BUJIau9F.js` | `index-BuKnDbyb.js` |
| Home | `Index-D4DLpiar.js` | `Index-BpCQ2dgY.js` |
| Search | Active option and Escape passed in CI | Typing “clean” listed House Cleaning. ArrowDown left the active option unset and Escape left the list open. Reproduced on the root page, a new English page and a 390 px French page at 18:04 HNE. |

`/healthz` returned `ok`, consistent with the Docker nginx configuration. This alone cannot identify the active host. The production browser could open the French cleaning questionnaire at 390 px without submitting a request. The uploaded sitemap files held 186 regular pages and 155,634 listing URLs with no duplicates or private paths found. Individual listing availability was not tested.

The [post-upload health check](https://github.com/takatakca/flexsca/actions/runs/48667648670/job/149584969241) passed all 29 checks. It verifies route reachability, redirects, headers, first HTML in both languages, the directory and the first question. Those checks can succeed on an older build.

### How to verify the serving origin

1. Check the active [Coolify resource](https://coolify.takatak.ca/projects) for `flexs.ca`, its source branch, running revision and most recent successful build. Dashboard requests timed out during this check. Confirm that the running application contains #65. Later documentation-only commits may have a different revision. Keep the current database settings, DNS and host routes unchanged.
2. Run `python3 docs/verify_public_release.py` to check the public JavaScript without signing in or submitting anything. To compare the offline ZIP, run `python3 docs/verify_public_release.py --artifact flexs-website.zip`. Exit 0 means the three feature markers are present. Exit 1 means at least one marker is missing. Exit 2 means the result is inconclusive. The ZIP passed all three checks. A controlled comparison without the keyboard marker returned 1. The public browser check above is independent.
3. On the home page type “clean”, then ArrowDown and Escape. Confirm a visible active result and dismissal with the input preserved. ArrowUp and Enter should open the questionnaire and retain the supplied city. Repeat in French with “ménage” at phone width. Never submit a live test lead. Verify the professional location section and remote-service answer only in an authorized test account.
4. Compare public behavior after any deployment. Hashes can differ between builds. Do not close O13, remove a route, or move the database based on HTTP 200 alone.

## Website redeploy verification — 2026-12-10 22:57 UTC

- Deployment workflow [#48666831840](https://github.com/takatakca/flexsca/actions/runs/48666831840) completed SUCCESS on commit 20beb03 after typecheck, tests, build, sitemap, Apache checks and configured FTPS upload.
- Post-upload public check: `https://flexs.ca/` answered **HTTP 200**, and `/services/plumbing` passed the HTTP 200 assertion. This verifies the configured publish path and current public routes; it does not by itself decide O13 (Coolify vs FTPS authoritative origin).
- PR #65 is merged; current main a810b24 is notes-only relative to deployed app code. Backend deploy #48652718332 is still HTTP 403 before SQL; O10 remains blocked.

## Finalization re-verification — 2026-12-10 (America/Toronto)

- Main CI [#48653801013](https://github.com/takatakca/flexsca/actions/runs/48653801013) passed on app code at HEAD 7b8558d. Live site check [#48652726888](https://github.com/takatakca/flexsca/actions/runs/48652726888) passed on ce88dca; only running notes changed afterward.
- Latest guarded backend deployment [#48652718332](https://github.com/takatakca/flexsca/actions/runs/48652718332) failed with Supabase HTTP 403. No migration or function deployment followed. Do not retry until O10 token is authorized for ALKAO and backup/PITR ≤48 h is confirmed; then follow POST_DEPLOY_PROOF_RUNBOOK.md.
- Live site health does not resolve O13: active FTPS/MochaHost upload and documented Coolify origin still conflict. No host path or DNS was changed. Full status and benchmark: [FINALIZATION_AUDIT_2026-12-10.md](FINALIZATION_AUDIT_2026-12-10.md).

Scope: `takatakca/flexsca`; frontend `https://flexs.ca`; production backend Supabase project ALKAO (`ysghtkallwuoodwqgkjm`, ca-central-1). **Hosting source of truth is unresolved:** `docs/GO_LIVE_CHECKLIST.md` says Coolify, while `.github/workflows/deploy-website.yml` has active FTPS credentials and successfully uploads to the configured Apache/MochaHost target on main pushes. Both paths may be configured; the available evidence does not prove which origin DNS serves. See O13 in `TASK_QUEUE.md`. Do not disable either path or change DNS until the owner confirms the intended origin.

## Verified automation

- `.github/workflows/marketplace-checks.yml`: `main` pushes and PRs; runs npm installation, TypeScript, lint, tests, Python readiness checks, build, browser fixtures, Deno checks and visual audit artifact.
- `.github/workflows/deploy-backend.yml`: `main` pushes touching backend/deployer, plus `workflow_dispatch`. Uses GitHub environment `production`, validates secure secrets, then invokes `scripts/deploy-backend.sh` after full checks.
- `scripts/backend-readiness.py`: read-only migration-history, recent backup/recovery point, secret-name and post-deploy function/privilege checks. Does not write or print secrets.

The latest backend run [#47590992117](https://github.com/takatakca/flexsca/actions/runs/47590992117) exited with HTTP 403 before SQL. The direct Supabase read-only audit on 2026-12-06 confirmed 75 of 77 migrations applied; the two approved credit/reversal migrations remain pending. Never infer backend deployment from a passing marketplace CI job.

## Recovery and backend deployment (authorized operator)

1. Confirm the authorized project is ALKAO (`ysghtkallwuoodwqgkjm`); grant the deployment identity access through normal Supabase organization controls. Inspect the 75-version migration history and a recent completed backup/PITR point before any mutation.
2. Set `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` in GitHub **Settings → Environments → production → Environment secrets**. Configure secure function secrets in Supabase: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ADS_FLEXS_SERVICE_TOKEN`, `FLEXS_WORKER_TOKEN`, `TAKATAK_FLEXS_INTEGRATION_ID`, `TAKATAK_FLEXS_OPPORTUNITY_SECRET`. Inspect existing names first; do not overwrite keys blindly. A publishable frontend anon key is not a management token.
3. Verify recovery is available and remote migrations contain no unknown/missing historical versions. Execute `python3 scripts/backend-readiness.py` with securely injected management credentials.
4. Run/dispatch **Deploy FLEXS backend** on `main`. The current approved pending migrations are `20261206001000_credit_and_notification_receipts.sql` and `20261206002000_reconcile_credit_reversal.sql`; earlier releases through `20261201030000` are already present in ALKAO. `scripts/backend-readiness.py` is the authoritative allowlist. Apply both migrations in order, verify `reconcile_credit_reversal` is executable by `service_role` only, then deploy the matching `stripe-webhook` handler. Never deploy the webhook ahead of the migrations or apply migrations against an unidentified project.
5. Read the entire workflow log. Confirm post-deployment `backend-readiness.py --verify-deployed`, deployed function versions, migration history, RLS boundaries, signed TAKATAK request replay and consent rejection. Configure worker scheduler and Stripe webhook in trusted server environments and verify end-to-end.
6. Identify the **actual** frontend hosting environment, document URL/build/deployment method and configuration. Build the Vite frontend off-host if the platform requires it. Promote only after backend readiness, configure SPA fallback and correct HTTPS origins/Auth redirects, then verify `/`, `/post-job`, `/auth/callback`, `/app/leads` (authorized sessions), and browser error logs.
7. Record deployed commit SHA, action URL, environment, checked endpoints, and rollback owner in `PROJECT_STATUS.md`/`AGENT_HANDOFF.md`.

### Service-area activation checklist

After the new migration is applied, use two independent professional accounts. Confirm an opted-in city/province filter matches only new leads in that service area, leaves purchased/contacted leads visible and does not affect the second professional. Assert anonymous and unrelated accounts cannot access `provider_profiles` preferences, and `provider_profiles_public` does not include the private fields. Do not claim geospatial distance, map accuracy or automatic job assignment: matching is city/province equality only. Confirm the profile save persists server-side before promoting the frontend. Fixture-based browser save-and-reload was validated by CI #38735165455; live Supabase persistence is **not** verified.

### Private documents activation checklist

Do not enable public document uploads on production until the following are verified with real dedicated test accounts: Supabase Storage bucket `request-attachments` is **private**, 8 MB capped and restricted to PDF/JPEG/PNG MIME types; a customer who has claimed a request can upload and remove only that request's objects, unauthorized customers and anonymous users cannot list or upload, an uncontacted professional cannot fetch or enumerate the bucket, and a contacted professional can download but cannot upload/delete. Confirm customer and contacted-pro role tests against deployed Supabase, not just PGlite or intercepted Playwright fixtures. Verify the upload happens via the Storage API; never write only `storage.objects` metadata.

Before activation, agree and implement scanning/quarantine of untrusted PDFs/images, a **server-side** file-count/storage quota (10-file UI cap is not authoritative), an orphan-object reconciliation worker, document retention/deletion policy and operational/audit ownership. The current implementation does not claim those controls. Fixture browser upload/reload, owner/pro entitlement and SQL tests passed CI #38944358593; **this is not deployed Storage verification**. Do not use public file links or durable signed URLs.

## Hosting source-of-truth — 2026-12-06

- [Deploy FLEXS website run 47689690503](https://github.com/takatakca/flexsca/actions/runs/47689690503) on commit `e28338c` built the frontend, uploaded it through the configured FTPS credentials to the host labelled MochaHost/cPanel, and its immediate public check returned HTTP 200 for `https://flexs.ca/` and `/services/plumbing`.
- The [Live site check](https://github.com/takatakca/flexsca/actions/runs/47689871244) was triggered after that deployment and is the full browser check for routes, security headers, 404s, SEO metadata and the request wizard.
- The owner checklist and historical handoff also state that Coolify serves `flexs.ca` from the Dockerfile. The deployment workflow still contains the FTPS upload path. The evidence proves both configuration paths exist; it does not prove which one DNS currently uses or whether FTPS is a mirror.
- **Owner action O13:** confirm the authoritative origin and whether the FTPS path is primary or backup. Do not remove credentials, change DNS, or disable Coolify/FTPS based on inference.

## Production smoke and rollback

Use dedicated test identities and Stripe **test mode** first. Check unauthorized contact reads and cross-tenant access, concurrent credit unlock and webhook replays, quote ownership, customer consent, and idempotent HMAC intake. Do not charge real cards during smoke tests.

On frontend regression, roll back the host's frontend artifact to the last known working revision. Preserve additive database migrations and customer data pending review; do not blindly reverse schemas or delete users. Revoke leaked credentials separately if needed.

## Never claim

A committed change, successful fixture tests, an HTTPS homepage response, or a deployment job that stops before migrations **is not** proof that the entire product is live. Document unverified infrastructure honestly.

## Website hosting on Coolify (added 2026-11-13)

The owner chose Coolify for the flexs.ca website. The repository root now has a `Dockerfile` that builds the site and serves it with nginx (`deploy/nginx.conf`: single-page-app fallback, long cache for `/assets/`, security headers, `/healthz`).

1. In Coolify: **New resource › Public or private Git repository** › `takatakca/flexsca`, branch `main`, build pack **Dockerfile**, port **80**, health check path `/healthz`.
2. Domain: `https://flexs.ca` (add `https://www.flexs.ca` as a redirect). Coolify issues the TLS certificate.
3. DNS: point the `A` record of `flexs.ca` and `www` to the Coolify server's IP address. Today the domain answers `403 Forbidden` from another Apache server.
4. The committed `.env` already points at the live backend (Supabase project ALKAO, `ysghtkallwuoodwqgkjm`). Build variables are needed only to override it: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`. These are public browser values. Never put service-role, Stripe or TAKATAK secrets here.
5. The backend was deployed and verified on 2026-11-13, so the website can be deployed now. Older sections of this file that name project `vcaphsvudlseemkalawz` describe the abandoned Lovable backend.

Verified on 2026-11-13 in a container: nginx stage serves `/`, deep route `/app/leads`, `/manifest.webmanifest`, icons and `/healthz` with status 200 and a missing asset with 404. The npm build stage was not run inside Docker in the agent sandbox (its network proxy blocks npm inside containers); the same `npm ci && npm run build` passes outside Docker. No Coolify deployment has been made by an agent: no Coolify access is connected.

## Website hosting on MochaHost or any Apache / cPanel host (added 2026-11-21)

The website is a static build: no Node process runs on the host. Two files make it work on Apache: `.htaccess` (kept as `deploy/apache.htaccess` and copied into the build by the FTP workflow; copy it by hand for a manual upload) (single-page-app fallback, HTTPS and no-www redirect, security headers, caching) and `index.html`.

**Tested on 2026-11-21 under Apache 2.4 in a container:** `/`, `/app/leads` and `/services/plumbing` answer 200; a missing `/assets/` file answers 404; plain HTTP and `www` redirect with 301; security and cache headers are present; build files are compressed. Not tested on MochaHost itself.

### Automatic (recommended)

`.github/workflows/deploy-website.yml` builds the site on every push to `main`.

1. In cPanel, create an FTP account whose folder is the document root of `flexs.ca` (usually `public_html`).
2. In GitHub: **Settings › Secrets and variables › Actions › New repository secret**, three secrets: `MOCHAHOST_FTP_SERVER` (for example `ftp.flexs.ca`), `MOCHAHOST_FTP_USERNAME`, `MOCHAHOST_FTP_PASSWORD`.
3. Only if the FTP account does not open directly in the document root: add a repository **variable** `MOCHAHOST_FTP_DIR` (for example `public_html/`, with the final slash).
4. **Actions › Deploy FLEXS website › Run workflow.** The last step opens `https://flexs.ca/` and a deep page and fails if either does not answer 200.

Without the secrets the workflow still succeeds and keeps the build as a file named `flexs-website`.

### By hand

1. **Actions › Deploy FLEXS website ›** latest run **› Artifacts › flexs-website**: download and unzip.
2. In cPanel **File Manager**, turn on **Settings › Show hidden files**, open the document root of `flexs.ca`, and upload everything, including `.htaccess`.
3. In cPanel **SSL/TLS Status**, run AutoSSL for `flexs.ca` and `www.flexs.ca`.

### If the site answers 403 Forbidden

That is what `flexs.ca` answers today. It means Apache finds no `index.html` in the document root (or the domain points at an empty folder). Check in cPanel **Domains** which folder `flexs.ca` uses and upload there.

### After the site is up

- Supabase already accepts `https://flexs.ca/**` and `https://www.flexs.ca/**` as sign-in return addresses.
- Submit `https://flexs.ca/sitemap.xml` in Google Search Console.
- Choose one host only: Coolify (Docker, section above) or Apache. Both serve the same build.

### Checking the live site

`npm run check:live` (or `node scripts/live-check.mjs https://flexs.ca`) opens 17 public pages in a real browser, confirms that private pages ask for sign-in, that the directory lists businesses and that the request wizard opens. It is read-only. `.github/workflows/live-check.yml` runs it every morning and after each website deployment.

**Live result on 2026-11-21:** all checks passed on `https://flexs.ca`. In addition, one marked test request was sent through the live wizard (stored, success page shown) and then deleted. Still missing on the host until this pull request's `.htaccess` is deployed: a missing build file answers 200 with the app page instead of 404, `www.flexs.ca` is not redirected, and no security headers are sent.

## First HTML of the public pages (2026-11-30)

The app is a single page, so without help every address was sent with the home page's title and description. `deploy/page-heads.json` records the title and description of each page of `public/sitemap.xml` in English and French; after `vite build`, `scripts/build-page-heads.mjs` (run by the Dockerfile) writes a copy of the app's HTML for each (`dist/<page>/index.html`, `dist/<page>/index.fr.html`, and `dist/_home/` for the home page) and `deploy/nginx.conf` serves it, in French for `?lang=fr`. Pages without a copy (business pages, the signed-in app) still receive `dist/index.html`, which carries no canonical address; the app sets theirs when it runs.

When pages, services or their wording change: build, serve `dist` (`npx vite preview --host 127.0.0.1 --port 4173`), then `CHROMIUM_PATH=… node scripts/capture-page-heads.mjs http://127.0.0.1:4173` and commit `deploy/page-heads.json`. `npm test` fails if a sitemap page has no entry.
