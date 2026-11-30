-- Due follow-up reminders used to be turned into notices only when their owner opened the app
-- (collect_due_follow_ups). This does the same for everyone from the database's scheduler, so the
-- notice, and the email that every notice queues, go out at the time the reminder was set for.
-- Same rules as the in-app path: open reminders only, once each, and nothing while the person
-- has reminders turned off (they are kept and delivered when reminders are turned back on).
CREATE OR REPLACE FUNCTION public.deliver_due_follow_ups(p_limit integer DEFAULT 500) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE reminder record; delivered integer := 0;
BEGIN
  FOR reminder IN
    SELECT r.id, r.user_id, r.lead_id FROM public.reminders r
    WHERE r.status = 'open' AND r.notified_at IS NULL AND r.remind_at <= now()
      AND COALESCE((SELECT np.reminders FROM public.notification_preferences np WHERE np.user_id = r.user_id), true)
    ORDER BY r.remind_at, r.id LIMIT LEAST(GREATEST(p_limit, 1), 2000) FOR UPDATE OF r SKIP LOCKED
  LOOP
    INSERT INTO public.notifications (user_id, lead_id, title) VALUES (reminder.user_id, reminder.lead_id, 'A follow-up reminder is due');
    UPDATE public.reminders SET notified_at = now() WHERE id = reminder.id;
    delivered := delivered + 1;
  END LOOP;
  RETURN delivered;
END;
$$;
REVOKE ALL ON FUNCTION public.deliver_due_follow_ups(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.deliver_due_follow_ups(integer) TO service_role;

-- Every five minutes when the database has pg_cron; without it the in-app path still works.
DO $$ BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  PERFORM cron.unschedule('flexs-due-reminders') FROM cron.job WHERE jobname = 'flexs-due-reminders';
  PERFORM cron.schedule('flexs-due-reminders', '*/5 * * * *', 'SELECT public.deliver_due_follow_ups() WHERE EXISTS (SELECT 1 FROM public.reminders WHERE status = ''open'' AND notified_at IS NULL AND remind_at <= now())');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;
