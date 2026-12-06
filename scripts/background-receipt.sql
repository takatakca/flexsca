-- In psql set reminder_id to the reminder under review. The collectors stamp both rows
-- with transaction time. Multiple notices for this account, lead and instant are ambiguous.
WITH target AS (
  SELECT user_id, lead_id, remind_at, notified_at FROM public.reminders WHERE id=:'reminder_id'::uuid
), notices AS (
  SELECT n.id, n.user_id FROM target r JOIN public.notifications n
    ON n.user_id=r.user_id AND n.lead_id=r.lead_id AND n.created_at=r.notified_at
    AND n.title='A follow-up reminder is due'
)
SELECT now() AS checked_at, (SELECT remind_at FROM target) AS due_at,
  (SELECT notified_at FROM target) AS notified_at, count(DISTINCT n.id) AS notices,
  count(e.id) AS emails, count(e.id) FILTER (WHERE e.status='sent') AS smtp_sent,
  max(e.sent_at) AS sent_at
FROM notices n LEFT JOIN public.email_outbox e ON e.kind='notification'
  AND e.user_id=n.user_id AND e.payload->>'notification_id'=n.id::text;
