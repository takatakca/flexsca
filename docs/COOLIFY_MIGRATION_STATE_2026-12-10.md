# Coolify migration: verified state and blockers (2026-12-10)

Signed: Claude (Claude Code cloud, Matt's session). Scope: read-only re-verification. Nothing was changed on any live system. No secret was entered, created, read or pasted. Nothing was installed on a server. No cloud Supabase project was deleted or paused.

Sources re-read before starting: Google Drive notes (ALKAO 2026-12-08, CUBAFOOD host decision 2026-12-08, INNTIME and NUTRISHAKE 2026-12-10) and this repository (`00-FLEXS-START-HERE.md`, `WORKLOG.md`, `docs/DEPLOYMENT.md`, `docs/MIGRATION_VERIFICATION_2026-12-08.md`, `docs/TASK_QUEUE.md`).

## Owner's confirmed scope (Matt, 2026-12-05)

- `takatak.ca` and its subdomains keep ONLY their database on cloud Supabase. Their live hosting is already on Coolify.
- Every other site moves fully to Coolify: hosting and database, each with its own self-hosted database.
- Old cloud Supabase projects are deleted only after Matt's written OK, one site at a time, after that site is verified on Coolify.

## Verified today (read-only, 2026-12-10)

| Check | Result |
| --- | --- |
| flexs.ca, emploidirect.ca, globesecure.ca, actionavocat.ca, takatak.ca (HTTPS GET /) | all 200 |
| alkao.ca / billets.promohavana.ca | 200 / 302 |
| isexy.ca, rentauto.ca, ahmverdun.ca, promohavana.ca | 200 (still on their cloud Supabase projects, not migrated) |
| New self-hosted Supabase `sb-alkao.takatak.ca` (/, /rest/v1/, /auth/v1/health) | answers 401 without an API key, so the gateway is up; /functions/v1/ answers 400 (no function installed) |
| Coolify, project ALKAO / production | `alkao-postgres` Running; `alkao-production` (alkao.ca) Running; `supabase-pblualiutwpovnasveijopii` (self-hosted Supabase) Running; old app `alkao.ca:main-akf2…` Exited |

## Not re-verified (connector failure)

The Supabase connector returned Bad Gateway on read-only calls (`list_projects`, `list_edge_functions`) twice. So the live function list of the cloud ALKAO project could not be re-read today. The last verified figures are in `00-FLEXS-START-HERE.md` (2026-12-09 16:50): 11 active functions, 75 migrations (two pending: `20261206001000`, `20261206002000`), `stripe-webhook` v9, `lead-call-inbound` v1, `lead-call` v9.

## Function inventory (self-hosted instance vs cloud)

- Self-hosted instance: no edge function installed (nothing was installed, by instruction).
- My earlier inventory listed 9 functions (lead-call-status, send-emails, takatak-attribution-worker, takatak-opportunity-intake, ai-assist, create-checkout-session, stripe-webhook, delete-account, lead-call). The repository notes now list 11 active, including `lead-call-inbound` and `account-phone`. The earlier copy is therefore behind the cloud project and must be redone at cutover.
- Sources read today from the cloud project: `create-checkout-session` v8, `stripe-webhook` v9, `send-emails` v9, `ai-assist` v7, `delete-account` v7. The best source is this repository's `supabase/functions`, not a copy from the connector.

## Findings that change the plan

1. The cloud project named "ALKAO" is shared: it serves FLEXS (flexs.ca) and the ticketing product (alkao.ca, billets.promohavana.ca) and holds the `takatak-*` integration functions. The repository forbids altering `ticketing_*`, `alkao_private`, `alkao_meta` and the Auth site URL. My earlier database copy includes those schemas and is a snapshot from before the 75th migration; it is not current.
2. The ALKAO ticketing app has its own plan (Drive note 2026-12-08): a Coolify PostgreSQL `alkao-postgres` and a copy from cloud via `SOURCE_DATABASE_URL`. That step waits for Matt. So the self-hosted Supabase in this project would serve FLEXS only.
3. Stripe is in LIVE mode (ALKAO start log, Drive note). The FLEXS backend is live with real users. Switching flexs.ca to the new database is therefore a production cutover and not a test.
4. O13 is still open: `.github/workflows/deploy-website.yml` uploads flexs.ca by FTPS to MochaHost, while flexs.ca now resolves to Coolify (VPS2). Front-end changes must reach Coolify; confirm that Coolify rebuilds from `main` (Dockerfile) so the FTPS path is not the only deployment.
5. The shell has no valid GitHub token (`GH_TOKEN` rejected); repository access in this session is only through the attached repository `takatakca/flexsca`.
6. O10 (GitHub `SUPABASE_ACCESS_TOKEN`, backup/PITR proof) is unchanged and independent of this migration.

## Still blocked: what only Matt can do or decide

Decisions:
1. Written OK that FLEXS moves from cloud ALKAO to the self-hosted instance, and the date/time window (production cutover, Stripe LIVE).
2. Confirm whether alkao.ca keeps using `alkao-postgres` (recommended by the Drive note) and whether the ticketing/takatak functions stay on cloud for now.
3. O13: Coolify as the only authoritative origin for flexs.ca.
4. Which cloud project `takatak.ca` uses (names of its Coolify environment variables only; values are not needed). Nothing is deleted until this is answered.
5. Access for the sixth project (`rdyjpaisqnguqvcpgskj`, promohavana.ca): my connector does not list it.
6. Written OK per project before any deletion. Only Matt can delete; my tools can only pause.

Entered by Matt himself (never in chat):
- On the new instance, function secrets: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` (and `SMTP_PORT`, `EMAIL_FROM`), `ANTHROPIC_API_KEY`, `FLEXS_ALLOWED_ORIGINS=https://flexs.ca,https://www.flexs.ca`, plus the names in `docs/DEPLOYMENT.md` step 2 (`ADS_FLEXS_SERVICE_TOKEN`, `FLEXS_WORKER_TOKEN`, Twilio for O5). Note: email goes out through SMTP, not Resend.
- In the flexs.ca Coolify app build variables: `VITE_SUPABASE_URL` (the new instance) and its publishable key.
- In Stripe: a new webhook endpoint pointing at the new instance. Keep the old endpoint until cutover is verified.
- Rotate the cloud database password that was shared in chat, and the ALKAO JWT secret printed in an earlier session.

Server steps (need Matt's approval and the vps2 terminal; nothing was run):
1. Final dump of cloud ALKAO (current 75+ migrations, FLEXS tables only unless item 2 above says otherwise) and restore on the instance.
2. Place the 11 function folders from this repository on the instance's functions volume and restart the functions container.
3. Recreate the pg_cron jobs (`flexs-email-retries` every 5 minutes, and the reminder job).
4. Redeploy flexs.ca, then verify: HTTP 200 on `/`, sign-up, request creation, unlock, email delivery, a Stripe test of the checkout and webhook with Matt present, `npm run check:live`.

## Next steps for the other projects (not started)

- isexy.ca and rentauto.ca: project "TAKATAK User Official Dashboard V1" (`pcjfahhlozsseqqevimi`).
- ahmverdun.ca: "TAKATAK STAGING" (`utuvzrqvivqyziibobvu`).
- promohavana.ca: `rdyjpaisqnguqvcpgskj` (not visible to me).
- Each needs its own self-hosted instance, copy, switch, verify, then Matt's written OK before deletion.
