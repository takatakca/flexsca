import { createClient } from "npm:@supabase/supabase-js@2.95.3";
import webpush from "npm:web-push@4.0.0";
import { sameSignature } from "../_shared/calls.ts";
import { pushErrorOutcome } from "../_shared/push-delivery.ts";

interface PushBatchRow {
  id: string;
  lease_id: string;
  event_key: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  event_kind: "new_lead" | "message" | "reminder";
  target_path: "/app/leads" | "/app/notifications" | "/app/reminders";
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json(503, { enabled: false, reason: "not_configured" });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: settings, error: settingsError } = await admin
    .from("push_settings").select("worker_secret").eq("id", true).maybeSingle();
  const presented = req.headers.get("x-flexs-worker") ?? "";
  if (settingsError || !settings?.worker_secret || !sameSignature(settings.worker_secret, presented)) {
    return json(401, { error: "Unauthorized" });
  }

  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY")?.trim() ?? "";
  const privateKey = Deno.env.get("VAPID_PRIVATE_KEY")?.trim() ?? "";
  const subject = Deno.env.get("VAPID_SUBJECT")?.trim() ?? "";
  if (!publicKey || !privateKey || !subject || !/^(mailto:|https:\/\/)/i.test(subject)) {
    return json(503, { enabled: false, reason: "push_not_configured" });
  }
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
  } catch {
    return json(503, { enabled: false, reason: "push_not_configured" });
  }

  const { data: batch, error } = await admin.rpc("claim_push_batch", { p_limit: 50 });
  if (error) {
    console.error("push-delivery claim failed", error.code);
    return json(500, { error: "Unable to claim push deliveries" });
  }

  let sent = 0, retried = 0, failed = 0, expired = 0, skipped = 0;
  for (const row of (batch ?? []) as PushBatchRow[]) {
    const { data: allowed, error: authorizationError } = await admin.rpc("authorize_push_delivery", {
      p_id: row.id, p_lease_id: row.lease_id,
    });
    if (authorizationError) {
      await admin.rpc("complete_push_delivery", {
        p_id: row.id, p_lease_id: row.lease_id, p_outcome: "retry",
      });
      retried++;
      continue;
    }
    if (allowed !== true) {
      await admin.rpc("complete_push_delivery", {
        p_id: row.id, p_lease_id: row.lease_id, p_outcome: "skipped",
      });
      skipped++;
      continue;
    }

    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify({ kind: row.event_kind, path: row.target_path }),
        {
          TTL: 3600, urgency: "normal", contentEncoding: "aes128gcm",
          topic: row.event_key.replace(/-/g, "").slice(0, 32), timeout: 10000,
        },
      );
      const { error: completionError } = await admin.rpc("complete_push_delivery", {
        p_id: row.id, p_lease_id: row.lease_id, p_outcome: "sent",
      });
      if (completionError) {
        console.error("push-delivery completion failed", completionError.code);
        failed++;
      } else sent++;
    } catch (error) {
      const statusCode = Number((error as { statusCode?: number })?.statusCode ?? 0);
      const outcome = pushErrorOutcome(statusCode);
      const { error: completionError } = await admin.rpc("complete_push_delivery", {
        p_id: row.id, p_lease_id: row.lease_id, p_outcome: outcome,
      });
      if (completionError) console.error("push-delivery retry update failed", completionError.code);
      if (outcome === "expired") expired++;
      else if (outcome === "retry") retried++;
      else failed++;
    }
  }

  return json(200, { enabled: true, sent, retried, failed, expired, skipped });
});
