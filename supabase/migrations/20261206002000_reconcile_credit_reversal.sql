-- true means a local purchase owns the event, including an already processed event.
-- Both this function and fulfillment lock the same purchase before moving the wallet.
CREATE FUNCTION public.reconcile_credit_reversal(
  p_payment_intent_id text, p_kind text, p_session_id text DEFAULT NULL
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  purchase public.credit_purchases;
BEGIN
  IF nullif(trim(p_payment_intent_id), '') IS NULL
     OR p_kind IS NULL OR p_kind NOT IN ('refunded', 'disputed') THEN
    RAISE EXCEPTION 'Invalid credit reversal';
  END IF;
  IF p_session_id IS NULL THEN
    SELECT * INTO purchase FROM public.credit_purchases
      WHERE stripe_payment_intent_id = p_payment_intent_id FOR UPDATE;
  ELSE
    SELECT * INTO purchase FROM public.credit_purchases
      WHERE stripe_checkout_session_id = p_session_id FOR UPDATE;
  END IF;
  IF NOT FOUND THEN RETURN false; END IF;

  IF purchase.stripe_payment_intent_id IS NOT NULL
     AND purchase.stripe_payment_intent_id <> p_payment_intent_id THEN
    RAISE EXCEPTION 'Checkout payment reference mismatch';
  END IF;
  IF purchase.stripe_payment_intent_id IS NULL THEN
    UPDATE public.credit_purchases SET stripe_payment_intent_id = p_payment_intent_id
      WHERE id = purchase.id;
  END IF;
  IF purchase.status IN ('created', 'failed') THEN
    -- Nothing has been credited. Close the purchase without debiting the existing balance.
    UPDATE public.credit_purchases SET status = p_kind WHERE id = purchase.id;
    IF p_kind = 'disputed' THEN
      INSERT INTO public.credit_wallets(user_id, balance, frozen_at)
        VALUES (purchase.user_id, 0, now()) ON CONFLICT(user_id)
        DO UPDATE SET frozen_at = coalesce(credit_wallets.frozen_at, excluded.frozen_at);
    END IF;
  ELSE
    -- Includes the existing rule to freeze on a dispute after a full refund.
    PERFORM public.reverse_credit_purchase(p_payment_intent_id, p_kind);
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.reconcile_credit_reversal(text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_credit_reversal(text,text,text) TO service_role;
