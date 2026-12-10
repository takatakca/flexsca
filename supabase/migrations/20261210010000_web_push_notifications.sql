-- Consent-based Web Push for matching leads, messages and due reminders.
-- Payloads carry only an event kind and a fixed internal path: no customer data.
BEGIN;

ALTER TABLE public.notification_preferences
  ADD COLUMN IF NOT EXISTS push_new_leads boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS push_messages boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS push_reminders boolean NOT NULL DEFAULT false;

GRANT INSERT(user_id,push_new_leads,push_messages,push_reminders)
  ON public.notification_preferences TO authenticated;
GRANT UPDATE(push_new_leads,push_messages,push_reminders)
  ON public.notification_preferences TO authenticated;

CREATE OR REPLACE FUNCTION public.set_push_notification_preferences(
  p_new_leads boolean, p_messages boolean, p_reminders boolean
) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR p_new_leads IS NULL OR p_messages IS NULL OR p_reminders IS NULL THEN
    RAISE EXCEPTION 'Invalid push preferences';
  END IF;
  INSERT INTO public.notification_preferences(user_id,push_new_leads,push_messages,push_reminders)
  VALUES(auth.uid(),p_new_leads,p_messages,p_reminders)
  ON CONFLICT(user_id) DO UPDATE SET
    push_new_leads=EXCLUDED.push_new_leads,
    push_messages=EXCLUDED.push_messages,
    push_reminders=EXCLUDED.push_reminders;
END;
$$;
REVOKE ALL ON FUNCTION public.set_push_notification_preferences(boolean,boolean,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.set_push_notification_preferences(boolean,boolean,boolean) TO authenticated;

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE CHECK (length(endpoint) BETWEEN 20 AND 2048 AND endpoint LIKE 'https://%'),
  p256dh text NOT NULL CHECK (length(p256dh) BETWEEN 40 AND 256),
  auth text NOT NULL CHECK (length(auth) BETWEEN 16 AND 256),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY push_subscriptions_own ON public.push_subscriptions
  FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
REVOKE ALL ON public.push_subscriptions FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
CREATE INDEX push_subscriptions_user_idx ON public.push_subscriptions(user_id);

-- Bind one browser subscription to exactly one authenticated account.
-- Re-registering the current browser from another signed-in account transfers it,
-- deleting the previous account's pending queue through ON DELETE CASCADE.
CREATE OR REPLACE FUNCTION public.register_push_subscription(
  p_endpoint text, p_p256dh text, p_auth text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $
DECLARE v_id uuid;
BEGIN
  IF auth.uid() IS NULL
    OR p_endpoint IS NULL OR length(p_endpoint) NOT BETWEEN 20 AND 2048
    OR p_endpoint !~ '^https://[^[:space:]]+

-- No lead id or text enters the outbox. The event_key is an opaque event UUID.
CREATE TABLE public.push_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
  event_kind text NOT NULL CHECK(event_kind IN ('new_lead','message','reminder')),
  event_key uuid NOT NULL,
  target_path text NOT NULL CHECK(target_path IN ('/app/leads','/app/notifications','/app/reminders')),
  status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed','expired','skipped')),
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts >= 0),
  lease_id uuid,
  leased_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  UNIQUE(subscription_id,event_kind,event_key)
);
ALTER TABLE public.push_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_outbox FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.push_outbox TO service_role;
CREATE INDEX push_outbox_queue_idx ON public.push_outbox(created_at,id)
  WHERE status IN ('queued','sending');

CREATE TABLE public.push_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK(id),
  worker_secret text NOT NULL DEFAULT (md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text)),
  function_url text NOT NULL DEFAULT 'https://ysghtkallwuoodwqgkjm.supabase.co/functions/v1/push-delivery'
);
INSERT INTO public.push_settings(id) VALUES(true) ON CONFLICT DO NOTHING;
ALTER TABLE public.push_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_settings FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.push_settings TO service_role;

CREATE OR REPLACE FUNCTION public.queue_push_notification() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_kind text; v_path text;
BEGIN
  IF NEW.title = 'A follow-up reminder is due' THEN
    v_kind := 'reminder'; v_path := '/app/reminders';
  ELSIF NEW.title IN (
    'A professional sent you a message',
    'A customer sent you a message',
    'A customer updated a quote'
  ) THEN
    v_kind := 'message'; v_path := '/app/notifications';
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.push_outbox(user_id,subscription_id,event_kind,event_key,target_path)
  SELECT s.user_id,s.id,v_kind,NEW.id,v_path
  FROM public.push_subscriptions s
  JOIN public.notification_preferences np ON np.user_id=s.user_id
  WHERE s.user_id=NEW.user_id
    AND CASE v_kind
      WHEN 'message' THEN np.push_messages
      WHEN 'reminder' THEN np.push_reminders
      ELSE false
    END
  ON CONFLICT(subscription_id,event_kind,event_key) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_push_notification() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS queue_push_notification ON public.notifications;
CREATE TRIGGER queue_push_notification AFTER INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.queue_push_notification();

CREATE OR REPLACE FUNCTION public.queue_push_new_lead() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_burst boolean;
BEGIN
  SELECT count(*) > 30 INTO v_burst
  FROM public.leads WHERE created_at > now() - interval '10 minutes';
  IF COALESCE(v_burst,false) THEN RETURN NEW; END IF;

  INSERT INTO public.push_outbox(user_id,subscription_id,event_kind,event_key,target_path)
  SELECT DISTINCT s.user_id,s.id,'new_lead',NEW.id,'/app/leads'
  FROM public.provider_services ps
  JOIN public.provider_profiles pp ON pp.user_id=ps.user_id
  JOIN public.push_subscriptions s ON s.user_id=ps.user_id
  JOIN public.notification_preferences np ON np.user_id=ps.user_id
  WHERE lower(btrim(ps.title))=lower(btrim(NEW.category))
    AND np.push_new_leads
    AND (NOT COALESCE(pp.match_service_area_only,false)
      OR lower(COALESCE(pp.service_area_city,''))=lower(COALESCE(NEW.city,'')))
  ORDER BY s.user_id,s.id
  LIMIT 50
  ON CONFLICT(subscription_id,event_kind,event_key) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_push_new_lead() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS queue_push_new_lead ON public.leads;
CREATE TRIGGER queue_push_new_lead AFTER INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.queue_push_new_lead();

CREATE OR REPLACE FUNCTION public.claim_push_batch(p_limit integer DEFAULT 50)
RETURNS TABLE(
  id uuid, lease_id uuid, endpoint text, p256dh text, auth text,
  event_kind text, target_path text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.push_outbox q SET
    status=CASE
      WHEN q.created_at < now()-interval '2 days' OR q.attempts >= 8 THEN 'failed'
      ELSE 'skipped'
    END,
    lease_id=NULL,leased_at=NULL
  WHERE q.status IN ('queued','sending') AND (
    q.created_at < now()-interval '2 days' OR q.attempts >= 8
    OR NOT EXISTS (
      SELECT 1 FROM public.push_subscriptions s
      JOIN public.notification_preferences np ON np.user_id=s.user_id
      WHERE s.id=q.subscription_id AND s.user_id=q.user_id
        AND CASE q.event_kind
          WHEN 'new_lead' THEN np.push_new_leads
          WHEN 'message' THEN np.push_messages
          WHEN 'reminder' THEN np.push_reminders
          ELSE false
        END
    )
  );

  RETURN QUERY
  WITH picked AS (
    SELECT q.id FROM public.push_outbox q
    WHERE q.status='queued'
      OR (q.status='sending' AND q.leased_at < now()-interval '5 minutes')
    ORDER BY q.created_at,q.id
    LIMIT LEAST(GREATEST(p_limit,1),50)
    FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.push_outbox q
    SET status='sending',lease_id=gen_random_uuid(),leased_at=now(),attempts=q.attempts+1
    FROM picked p WHERE q.id=p.id
    RETURNING q.id,q.subscription_id,q.lease_id,q.event_kind,q.target_path
  )
  SELECT c.id,c.lease_id,s.endpoint,s.p256dh,s.auth,c.event_kind,c.target_path
  FROM claimed c JOIN public.push_subscriptions s ON s.id=c.subscription_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.authorize_push_delivery(p_id uuid,p_lease_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.push_outbox q
    JOIN public.push_subscriptions s ON s.id=q.subscription_id AND s.user_id=q.user_id
    JOIN public.notification_preferences np ON np.user_id=q.user_id
    WHERE q.id=p_id AND q.lease_id=p_lease_id AND q.status='sending'
      AND CASE q.event_kind
        WHEN 'new_lead' THEN np.push_new_leads
        WHEN 'message' THEN np.push_messages
        WHEN 'reminder' THEN np.push_reminders
        ELSE false
      END
  );
$$;

CREATE OR REPLACE FUNCTION public.complete_push_delivery(p_id uuid,p_lease_id uuid,p_outcome text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_subscription uuid;
BEGIN
  IF p_outcome IS NULL OR p_outcome NOT IN ('sent','retry','expired','failed','skipped') THEN
    RAISE EXCEPTION 'Invalid push delivery outcome';
  END IF;
  UPDATE public.push_outbox q SET
    status=CASE p_outcome
      WHEN 'sent' THEN 'sent'
      WHEN 'expired' THEN 'expired'
      WHEN 'failed' THEN 'failed'
      WHEN 'skipped' THEN 'skipped'
      WHEN 'retry' THEN CASE
        WHEN q.attempts < 8 AND q.created_at >= now()-interval '2 days' THEN 'queued'
        ELSE 'failed'
      END
    END,
    sent_at=CASE WHEN p_outcome='sent' THEN now() ELSE q.sent_at END,
    lease_id=NULL,leased_at=NULL
  WHERE q.id=p_id AND q.lease_id=p_lease_id AND q.status='sending'
  RETURNING q.subscription_id INTO v_subscription;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_outcome='expired' THEN
    DELETE FROM public.push_subscriptions WHERE id=v_subscription;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_push_batch(integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.authorize_push_delivery(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.complete_push_delivery(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_batch(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.authorize_push_delivery(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_push_delivery(uuid,uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.kick_push_worker() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE settings public.push_settings%ROWTYPE;
BEGIN
  SELECT * INTO settings FROM public.push_settings WHERE id=true;
  IF NOT FOUND THEN RETURN; END IF;
  BEGIN
    EXECUTE 'SELECT net.http_post(url := $1, headers := $2, body := $3)'
      USING settings.function_url,
        jsonb_build_object('Content-Type','application/json','x-flexs-worker',settings.worker_secret),
        '{}'::jsonb;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
END;
$$;
REVOKE ALL ON FUNCTION public.kick_push_worker() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.kick_push_worker_trigger() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.kick_push_worker();
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.kick_push_worker_trigger() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS kick_push_worker ON public.push_outbox;
CREATE TRIGGER kick_push_worker AFTER INSERT ON public.push_outbox
  FOR EACH STATEMENT EXECUTE FUNCTION public.kick_push_worker_trigger();

DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS pg_net; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  PERFORM cron.unschedule('flexs-push-retries') FROM cron.job WHERE jobname='flexs-push-retries';
  PERFORM cron.schedule(
    'flexs-push-retries','*/5 * * * *',
    'SELECT public.kick_push_worker() WHERE EXISTS (SELECT 1 FROM public.push_outbox WHERE status IN (''queued'',''sending''))'
  );
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

COMMIT;

    OR p_p256dh IS NULL OR p_p256dh !~ '^[A-Za-z0-9_-]{40,256}

-- No lead id or text enters the outbox. The event_key is an opaque event UUID.
CREATE TABLE public.push_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
  event_kind text NOT NULL CHECK(event_kind IN ('new_lead','message','reminder')),
  event_key uuid NOT NULL,
  target_path text NOT NULL CHECK(target_path IN ('/app/leads','/app/notifications','/app/reminders')),
  status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed','expired','skipped')),
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts >= 0),
  lease_id uuid,
  leased_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  UNIQUE(subscription_id,event_kind,event_key)
);
ALTER TABLE public.push_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_outbox FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.push_outbox TO service_role;
CREATE INDEX push_outbox_queue_idx ON public.push_outbox(created_at,id)
  WHERE status IN ('queued','sending');

CREATE TABLE public.push_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK(id),
  worker_secret text NOT NULL DEFAULT (md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text)),
  function_url text NOT NULL DEFAULT 'https://ysghtkallwuoodwqgkjm.supabase.co/functions/v1/push-delivery'
);
INSERT INTO public.push_settings(id) VALUES(true) ON CONFLICT DO NOTHING;
ALTER TABLE public.push_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_settings FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.push_settings TO service_role;

CREATE OR REPLACE FUNCTION public.queue_push_notification() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_kind text; v_path text;
BEGIN
  IF NEW.title = 'A follow-up reminder is due' THEN
    v_kind := 'reminder'; v_path := '/app/reminders';
  ELSIF NEW.title IN (
    'A professional sent you a message',
    'A customer sent you a message',
    'A customer updated a quote'
  ) THEN
    v_kind := 'message'; v_path := '/app/notifications';
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.push_outbox(user_id,subscription_id,event_kind,event_key,target_path)
  SELECT s.user_id,s.id,v_kind,NEW.id,v_path
  FROM public.push_subscriptions s
  JOIN public.notification_preferences np ON np.user_id=s.user_id
  WHERE s.user_id=NEW.user_id
    AND CASE v_kind
      WHEN 'message' THEN np.push_messages
      WHEN 'reminder' THEN np.push_reminders
      ELSE false
    END
  ON CONFLICT(subscription_id,event_kind,event_key) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_push_notification() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS queue_push_notification ON public.notifications;
CREATE TRIGGER queue_push_notification AFTER INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.queue_push_notification();

CREATE OR REPLACE FUNCTION public.queue_push_new_lead() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_burst boolean;
BEGIN
  SELECT count(*) > 30 INTO v_burst
  FROM public.leads WHERE created_at > now() - interval '10 minutes';
  IF COALESCE(v_burst,false) THEN RETURN NEW; END IF;

  INSERT INTO public.push_outbox(user_id,subscription_id,event_kind,event_key,target_path)
  SELECT DISTINCT s.user_id,s.id,'new_lead',NEW.id,'/app/leads'
  FROM public.provider_services ps
  JOIN public.provider_profiles pp ON pp.user_id=ps.user_id
  JOIN public.push_subscriptions s ON s.user_id=ps.user_id
  JOIN public.notification_preferences np ON np.user_id=ps.user_id
  WHERE lower(btrim(ps.title))=lower(btrim(NEW.category))
    AND np.push_new_leads
    AND (NOT COALESCE(pp.match_service_area_only,false)
      OR lower(COALESCE(pp.service_area_city,''))=lower(COALESCE(NEW.city,'')))
  ORDER BY s.user_id,s.id
  LIMIT 50
  ON CONFLICT(subscription_id,event_kind,event_key) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_push_new_lead() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS queue_push_new_lead ON public.leads;
CREATE TRIGGER queue_push_new_lead AFTER INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.queue_push_new_lead();

CREATE OR REPLACE FUNCTION public.claim_push_batch(p_limit integer DEFAULT 50)
RETURNS TABLE(
  id uuid, lease_id uuid, endpoint text, p256dh text, auth text,
  event_kind text, target_path text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.push_outbox q SET
    status=CASE
      WHEN q.created_at < now()-interval '2 days' OR q.attempts >= 8 THEN 'failed'
      ELSE 'skipped'
    END,
    lease_id=NULL,leased_at=NULL
  WHERE q.status IN ('queued','sending') AND (
    q.created_at < now()-interval '2 days' OR q.attempts >= 8
    OR NOT EXISTS (
      SELECT 1 FROM public.push_subscriptions s
      JOIN public.notification_preferences np ON np.user_id=s.user_id
      WHERE s.id=q.subscription_id AND s.user_id=q.user_id
        AND CASE q.event_kind
          WHEN 'new_lead' THEN np.push_new_leads
          WHEN 'message' THEN np.push_messages
          WHEN 'reminder' THEN np.push_reminders
          ELSE false
        END
    )
  );

  RETURN QUERY
  WITH picked AS (
    SELECT q.id FROM public.push_outbox q
    WHERE q.status='queued'
      OR (q.status='sending' AND q.leased_at < now()-interval '5 minutes')
    ORDER BY q.created_at,q.id
    LIMIT LEAST(GREATEST(p_limit,1),50)
    FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.push_outbox q
    SET status='sending',lease_id=gen_random_uuid(),leased_at=now(),attempts=q.attempts+1
    FROM picked p WHERE q.id=p.id
    RETURNING q.id,q.subscription_id,q.lease_id,q.event_kind,q.target_path
  )
  SELECT c.id,c.lease_id,s.endpoint,s.p256dh,s.auth,c.event_kind,c.target_path
  FROM claimed c JOIN public.push_subscriptions s ON s.id=c.subscription_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.authorize_push_delivery(p_id uuid,p_lease_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.push_outbox q
    JOIN public.push_subscriptions s ON s.id=q.subscription_id AND s.user_id=q.user_id
    JOIN public.notification_preferences np ON np.user_id=q.user_id
    WHERE q.id=p_id AND q.lease_id=p_lease_id AND q.status='sending'
      AND CASE q.event_kind
        WHEN 'new_lead' THEN np.push_new_leads
        WHEN 'message' THEN np.push_messages
        WHEN 'reminder' THEN np.push_reminders
        ELSE false
      END
  );
$$;

CREATE OR REPLACE FUNCTION public.complete_push_delivery(p_id uuid,p_lease_id uuid,p_outcome text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_subscription uuid;
BEGIN
  IF p_outcome IS NULL OR p_outcome NOT IN ('sent','retry','expired','failed','skipped') THEN
    RAISE EXCEPTION 'Invalid push delivery outcome';
  END IF;
  UPDATE public.push_outbox q SET
    status=CASE p_outcome
      WHEN 'sent' THEN 'sent'
      WHEN 'expired' THEN 'expired'
      WHEN 'failed' THEN 'failed'
      WHEN 'skipped' THEN 'skipped'
      WHEN 'retry' THEN CASE
        WHEN q.attempts < 8 AND q.created_at >= now()-interval '2 days' THEN 'queued'
        ELSE 'failed'
      END
    END,
    sent_at=CASE WHEN p_outcome='sent' THEN now() ELSE q.sent_at END,
    lease_id=NULL,leased_at=NULL
  WHERE q.id=p_id AND q.lease_id=p_lease_id AND q.status='sending'
  RETURNING q.subscription_id INTO v_subscription;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_outcome='expired' THEN
    DELETE FROM public.push_subscriptions WHERE id=v_subscription;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_push_batch(integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.authorize_push_delivery(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.complete_push_delivery(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_batch(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.authorize_push_delivery(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_push_delivery(uuid,uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.kick_push_worker() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE settings public.push_settings%ROWTYPE;
BEGIN
  SELECT * INTO settings FROM public.push_settings WHERE id=true;
  IF NOT FOUND THEN RETURN; END IF;
  BEGIN
    EXECUTE 'SELECT net.http_post(url := $1, headers := $2, body := $3)'
      USING settings.function_url,
        jsonb_build_object('Content-Type','application/json','x-flexs-worker',settings.worker_secret),
        '{}'::jsonb;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
END;
$$;
REVOKE ALL ON FUNCTION public.kick_push_worker() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.kick_push_worker_trigger() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.kick_push_worker();
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.kick_push_worker_trigger() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS kick_push_worker ON public.push_outbox;
CREATE TRIGGER kick_push_worker AFTER INSERT ON public.push_outbox
  FOR EACH STATEMENT EXECUTE FUNCTION public.kick_push_worker_trigger();

DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS pg_net; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  PERFORM cron.unschedule('flexs-push-retries') FROM cron.job WHERE jobname='flexs-push-retries';
  PERFORM cron.schedule(
    'flexs-push-retries','*/5 * * * *',
    'SELECT public.kick_push_worker() WHERE EXISTS (SELECT 1 FROM public.push_outbox WHERE status IN (''queued'',''sending''))'
  );
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

COMMIT;

    OR p_auth IS NULL OR p_auth !~ '^[A-Za-z0-9_-]{16,256}

-- No lead id or text enters the outbox. The event_key is an opaque event UUID.
CREATE TABLE public.push_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
  event_kind text NOT NULL CHECK(event_kind IN ('new_lead','message','reminder')),
  event_key uuid NOT NULL,
  target_path text NOT NULL CHECK(target_path IN ('/app/leads','/app/notifications','/app/reminders')),
  status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed','expired','skipped')),
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts >= 0),
  lease_id uuid,
  leased_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  UNIQUE(subscription_id,event_kind,event_key)
);
ALTER TABLE public.push_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_outbox FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.push_outbox TO service_role;
CREATE INDEX push_outbox_queue_idx ON public.push_outbox(created_at,id)
  WHERE status IN ('queued','sending');

CREATE TABLE public.push_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK(id),
  worker_secret text NOT NULL DEFAULT (md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text)),
  function_url text NOT NULL DEFAULT 'https://ysghtkallwuoodwqgkjm.supabase.co/functions/v1/push-delivery'
);
INSERT INTO public.push_settings(id) VALUES(true) ON CONFLICT DO NOTHING;
ALTER TABLE public.push_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_settings FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.push_settings TO service_role;

CREATE OR REPLACE FUNCTION public.queue_push_notification() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_kind text; v_path text;
BEGIN
  IF NEW.title = 'A follow-up reminder is due' THEN
    v_kind := 'reminder'; v_path := '/app/reminders';
  ELSIF NEW.title IN (
    'A professional sent you a message',
    'A customer sent you a message',
    'A customer updated a quote'
  ) THEN
    v_kind := 'message'; v_path := '/app/notifications';
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.push_outbox(user_id,subscription_id,event_kind,event_key,target_path)
  SELECT s.user_id,s.id,v_kind,NEW.id,v_path
  FROM public.push_subscriptions s
  JOIN public.notification_preferences np ON np.user_id=s.user_id
  WHERE s.user_id=NEW.user_id
    AND CASE v_kind
      WHEN 'message' THEN np.push_messages
      WHEN 'reminder' THEN np.push_reminders
      ELSE false
    END
  ON CONFLICT(subscription_id,event_kind,event_key) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_push_notification() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS queue_push_notification ON public.notifications;
CREATE TRIGGER queue_push_notification AFTER INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.queue_push_notification();

CREATE OR REPLACE FUNCTION public.queue_push_new_lead() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_burst boolean;
BEGIN
  SELECT count(*) > 30 INTO v_burst
  FROM public.leads WHERE created_at > now() - interval '10 minutes';
  IF COALESCE(v_burst,false) THEN RETURN NEW; END IF;

  INSERT INTO public.push_outbox(user_id,subscription_id,event_kind,event_key,target_path)
  SELECT DISTINCT s.user_id,s.id,'new_lead',NEW.id,'/app/leads'
  FROM public.provider_services ps
  JOIN public.provider_profiles pp ON pp.user_id=ps.user_id
  JOIN public.push_subscriptions s ON s.user_id=ps.user_id
  JOIN public.notification_preferences np ON np.user_id=ps.user_id
  WHERE lower(btrim(ps.title))=lower(btrim(NEW.category))
    AND np.push_new_leads
    AND (NOT COALESCE(pp.match_service_area_only,false)
      OR lower(COALESCE(pp.service_area_city,''))=lower(COALESCE(NEW.city,'')))
  ORDER BY s.user_id,s.id
  LIMIT 50
  ON CONFLICT(subscription_id,event_kind,event_key) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_push_new_lead() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS queue_push_new_lead ON public.leads;
CREATE TRIGGER queue_push_new_lead AFTER INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.queue_push_new_lead();

CREATE OR REPLACE FUNCTION public.claim_push_batch(p_limit integer DEFAULT 50)
RETURNS TABLE(
  id uuid, lease_id uuid, endpoint text, p256dh text, auth text,
  event_kind text, target_path text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.push_outbox q SET
    status=CASE
      WHEN q.created_at < now()-interval '2 days' OR q.attempts >= 8 THEN 'failed'
      ELSE 'skipped'
    END,
    lease_id=NULL,leased_at=NULL
  WHERE q.status IN ('queued','sending') AND (
    q.created_at < now()-interval '2 days' OR q.attempts >= 8
    OR NOT EXISTS (
      SELECT 1 FROM public.push_subscriptions s
      JOIN public.notification_preferences np ON np.user_id=s.user_id
      WHERE s.id=q.subscription_id AND s.user_id=q.user_id
        AND CASE q.event_kind
          WHEN 'new_lead' THEN np.push_new_leads
          WHEN 'message' THEN np.push_messages
          WHEN 'reminder' THEN np.push_reminders
          ELSE false
        END
    )
  );

  RETURN QUERY
  WITH picked AS (
    SELECT q.id FROM public.push_outbox q
    WHERE q.status='queued'
      OR (q.status='sending' AND q.leased_at < now()-interval '5 minutes')
    ORDER BY q.created_at,q.id
    LIMIT LEAST(GREATEST(p_limit,1),50)
    FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.push_outbox q
    SET status='sending',lease_id=gen_random_uuid(),leased_at=now(),attempts=q.attempts+1
    FROM picked p WHERE q.id=p.id
    RETURNING q.id,q.subscription_id,q.lease_id,q.event_kind,q.target_path
  )
  SELECT c.id,c.lease_id,s.endpoint,s.p256dh,s.auth,c.event_kind,c.target_path
  FROM claimed c JOIN public.push_subscriptions s ON s.id=c.subscription_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.authorize_push_delivery(p_id uuid,p_lease_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.push_outbox q
    JOIN public.push_subscriptions s ON s.id=q.subscription_id AND s.user_id=q.user_id
    JOIN public.notification_preferences np ON np.user_id=q.user_id
    WHERE q.id=p_id AND q.lease_id=p_lease_id AND q.status='sending'
      AND CASE q.event_kind
        WHEN 'new_lead' THEN np.push_new_leads
        WHEN 'message' THEN np.push_messages
        WHEN 'reminder' THEN np.push_reminders
        ELSE false
      END
  );
$$;

CREATE OR REPLACE FUNCTION public.complete_push_delivery(p_id uuid,p_lease_id uuid,p_outcome text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_subscription uuid;
BEGIN
  IF p_outcome IS NULL OR p_outcome NOT IN ('sent','retry','expired','failed','skipped') THEN
    RAISE EXCEPTION 'Invalid push delivery outcome';
  END IF;
  UPDATE public.push_outbox q SET
    status=CASE p_outcome
      WHEN 'sent' THEN 'sent'
      WHEN 'expired' THEN 'expired'
      WHEN 'failed' THEN 'failed'
      WHEN 'skipped' THEN 'skipped'
      WHEN 'retry' THEN CASE
        WHEN q.attempts < 8 AND q.created_at >= now()-interval '2 days' THEN 'queued'
        ELSE 'failed'
      END
    END,
    sent_at=CASE WHEN p_outcome='sent' THEN now() ELSE q.sent_at END,
    lease_id=NULL,leased_at=NULL
  WHERE q.id=p_id AND q.lease_id=p_lease_id AND q.status='sending'
  RETURNING q.subscription_id INTO v_subscription;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_outcome='expired' THEN
    DELETE FROM public.push_subscriptions WHERE id=v_subscription;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_push_batch(integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.authorize_push_delivery(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.complete_push_delivery(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_batch(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.authorize_push_delivery(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_push_delivery(uuid,uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.kick_push_worker() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE settings public.push_settings%ROWTYPE;
BEGIN
  SELECT * INTO settings FROM public.push_settings WHERE id=true;
  IF NOT FOUND THEN RETURN; END IF;
  BEGIN
    EXECUTE 'SELECT net.http_post(url := $1, headers := $2, body := $3)'
      USING settings.function_url,
        jsonb_build_object('Content-Type','application/json','x-flexs-worker',settings.worker_secret),
        '{}'::jsonb;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
END;
$$;
REVOKE ALL ON FUNCTION public.kick_push_worker() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.kick_push_worker_trigger() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.kick_push_worker();
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.kick_push_worker_trigger() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS kick_push_worker ON public.push_outbox;
CREATE TRIGGER kick_push_worker AFTER INSERT ON public.push_outbox
  FOR EACH STATEMENT EXECUTE FUNCTION public.kick_push_worker_trigger();

DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS pg_net; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  PERFORM cron.unschedule('flexs-push-retries') FROM cron.job WHERE jobname='flexs-push-retries';
  PERFORM cron.schedule(
    'flexs-push-retries','*/5 * * * *',
    'SELECT public.kick_push_worker() WHERE EXISTS (SELECT 1 FROM public.push_outbox WHERE status IN (''queued'',''sending''))'
  );
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

COMMIT;
 THEN
    RAISE EXCEPTION 'Invalid push subscription';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_endpoint, 0));
  DELETE FROM public.push_subscriptions
  WHERE endpoint=p_endpoint AND user_id <> auth.uid();

  INSERT INTO public.push_subscriptions(user_id,endpoint,p256dh,auth)
  VALUES(auth.uid(),p_endpoint,p_p256dh,p_auth)
  ON CONFLICT(endpoint) DO UPDATE SET
    user_id=EXCLUDED.user_id,p256dh=EXCLUDED.p256dh,auth=EXCLUDED.auth
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$;
REVOKE ALL ON FUNCTION public.register_push_subscription(text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.register_push_subscription(text,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_push_subscription(p_endpoint text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $
BEGIN
  IF auth.uid() IS NULL OR p_endpoint IS NULL THEN
    RAISE EXCEPTION 'Invalid push subscription';
  END IF;
  DELETE FROM public.push_subscriptions
  WHERE endpoint=p_endpoint AND user_id=auth.uid();
  RETURN FOUND;
END;
$;
REVOKE ALL ON FUNCTION public.revoke_push_subscription(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.revoke_push_subscription(text) TO authenticated;


-- No lead id or text enters the outbox. The event_key is an opaque event UUID.
CREATE TABLE public.push_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
  event_kind text NOT NULL CHECK(event_kind IN ('new_lead','message','reminder')),
  event_key uuid NOT NULL,
  target_path text NOT NULL CHECK(target_path IN ('/app/leads','/app/notifications','/app/reminders')),
  status text NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','failed','expired','skipped')),
  attempts integer NOT NULL DEFAULT 0 CHECK(attempts >= 0),
  lease_id uuid,
  leased_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  UNIQUE(subscription_id,event_kind,event_key)
);
ALTER TABLE public.push_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_outbox FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.push_outbox TO service_role;
CREATE INDEX push_outbox_queue_idx ON public.push_outbox(created_at,id)
  WHERE status IN ('queued','sending');

CREATE TABLE public.push_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK(id),
  worker_secret text NOT NULL DEFAULT (md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text)),
  function_url text NOT NULL DEFAULT 'https://ysghtkallwuoodwqgkjm.supabase.co/functions/v1/push-delivery'
);
INSERT INTO public.push_settings(id) VALUES(true) ON CONFLICT DO NOTHING;
ALTER TABLE public.push_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_settings FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.push_settings TO service_role;

CREATE OR REPLACE FUNCTION public.queue_push_notification() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_kind text; v_path text;
BEGIN
  IF NEW.title = 'A follow-up reminder is due' THEN
    v_kind := 'reminder'; v_path := '/app/reminders';
  ELSIF NEW.title IN (
    'A professional sent you a message',
    'A customer sent you a message',
    'A customer updated a quote'
  ) THEN
    v_kind := 'message'; v_path := '/app/notifications';
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.push_outbox(user_id,subscription_id,event_kind,event_key,target_path)
  SELECT s.user_id,s.id,v_kind,NEW.id,v_path
  FROM public.push_subscriptions s
  JOIN public.notification_preferences np ON np.user_id=s.user_id
  WHERE s.user_id=NEW.user_id
    AND CASE v_kind
      WHEN 'message' THEN np.push_messages
      WHEN 'reminder' THEN np.push_reminders
      ELSE false
    END
  ON CONFLICT(subscription_id,event_kind,event_key) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_push_notification() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS queue_push_notification ON public.notifications;
CREATE TRIGGER queue_push_notification AFTER INSERT ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.queue_push_notification();

CREATE OR REPLACE FUNCTION public.queue_push_new_lead() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_burst boolean;
BEGIN
  SELECT count(*) > 30 INTO v_burst
  FROM public.leads WHERE created_at > now() - interval '10 minutes';
  IF COALESCE(v_burst,false) THEN RETURN NEW; END IF;

  INSERT INTO public.push_outbox(user_id,subscription_id,event_kind,event_key,target_path)
  SELECT DISTINCT s.user_id,s.id,'new_lead',NEW.id,'/app/leads'
  FROM public.provider_services ps
  JOIN public.provider_profiles pp ON pp.user_id=ps.user_id
  JOIN public.push_subscriptions s ON s.user_id=ps.user_id
  JOIN public.notification_preferences np ON np.user_id=ps.user_id
  WHERE lower(btrim(ps.title))=lower(btrim(NEW.category))
    AND np.push_new_leads
    AND (NOT COALESCE(pp.match_service_area_only,false)
      OR lower(COALESCE(pp.service_area_city,''))=lower(COALESCE(NEW.city,'')))
  ORDER BY s.user_id,s.id
  LIMIT 50
  ON CONFLICT(subscription_id,event_kind,event_key) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.queue_push_new_lead() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS queue_push_new_lead ON public.leads;
CREATE TRIGGER queue_push_new_lead AFTER INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.queue_push_new_lead();

CREATE OR REPLACE FUNCTION public.claim_push_batch(p_limit integer DEFAULT 50)
RETURNS TABLE(
  id uuid, lease_id uuid, endpoint text, p256dh text, auth text,
  event_kind text, target_path text
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.push_outbox q SET
    status=CASE
      WHEN q.created_at < now()-interval '2 days' OR q.attempts >= 8 THEN 'failed'
      ELSE 'skipped'
    END,
    lease_id=NULL,leased_at=NULL
  WHERE q.status IN ('queued','sending') AND (
    q.created_at < now()-interval '2 days' OR q.attempts >= 8
    OR NOT EXISTS (
      SELECT 1 FROM public.push_subscriptions s
      JOIN public.notification_preferences np ON np.user_id=s.user_id
      WHERE s.id=q.subscription_id AND s.user_id=q.user_id
        AND CASE q.event_kind
          WHEN 'new_lead' THEN np.push_new_leads
          WHEN 'message' THEN np.push_messages
          WHEN 'reminder' THEN np.push_reminders
          ELSE false
        END
    )
  );

  RETURN QUERY
  WITH picked AS (
    SELECT q.id FROM public.push_outbox q
    WHERE q.status='queued'
      OR (q.status='sending' AND q.leased_at < now()-interval '5 minutes')
    ORDER BY q.created_at,q.id
    LIMIT LEAST(GREATEST(p_limit,1),50)
    FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.push_outbox q
    SET status='sending',lease_id=gen_random_uuid(),leased_at=now(),attempts=q.attempts+1
    FROM picked p WHERE q.id=p.id
    RETURNING q.id,q.subscription_id,q.lease_id,q.event_kind,q.target_path
  )
  SELECT c.id,c.lease_id,s.endpoint,s.p256dh,s.auth,c.event_kind,c.target_path
  FROM claimed c JOIN public.push_subscriptions s ON s.id=c.subscription_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.authorize_push_delivery(p_id uuid,p_lease_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS(
    SELECT 1 FROM public.push_outbox q
    JOIN public.push_subscriptions s ON s.id=q.subscription_id AND s.user_id=q.user_id
    JOIN public.notification_preferences np ON np.user_id=q.user_id
    WHERE q.id=p_id AND q.lease_id=p_lease_id AND q.status='sending'
      AND CASE q.event_kind
        WHEN 'new_lead' THEN np.push_new_leads
        WHEN 'message' THEN np.push_messages
        WHEN 'reminder' THEN np.push_reminders
        ELSE false
      END
  );
$$;

CREATE OR REPLACE FUNCTION public.complete_push_delivery(p_id uuid,p_lease_id uuid,p_outcome text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_subscription uuid;
BEGIN
  IF p_outcome IS NULL OR p_outcome NOT IN ('sent','retry','expired','failed','skipped') THEN
    RAISE EXCEPTION 'Invalid push delivery outcome';
  END IF;
  UPDATE public.push_outbox q SET
    status=CASE p_outcome
      WHEN 'sent' THEN 'sent'
      WHEN 'expired' THEN 'expired'
      WHEN 'failed' THEN 'failed'
      WHEN 'skipped' THEN 'skipped'
      WHEN 'retry' THEN CASE
        WHEN q.attempts < 8 AND q.created_at >= now()-interval '2 days' THEN 'queued'
        ELSE 'failed'
      END
    END,
    sent_at=CASE WHEN p_outcome='sent' THEN now() ELSE q.sent_at END,
    lease_id=NULL,leased_at=NULL
  WHERE q.id=p_id AND q.lease_id=p_lease_id AND q.status='sending'
  RETURNING q.subscription_id INTO v_subscription;
  IF NOT FOUND THEN RETURN false; END IF;
  IF p_outcome='expired' THEN
    DELETE FROM public.push_subscriptions WHERE id=v_subscription;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_push_batch(integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.authorize_push_delivery(uuid,uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.complete_push_delivery(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_push_batch(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.authorize_push_delivery(uuid,uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_push_delivery(uuid,uuid,text) TO service_role;

CREATE OR REPLACE FUNCTION public.kick_push_worker() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE settings public.push_settings%ROWTYPE;
BEGIN
  SELECT * INTO settings FROM public.push_settings WHERE id=true;
  IF NOT FOUND THEN RETURN; END IF;
  BEGIN
    EXECUTE 'SELECT net.http_post(url := $1, headers := $2, body := $3)'
      USING settings.function_url,
        jsonb_build_object('Content-Type','application/json','x-flexs-worker',settings.worker_secret),
        '{}'::jsonb;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
END;
$$;
REVOKE ALL ON FUNCTION public.kick_push_worker() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.kick_push_worker_trigger() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.kick_push_worker();
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.kick_push_worker_trigger() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS kick_push_worker ON public.push_outbox;
CREATE TRIGGER kick_push_worker AFTER INSERT ON public.push_outbox
  FOR EACH STATEMENT EXECUTE FUNCTION public.kick_push_worker_trigger();

DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS pg_net; EXCEPTION WHEN OTHERS THEN NULL; END $$;
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  PERFORM cron.unschedule('flexs-push-retries') FROM cron.job WHERE jobname='flexs-push-retries';
  PERFORM cron.schedule(
    'flexs-push-retries','*/5 * * * *',
    'SELECT public.kick_push_worker() WHERE EXISTS (SELECT 1 FROM public.push_outbox WHERE status IN (''queued'',''sending''))'
  );
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

COMMIT;
