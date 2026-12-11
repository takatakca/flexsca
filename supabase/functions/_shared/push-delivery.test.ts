import { assertEquals } from "jsr:@std/assert@1";
import { pushErrorOutcome, trustedPushEndpoint } from "./push-delivery.ts";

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

Deno.test("only canonical delivery paths on supported Web Push hosts are accepted", () => {
  for (const url of [
    "https://fcm.googleapis.com/fcm/send/example",
    "https://updates.push.services.mozilla.com/wpush/v2/example",
    "https://web.push.apple.com/example",
  ]) assertEquals(trustedPushEndpoint(url), true);
  for (const url of [
    "not a URL", "https://localhost/abc", "https://127.0.0.1/private", "https://[::1]/",
    "https://fcm.googleapis.com@invalid.example/fcm/send/abc", "https://user@fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com.invalid.example/fcm/send/abc", "https://web.push.apple.com:8443/abc",
    "http://web.push.apple.com/token", "https://fcm.googleapis.com/other/api",
    "https://updates.push.services.mozilla.com/wpush/v2/token#ignore", "https://web.push.apple.com/",
  ]) assertEquals(trustedPushEndpoint(url), false);
});
