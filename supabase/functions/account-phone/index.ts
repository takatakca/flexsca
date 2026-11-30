import { createClient } from "npm:@supabase/supabase-js@2.95.3";
import { codeHash, northAmericanNumber, sixDigits } from "../_shared/calls.ts";

// The phone on the account. A number counts only after its owner typed the code FLEXS texted to it.
// Calls through FLEXS ring that number only, and the FLEXS line accepts calls from that number only.
// Needs the same three secrets as calls: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: userError } = await asUser.auth.getUser(authHeader.replace("Bearer ", ""));
  if (userError || !userData?.user) return json({ error: "Unauthorized" }, 401);
  const userId = userData.user.id;

  const sid = (Deno.env.get("TWILIO_ACCOUNT_SID") ?? "").trim();
  const token = (Deno.env.get("TWILIO_AUTH_TOKEN") ?? "").trim();
  const from = northAmericanNumber(Deno.env.get("TWILIO_FROM_NUMBER") ?? "");
  const enabled = sid.length > 0 && token.length > 0 && from !== null;

  const body = await req.json().catch(() => null);
  if (body?.task === "status") return json({ enabled, line: enabled ? from : null }, 200);
  if (!enabled) return json({ error: "Phone confirmation is not enabled", code: "not_enabled" }, 503);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  if (body?.task === "start") {
    const phone = northAmericanNumber(body.phone);
    if (!phone) return json({ error: "Enter a valid Canadian or US mobile number", code: "bad_number" }, 400);
    const code = sixDigits();
    const { error } = await admin.rpc("start_account_phone", { p_user_id: userId, p_phone: phone, p_code_hash: await codeHash(serviceKey, userId, code) });
    if (error) return json({ error: error.code === "P0001" ? error.message : "Unable to send the code" }, error.code === "P0001" ? 409 : 500);
    try {
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: "POST",
        headers: { Authorization: `Basic ${btoa(`${sid}:${token}`)}`, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ To: phone, From: from!, Body: `FLEXS : votre code est ${code}. Your code is ${code}. Ne le partagez pas / Do not share it.` }),
      });
      if (!response.ok) { console.error("account-phone text refused", response.status); return json({ error: "The code could not be sent to this number. Check it and try again." }, 502); }
    } catch (error) {
      console.error("account-phone text failed", error instanceof Error ? error.name : "unknown");
      return json({ error: "The code could not be sent. Try again shortly." }, 502);
    }
    return json({ sent: true }, 200);
  }

  if (body?.task === "confirm") {
    if (typeof body.code !== "string" || !/^\d{6}$/.test(body.code)) return json({ error: "Enter the six digits of the code", code: "wrong" }, 400);
    const { data, error } = await admin.rpc("confirm_account_phone", { p_user_id: userId, p_code_hash: await codeHash(serviceKey, userId, body.code) });
    if (error) return json({ error: error.code === "P0001" ? error.message : "Unable to confirm the code" }, error.code === "P0001" ? 409 : 500);
    if (data === "confirmed") return json({ confirmed: true }, 200);
    return json({ error: data === "wrong" ? "That code is not right. Check the text message and try again." : "The code has expired. Ask for a new one.", code: data }, 400);
  }
  return json({ error: "Invalid request" }, 400);
});
