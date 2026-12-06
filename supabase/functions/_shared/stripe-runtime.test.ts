import Stripe from 'npm:stripe@17.7.0';

Deno.test('Stripe signature verification runs with Deno Web Crypto', async () => {
  // Explicit test fixtures; no external request or real payment credential.
  const sdk = new Stripe('sk_test_fixture_only', { apiVersion: '2025-02-24.acacia' });
  const payload = JSON.stringify({ id: 'evt_fixture', object: 'event', type: 'checkout.session.completed', data: { object: {} } });
  const secret = 'whsec_fixture_only';
  const signature = await sdk.webhooks.generateTestHeaderStringAsync({ payload, secret });
  const event = await sdk.webhooks.constructEventAsync(payload, signature, secret);
  if (event.id !== 'evt_fixture') throw new Error('Verified event differs');
  let rejected = false;
  try { await sdk.webhooks.constructEventAsync(payload, signature, 'different_fixture_secret'); }
  catch { rejected = true; }
  if (!rejected) throw new Error('Invalid signature was accepted');
});

import { handleStripeWebhook } from '../stripe-webhook/handler.ts';

Deno.test('signed reversals resolve a local checkout, ignore other products and retry incomplete work', async (t) => {
  const sdk = new Stripe('sk_test_fixture_only', { apiVersion: '2025-02-24.acacia' });
  const settings: Record<string, string> = {
    STRIPE_SECRET_KEY: 'sk_test_fixture_only', STRIPE_WEBHOOK_SECRET: 'whsec_fixture_only',
    SUPABASE_URL: 'https://database.invalid', SUPABASE_SERVICE_ROLE_KEY: 'fixture-service',
  };
  type Scenario = {
    name: string; type?: string; partial?: boolean; known?: boolean; match?: boolean;
    session?: 'foreign' | 'tagged' | 'legacy'; fail?: boolean; taggedIntent?: boolean;
    status: number; calls: string[];
  };
  const cases: Scenario[] = [
    { name: 'known full refund', known:true, status:200, calls:['intent'] },
    { name: 'partial refund', partial:true, status:200, calls:[] },
    { name: 'dispute before confirmation', type:'charge.dispute.created', session:'legacy', match:true, status:200, calls:['intent','stripe-session','checkout'] },
    { name: 'foreign session', session:'foreign', status:200, calls:['intent','stripe-session','checkout'] },
    { name: 'direct payment from another product', status:200, calls:['intent','stripe-session','stripe-intent'] },
    { name: 'tagged payment with temporarily missing session', taggedIntent:true, status:503, calls:['intent','stripe-session','stripe-intent'] },
    { name: 'tagged session missing locally', session:'tagged', status:503, calls:['intent','stripe-session','checkout'] },
    { name: 'legacy session missing locally', session:'legacy', status:503, calls:['intent','stripe-session','checkout'] },
    { name: 'database error', fail:true, status:503, calls:['intent'] },
  ];
  for (const scenario of cases) await t.step(scenario.name, async () => {
    const calls: string[] = [];
    const eventType = scenario.type ?? 'charge.refunded';
    const body = JSON.stringify({id:'evt_fixture', type:eventType, data:{object:{
      payment_intent:'pi_fixture', amount:1900, amount_refunded:scenario.partial ? 500 : 1900,
    }}});
    const signature = await sdk.webhooks.generateTestHeaderStringAsync({payload:body, secret:settings.STRIPE_WEBHOOK_SECRET});
    const response = await handleStripeWebhook(new Request('https://webhook.invalid', {
      method:'POST', headers:{'stripe-signature':signature}, body,
    }), (name) => settings[name], async (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      if (url.hostname === 'database.invalid' && url.pathname === '/rest/v1/rpc/reconcile_credit_reversal') {
        const args = await request.json();
        const kind = eventType === 'charge.dispute.created' ? 'disputed' : 'refunded';
        if (args.p_payment_intent_id !== 'pi_fixture' || args.p_kind !== kind) throw new Error('Wrong RPC arguments');
        calls.push(args.p_session_id === null ? 'intent' : args.p_session_id === 'cs_fixture' ? 'checkout' : 'bad-session');
        if (scenario.fail) return Response.json({message:'temporary failure'}, {status:500});
        return Response.json(args.p_session_id === null ? !!scenario.known : !!scenario.match);
      }
      if (url.hostname === 'api.stripe.com' && url.pathname === '/v1/checkout/sessions' && url.searchParams.get('payment_intent') === 'pi_fixture') {
        calls.push('stripe-session');
        const metadata = scenario.session === 'tagged' ? {flexs_product:'credits'}
          : scenario.session === 'legacy' ? {package_id:'pack_20',credits:'20',user_id:'fixture-pro'} : {};
        return Response.json({object:'list', has_more:false, data:scenario.session
          ? [{id:'cs_fixture', client_reference_id:'fixture-pro', metadata}] : []});
      }
      if (url.hostname === 'api.stripe.com' && url.pathname === '/v1/payment_intents/pi_fixture') {
        calls.push('stripe-intent');
        return Response.json({id:'pi_fixture', metadata:scenario.taggedIntent ? {flexs_product:'credits'} : {}});
      }
      calls.push('unexpected');
      return Response.json({error:{message:'Unexpected fixture request'}}, {status:400});
    });
    if (response.status !== scenario.status || calls.join() !== scenario.calls.join()) {
      throw new Error(`Expected ${scenario.status} [${scenario.calls}], received ${response.status} [${calls}]`);
    }
  });
});
