# December migrations: independent read-only verification (2026-12-08)

Signed: Claude (Claude Code cloud). Scope: ALKAO `ysghtkallwuoodwqgkjm`, read only. No write, no purchase, no secret read, no change to `ticketing_*`, `alkao_private`, `alkao_meta` or the Auth site URL.

## What was checked, and how

| Check | Source | Result |
| --- | --- | --- |
| Ledger holds `20261201010000`, `20261201020000`, `20261201030000` | Supabase `list_migrations` (75 entries, last `20261201030000`) | Applied |
| `20261206001000`, `20261206002000` | same ledger | **Not applied** (waiting on O10, as documented) |
| The 7 new tables exist with RLS enabled: `account_phones`, `account_phone_changes`, `account_phone_code_sends`, `lead_call_codes`, `lead_call_refusals`, `user_reports`, `agreements` | `list_tables` | Yes, all 7, 0 rows each |
| The 4 service-only tables have no policy (RLS on, nothing granted) | security advisor `rls_enabled_no_policy` lists exactly `account_phone_changes`, `account_phone_code_sends`, `lead_call_codes`, `lead_call_refusals` | Matches the migrations (`REVOKE ALL`, no policy) |
| `account_phones`, `user_reports`, `agreements` have a policy | absent from the no-policy list | Matches (own-row SELECT policies) |
| Service-only functions are not callable by `anon` or `authenticated`: `start_account_phone`, `confirm_account_phone`, `lead_customer_call_phone`, `authorize_lead_call`, `lead_call_code_for`, `resolve_inbound_call`, `write_agreement`, `agreement_on_accepted_quote` | security advisors 0028 and 0029 (they list every SECURITY DEFINER function a role can execute) | None of the eight appears in either list |
| Signed-in functions are exactly the intended ones: `report_counterpart`, `admin_reports`, `admin_resolve_report`, `my_call_code`, `my_request_call_codes`, `mark_agreement_done` | advisor 0029 | All six present, none for `anon` |
| Each signed-in function checks the caller inside its body (`auth.uid()` not null and a party to the request; `is_platform_admin()` for the two admin ones; reporter must have dealt with the other side; per-day limits) | static read of the three migration files | Yes |
| Repository tests for the database contract and the deploy workflow | `vitest` (`marketplace-database.test.ts`, `deploy-functions.test.ts`) | 67 of 67 pass |

## What this does NOT prove

- Exact live function bodies, policy text, index definitions and whether the trigger `agreement_on_accepted_quote` is enabled need a catalog query. The Supabase `execute_sql` approval request went unanswered twice, so it was not run and not retried. The rolled-back proof `scripts/live-reports-agreements-check.sql` is also not run. Either Matt approves one read-only call, or runs that script in the Supabase SQL editor.
- Real report and agreement flows with real accounts are not exercised (no live test accounts, by rule).

## Findings to keep visible (no change made, no owner order)

1. `public.rls_auto_enable()` is SECURITY DEFINER and executable by `anon` and `authenticated`. It is not part of the December migrations and not in this repository's migrations; it looks like a platform helper. Worth an owner decision (revoke EXECUTE from `anon` and `authenticated`) after confirming it is only used by an event trigger.
2. Other advisor items are unchanged from `PRODUCTION_AUDIT_2026-12-06.md`: three SECURITY DEFINER views (deliberate projections), `pg_net` in `public`, and the known warning-level RPC list (`submit_lead`, `report_client_error`, `is_merchant_owner`, `is_lead_assigned_to_current_user` open to `anon` by design for the public form and error report).

## Still true

Live site check passes, main CI green, `lead-call-inbound` 503 (O5), deploy workflow last run 2026-12-06 01:02 UTC failed with Supabase 403 (O10), `credit_purchases` 0.
