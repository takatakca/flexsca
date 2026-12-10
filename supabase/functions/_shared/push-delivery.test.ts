import { assertEquals } from "jsr:@std/assert@1";
import { pushErrorOutcome } from "./push-delivery.ts";

Deno.test("404 and 410 retire an expired push subscription", () => {
  assertEquals(pushErrorOutcome(404), "expired");
  assertEquals(pushErrorOutcome(410), "expired");
});
Deno.test("network and transient push-service failures are retried", () => {
  for (const status of [0, 408, 425, 429, 500, 503]) assertEquals(pushErrorOutcome(status), "retry");
});
Deno.test("permanent request failures are not retried", () => {
  for (const status of [400, 401, 403]) assertEquals(pushErrorOutcome(status), "failed");
});
