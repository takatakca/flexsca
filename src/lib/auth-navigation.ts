import { publicOrigin } from "@/lib/platform";

// Restrict return routes to known local pages, never an arbitrary redirect.
export function signInReturnPath(value: string | null): string | null {
  if (value === "/app/reminders") return value;
  return value && /^(?:\/my-requests(?:\/[0-9a-f-]{36})?|\/customer-notifications|\/support(?:\/[0-9a-f-]{36})?|\/business\/[a-z0-9-]{3,160}\/claim)$/i.test(value) ? value : null;
}
export function callbackUrl(search: string) {
  const next = signInReturnPath(new URLSearchParams(search).get('next'));
  return `${publicOrigin()}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ''}`;
}
