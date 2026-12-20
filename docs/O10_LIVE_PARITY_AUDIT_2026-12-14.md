# FLEXS — O10 live parity audit — 2026-12-14 09:12 HNE

**Conclusion: NO-GO for 100% LIVE certification.** Public frontend smoke and exact-main CI pass; production backend parity fails. Read-only verification and documentation only. No application code or production state changed.

## BEFORE — source reconciliation
- Repository: https://github.com/takatakca/flexsca, branch main. Re-read AGENTS.md, 00-FLEXS-START-HERE.md, docs/AGENT_HANDOFF.md, docs/TASK_QUEUE.md, WORKLOG.md, docs/O10_FREE_ONLY_RECOVERY_DECISION.md, docs/INSTRUCTIONS-MATT.md, deployment workflow path filters, PR #67/#73 and current Drive coordination notes.
- Main before the claim note: 945a90cf53d2a21d97500b8c25df9ad0ebb50933. The compare from the last public smoke SHA d6e9c34790ff166194b8ff23c15ed8579f1cdee3 to that main was 50 commits / 14 paths, all documentation. No application-source path changed since the smoke.
- Read the latest Drive coordination notes, including the 08:52 mobile checkpoint. This pass stayed on independent O10/backend parity; no duplicate O7/mobile work or PR was created.
- Existing PR #67 (Web Push) and #73 (public accessibility/mobile) remain OPEN/DRAFT/UNMERGED and non-mergeable. #67 has historical exact-head CI success but no deployed push-delivery/VAPID/real-device proof. #73 is 17 ahead / 6 behind main, with zero exact-head pull_request workflow runs/checks.

## DURING — verified evidence

### Public website
- Live site check #49198826349, attempt 3, job 151668347157: COMPLETED/SUCCESS on https://flexs.ca.
- Job log verifies 20 public routes; sign-in gating on /my-requests, /app/leads and /app/admin; reminder return path; CSP/security headers; missing-file 404 and hidden-file denial; EN/FR title/canonical; 20 Laval plumbing businesses; and request-wizard opening.
- Public entry bundle: assets/index-BUJIau9F.js. Three release markers passed: home-service-option-, remote_service_accepted and lead-location-heading.
- This is public frontend smoke, not a real customer login/payment/request transaction or exact hosting-origin/image attestation. Direct local curl could not resolve flexs.ca (DNS exit 6); this is not a server HTTP response and is not evidence of an outage.

### GitHub CI
- Parent-main Marketplace #49302117709: COMPLETED/SUCCESS on 945a90cf; 32 Vitest files / 196 tests passed, browser/CSP/build and Deno Stripe runtime tests passed.
- Claim commit b1ba189298a9500c6809c30c51cc88046bfc0d9b was re-read. Its exact-head Marketplace run #49304805323 / run 936 completed SUCCESS; validate job 151706299138 completed successfully. This closes the claim-note CI uncertainty. CI is not deployment proof.
- Documentation path filters were re-read: WORKLOG/Markdown/docs do not trigger website upload; backend deploy only watches supabase/**, scripts/backend-readiness.py, scripts/deploy-backend.sh and its workflow; live-check push filter watches only its workflow and public-release verifier. No deploy, backend workflow or live-check workflow was triggered by these notes.

### Supabase ALKAO — read-only
- Organization takatakca; project ALKAO ysghtkallwuoodwqgkjm; ACTIVE_HEALTHY; PostgreSQL 17.11.0.003.
- 75 remote migrations applied through 20261201030000, versus 77 expected in main. Missing:
  - 20261206001000_credit_and_notification_receipts
  - 20261206002000_reconcile_credit_reversal
- 11 Edge Functions ACTIVE; push-delivery absent; stripe-webhook deployed version 9.
- Deployed stripe-webhook bundle contains stripe-webhook/index.ts and _shared/payment-policy.ts only. It still calls reverse_credit_purchase and has no handler.ts.
- Current main index.ts imports ./handler.ts. That handler uses reconcileReversal() and calls service_role RPC reconcile_credit_reversal(p_payment_intent_id, p_kind, p_session_id).
- Read-only production catalog query confirms public.reverse_credit_purchase(p_payment_intent_id text, p_kind text) exists as SECURITY DEFINER, EXECUTE only to service_role (anon=false, authenticated=false); public.reconcile_credit_reversal is absent.
- Migration 20261206001000 adds credit_transactions.credit_purchase_id, a unique purchase/reason index, fulfill_credit_purchase(), the legacy reverse_credit_purchase() and notification-email queue trigger. Migration 20261206002000 creates reconcile_credit_reversal(text,text,text), revokes PUBLIC/anon/authenticated and grants EXECUTE only to service_role. Neither is applied in ALKAO.
- Supabase security issues include three critical SECURITY DEFINER views: public.leads_safe, public.provider_profiles_public and public.provider_reviews_public. ALKAO is shared; these findings are not automatically attributable to FLEXS. No views, grants, functions or RLS policies were changed.

### Owner / deployment gates
- The only recent backend deployment attempt #48813625919 failed HTTP 403 at the Supabase Management API before SQL. It was not retried.
- O10 remains blocked: the owner requires Free-only, while takatakca is currently Pro and ALKAO is shared with other products. No complete authenticated no-cost recovery actually restored and verified within 48 hours on a PostgreSQL 17.11-compatible target is evidenced. No paid PITR, plan change, project transfer, shared-data export, guard weakening or deployment was attempted.
- Latest 100 Actions runs: Live site check #49198826349 is the latest public smoke and succeeded; backend deploy #48813625919 is the only backend deploy run and failed HTTP 403 before SQL; no Deploy FLEXS website run appears in that window. This is a passing browser smoke, not a fresh deployment attestation.
- O13 remains blocked: authoritative hosting/deployment control plane (Coolify vs FTPS/MochaHost), canonical origin, trigger and rollback authority are not owner-confirmed. The reported Coolify 503 is not used as proof that the website is LIVE or DOWN.

## AFTER — exact status and next action
- No application/native source, secret, SQL, migration, production data, account, plan, DNS or hosting setting was changed. No merge, workflow dispatch, deployment, purchase/payment, email/SMS, external customer send, reset, logout or account change occurred.
- Next exact owner action: approve the Free-only FLEXS isolation boundary away from shared ALKAO; identify an existing private zero-new-cost runner/storage; approve a complete authenticated recovery method actually restored and verified within 48 hours on a PostgreSQL 17.11-compatible target. Only after that may an authorized ALKAO PAT be configured privately and one exact release SHA, trigger/window, stop condition and rollback owner be approved.
- Then resolve O13 hosting/origin/rollback authority. Other gates remain O2 first independent customer sale, O5 Twilio/two-phone, O6 legal FR/EN, O7 devices/stores/iOS, O8 optional keys, O11 flex.ca, O12 VAPID/real-device push, PR #63 RLS decision and written cutover approval.
- Overall: public frontend smoke PASS; exact-main CI PASS; production backend parity FAIL/NO-GO; full FLEXS 100% LIVE certification NOT ACHIEVED.

Signed textually: ChatGPT successor (operational checkpoint; not owner approval).
