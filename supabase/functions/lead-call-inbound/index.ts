import { createClient } from "npm:@supabase/supabase-js@2.95.3";
import { askCodeTwiml, callState, connectTwiml, northAmericanNumber, refuseTwiml, sameSignature, twilioSignature } from "../_shared/calls.ts";

// The FLEXS line. A professional or a customer calls it, enters the six-digit connection code of a request,
// and is connected to the other side. The call is accepted only from the phone on the professional's account
// or from the customer's phone (the one confirmed on their account, otherwise the number given on the request);
// neither side sees the other's number.
// Set this function's address as the voice webhook (POST) of the Twilio number.
// Every request must carry a valid Twilio signature; anything else is refused.
const twiml = (body: string) => new Response(body, { status: 200, headers: { "Content-Type": "text/xml; charset=utf-8" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const token = (Deno.env.get("TWILIO_AUTH_TOKEN") ?? "").trim();
  const line = northAmericanNumber(Deno.env.get("TWILIO_FROM_NUMBER") ?? "");
  if (!token || !line) return new Response("Not configured", { status: 503 });

  const raw = await req.text();
  if (raw.length > 20_000) return new Response("Too large", { status: 413 });
  const params: Record<string, string> = {};
  for (const [key, value] of new URLSearchParams(raw)) params[key] = value;

  const base = `${Deno.env.get("SUPABASE_URL")}/functions/v1/lead-call-inbound`;
  const query = new URL(req.url).search;
  const expected = await twilioSignature(token, `${base}${query}`, params);
  if (!sameSignature(expected, req.headers.get("X-Twilio-Signature") ?? "")) return new Response("Forbidden", { status: 403 });

  const search = new URLSearchParams(query);
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const sid = /^CA[0-9a-f]{32}$/i.test(params.CallSid ?? "") ? params.CallSid : null;

  // The bridged call ended: keep its outcome in the call log.
  if (search.get("step") === "ended") {
    const state = callState(params.DialCallStatus ?? "") ?? "completed";
    const duration = /^\d{1,6}$/.test(params.DialCallDuration ?? "") ? Number(params.DialCallDuration) : null;
    if (sid) await admin.rpc("record_lead_call", { p_call_id: null, p_provider_sid: sid, p_status: state, p_duration: duration });
    return twiml(`<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>`);
  }

  const from = northAmericanNumber(params.From ?? "");
  if (!from || !sid) return twiml(refuseTwiml());
  const attempt = Math.min(3, Math.max(1, Number(search.get("attempt")) || 0));
  const digits = params.Digits ?? "";
  if (!search.has("attempt")) return twiml(askCodeTwiml(base, 1));
  if (!/^\d{6}$/.test(digits)) return twiml(attempt >= 3 ? refuseTwiml() : askCodeTwiml(base, attempt + 1));

  const { data, error } = await admin.rpc("resolve_inbound_call", { p_from: from, p_code: digits, p_provider_sid: sid });
  if (error) { console.error("lead-call-inbound failed", error.code); return twiml(refuseTwiml()); }
  const match = Array.isArray(data) ? data[0] : data;
  const dial = northAmericanNumber(match?.dial_phone);
  if (!match?.call_id || !dial) return twiml(attempt >= 3 ? refuseTwiml() : askCodeTwiml(base, attempt + 1));
  return twiml(connectTwiml(dial, line, `${base}?step=ended`));
});
