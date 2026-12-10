# Local replay of all migrations and of the Signaler + ententes proof (2026-12-10)

Independent verification that does not need the Supabase token and touches nothing in production.

## Method
- A throw-away PostgreSQL 16 cluster in `/tmp` (deleted afterwards), with minimal stubs for the Supabase pieces the migrations lean on: roles `anon`/`authenticated`/`service_role`, `auth.users` + `auth.uid()/jwt()/role()`, `storage.buckets/objects`, `cron.*`, `net.http_post`, publication `supabase_realtime`.
- Every file in `supabase/migrations/` (77, including `20261206001000` and `20261206002000`) was applied in order with `ON_ERROR_STOP=1`.
- `scripts/live-reports-agreements-check.sql` was then run on the same database.

## Results
- 77 of 77 migrations applied without error (a first attempt failed on 4 files only because of gaps in the stubs: missing publication and a missing `storage.objects.owner_id` column; fixed in the stubs, not in the repository).
- Proof script: every check printed `=true`, plus `agreements=1` and `reports=2`, as its header expects. It ended with its intended error and rolled back: 0 users and 0 agreements remained.

## Limits (be honest about what this proves)
- It proves the SQL in the repository is valid and the proof script passes on a faithful schema. It does **not** prove the live database, and the stubs are not Supabase itself (no real `pg_cron`/`pg_net`/storage/RLS roles setup).
- The Dec 6 migrations remain absent from the live database until the owner clears O10 and the deploy runs. The runbook `docs/POST_DEPLOY_PROOF_RUNBOOK.md` stays the way to prove them online.
