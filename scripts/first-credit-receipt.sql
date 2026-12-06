-- Read-only reconciliation of an existing customer sale with the Stripe live receipt.
-- Set the five psql variables below from that receipt and the session metadata.
WITH receipt AS (
  SELECT p.status, p.amount_cents, p.currency, p.credits,
    p.stripe_payment_intent_id = :'payment_intent' AS same_payment,
    (SELECT count(*) FROM public.credit_transactions t WHERE t.credit_purchase_id=p.id
      AND t.reason='purchase' AND t.user_id=p.user_id AND t.delta=p.credits) AS postings
  FROM public.credit_purchases p WHERE p.stripe_checkout_session_id = :'checkout_session'
)
SELECT now() AS checked_at, status, amount_cents, currency, credits, postings,
  COALESCE(same_payment AND status='paid' AND currency=lower(:'currency') AND amount_cents=:'amount_cents'::integer
    AND credits=:'credits'::integer AND postings=1, false) AS ledger_ok
FROM (VALUES (1)) AS always_one(n) LEFT JOIN receipt ON true;
