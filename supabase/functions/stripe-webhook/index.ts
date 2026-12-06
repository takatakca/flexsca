import { handleStripeWebhook } from "./handler.ts";

Deno.serve((request: Request) => handleStripeWebhook(request, (name) => Deno.env.get(name)));
