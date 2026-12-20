# O10 — Free-only recovery decision and release compatibility

**Updated:** 2026-12-13 HNE (America/Toronto)  
**Status:** NO-GO / read-only reconciliation.  
**Scope:** Documentation only. No secret access, production backup/export, production restore, SQL write, plan change, merge, workflow dispatch or deployment.

## Executive decision

The current owner instruction is strict: **Supabase Free only; never purchase or rely on a paid plan or add-on.** The live Supabase connector confirms that organization `takatakca` is currently on the `pro` plan and that project ALKAO (`ysghtkallwuoodwqgkjm`) is shared with other products. This is a pre-existing state; no plan or project change was made. A shared Pro organization is not compliant with a strict Free-only requirement.

Do not treat Pro daily backups or PITR as a Free-compatible recovery path. Do not enable paid PITR, downgrade the shared organization, transfer ALKAO, create a replacement project, or export shared data without Matt's explicit scope and cost decision. O10 remains blocked.

## Read-only evidence

- Organization: `takatakca`, plan `pro` (pre-existing, shared).
- Project: ALKAO, `ACTIVE_HEALTHY`, `ca-central-1`, PostgreSQL `17.11.0.003`.
- Live migration history: **75** applied through `20261201030000`; repository contains **77**. The pending release migrations are `20261206001000_credit_and_notification_receipts.sql` and `20261206002000_reconcile_credit_reversal.sql`.
- Edge Functions: **11/11 ACTIVE**; `stripe-webhook` remains v9; `push-delivery` is absent.
- Last backend deployment attempt: [#48813625919](https://github.com/takatakca/flexsca/actions/runs/48813625919), HTTP 403 at the first Supabase Management API request, before SQL. No later backend deployment run was found. No authorized ALKAO PAT or real <=48-hour recovery proof is verified.
- Draft PRs #63/#67/#69/#70/#71 remain OPEN/DRAFT/UNMERGED. #70 CI #49201668052 passed 24/24 (including Deno 11/11). #71 synthetic recovery #49203171265 passed 5/5 and Marketplace #49203171168 passed 24/24. #71 ran PostgreSQL 16.16 synthetic clusters, not ALKAO PostgreSQL 17.11. No merge or rebase was attempted.
- Public website scheduled check [#49198826349](https://github.com/takatakca/flexsca/actions/runs/49198826349) passed its live smoke assertions and release-bundle markers. This does not prove real customer authentication, payment, the backend migrations or an independent purchase.
- Direct GET attempts from this agent's network were unavailable; no outage is inferred.
- Main before this documentation update: `25c104394a89eccf2884b9a93e0f55b3430d2e1e`; its Marketplace check #49204370417 completed SUCCESS.
- Supabase advisors are shared-project-wide, not FLEXS-only: 3 critical SECURITY DEFINER views, 5 anon-callable and 44 authenticated-callable SECURITY DEFINER functions, 40 RLS/no-policy informational findings, 1 public extension finding; performance findings include 67 auth-RLS initplan, 17 multiple-permissive policies, 85 unindexed foreign keys and 84 unused indexes. No blanket fixes were applied.

## The three-way incompatibility

1. **Owner requirement:** Supabase Free only; no paid plan or add-on.
2. **Current infrastructure:** the shared ALKAO organization is already Pro. This is not a Free environment, and it cannot safely be downgraded or transferred as a unilateral FLEXS-only action.
3. **Current production guard:** `scripts/backend-readiness.py::check_backup()` accepts only:
   - a recent physical recovery timestamp when `pitr_enabled is true`, within 48 hours; or
   - an item in `backups[]` with `status == "COMPLETED"` and `inserted_at` within 48 hours.

   It has no accepted contract for a manual logical dump, a checksum manifest or an isolated-restore attestation. `scripts/deploy-backend.sh` calls this guard before `supabase link` and `supabase db push`. Therefore a Free-tier manual dump cannot currently pass O10. Do not weaken or bypass the guard.

## Supabase backup facts that affect a Free-only design

The current Supabase documentation (updated 12 November 2026) states:

- Pro, Team and Enterprise projects receive daily automatic backups; Free projects are directed to export data with Supabase CLI `db dump` and maintain off-site backups.
- PITR is an add-on for Pro/Team/Enterprise, so it is not an acceptable Free-only solution.
- Supabase-managed daily backups do not include custom-role passwords or the bytes of Storage API objects; the database contains Storage metadata, not the stored objects.
- The default Supabase CLI `db dump` excludes managed `auth`, `storage` and extension-created schemas and contains neither data nor custom roles by default. `--data-only` and `--role-only` are separate exports. A new-project restore can also inherit broader target default privileges than the dump unless these are explicitly controlled.

Official references:
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/reference/cli/supabase-db-dump

Consequently, one `supabase db dump` file is not a complete recovery set for ALKAO. Auth dependencies, Storage metadata and object bytes, roles/ACLs, extensions, cron configuration and Edge Function source/configuration need explicit, authorized treatment. ALKAO is shared, so the permitted project/data scope must be decided before any export. No customer or other-product data may be copied into this public repository, public CI artifacts or Drive notes.

## Synthetic rehearsal boundary

PR #71 demonstrates generic PostgreSQL logical dump/restore mechanics using two isolated PostgreSQL 16.16 clusters and synthetic data. Its checks cover schema/data, roles provisioned separately, ACLs, RLS, foreign keys, triggers, sequences, synthetic attachment digest and rejection cases. It does **not** prove:

- an ALKAO backup or a real recovery point <=48 hours;
- compatibility with ALKAO PostgreSQL 17.11.0.003;
- restoration of Supabase-managed Auth or Storage objects;
- restoration of Edge Function secrets, project configuration, cron jobs or external integrations;
- acceptance by the production `check_backup()` gate.

Do not present PR #71 as production recovery evidence.

## Zero-cost path required — planning only, not executed

If Matt confirms the strict Free-only requirement, the safe path needs an owner-approved FLEXS isolation and recovery design using **existing private, no-cost infrastructure only**:

1. Define whether FLEXS can be separated from shared ALKAO without copying or changing other products. No project transfer, downgrade, new project or data export without approval.
2. Identify the existing private runner and storage location. Do not use public GitHub artifacts or Drive notes for real database dumps.
3. Define the complete recovery set: permitted database schema and data; roles and ACLs; required Auth dependencies; Storage metadata and object bytes; extensions; cron/scheduled jobs; Edge Function source and non-secret configuration inventory. Secret values remain separately managed and must never be placed in artifacts or chat.
4. Encrypt and authenticate each recovery artifact. A SHA-256 digest alone proves integrity only relative to the digest; it does not authenticate who produced the backup. The manifest should bind project reference, approved scope, PostgreSQL version, UTC backup timestamp, exact migration versions, artifact digests, restore timestamp and verification results to a trusted provenance mechanism.
5. Restore to an isolated PostgreSQL 17.11-compatible target with outbound email, SMS, payment, webhook, cron and other external side effects disabled. Verify row counts, constraints, RLS, ACLs, sequences, triggers, functions, extensions, Auth dependencies, Storage objects and application-critical checks.
6. Require a genuine recovery point no older than 48 hours. The synthetic PR test is not a substitute.
7. Only after the proof design is reviewed should a separate fail-closed change to the production gate be proposed. It must reject stale, incomplete, wrong-project, wrong-scope, unsigned or un-restored artifacts. No guard change is authorized in this task.

## Matt's owner decisions

1. Confirm that Free-only is absolute and decide the FLEXS isolation boundary from shared ALKAO.
2. Identify/approve an existing private, no-cost runner and storage location; no new paid service.
3. Approve the exact manual recovery scope and trusted proof method. No production dump or restore until this is explicit.
4. Only after the recovery path is accepted, privately configure an ALKAO-authorized Management API PAT in GitHub Environment `production` / `SUPABASE_ACCESS_TOKEN` and confirm that `SUPABASE_DB_PASSWORD` is present. Do not paste or read secret values in chat. The previous attempt returned 403 before SQL.
5. Approve one exact release SHA, the backend/website/Coolify trigger path, the stop condition and the rollback owner. A merge is not release authorization.

## No actions performed

No subscription change, downgrade, transfer, new project, paid PITR, PAT or DB-password access, production backup/export, production restore, SQL mutation, migration, deployment, merge, workflow dispatch, payment, email, SMS, external send, reset, sign-out or action on `inntime.ca`. This is a decision dossier and a NO-GO handoff, not a release approval.

## Isolation boundary: concrete repository dependencies — 2026-12-13 HNE

Static review at main `8d73d9e1c0e3d8e905bf6a64dd45f8e96b55fc95`. This is preparation for the owner decision, not authorization to export, alter, or restore any data. The following is a **minimum dependency checklist**, not an exhaustive live ownership inventory.

| Domain | Verified dependency in repository | Required recovery/isolation acceptance |
| --- | --- | --- |
| Shared identity and deletion | `20261113090000_account_deletion.sql`: checks FLEXS profiles, platform admins and optionally ticketing memberships/campaigns; `supabase/functions/delete-account/index.ts` ultimately deletes the authenticated user through Auth admin. | A separated FLEXS instance must never retain deletion capability against shared ALKAO Auth. The existing optional table checks skip absent tables, so absence in an isolated copy cannot establish exclusive ownership of a shared login. Approve a distinct Auth boundary, preserve required user/identity mappings and test on synthetic users only: another-product user, FLEXS-only user, administrator, missing ownership evidence; fail closed for ambiguity. No real account deletions. |
| Private attachments | `20261016190000_private_request_attachments.sql`: private Storage bucket, policies based on auth.uid(), lead owner, contacted agent; request_attachments references leads and profiles. | Approve exact authorized objects and metadata; preserve identifiers, FK, ownership and RLS; separately verify object bytes and checksums and test owner/entitled/stranger access. No shared bucket-wide export or exposure of private files. |
| Email outbox / external side effects | `20261122090000_email_outbox.sql`: triggers queue requests, quotes and notifications; kick_email_worker invokes net.http_post; retry cron every five minutes. `20261130040000_due_reminders_in_background.sql`: cron for due follow-ups. | Restore target must be isolated from outbound effects before restore/replay; never reuse active worker credentials or enable the scheduled jobs in a test target. Inventory queue state and cron definitions; reconcile outstanding messages without sending or duplicating them. A transaction rollback alone is not a general guarantee against external effects. |
| Credits and reversal | `20261206001000_credit_and_notification_receipts.sql`: credit_transactions.credit_purchase_id references credit_purchases; fulfillment/reversal and notification triggers. `20261206002000_reconcile_credit_reversal.sql`: service_role-only reconciliation RPC. | Preserve authorized wallet/ledger/purchase links and uniqueness; test duplicate, out-of-order and reversal behavior with synthetic events on an isolated target, never live Stripe. Do not treat purchase rows or webhook status alone as proof of ledger consistency. |
| App revision | #70 changes four files; comparison from its base fc8ef5d6 to the reviewed main finds 31 subsequent commits and 12 changed Markdown/docs files, no overlap with the four candidate paths. | Recheck exact refs and fresh CI before release. Zero overlapping paths is not a merge test. No rebase, merge, dispatch or deployment authorized. |

**Decision status:** the ownership classification of real rows, acceptable existing private runner/storage, authorized recovery scope, authentication of the recovery proof and PG17.11-compatible restoration remain unapproved and unverified. Do not simply remove shared-product tables from a copy and assume identity deletion remains safe. No SQL, customer-data access, export, production backup/restore, new service, plan change or guard modification was performed. A future acceptance proof must verify the complete dependency closure and exclude unauthorized data, and cannot be satisfied by the PostgreSQL 16 synthetic rehearsal alone.

## Exact-release preflight: offline boundary cases — 2026-12-13 HNE

Review of PR #70 head `86751ac3591a539f6fcee56c1a7370fae17af7e6`, readiness blob `fc0e2ee62247e6d711054c97d98b422f1dddeb05`. Executed verbatim excerpts of its pure Python `check_history()` and `check_backup()` functions and migration allowlist in an isolated local Python process, with synthetic arguments only and a fixed UTC clock. No invocation of main(), CLI, subprocess/network in the excerpts, Supabase API, credentials, SQL, workflow or deployment. This is an observation of the current contract, not a full repository test, production proof, new guard or authorization.

| Fixture | Observed behavior |
| --- | --- |
| H01 Expected two pending release versions | Accepted: 20261206001000 and 20261206002000 |
| H02 Unknown remote version | Controlled rejection |
| H03 Pending versions in post-deploy mode | Controlled rejection |
| H04 Duplicate remote version | Accepted; set conversion masks duplicate |
| H05 Duplicate local pending version | Accepted; duplicate remains in pending list |
| H06 Additional historically approved pending version | Accepted; historical allowlist is broader than this release |
| H07 Malformed pending string with 20261007 prefix | Accepted by prefix condition in the pure function |
| H08 Empty remote and local version lists | Accepted by pure function |
| H09 Unapproved pending version | Controlled rejection |
| B01 Completed backup exactly 48h old | Accepted |
| B02 Completed backup 48h + 1s old | Controlled rejection |
| B03 Completed timestamp 5min in future | Accepted within explicit clock tolerance |
| B04 Completed timestamp 5min + 1s in future | Controlled rejection |
| B05 Logical manifest only, restored=true | Controlled rejection; existing guard does not recognize it |
| B06 Numeric inserted_at on completed backup | Unhandled AttributeError; operation stops, not an acceptance |
| B07 PITR enabled without recovery timestamp | Controlled rejection |

All **16/16 observations matched the expected current code behavior**. This does not mean all 16 are safe to accept for an exact release. H04/H05/H06/H07/H08 are intentionally adverse input observations, not evidence of a malformed live database. B06 stops the process but should eventually become a controlled, sanitized rejection. B03 reflects the existing explicit five-minute clock tolerance; it is not evidence of an actual restore.

**Required independent stop condition before any future authorized O10 release:** verify nonempty, canonical 14-digit migration inventories, unique identities, exact repository/remote version sets, no unknown versions, and pending set exactly {20261206001000, 20261206002000} for this reviewed SHA. Stop on an empty inventory, malformed version, duplicate, unexpected or other historically allowed pending migration. Post-deploy require exact identity equality and 77/77 versions for that reviewed release; do not substitute a count. A fresh, authentic, actually restored, private recovery point within 48 hours remains a separate requirement; an API timestamp or a synthetic manifest is not proof of real restoration. The deploy script currently runs a dry-run followed by push, but does not itself compare dry-run output to a separately approved exact pending-set artifact. Recheck that output and resolve a safe, separately authorized enforcement design before release. No guard change or relaxation was made; a future stricter implementation and tests require approval. Keep all drafts intact.

Fresh production metadata corroborates previous baseline: ALKAO ACTIVE_HEALTHY PG17.11.0.003, 75 migrations, 11 active functions, webhook v9, push-delivery absent, organization Pro pre-existing. Main initial `5de850a618dd5ba5abd7a65544a23e1677a8f001` Marketplace #49210378578/job 151388560000 SUCCESS 24/24. This is CI on that exact SHA, not live publication. #70 remains draft/unmerged and reported mergeable=true at read time; this is not a merge test. Direct public GET still inaccessible from web reader. No production change.


## Draft enforcement candidate — 2026-12-13 23:40 HNE

The exact-release preflight design above now has a tested, draft-only implementation on the existing [PR #70](https://github.com/takatakca/flexsca/pull/70), head `96eb4e8bfd85f72fddbcfa37c476d8c37346db8c`. Exact-head Marketplace CI [#49212805488](https://github.com/takatakca/flexsca/actions/runs/49212805488) completed SUCCESS 24/24.

- Requires exactly 77 canonical, unique 14-digit migration files.
- Requires baseline `20261201030000` and exactly the two pending O10 migrations `20261206001000` and `20261206002000` before release.
- Post-deploy verification requires the full 77/77 inventory.
- Rejects empty/malformed/duplicate local or remote inventories, unknown remote versions, missing baseline, additional historical pending migrations, partial O10 pairs and unexpected extra local migrations.
- Non-string backup timestamps now fail closed as a controlled readiness rejection rather than an unhandled AttributeError.

This is a candidate on an OPEN/DRAFT/UNMERGED PR only. It has not changed main, the deployed guard, the database, backups, secrets or production. It does not weaken or replace the Free-only recovery requirement: no owner-approved isolation boundary, complete authenticated restore-tested recovery point <=48h, authorized PAT or exact release approval has been verified. Separate owner approval remains required before merge; no deployment is authorized.
