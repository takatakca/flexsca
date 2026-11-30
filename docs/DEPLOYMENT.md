# FLEXS deployment runbook

Scope: `takatakca/flexsca`; frontend `flexs.ca`; independent Supabase project ref `vcaphsvudlseemkalawz`. **The actual frontend hosting service has not been verified.** Do not infer MochaHost, Lovable, Vercel or any other provider from repository history.

## Verified automation

- `.github/workflows/marketplace-checks.yml`: `main` pushes and PRs; runs npm installation, TypeScript, lint, tests, Python readiness checks, build, browser fixtures, Deno checks and visual audit artifact.
- `.github/workflows/deploy-backend.yml`: `main` pushes touching backend/deployer, plus `workflow_dispatch`. Uses GitHub environment `production`, validates secure secrets, then invokes `scripts/deploy-backend.sh` after full checks.
- `scripts/backend-readiness.py`: read-only migration-history, recent backup/recovery point, secret-name and post-deploy function/privilege checks. Does not write or print secrets.

The backend run [#38610629598](https://github.com/takatakca/flexsca/actions/runs/38610629598) exited at credential validation. It **did not deploy**. Never infer deployment from a passing marketplace CI job.

## Recovery and backend deployment (authorized operator)

1. Confirm the authorized Supabase project really is `vcaphsvudlseemkalawz`; grant the deployment identity access through normal Supabase organization controls. Inspect existing DB migration history and backups before any mutation.
2. Set `SUPABASE_ACCESS_TOKEN` and `SUPABASE_DB_PASSWORD` in GitHub **Settings → Environments → production → Environment secrets**. Configure secure function secrets in Supabase: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ADS_FLEXS_SERVICE_TOKEN`, `FLEXS_WORKER_TOKEN`, `TAKATAK_FLEXS_INTEGRATION_ID`, `TAKATAK_FLEXS_OPPORTUNITY_SECRET`. Inspect existing names first; do not overwrite keys blindly. A publishable frontend anon key is not a management token.
3. Verify recovery is available and remote migrations contain no unknown/missing historical versions. Execute `python3 scripts/backend-readiness.py` with securely injected management credentials.
4. Run/dispatch **Deploy FLEXS backend** on `main`. The approved pending-history gate includes the twelve `20261007*` release migrations, `20261010090000` TAKATAK provenance, `20261014194000` anonymous-intake duplicate protection, `20261015093000` provider service-area preferences / marketplace matching, and `20261016190000` private customer attachments (after the existing email quota). Its deploy script applies only approved pending migrations in order and publishes `create-checkout-session`, `stripe-webhook`, `takatak-attribution-worker`, `takatak-opportunity-intake`. Never apply migrations against an unidentified project.
5. Read the entire workflow log. Confirm post-deployment `backend-readiness.py --verify-deployed`, deployed function versions, migration history, RLS boundaries, signed TAKATAK request replay and consent rejection. Configure worker scheduler and Stripe webhook in trusted server environments and verify end-to-end.
6. Identify the **actual** frontend hosting environment, document URL/build/deployment method and configuration. Build the Vite frontend off-host if the platform requires it. Promote only after backend readiness, configure SPA fallback and correct HTTPS origins/Auth redirects, then verify `/`, `/post-job`, `/auth/callback`, `/app/leads` (authorized sessions), and browser error logs.
7. Record deployed commit SHA, action URL, environment, checked endpoints, and rollback owner in `PROJECT_STATUS.md`/`AGENT_HANDOFF.md`.

### Service-area activation checklist

After the new migration is applied, use two independent professional accounts. Confirm an opted-in city/province filter matches only new leads in that service area, leaves purchased/contacted leads visible and does not affect the second professional. Assert anonymous and unrelated accounts cannot access `provider_profiles` preferences, and `provider_profiles_public` does not include the private fields. Do not claim geospatial distance, map accuracy or automatic job assignment: matching is city/province equality only. Confirm the profile save persists server-side before promoting the frontend. Fixture-based browser save-and-reload was validated by CI #38735165455; live Supabase persistence is **not** verified.

### Private documents activation checklist

Do not enable public document uploads on production until the following are verified with real dedicated test accounts: Supabase Storage bucket `request-attachments` is **private**, 8 MB capped and restricted to PDF/JPEG/PNG MIME types; a customer who has claimed a request can upload and remove only that request's objects, unauthorized customers and anonymous users cannot list or upload, an uncontacted professional cannot fetch or enumerate the bucket, and a contacted professional can download but cannot upload/delete. Confirm customer and contacted-pro role tests against deployed Supabase, not just PGlite or intercepted Playwright fixtures. Verify the upload happens via the Storage API; never write only `storage.objects` metadata.

Before activation, agree and implement scanning/quarantine of untrusted PDFs/images, a **server-side** file-count/storage quota (10-file UI cap is not authoritative), an orphan-object reconciliation worker, document retention/deletion policy and operational/audit ownership. The current implementation does not claim those controls. Fixture browser upload/reload, owner/pro entitlement and SQL tests passed CI #38944358593; **this is not deployed Storage verification**. Do not use public file links or durable signed URLs.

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
