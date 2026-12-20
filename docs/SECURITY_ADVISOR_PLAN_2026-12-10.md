# Security advisor findings: read-only plan (2026-12-10)

Status: analysis only. Nothing here was applied to production. Every change below waits for the owner's yes and for the Supabase token (O10). Source: Supabase security advisor on project `ysghtkallwuoodwqgkjm`, read at 15:09 UTC; definitions read from the repository migrations, not from the live catalog.

Scope: FLEXS objects only. `ticketing_*`, `alkao_private` and `alkao_meta` belong to other products and are not touched or judged here.

## 1. RLS enabled, no policy (40 INFO)
Intentional on the FLEXS side. These tables (for example `account_phone_changes`, `account_phone_code_sends`, `ai_assist_usage`, `client_errors`, `email_outbox`, `email_settings`, `lead_call_codes`, `lead_call_refusals`, `lead_intake_rate`, `operation_audit`, `platform_admin_invites`, `platform_admins`, `takatak_attribution_outbox`, `business_listing_verifiers`) are written and read only by SECURITY DEFINER functions or the service role. RLS on with no policy means "no direct access for anon or authenticated", which is the wanted state. Migrations also `REVOKE ALL ... FROM anon, authenticated` on them (example: `takatak_attribution_outbox`).
- Proposed fix: none. Keep and document.
- Test if ever changed: for each table, an anon and an authenticated request to `/rest/v1/<table>` must return 0 rows or a permission error.
- Needs the owner's yes: no, unless a policy is added.

## 2. SECURITY DEFINER views (3 ERROR)
Common fact: all three are deliberately `security_invoker = false` and read-only. `20261126110000_public_views_read_only.sql` revokes INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES and TRIGGER from anon and authenticated on them, after a rolled-back test proved writes passed through without RLS. The advisor ERROR is therefore a known design choice, not a regression. Switching them to `security_invoker = true` would change behaviour (see each view).

### 2a. `provider_profiles_public` (migration `20261007043000`)
- What: projection of `provider_profiles` (company name, description, size, years, city and province only when `location_private` is false, photo, personal name, company email and phone, website links). The base-table "anyone can view" policy was dropped on purpose, so the view is the only public door.
- Risk: medium. Anyone, signed out, can read every column of every profile. It exposes company email and phone by design. A column added later to the SELECT list is public at once.
- Why invoker mode is not a drop-in fix: with `security_invoker = true`, anon would be denied by the base-table RLS and public profiles would disappear.
- Proposed fix (option A, recommended): keep the view, document it as intentional, add a repository test that fails when its column list changes without review. Option B: invoker view plus a narrow base-table policy for anon limited to the same columns; Postgres policies are row-level, not column-level, so this would need a column-grant design and is more invasive.
- Tests required: anon read returns only the listed columns; `location_private` hides city and province; anon INSERT/UPDATE/DELETE fail; `src/test/marketplace-database.test.ts` stays green; browser scenario for the public profile page (`PublicProfile.tsx`).
- Needs the owner's yes: yes for option B or any change; no for option A (documentation and a test only).

### 2b. `provider_reviews_public` (migrations `20260309044144`, `20260309044226`, `20261007040000`)
- What: projection of `provider_reviews` without `reviewer_email`. History: it was set to invoker mode on 2026-03-09 to quiet this same warning, then set back to `security_invoker = false` on 2026-10-07 together with dropping the public base-table policy, because reviewer email must stay private.
- Risk: low to medium. Exposes reviewer name, rating, text, verified flag and source to anyone; email is excluded.
- Proposed fix: same as 2a, option A. Do not switch to invoker mode again: that is the state that was deliberately reverted.
- Tests required: anon read has no `reviewer_email` column; writes fail; verified-review tests stay green.
- Needs the owner's yes: yes for any change; no for documentation and a test.

### 2c. `leads_safe` (migration `20261007040000`)
- What: marketplace projection of `leads`. The view enforces its own access inside: `WHERE auth.uid() IS NOT NULL`, contact fields (name, email, phone, details, answers, precise location) shown only when the caller is the customer, the assigned professional, or a professional with a contacted state; archived leads only to entitled callers. `REVOKE ALL ... FROM PUBLIC, anon`, `GRANT SELECT ... TO authenticated`.
- Risk: highest of the three, because a mistake in the entitlement expression leaks customer contact data. The current definition is sound on reading: anon gets nothing, masked fields are NULL or `{}`, name is reduced to one letter plus `***`.
- Why invoker mode is not a drop-in fix: base-table RLS on `leads` is meant to deny professionals direct reads of unpurchased leads; the view is the controlled projection.
- Proposed fix: keep, document as intentional, add a negative test suite: signed-out read fails; a professional without contact sees masked fields; the customer sees own fields; an unrelated user sees none of another user's contact data; writes fail.
- Needs the owner's yes: yes for any change; no for the added tests and documentation.

## 3. `pg_net` in schema `public` (1 WARN)
- Risk: low. The extension's functions would be callable through the public schema surface only if grants allow it.
- Moving it can break `pg_cron` jobs and HTTP calls that reference `net.*` or `public`-qualified functions (reminders, background sending).
- Proposed fix: do nothing now. If the owner wants it moved, first list every caller (functions, cron jobs) read-only, rehearse on a local replica (`docs/LOCAL_MIGRATION_REPLAY_2026-12-10.md`), then `ALTER EXTENSION pg_net SET SCHEMA extensions` in a window with a rollback ready.
- Needs the owner's yes: yes, and the token.

## 4. SECURITY DEFINER functions executable by anon (5 WARN)
| Function | Intended | Proposed |
|---|---|---|
| `submit_lead(...)` | Yes: public request form; has intake abuse limits | Keep. |
| `report_client_error(...)` | Yes: client error reporting; logging table has limits | Keep; confirm size and rate limits. |
| `is_lead_assigned_to_current_user(uuid)` | Helper used by RLS policies | Test first: revoking anon execute can break policy evaluation for anon. Keep unless a test proves safe. |
| `is_merchant_owner(uuid)` | Helper used by RLS policies | Same as above. |
| `rls_auto_enable()` | Not in any repository migration; probably the platform's auto-RLS helper | Draft PR 63 proposes revoking execute from public, anon, authenticated, outside `supabase/migrations/`. Not applied. |
- Needs the owner's yes: yes for PR 63 and for any revoke.

## 5. SECURITY DEFINER functions executable by authenticated (44 WARN)
These are the application's RPCs (`send_quote`, `unlock_lead`, `contact_lead`, `claim_business_listing`, `request_lead_refund`, the `admin_*` family, and others). They are meant to be called by signed-in users; each must check the caller inside.
- Proposed fix: no grant changes. Do a sampled review that every `admin_*` function starts with an `is_platform_admin()` check, and that money-moving functions (`unlock_lead`, `request_lead_refund`, `admin_decide_refund`, `admin_unfreeze_wallet`) check the owner of the row. Add a test that a plain authenticated user gets an error from each `admin_*` function.
- Needs the owner's yes: no for review and tests; yes for any revoke.

## Suggested order
1. Owner decision on PR 63.
2. Tests and documentation for the three views (no production change).
3. Document the intentional "RLS without policy" tables.
4. Sampled review of `admin_*` guards.
5. `pg_net` last, only if the owner wants it.

## What stays blocked
Anything applied online needs the Supabase token in the GitHub secret of the takatakca organisation (O10), a backup/PITR proof of 48 h or less, and the owner's yes. Until then: no migration, no deploy, no production change.
