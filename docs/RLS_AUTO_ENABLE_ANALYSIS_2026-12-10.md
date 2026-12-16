# `public.rls_auto_enable()` — analysis and proposed fix (2026-12-10)

Status: **analysis only. Nothing was applied to production.** Decision belongs to the owner.

## What was observed
- The Supabase security advisor (see `docs/MIGRATION_VERIFICATION_2026-12-08.md`) reports `public.rls_auto_enable()` as SECURITY DEFINER and executable by `anon` and `authenticated`.
- The function is **not defined in any migration of this repository** (`grep` over the repo finds it only in notes). It matches the helper that the Supabase platform creates when the project option "automatically enable RLS" is on: a function used by an event trigger that turns on row level security for each new table in `public`.

## Risk assessment
- **Likely low.** An event-trigger function takes no arguments and returns `event_trigger`; PostgreSQL refuses to run such a function outside an event trigger, so calling it through the REST `rpc` endpoint is expected to fail. The advisor flags it because of the grants, not because a call is known to work.
- **Verified read-only on 2026-12-10:** the production catalog shows `public.rls_auto_enable()` is `SECURITY DEFINER`, returns `event_trigger`, and both `anon` and `authenticated` currently have EXECUTE privilege. Its body iterates `pg_event_trigger_ddl_commands()` for table-creation commands in schema `public` and dynamically runs `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
- `pg_event_trigger` shows exactly the expected enabled trigger: `ensure_rls`, event `ddl_command_end`, function `rls_auto_enable`.
- This confirms the earlier low-risk assessment: it is a platform auto-RLS helper, not an application RPC. The unnecessary client-role EXECUTE grants should still be removed if Matt accepts PR #63, but no production revoke was applied in this verification.

## Proposed fix (not applied)
`docs/proposed/rls_auto_enable_revoke.sql`: revoke EXECUTE from `PUBLIC`, `anon` and `authenticated`, guarded so it does nothing if the function does not exist, with a rollback statement at the end.

It is deliberately **outside `supabase/migrations/`** so that the "Deploy FLEXS backend" workflow cannot pick it up by accident once the Supabase token is replaced. To adopt it, the owner (or an agent on the owner's order) moves it into `supabase/migrations/` with a timestamp.

## Checks before adopting (read-only)

These catalog checks were executed successfully against ALKAO on 2026-12-10; the expected return type and event-trigger linkage were confirmed. The queries remain here as reproducible evidence:

```sql
select p.proname, p.prosecdef, pg_get_function_result(p.oid) as returns,
       has_function_privilege('anon', p.oid, 'execute') as anon_exec,
       has_function_privilege('authenticated', p.oid, 'execute') as auth_exec
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'rls_auto_enable';

select evtname, evtevent, evtenabled, evtfoid::regproc
from pg_event_trigger;
```

Observed: `returns = event_trigger`; `anon_exec = true`; `auth_exec = true`; one enabled event trigger `ensure_rls` on `ddl_command_end` uses this function. Revoking the client-role grants should not stop the event trigger, but the revoke itself remains an owner decision and should still be verified with a controlled create-table/RLS check before production sign-off.

## Decision for the owner
- Option A: apply the revoke after the read-only checks (recommended).
- Option B: leave as is and accept the advisor warning (low risk if the return type is `event_trigger`).
