-- End-to-end check of reports, agreements, the account phone and connection codes on the real database,
-- leaving nothing behind. Paste into the Supabase SQL editor (or run with the management API).
-- It ALWAYS ends with an error: that error carries the result and rolls back everything the check created.
-- Expected: every "=true", "agreements=1", "reports=2".
DO $$
DECLARE
  pro uuid := gen_random_uuid(); cust uuid := gen_random_uuid(); stranger uuid := gen_random_uuid();
  lead uuid; quote uuid; deal public.agreements%ROWTYPE; log text := '';
  n int; ok boolean; denied boolean; rep1 uuid; rep2 uuid; code text; codes int; callrow record; inbound record;
  hash text := repeat('a', 64);
BEGIN
  INSERT INTO auth.users (instance_id,id,aud,role,email,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data)
  VALUES ('00000000-0000-0000-0000-000000000000',pro,'authenticated','authenticated','sim-pro@example.com',now(),now(),now(),'{}','{}'),
         ('00000000-0000-0000-0000-000000000000',cust,'authenticated','authenticated','sim-customer@example.com',now(),now(),now(),'{}','{}'),
         ('00000000-0000-0000-0000-000000000000',stranger,'authenticated','authenticated','sim-stranger@example.com',now(),now(),now(),'{}','{}');

  PERFORM set_config('request.jwt.claims', json_build_object('sub',cust,'role','authenticated','email','sim-customer@example.com')::text, true);
  lead := public.submit_lead('Plumbing','Montréal','Montréal',NULL,'Sim Customer','sim-customer@example.com','514 555 0100','Simulation request','{}'::jsonb,false);

  PERFORM set_config('request.jwt.claims', json_build_object('sub',pro,'role','authenticated','email','sim-pro@example.com')::text, true);
  PERFORM public.unlock_lead(lead);
  quote := public.send_quote(lead,'Leak repair, one visit.',100,150,'this_week');

  -- Phone on the account: a call is refused until the phone is confirmed, then allowed.
  denied := false;
  BEGIN PERFORM * FROM public.authorize_lead_call(pro, lead); EXCEPTION WHEN SQLSTATE 'P0003' THEN denied := true; END;
  log := log || 'call_refused_without_phone=' || denied;
  PERFORM public.start_account_phone(pro, '+15145550123', hash);
  log := log || ' wrong_code=' || (public.confirm_account_phone(pro, repeat('b', 64)) = 'wrong');
  log := log || ' phone_confirmed=' || (public.confirm_account_phone(pro, hash) = 'confirmed');
  SELECT * INTO callrow FROM public.authorize_lead_call(pro, lead);
  log := log || ' call_rings_account_phone=' || (callrow.pro_phone = '+15145550123');

  -- Connection code: the professional has one; the FLEXS line connects only the two phones of that code.
  code := public.my_call_code(lead); log := log || ' code_six_digits=' || (code ~ '^[0-9]{6}$');
  SELECT * INTO inbound FROM public.resolve_inbound_call('+14385550199', code, 'CA' || repeat('0', 32));
  log := log || ' unknown_phone_refused=' || (inbound.call_id IS NULL);
  SELECT * INTO inbound FROM public.resolve_inbound_call('+15145550123', code, 'CA' || repeat('1', 32));
  log := log || ' pro_connected_to_customer=' || (inbound.dial_phone = '+15145550100' AND inbound.direction = 'pro_dialled');
  SELECT * INTO inbound FROM public.resolve_inbound_call('+15145550100', code, 'CA' || repeat('2', 32));
  log := log || ' customer_connected_to_pro=' || (inbound.dial_phone = '+15145550123' AND inbound.direction = 'customer_dialled');

  -- Agreement: none before the quote is accepted, one after, frozen, each side marks the work completed.
  SELECT count(*) INTO n FROM public.agreements WHERE lead_id = lead; log := log || ' no_agreement_before=' || (n = 0);
  PERFORM set_config('request.jwt.claims', json_build_object('sub',cust,'role','authenticated','email','sim-customer@example.com')::text, true);
  PERFORM public.decide_quote(quote,'accepted');
  SELECT count(*) INTO n FROM public.agreements WHERE lead_id = lead; log := log || ' agreements=' || n;
  SELECT * INTO deal FROM public.agreements WHERE lead_id = lead;
  log := log || ' number_ok=' || (deal.number ~ '^FX-[0-9]{4}-[0-9]{6}$') || ' terms_frozen=' || (deal.terms = 'Leak repair, one visit.' AND deal.price_min = 100 AND deal.price_max = 150);
  SELECT count(*) INTO codes FROM public.my_request_call_codes(lead); log := log || ' customer_sees_code=' || (codes = 1);
  log := log || ' customer_done_first=' || (public.mark_agreement_done(deal.id) = false);

  -- Reports: the customer reports the professional; a second identical report is refused.
  rep1 := public.report_counterpart(lead, pro, 'no_show', 'Did not come on Tuesday');
  denied := false; BEGIN PERFORM public.report_counterpart(lead, pro, 'abusive', ''); EXCEPTION WHEN SQLSTATE 'P0001' THEN denied := true; END;
  log := log || ' customer_report=' || (rep1 IS NOT NULL) || ' duplicate_refused=' || denied;

  PERFORM set_config('request.jwt.claims', json_build_object('sub',pro,'role','authenticated','email','sim-pro@example.com')::text, true);
  log := log || ' both_done=' || (public.mark_agreement_done(deal.id) = true);
  rep2 := public.report_counterpart(lead, NULL, 'off_platform', 'Asked to pay outside FLEXS');
  log := log || ' pro_report=' || (rep2 IS NOT NULL);
  denied := false; BEGIN PERFORM public.admin_reports(); EXCEPTION WHEN SQLSTATE '42501' THEN denied := true; END;
  log := log || ' queue_closed_to_members=' || denied;

  -- Someone with no shared request can neither report nor read the agreement.
  PERFORM set_config('request.jwt.claims', json_build_object('sub',stranger,'role','authenticated','email','sim-stranger@example.com')::text, true);
  denied := false; BEGIN PERFORM public.report_counterpart(lead, NULL, 'fraud', ''); EXCEPTION WHEN SQLSTATE '42501' THEN denied := true; END;
  log := log || ' stranger_report_refused=' || denied;
  denied := false; BEGIN PERFORM public.mark_agreement_done(deal.id); EXCEPTION WHEN SQLSTATE '42501' THEN denied := true; END;
  log := log || ' stranger_agreement_refused=' || denied;

  SELECT count(*) INTO n FROM public.user_reports WHERE lead_id = lead; log := log || ' reports=' || n;
  RAISE EXCEPTION 'REPORTS AND AGREEMENTS CHECK (rolled back) %', log;
END $$;
