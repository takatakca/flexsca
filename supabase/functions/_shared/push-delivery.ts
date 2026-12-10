export type PushDeliveryOutcome = "expired" | "retry" | "failed";

export function pushErrorOutcome(statusCode: number): PushDeliveryOutcome {
  if (statusCode === 404 || statusCode === 410) return "expired";
  if (!Number.isFinite(statusCode) || statusCode === 0 || statusCode === 408
    || statusCode === 425 || statusCode === 429 || statusCode >= 500) return "retry";
  return "failed";
}

/** The endpoint is supplied by an account. A valid HTTPS URL alone is insufficient.
 * Accept canonical delivery URLs only. Pass exactly the checked value to the sender.
 */
export function trustedPushEndpoint(value: string): boolean {
  if (value.length > 2048 || !value.startsWith("https://") || /[\s\\#]/u.test(value)) return false;
  try {
    const url = new URL(value);
    if (url.href !== value || url.username || url.password || url.port || url.pathname === "/") return false;
    const host = url.hostname;
    if (host === "fcm.googleapis.com") return /^\/(?:fcm|wp)\/send\/[^/]+$/.test(url.pathname);
    if (host === "updates.push.services.mozilla.com") return /^\/(?:w?push)\/v[12]\/[^/]+$/.test(url.pathname);
    if (host === "web.push.apple.com") return /^\/[^/]+$/.test(url.pathname);
    return false;
  } catch {
    return false;
  }
}
