# `public.rls_auto_enable()` — analysis and proposed fix (2026-12-10)

Status: **analysis only. Nothing was applied to production.** Decision belongs to the owner.

## What was observed
- The Supabase security advisor (see `docs/MIGRATION_VERIFICATION_2026-12-08.md`) reports `public.rls_auto_enable()` as SECURITY DEFINER and executable by `anon` and `authenticated`.
- The function is **not defined in any migration of this repository** (`grep` over the repo finds it only in notes). It matches the helper that the Supabase platform creates when the project option "automatically enable RLS" is on: a function used by an event trigger that turns on row level security for each new table in `public`.

## Risk assessment
- **Likely low.** An event-trigger function takes no arguments and returns `event_trigger`; PostgreSQL refuses to run such a function outside an event trigger, so calling it through the REST `rpc` endpoint is expected to fail. The advisor flags it because of the grants, not because a call is known to work.
- **Not proven.** This session could not run a catalog query on production (read-only queries need owner approval). The points below are therefore unconfirmed:
  1. the exact return type and body of the function;
  2. whether it is only referenced by an event trigger (`pg_event_trigger`);
  3. the current ACL (`has_function_privilege` for `anon` and `authenticated`).
- Worst case if the body were callable: it runs with the definer's rights and could alter RLS on tables. That is why the grant should be removed even if the call is expected to fail.

## Proposed fix (not applied)
`docs/proposed/rls_auto_enable_revoke.sql`: revoke EXECUTE from `PUBLIC`, `anon` and `authenticated`, guarded so it does nothing if the function does not exist, with a rollback statement at the end.

It is deliberately **outside `supabase/migrations/`** so that the "Deploy FLEXS backend" workflow cannot pick it up by accident once the Supabase token is replaced. To adopt it, the owner (or an agent on the owner's order) moves it into `supabase/migrations/` with a timestamp.

## Checks to run before adopting (read-only)
Run in the Supabase SQL editor, or approve a read-only query for the agent:

```sql
select p.proname, p.prosecdef, pg_get_function_result(p.oid) as returns,
       has_function_privilege('anon', p.oid, 'execute') as anon_exec,
       has_function_privilege('authenticated', p.oid, 'execute') as auth_exec
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'rls_auto_enable';

select evtname, evtevent, evtenabled, evtfoid::regproc
from pg_event_trigger;
```

Expected: `returns = event_trigger`, one event trigger on `ddl_command_end` using this function. If the function is used by an event trigger, revoking the grants from `anon`/`authenticated` should not stop the trigger (event triggers are created by a superuser), but confirm this on a Supabase branch or after a new table is created in a test project before production.

## Decision for the owner
- Option A: apply the revoke after the read-only checks (recommended).
- Option B: leave as is and accept the advisor warning (low risk if the return type is `event_trigger`).
