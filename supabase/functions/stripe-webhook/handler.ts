import { reconcileReversal, verifiedCreditPayment } from "../_shared/payment-policy.ts";
import { createClient } from "npm:@supabase/supabase-js@2.95.3";
import Stripe from "npm:stripe@17.7.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

export async function handleStripeWebhook(
  req: Request,
  getEnv: (name: string) => string | undefined,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  // Until both Stripe secrets are set, answer plainly instead of failing with an unhandled error.
  const stripeKey = getEnv("STRIPE_SECRET_KEY");
  const webhookSecret = getEnv("STRIPE_WEBHOOK_SECRET");
  if (!stripeKey || !webhookSecret) {
    console.error("Stripe webhook not configured");
    return new Response("Not configured", { status: 503 });
  }
  const stripe = new Stripe(stripeKey, {
    apiVersion: "2025-02-24.acacia",
    httpClient: Stripe.createFetchHttpClient(fetcher),
  });

  const serviceClient = () => createClient(
    getEnv("SUPABASE_URL")!, getEnv("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: fetcher },
    }
  );
  let event: Stripe.Event;
  try {
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      return new Response("Missing stripe-signature header", { status: 400 });
    }

    // Verify webhook signature
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
  } catch {
    return new Response("Invalid webhook", { status: 400 });
  }

  try {

    if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
      const session = event.data.object as Stripe.Checkout.Session;

      // Delayed payment methods may complete checkout before money settles.
      if (session.payment_status !== "paid") return new Response(JSON.stringify({ received: true }), { headers: { "Content-Type": "application/json" } });
      const payment = verifiedCreditPayment(session);
      if (!payment) return new Response("Invalid credit payment", { status: 400 });
      const { userId, credits, amountCents, currency } = payment;

      // Use service role client
      const supabase = serviceClient();

      // Call atomic fulfillment function
      const { data: fulfilled, error } = await supabase.rpc("fulfill_credit_purchase", {
        p_user_id: userId,
        p_session_id: session.id,
        p_payment_intent_id: typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id || null,
        p_credits: credits,
        p_amount_cents: amountCents,
        p_currency: currency,
      });

      if (error) {
        console.error("Credit fulfillment failed");
        return new Response(JSON.stringify({ error: "Credit fulfillment failed" }), { status: 500 });
      }

      console.log(`Credit fulfillment completed: ${fulfilled}`);
    }

    // Money taken back: remove the credits it bought. A dispute also freezes the wallet.
    if (event.type === "charge.refunded" || event.type === "charge.dispute.created") {
      const object = event.data.object as Stripe.Charge | Stripe.Dispute;
      const intent = typeof object.payment_intent === "string" ? object.payment_intent : object.payment_intent?.id;
      // Partial refunds are handled by an administrator; only a full refund reverses credits.
      const full = event.type === "charge.dispute.created" || (object as Stripe.Charge).amount_refunded === (object as Stripe.Charge).amount;
      if (intent && full) {
        const supabase = serviceClient();
        const kind = event.type === "charge.refunded" ? "refunded" : "disputed";
        await reconcileReversal(async (sessionId) => {
          const { data, error } = await supabase.rpc("reconcile_credit_reversal", {
            p_payment_intent_id: intent, p_kind: kind, p_session_id: sessionId,
          });
          if (error || typeof data !== "boolean") throw new Error("Credit reversal failed");
          return data;
        }, async () => {
          const sessions = await stripe.checkout.sessions.list({ payment_intent: intent, limit: 1 });
          const session = sessions.data[0];
          if (session) return session;
          // A non-Checkout charge can belong to another product on the shared account.
          const payment = await stripe.paymentIntents.retrieve(intent);
          if (payment.metadata.flexs_product === "credits") throw new Error("Checkout not visible yet");
          return null;
        });
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    console.error("Stripe event processing failed");
    return new Response("Retry event processing", { status: 503 });
  }
}
