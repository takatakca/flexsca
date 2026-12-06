# FLEXS production audit — 2026-12-06

**Signed:** Taktak  
**Scope:** read-only production inspection of ALKAO and the FLEXS GitHub release state. No schema, function, secret, Stripe, email, phone or customer data was changed.


## Website release — 2026-12-06

PR #62 merged as `e28338c`. The website deployment [47689690503](https://github.com/takatakca/flexsca/actions/runs/47689690503) succeeded, including the configured FTPS upload and HTTP 200 checks for the homepage and `/services/plumbing`. The full [Live site check 47689871244](https://github.com/takatakca/flexsca/actions/runs/47689871244) also passed public routes, authentication gates, reminder return, security headers/CSP, real 404s/hidden files, English/French SEO, directory and request wizard.

The current documentation has a hosting ambiguity: owner notes say Coolify, while the GitHub FTPS deployment is also configured and succeeded. The available evidence does not prove which origin DNS serves. O13 records the owner decision; no DNS, host credentials or deployment paths were changed.

## Backend identity and health

- Supabase project **ALKAO**, ref `ysghtkallwuoodwqgkjm`, region `ca-central-1`, PostgreSQL `17.11.0.003`.
- Project status: `ACTIVE_HEALTHY`.
- The live migration ledger contains **75** entries. The latest applied version is `20261201030000`.
- The two repository migrations `20261206001000_credit_and_notification_receipts.sql` and `20261206002000_reconcile_credit_reversal.sql` are absent from the live ledger.
- Eleven Edge Functions are ACTIVE. Relevant deployed versions: `send-emails` v10, `create-checkout-session` v9, `stripe-webhook` v9, `lead-call-inbound` v1.
- The deployed `stripe-webhook` v9 source was read back. It calls the older `reverse_credit_purchase` path and does not call `reconcile_credit_reversal`; therefore the new webhook source must not be deployed before both migrations.
- The two database cron jobs `flexs-due-reminders` and `flexs-email-retries` are active on `*/5 * * * *`.
- Read-only aggregate query: `credit_purchases=0`, `paid_purchases=0`, `purchase_postings=0`, `reversal_postings=0`. This matches Matt's decision that the first real purchase must come from an independent customer.

## Backend deployment gate — O10

The GitHub workflow `Deploy FLEXS backend` run [47590992117](https://github.com/takatakca/flexsca/actions/runs/47590992117) stopped before SQL with Supabase HTTP 403 for the configured GitHub production token. The Supabase connector can read ALKAO directly, but the available connector does not expose the Management API backup listing used by `scripts/backend-readiness.py`. I therefore could not independently verify a completed backup/PITR point within 48 hours. **No production migration or webhook deployment was attempted.**

Before applying DDL, the existing guarded deployment must verify:
1. A completed backup/PITR recovery point within 48 hours.
2. The exact 75-version migration history and only the two approved pending versions.
3. Existing Stripe secret names and required server secrets, without printing or overwriting values.
4. The new RPC privilege boundary, especially `reconcile_credit_reversal` service-role-only execution.
5. The new webhook source only after both migrations are applied.

## Twilio — O5

The live `lead-call-inbound` function is ACTIVE v1. Its deployed source returns HTTP 503 `Not configured` when the Twilio auth token or from-number is absent. The account-phone and call-code flow is implemented, but real SMS/call operation is not verified. The three Twilio/MIMT secrets and the inbound voice webhook configuration remain owner-controlled. No SMS or call was sent.

## Security advisor findings — read-only review

Supabase's current critical security advisor reports three SECURITY DEFINER views:
- `provider_profiles_public`
- `provider_reviews_public`
- `leads_safe`

The current definitions were inspected. These are deliberate, column-limited public projections, not ordinary unrestricted table access:
- `provider_profiles_public` returns the intended public business/profile fields and masks city/province when `location_private` is true.
- `provider_reviews_public` returns public review fields without reviewer email or request identifiers.
- `leads_safe` rejects anonymous reads, limits rows to non-archived marketplace leads for authenticated users, masks contact/details unless the current user is the customer, assigned professional or a legitimately contacted professional, and never exposes the private lead through a public anonymous route.
- The views are read-only for anon/authenticated roles. The live privilege check confirms anon cannot UPDATE the profile view or DELETE the review view, and anon cannot SELECT `leads_safe`.
- The underlying profile/review tables have owner-scoped RLS policies; the safe views intentionally provide the public projection. Switching them blindly to SECURITY INVOKER would make the public profile/review projection fail or require a separate column-grant/RLS redesign.

The advisor finding is therefore **documented as an intentional design with residual review required**, not marked as a clean/green advisor result. Revisit if the projection columns, RLS policies, or public profile contract change. Do not remove the definer property without a tested replacement.

The advisor also reports warning-level SECURITY DEFINER RPCs and RLS/performance lint findings. Their individual authorization predicates were not exhaustively re-audited in this pass; they remain visible in Supabase Advisors and must not be described as resolved.

## Competitor follow-up

The one direct competitor review is in [COMPETITOR_BARK_REVIEW.md](COMPETITOR_BARK_REVIEW.md). The immediate independent addition is the opt-in generic browser alert feature in PR #62; it is deployed, but it is not native push. Full PWA/native push remains A8/O12, and Bark's availability-led direct Enquiries beta is a later opportunity requiring scheduling and live phone integration.

## Next exact steps

1. Complete PR #61 CI and merge only after all checks pass; verify the Coolify deployment and live site afterward.
2. Owner: restore a Supabase management token authorized for ALKAO in GitHub production secrets and ensure the backup/PITR gate passes.
3. Apply the two approved migrations, verify RPC permissions, then deploy the matching webhook source and verify its deployed hash/version.
4. Owner: configure Twilio/MIMT secrets and the inbound voice webhook; verify with two real phones before enabling calls.
5. Keep purchase reconciliation read-only until the first independent customer sale.
6. Finish legal/mobile owner items and then the Web/PWA/native push add-on.

— Signed: Taktak
