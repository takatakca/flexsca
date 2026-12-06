-- References are populated only when the source transaction is known.
ALTER TABLE public.credit_transactions ADD COLUMN credit_purchase_id uuid
  REFERENCES public.credit_purchases(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX credit_transactions_one_posting_per_purchase_reason
  ON public.credit_transactions(credit_purchase_id, reason) WHERE credit_purchase_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.fulfill_credit_purchase(p_user_id uuid,p_session_id text,p_payment_intent_id text,
  p_credits integer,p_amount_cents integer,p_currency text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_purchase record;
BEGIN
  -- The webhook signature is verified by the Edge Function; SQL is service-only.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_session_id,0));
  SELECT * INTO v_purchase FROM public.credit_purchases WHERE stripe_checkout_session_id = p_session_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown checkout session'; END IF;
  IF v_purchase.user_id IS DISTINCT FROM p_user_id OR v_purchase.credits IS DISTINCT FROM p_credits
    OR v_purchase.amount_cents IS DISTINCT FROM p_amount_cents OR v_purchase.currency IS DISTINCT FROM lower(p_currency) THEN
    RAISE EXCEPTION 'Checkout does not match purchase';
  END IF;
  IF v_purchase.status IN ('paid', 'refunded', 'disputed') THEN RETURN false; END IF;
  UPDATE public.credit_purchases SET status = 'paid',stripe_payment_intent_id = p_payment_intent_id WHERE id = v_purchase.id;
  INSERT INTO public.credit_wallets(user_id,balance) VALUES(p_user_id,p_credits)
    ON CONFLICT(user_id) DO UPDATE SET balance = credit_wallets.balance + p_credits,updated_at = now();
  INSERT INTO public.credit_transactions(user_id,delta,reason,credit_purchase_id)
    VALUES(p_user_id,p_credits,'purchase',v_purchase.id);
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.reverse_credit_purchase(p_payment_intent_id text, p_kind text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v public.credit_purchases;
BEGIN
  IF p_kind NOT IN ('refunded','disputed') THEN RAISE EXCEPTION 'Invalid reversal'; END IF;
  SELECT * INTO v FROM public.credit_purchases WHERE stripe_payment_intent_id = p_payment_intent_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF v.status <> 'paid' THEN
    -- Already reversed once; a dispute after a refund only freezes.
    IF p_kind = 'disputed' THEN UPDATE public.credit_wallets SET frozen_at = COALESCE(frozen_at, now()) WHERE user_id = v.user_id; END IF;
    RETURN false;
  END IF;
  UPDATE public.credit_purchases SET status = p_kind WHERE id = v.id;
  -- The balance may go below zero: the debt is cleared by the next purchase.
  UPDATE public.credit_wallets SET balance = balance - v.credits, updated_at = now(),
    frozen_at = CASE WHEN p_kind = 'disputed' THEN COALESCE(frozen_at, now()) ELSE frozen_at END
  WHERE user_id = v.user_id;
  INSERT INTO public.credit_transactions (user_id, delta, reason, credit_purchase_id)
    VALUES (v.user_id, -v.credits, 'purchase_reversal', v.id);
  RETURN true;
END $$;

GRANT EXECUTE ON FUNCTION public.reverse_credit_purchase(text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.queue_notification_email() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF COALESCE((SELECT np.email FROM public.notification_preferences np WHERE np.user_id = NEW.user_id), true) THEN
    INSERT INTO public.email_outbox (kind, user_id, lead_id, payload)
    VALUES ('notification', NEW.user_id, NEW.lead_id, jsonb_build_object('title', left(NEW.title, 200), 'notification_id', NEW.id));
  END IF;
  RETURN NEW;
END;
$$;
