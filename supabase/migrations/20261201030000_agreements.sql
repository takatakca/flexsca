-- An agreement between a customer and a professional, written the moment the customer accepts a quote.
-- It freezes what was agreed (who, for what, at what price, when) under a number both sides can quote,
-- so a later edit of the quote or the profile cannot change it. Each side marks the work completed;
-- the agreement is complete when both did. FLEXS is not a party to it and holds no payment.

CREATE SEQUENCE IF NOT EXISTS public.agreement_number_seq START 1001;

CREATE TABLE IF NOT EXISTS public.agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  number text NOT NULL UNIQUE,
  lead_id uuid NOT NULL UNIQUE REFERENCES public.leads(id) ON DELETE CASCADE,
  response_id uuid NOT NULL UNIQUE REFERENCES public.responses(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  pro_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  pro_name text NOT NULL,
  category text NOT NULL,
  city text,
  price_min numeric,
  price_max numeric,
  availability text,
  terms text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  pro_done_at timestamptz,
  customer_done_at timestamptz
);
ALTER TABLE public.agreements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.agreements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.agreements TO authenticated;
DROP POLICY IF EXISTS "Parties read their agreement" ON public.agreements;
CREATE POLICY "Parties read their agreement" ON public.agreements FOR SELECT TO authenticated
  USING (customer_id = auth.uid() OR pro_id = auth.uid());

CREATE OR REPLACE FUNCTION public.write_agreement(p_response_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  quote public.responses%ROWTYPE;
  request public.leads%ROWTYPE;
  company text;
BEGIN
  SELECT * INTO quote FROM public.responses WHERE id = p_response_id AND status = 'accepted';
  IF NOT FOUND THEN RETURN; END IF;
  SELECT * INTO request FROM public.leads WHERE id = quote.lead_id;
  SELECT COALESCE(NULLIF(btrim(pp.company_name), ''), NULLIF(btrim(pp.personal_name), '')) INTO company FROM public.provider_profiles pp WHERE pp.user_id = quote.pro_id;
  INSERT INTO public.agreements (number, lead_id, response_id, customer_id, pro_id, customer_name, pro_name, category, city, price_min, price_max, availability, terms)
  VALUES ('FX-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.agreement_number_seq')::text, 6, '0'),
    quote.lead_id, quote.id, request.customer_user_id, quote.pro_id, COALESCE(NULLIF(btrim(request.customer_name), ''), 'Customer'),
    COALESCE(company, 'Professional'), request.category, request.city, quote.price_min, quote.price_max, quote.availability, quote.message)
  ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.write_agreement(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.agreement_on_accepted_quote()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status IS DISTINCT FROM 'accepted' THEN PERFORM public.write_agreement(NEW.id); END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.agreement_on_accepted_quote() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS agreement_on_accepted_quote ON public.responses;
CREATE TRIGGER agreement_on_accepted_quote AFTER UPDATE OF status ON public.responses
  FOR EACH ROW EXECUTE FUNCTION public.agreement_on_accepted_quote();

-- Quotes accepted before this migration get their agreement too.
DO $$
DECLARE accepted record;
BEGIN
  FOR accepted IN SELECT id FROM public.responses WHERE status = 'accepted' LOOP PERFORM public.write_agreement(accepted.id); END LOOP;
END $$;

-- Each side says the work is completed, once. Returns true when both have.
CREATE OR REPLACE FUNCTION public.mark_agreement_done(p_agreement_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  held public.agreements%ROWTYPE;
BEGIN
  SELECT * INTO held FROM public.agreements WHERE id = p_agreement_id FOR UPDATE;
  IF NOT FOUND OR auth.uid() IS NULL OR NOT (held.customer_id IS NOT DISTINCT FROM auth.uid() OR held.pro_id IS NOT DISTINCT FROM auth.uid()) THEN
    RAISE EXCEPTION 'Agreement not found' USING ERRCODE = '42501';
  END IF;
  IF held.pro_id IS NOT DISTINCT FROM auth.uid() THEN
    UPDATE public.agreements SET pro_done_at = COALESCE(pro_done_at, now()) WHERE id = p_agreement_id RETURNING * INTO held;
  ELSE
    UPDATE public.agreements SET customer_done_at = COALESCE(customer_done_at, now()) WHERE id = p_agreement_id RETURNING * INTO held;
  END IF;
  RETURN held.pro_done_at IS NOT NULL AND held.customer_done_at IS NOT NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.mark_agreement_done(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_agreement_done(uuid) TO authenticated;
