export const CREDIT_PACKAGES: Record<string, { credits: number; amountCents: number; label: string }> = {
  pack_20: { credits: 20, amountCents: 1900, label: '20 Credits' },
  pack_50: { credits: 50, amountCents: 3900, label: '50 Credits' },
  pack_120: { credits: 120, amountCents: 7900, label: '120 Credits' },
};

export function allowedCheckoutOrigin(value: unknown, configured: string): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    const allowed = configured.split(',').map(s => s.trim()).filter(Boolean);
    return url.protocol === 'https:' && allowed.includes(url.origin) ? url.origin : null;
  } catch { return null; }
}

export interface CheckoutPayment {
  payment_status: string;
  mode: string | null;
  amount_total: number | null;
  currency: string | null;
  metadata: Record<string, string> | null;
}

export function verifiedCreditPayment(session: CheckoutPayment) {
  const pkg = CREDIT_PACKAGES[session.metadata?.package_id ?? ''];
  const userId = session.metadata?.user_id;
  if (session.payment_status !== 'paid' || session.mode !== 'payment' || !pkg || !userId
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)
    || session.metadata?.credits !== String(pkg.credits)
    || session.amount_total !== pkg.amountCents || session.currency !== 'cad') return null;
  return { userId, credits: pkg.credits, amountCents: pkg.amountCents, currency: 'cad' };
}

interface ReversalCheckout {
  id: string;
  metadata: Record<string, string> | null;
  client_reference_id: string | null;
}

/** Resolve through Stripe only if fulfillment has not yet associated the intent locally. */
export async function reconcileReversal(
  apply: (sessionId: string | null) => Promise<boolean>,
  findCheckout: () => Promise<ReversalCheckout | null>,
): Promise<void> {
  if (await apply(null)) return;
  const session = await findCheckout();
  if (!session || await apply(session.id)) return;
  const metadata = session.metadata;
  // Older FLEXS sessions predate the explicit product tag.
  const legacyCredits = session.client_reference_id && session.client_reference_id === metadata?.user_id
    && Object.prototype.hasOwnProperty.call(CREDIT_PACKAGES, metadata.package_id) && /^\d+$/.test(metadata.credits ?? '');
  if (metadata?.flexs_product === 'credits' || legacyCredits) {
    throw new Error('FLEXS checkout awaiting reconciliation');
  }
}
