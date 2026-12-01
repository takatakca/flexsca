-- Calls locked to the phone on the account.
--
-- 1. Each account holds ONE phone number, confirmed by a code sent to it by text message.
--    Only that number can be rung by "Call through FLEXS" and only that number is accepted on the FLEXS line.
--    A confirmed number can be replaced at most once every 7 days, and every change is logged.
-- 2. Each unlocked request gets a six-digit connection code. Either side calls the FLEXS number, enters the
--    code, and is connected to the other side. Neither side ever sees the other's number.
-- Nothing here stores a code in clear: the Edge Function hashes it with a server secret first.

CREATE TABLE IF NOT EXISTS public.account_phones (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text CHECK (phone ~ '^\+1[2-9][0-9]{9}$'),
  verified_at timestamptz,
  changed_at timestamptz,
  pending_phone text CHECK (pending_phone ~ '^\+1[2-9][0-9]{9}$'),
  code_hash text,
  code_expires_at timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  requested_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS account_phones_phone_once ON public.account_phones (phone) WHERE phone IS NOT NULL;
ALTER TABLE public.account_phones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_phones FROM PUBLIC, anon, authenticated;
-- The owner reads their own number and its dates; never the pending code.
GRANT SELECT (user_id, phone, verified_at, changed_at, pending_phone) ON public.account_phones TO authenticated;
DROP POLICY IF EXISTS "Own account phone" ON public.account_phones;
CREATE POLICY "Own account phone" ON public.account_phones FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.account_phone_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  old_phone text,
  new_phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.account_phone_changes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_phone_changes FROM PUBLIC, anon, authenticated;

-- Every code sent by text message, kept to cap the cost: free accounts must not be able to make FLEXS send thousands of texts.
CREATE TABLE IF NOT EXISTS public.account_phone_code_sends (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS account_phone_code_sends_user_idx ON public.account_phone_code_sends (user_id, sent_at);
CREATE INDEX IF NOT EXISTS account_phone_code_sends_phone_idx ON public.account_phone_code_sends (phone, sent_at);
CREATE INDEX IF NOT EXISTS account_phone_code_sends_sent_idx ON public.account_phone_code_sends (sent_at);
ALTER TABLE public.account_phone_code_sends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_phone_code_sends FROM PUBLIC, anon, authenticated;

-- Step 1: remember the number to confirm and the hash of the code that was texted to it.
CREATE OR REPLACE FUNCTION public.start_account_phone(p_user_id uuid, p_phone text, p_code_hash text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  held public.account_phones%ROWTYPE;
BEGIN
  IF p_phone !~ '^\+1[2-9][0-9]{9}$' OR p_code_hash IS NULL OR length(p_code_hash) < 32 THEN
    RAISE EXCEPTION 'Invalid phone number' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO held FROM public.account_phones WHERE user_id = p_user_id FOR UPDATE;
  IF held.phone = p_phone THEN RAISE EXCEPTION 'This number is already confirmed on your account' USING ERRCODE = 'P0001'; END IF;
  IF held.phone IS NOT NULL AND held.changed_at > now() - interval '7 days' THEN
    RAISE EXCEPTION 'The phone on an account can be changed once every 7 days' USING ERRCODE = 'P0001';
  END IF;
  IF held.requested_at > now() - interval '60 seconds' THEN
    RAISE EXCEPTION 'Wait a minute before asking for another code' USING ERRCODE = 'P0001';
  END IF;
  IF EXISTS (SELECT 1 FROM public.account_phones WHERE phone = p_phone AND user_id <> p_user_id) THEN
    RAISE EXCEPTION 'This number is already used by another account' USING ERRCODE = 'P0001';
  END IF;
  -- Cost caps on text messages: 5 a day per account, 5 a day per number, 300 a day for the whole site.
  IF (SELECT count(*) FROM public.account_phone_code_sends s WHERE s.user_id = p_user_id AND s.sent_at > now() - interval '24 hours') >= 5 THEN
    RAISE EXCEPTION 'Too many codes asked today. Try again tomorrow' USING ERRCODE = 'P0001';
  END IF;
  IF (SELECT count(*) FROM public.account_phone_code_sends s WHERE s.phone = p_phone AND s.sent_at > now() - interval '24 hours') >= 5 THEN
    RAISE EXCEPTION 'Too many codes sent to this number today. Try again tomorrow' USING ERRCODE = 'P0001';
  END IF;
  IF (SELECT count(*) FROM public.account_phone_code_sends s WHERE s.sent_at > now() - interval '24 hours') >= 300 THEN
    RAISE EXCEPTION 'Phone confirmation is paused for today. Try again tomorrow' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.account_phone_code_sends (user_id, phone) VALUES (p_user_id, p_phone);
  INSERT INTO public.account_phones (user_id, pending_phone, code_hash, code_expires_at, attempts, requested_at)
  VALUES (p_user_id, p_phone, p_code_hash, now() + interval '10 minutes', 0, now())
  ON CONFLICT (user_id) DO UPDATE SET pending_phone = EXCLUDED.pending_phone, code_hash = EXCLUDED.code_hash,
    code_expires_at = EXCLUDED.code_expires_at, attempts = 0, requested_at = now();
END;
$$;
REVOKE ALL ON FUNCTION public.start_account_phone(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_account_phone(uuid, text, text) TO service_role;

-- Step 2: the code matches, so the number becomes the phone on the account. Returns 'confirmed', 'wrong' or 'expired'.
CREATE OR REPLACE FUNCTION public.confirm_account_phone(p_user_id uuid, p_code_hash text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  held public.account_phones%ROWTYPE;
BEGIN
  SELECT * INTO held FROM public.account_phones WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND OR held.pending_phone IS NULL OR held.code_hash IS NULL OR held.code_expires_at < now() OR held.attempts >= 5 THEN
    UPDATE public.account_phones SET pending_phone = NULL, code_hash = NULL, code_expires_at = NULL WHERE user_id = p_user_id;
    RETURN 'expired';
  END IF;
  IF held.code_hash <> p_code_hash THEN
    UPDATE public.account_phones SET attempts = attempts + 1 WHERE user_id = p_user_id;
    RETURN 'wrong';
  END IF;
  IF EXISTS (SELECT 1 FROM public.account_phones WHERE phone = held.pending_phone AND user_id <> p_user_id) THEN
    RAISE EXCEPTION 'This number is already used by another account' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.account_phone_changes (user_id, old_phone, new_phone) VALUES (p_user_id, held.phone, held.pending_phone);
  UPDATE public.account_phones SET phone = held.pending_phone, verified_at = now(),
    changed_at = CASE WHEN held.phone IS NULL THEN changed_at ELSE now() END,
    pending_phone = NULL, code_hash = NULL, code_expires_at = NULL, attempts = 0
  WHERE user_id = p_user_id;
  RETURN 'confirmed';
END;
$$;
REVOKE ALL ON FUNCTION public.confirm_account_phone(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_account_phone(uuid, text) TO service_role;

-- The phone a customer is reached on, and may call from: the phone confirmed on their account when there is one,
-- otherwise the number typed on the request. Returned as +1 and ten digits, or NULL.
CREATE OR REPLACE FUNCTION public.lead_customer_call_phone(p_customer_user_id uuid, p_request_phone text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT a.phone FROM public.account_phones a WHERE a.user_id = p_customer_user_id AND a.verified_at IS NOT NULL AND a.phone IS NOT NULL),
    CASE WHEN length(regexp_replace(COALESCE(p_request_phone, ''), '[^0-9]', '', 'g')) >= 10
      THEN '+1' || right(regexp_replace(p_request_phone, '[^0-9]', '', 'g'), 10) END);
$$;
REVOKE ALL ON FUNCTION public.lead_customer_call_phone(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lead_customer_call_phone(uuid, text) TO service_role;

-- "Call through FLEXS" now rings the phone on the account, never a number typed at call time.
DROP FUNCTION IF EXISTS public.authorize_lead_call(uuid, uuid);
CREATE FUNCTION public.authorize_lead_call(p_pro_id uuid, p_lead_id uuid)
RETURNS TABLE (call_id uuid, customer_phone text, pro_phone text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target public.leads%ROWTYPE;
  own_phone text;
  new_id uuid;
BEGIN
  SELECT * INTO target FROM public.leads WHERE id = p_lead_id;
  -- A request is closed when a quote is accepted (status 'won'); the two sides must still be able to call each other then.
  IF NOT FOUND OR (target.archived AND target.status IS DISTINCT FROM 'won') THEN RAISE EXCEPTION 'Request not available' USING ERRCODE = 'P0002'; END IF;
  -- IS NOT DISTINCT FROM, not '=': with no assigned professional, '=' gives NULL and the check used to let anyone through.
  IF NOT (target.assigned_to IS NOT DISTINCT FROM p_pro_id OR EXISTS (SELECT 1 FROM public.lead_purchases lp WHERE lp.lead_id = p_lead_id AND lp.user_id = p_pro_id)) THEN
    RAISE EXCEPTION 'Unlock this request before calling' USING ERRCODE = '42501';
  END IF;
  SELECT phone INTO own_phone FROM public.account_phones WHERE user_id = p_pro_id AND verified_at IS NOT NULL;
  IF own_phone IS NULL THEN RAISE EXCEPTION 'Confirm the phone on your account before calling' USING ERRCODE = 'P0003'; END IF;
  IF target.customer_phone IS NULL OR btrim(target.customer_phone) = '' THEN RAISE EXCEPTION 'The customer gave no phone number' USING ERRCODE = 'P0002'; END IF;
  IF (SELECT count(*) FROM public.lead_calls c WHERE c.pro_id = p_pro_id AND c.lead_id = p_lead_id AND c.created_at > now() - interval '1 hour') >= 3 THEN
    RAISE EXCEPTION 'Too many calls to this customer in the last hour' USING ERRCODE = 'P0001';
  END IF;
  IF (SELECT count(*) FROM public.lead_calls c WHERE c.pro_id = p_pro_id AND c.created_at > now() - interval '24 hours') >= 40 THEN
    RAISE EXCEPTION 'Daily call limit reached' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.lead_calls (lead_id, pro_id) VALUES (p_lead_id, p_pro_id) RETURNING id INTO new_id;
  RETURN QUERY SELECT new_id, COALESCE((SELECT a.phone FROM public.account_phones a WHERE a.user_id = target.customer_user_id AND a.verified_at IS NOT NULL), target.customer_phone), own_phone;
END;
$$;
REVOKE ALL ON FUNCTION public.authorize_lead_call(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_lead_call(uuid, uuid) TO service_role;

-- Connection codes: one per professional and request.
CREATE TABLE IF NOT EXISTS public.lead_call_codes (
  code text PRIMARY KEY CHECK (code ~ '^[0-9]{6}$'),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  pro_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (lead_id, pro_id)
);
ALTER TABLE public.lead_call_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lead_call_codes FROM PUBLIC, anon, authenticated;

ALTER TABLE public.lead_calls ADD COLUMN IF NOT EXISTS direction text NOT NULL DEFAULT 'app'
  CHECK (direction IN ('app', 'pro_dialled', 'customer_dialled'));

-- Wrong codes and unknown callers on the FLEXS line, to slow down guessing.
CREATE TABLE IF NOT EXISTS public.lead_call_refusals (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  from_phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lead_call_refusals_recent ON public.lead_call_refusals (from_phone, created_at);
ALTER TABLE public.lead_call_refusals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lead_call_refusals FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.lead_call_code_for(p_lead_id uuid, p_pro_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  found_code text;
  candidate text;
BEGIN
  SELECT code INTO found_code FROM public.lead_call_codes WHERE lead_id = p_lead_id AND pro_id = p_pro_id;
  IF found_code IS NOT NULL THEN RETURN found_code; END IF;
  FOR attempt IN 1..20 LOOP
    candidate := lpad((floor(random() * 1000000))::int::text, 6, '0');
    BEGIN
      INSERT INTO public.lead_call_codes (code, lead_id, pro_id) VALUES (candidate, p_lead_id, p_pro_id);
      RETURN candidate;
    EXCEPTION WHEN unique_violation THEN
      SELECT code INTO found_code FROM public.lead_call_codes WHERE lead_id = p_lead_id AND pro_id = p_pro_id;
      IF found_code IS NOT NULL THEN RETURN found_code; END IF;
    END;
  END LOOP;
  RAISE EXCEPTION 'No connection code available' USING ERRCODE = 'P0001';
END;
$$;
REVOKE ALL ON FUNCTION public.lead_call_code_for(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- The professional's code for a request they unlocked.
CREATE OR REPLACE FUNCTION public.my_call_code(p_lead_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.leads l WHERE l.id = p_lead_id AND (NOT l.archived OR l.status = 'won')
      AND (l.assigned_to IS NOT DISTINCT FROM auth.uid() OR EXISTS (SELECT 1 FROM public.lead_purchases lp WHERE lp.lead_id = l.id AND lp.user_id = auth.uid()))
  ) THEN RAISE EXCEPTION 'Unlock this request first' USING ERRCODE = '42501'; END IF;
  RETURN public.lead_call_code_for(p_lead_id, auth.uid());
END;
$$;
REVOKE ALL ON FUNCTION public.my_call_code(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_call_code(uuid) TO authenticated;

-- The customer's codes: one per professional who unlocked their request.
CREATE OR REPLACE FUNCTION public.my_request_call_codes(p_lead_id uuid)
RETURNS TABLE (pro_id uuid, code text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.leads l WHERE l.id = p_lead_id AND l.customer_user_id = auth.uid() AND (NOT l.archived OR l.status = 'won')) THEN
    RAISE EXCEPTION 'Request not available' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT lp.user_id, public.lead_call_code_for(p_lead_id, lp.user_id) FROM public.lead_purchases lp WHERE lp.lead_id = p_lead_id;
END;
$$;
REVOKE ALL ON FUNCTION public.my_request_call_codes(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_request_call_codes(uuid) TO authenticated;

-- Someone called the FLEXS line from p_from and entered p_code. Returns the number to connect them to,
-- or nothing when the caller is not one of the two people the code belongs to.
CREATE OR REPLACE FUNCTION public.resolve_inbound_call(p_from text, p_code text, p_provider_sid text)
RETURNS TABLE (call_id uuid, dial_phone text, direction text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  link public.lead_call_codes%ROWTYPE;
  target public.leads%ROWTYPE;
  pro_phone text;
  customer_digits text;
  way text;
  dial text;
  new_id uuid;
BEGIN
  IF (SELECT count(*) FROM public.lead_call_refusals r WHERE r.from_phone = p_from AND r.created_at > now() - interval '15 minutes') >= 5 THEN
    RETURN;
  END IF;
  SELECT * INTO link FROM public.lead_call_codes c WHERE c.code = p_code;
  IF FOUND THEN
    SELECT * INTO target FROM public.leads l WHERE l.id = link.lead_id AND (NOT l.archived OR l.status = 'won');
    SELECT a.phone INTO pro_phone FROM public.account_phones a WHERE a.user_id = link.pro_id AND a.verified_at IS NOT NULL;
    -- A customer who confirmed a phone on their account is reached on it, and may call from it only.
    customer_digits := right(COALESCE(public.lead_customer_call_phone(target.customer_user_id, target.customer_phone), ''), 10);
    IF target.id IS NOT NULL AND pro_phone IS NOT NULL AND length(customer_digits) = 10
       AND (target.assigned_to IS NOT DISTINCT FROM link.pro_id OR EXISTS (SELECT 1 FROM public.lead_purchases lp WHERE lp.lead_id = link.lead_id AND lp.user_id = link.pro_id)) THEN
      IF p_from = pro_phone THEN way := 'pro_dialled'; dial := '+1' || customer_digits;
      ELSIF p_from = '+1' || customer_digits THEN way := 'customer_dialled'; dial := pro_phone;
      END IF;
    END IF;
  END IF;
  IF way IS NULL THEN
    INSERT INTO public.lead_call_refusals (from_phone) VALUES (p_from);
    RETURN;
  END IF;
  IF (SELECT count(*) FROM public.lead_calls c WHERE c.lead_id = link.lead_id AND c.pro_id = link.pro_id AND c.created_at > now() - interval '1 hour') >= 6 THEN
    RETURN;
  END IF;
  INSERT INTO public.lead_calls (lead_id, pro_id, direction, provider_sid, status)
  VALUES (link.lead_id, link.pro_id, way, p_provider_sid, 'in_progress') RETURNING id INTO new_id;
  RETURN QUERY SELECT new_id, dial, way;
END;
$$;
REVOKE ALL ON FUNCTION public.resolve_inbound_call(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_inbound_call(text, text, text) TO service_role;
