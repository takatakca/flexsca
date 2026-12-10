export type PushDeliveryOutcome = "expired" | "retry" | "failed";

export function pushErrorOutcome(statusCode: number): PushDeliveryOutcome {
  if (statusCode === 404 || statusCode === 410) return "expired";
  if (!Number.isFinite(statusCode) || statusCode === 0 || statusCode === 408
    || statusCode === 425 || statusCode === 429 || statusCode >= 500) return "retry";
  return "failed";
}
