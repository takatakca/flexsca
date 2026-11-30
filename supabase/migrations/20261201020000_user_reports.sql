-- Reports between the two sides of a request.
-- A customer can report a professional who unlocked their request; that professional can report the customer.
-- Nobody else can report them, a report is never shown to the person reported, and only an administrator
-- reads and decides it. Every decision is audited.

CREATE TABLE IF NOT EXISTS public.user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reported_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reported_side text NOT NULL CHECK (reported_side IN ('customer', 'professional')),
  reason text NOT NULL CHECK (reason IN ('no_show', 'abusive', 'fraud', 'off_platform', 'fake_request', 'other')),
  details text NOT NULL DEFAULT '' CHECK (char_length(details) <= 1000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'upheld', 'dismissed')),
  resolution_note text CHECK (char_length(resolution_note) <= 1000),
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS user_reports_one_open ON public.user_reports (lead_id, reporter_id, reported_side, COALESCE(reported_id, '00000000-0000-0000-0000-000000000000'::uuid)) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS user_reports_open ON public.user_reports (created_at) WHERE status = 'open';
ALTER TABLE public.user_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_reports FROM PUBLIC, anon, authenticated;
-- The reporter sees their own reports and their outcome; never the administrator's note.
GRANT SELECT (id, lead_id, reporter_id, reported_side, reason, status, created_at, resolved_at) ON public.user_reports TO authenticated;
DROP POLICY IF EXISTS "Own reports" ON public.user_reports;
CREATE POLICY "Own reports" ON public.user_reports FOR SELECT TO authenticated USING (reporter_id = auth.uid());

CREATE OR REPLACE FUNCTION public.report_counterpart(p_lead_id uuid, p_pro_id uuid, p_reason text, p_details text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me uuid := auth.uid();
  target public.leads%ROWTYPE;
  side text;
  about uuid;
  new_id uuid;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in to send a report' USING ERRCODE = '42501'; END IF;
  IF p_reason IS NULL OR p_reason NOT IN ('no_show', 'abusive', 'fraud', 'off_platform', 'fake_request', 'other') THEN
    RAISE EXCEPTION 'Choose a reason' USING ERRCODE = '22023';
  END IF;
  IF char_length(COALESCE(p_details, '')) > 1000 THEN RAISE EXCEPTION 'Keep the details under 1,000 characters' USING ERRCODE = '22023'; END IF;
  IF p_reason = 'other' AND char_length(btrim(COALESCE(p_details, ''))) < 10 THEN RAISE EXCEPTION 'Describe what happened' USING ERRCODE = '22023'; END IF;
  SELECT * INTO target FROM public.leads WHERE id = p_lead_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Request not available' USING ERRCODE = '42501'; END IF;

  IF target.customer_user_id = me THEN
    -- The customer reports a professional who unlocked this request.
    IF p_pro_id IS NULL OR NOT (target.assigned_to IS NOT DISTINCT FROM p_pro_id OR EXISTS (SELECT 1 FROM public.lead_purchases lp WHERE lp.lead_id = p_lead_id AND lp.user_id = p_pro_id)) THEN
      RAISE EXCEPTION 'This professional is not connected to your request' USING ERRCODE = '42501';
    END IF;
    side := 'professional'; about := p_pro_id;
  ELSIF target.assigned_to IS NOT DISTINCT FROM me OR EXISTS (SELECT 1 FROM public.lead_purchases lp WHERE lp.lead_id = p_lead_id AND lp.user_id = me) THEN
    -- A professional who unlocked the request reports its customer.
    side := 'customer'; about := target.customer_user_id;
  ELSE
    RAISE EXCEPTION 'You can only report someone you dealt with on FLEXS' USING ERRCODE = '42501';
  END IF;

  IF (SELECT count(*) FROM public.user_reports r WHERE r.reporter_id = me AND r.created_at > now() - interval '24 hours') >= 5 THEN
    RAISE EXCEPTION 'You sent several reports today. Contact support for anything more.' USING ERRCODE = 'P0001';
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_reports r WHERE r.lead_id = p_lead_id AND r.reporter_id = me AND r.reported_side = side AND r.reported_id IS NOT DISTINCT FROM about AND r.status = 'open') THEN
    RAISE EXCEPTION 'You already reported this. Our team is looking at it.' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.user_reports (lead_id, reporter_id, reported_id, reported_side, reason, details)
  VALUES (p_lead_id, me, about, side, p_reason, btrim(COALESCE(p_details, ''))) RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.report_counterpart(uuid, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.report_counterpart(uuid, uuid, text, text) TO authenticated;

-- Administrator: the open reports, oldest first, with how many upheld reports each side already has.
CREATE OR REPLACE FUNCTION public.admin_reports()
RETURNS TABLE (report_id uuid, created_at timestamptz, lead_id uuid, category text, reported_side text, reason text, details text,
  reporter_email text, reported_email text, reported_name text, upheld_before bigint)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_platform_admin() THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
    SELECT r.id, r.created_at, r.lead_id, l.category, r.reported_side, r.reason, r.details,
      reporter.email::text,
      COALESCE(reported.email::text, CASE WHEN r.reported_side = 'customer' THEN l.customer_email END),
      CASE WHEN r.reported_side = 'customer' THEN l.customer_name ELSE pp.company_name END,
      (SELECT count(*) FROM public.user_reports earlier WHERE earlier.status = 'upheld' AND earlier.reported_id IS NOT NULL AND earlier.reported_id = r.reported_id)
    FROM public.user_reports r
    JOIN public.leads l ON l.id = r.lead_id
    LEFT JOIN public.profiles reporter ON reporter.id = r.reporter_id
    LEFT JOIN public.profiles reported ON reported.id = r.reported_id
    LEFT JOIN public.provider_profiles pp ON pp.user_id = r.reported_id
    WHERE r.status = 'open'
    ORDER BY r.created_at
    LIMIT 200;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_reports() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_reports() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_resolve_report(p_report_id uuid, p_uphold boolean, p_note text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_platform_admin() THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501'; END IF;
  IF char_length(COALESCE(p_note, '')) > 1000 THEN RAISE EXCEPTION 'Keep the note under 1,000 characters' USING ERRCODE = '22023'; END IF;
  UPDATE public.user_reports SET status = CASE WHEN p_uphold THEN 'upheld' ELSE 'dismissed' END,
    resolution_note = NULLIF(btrim(COALESCE(p_note, '')), ''), resolved_by = auth.uid(), resolved_at = now()
  WHERE id = p_report_id AND status = 'open';
  IF NOT FOUND THEN RAISE EXCEPTION 'Report not found or already decided' USING ERRCODE = 'P0002'; END IF;
  INSERT INTO public.operation_audit(actor_id, action, target_id) VALUES (auth.uid(), CASE WHEN p_uphold THEN 'uphold_report' ELSE 'dismiss_report' END, p_report_id);
END;
$$;
REVOKE ALL ON FUNCTION public.admin_resolve_report(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_resolve_report(uuid, boolean, text) TO authenticated;
