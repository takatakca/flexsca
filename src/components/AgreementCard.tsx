import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CheckCircle2, FileText, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { dateLocale } from "@/lib/dates";
import { availabilityLabel } from "@/lib/quote-compare";

interface Agreement { id: string; number: string; customer_id: string | null; pro_id: string | null; customer_name: string; pro_name: string; category: string; city: string | null; price_min: number | null; price_max: number | null; availability: string | null; terms: string; accepted_at: string; pro_done_at: string | null; customer_done_at: string | null }
// The generated types do not know this table and function yet.
const db = supabase as unknown as {
  from: (table: string) => { select: (columns: string) => { eq: (column: string, value: string) => { maybeSingle: () => Promise<{ data: Agreement | null; error: unknown }> } } };
  rpc: (name: string, args: Record<string, string>) => Promise<{ data: boolean | null; error: unknown }>;
};

/**
 * The agreement written when the customer accepted a quote: number, the two parties, the price and the
 * terms as they were at that moment. Each side marks the work completed. Shown to the two parties only.
 */
export default function AgreementCard({ leadId }: { leadId: string }) {
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data } = useQuery({
    queryKey: ["agreement", leadId],
    queryFn: async () => {
      const [{ data: agreement }, { data: user }] = await Promise.all([db.from("agreements").select("*").eq("lead_id", leadId).maybeSingle(), supabase.auth.getUser()]);
      return agreement ? { agreement, me: user.user?.id ?? null } : null;
    },
  });
  if (!data) return null;
  const { agreement, me } = data;
  const money = (value: number) => new Intl.NumberFormat(dateLocale(), { style: "currency", currency: "CAD" }).format(value);
  const price = agreement.price_min == null ? null : agreement.price_max != null && Number(agreement.price_max) !== Number(agreement.price_min)
    ? `${money(Number(agreement.price_min))} – ${money(Number(agreement.price_max))}` : money(Number(agreement.price_min));
  const mine = me === agreement.pro_id ? agreement.pro_done_at : agreement.customer_done_at;
  const complete = !!agreement.pro_done_at && !!agreement.customer_done_at;
  const done = async () => {
    if (busy) return;
    setBusy(true);
    const { error } = await db.rpc("mark_agreement_done", { p_agreement_id: agreement.id });
    setBusy(false);
    if (error) { toast.error("This could not be saved. Try again shortly."); return; }
    toast.success("Noted. Thank you.");
    await client.invalidateQueries({ queryKey: ["agreement", leadId] });
  };
  return (
    <section aria-labelledby={`agreement-${agreement.id}`} className="mb-6 rounded-fx-xs border border-primary/40 bg-card p-5 print:border-black">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id={`agreement-${agreement.id}`} className="flex items-center gap-2 text-lg text-fx-ink"><FileText className="size-5" aria-hidden="true" />Agreement <span translate="no">{agreement.number}</span></h2>
        <Button type="button" variant="outline" className="h-11 gap-2 rounded-fx-xs print:hidden" onClick={() => window.print()}><Printer className="size-4" aria-hidden="true" />Print</Button>
      </div>
      <dl className="mt-4 grid gap-3 text-sm text-fx-ink sm:grid-cols-2">
        <div><dt className="text-fx-muted">Customer</dt><dd translate="no">{agreement.customer_name}</dd></div>
        <div><dt className="text-fx-muted">Professional</dt><dd translate="no">{agreement.pro_name}</dd></div>
        <div><dt className="text-fx-muted">Service</dt><dd>{agreement.category}{agreement.city ? <span translate="no"> · {agreement.city}</span> : null}</dd></div>
        <div><dt className="text-fx-muted">Accepted on</dt><dd>{new Date(agreement.accepted_at).toLocaleDateString(dateLocale(), { year: "numeric", month: "long", day: "numeric" })}</dd></div>
        {price && <div><dt className="text-fx-muted">Price agreed</dt><dd>{price}</dd></div>}
        {agreement.availability && <div><dt className="text-fx-muted">Start</dt><dd>{availabilityLabel(agreement.availability)}</dd></div>}
      </dl>
      <p className="mt-4 text-sm text-fx-muted">What the professional offered</p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-fx-ink" translate="no">{agreement.terms}</p>
      <p className="mt-4 text-xs leading-5 text-fx-muted">This agreement is between the customer and the professional. FLEXS records it and is not a party to it; payment for the work is made between them.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3 print:hidden">
        {complete ? <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="size-5" aria-hidden="true" />Both sides confirmed the work is completed.</p>
          : mine ? <p className="flex items-center gap-2 text-sm text-fx-secondary"><CheckCircle2 className="size-5 text-success" aria-hidden="true" />You confirmed the work is completed. Waiting for the other side.</p>
          : <Button type="button" disabled={busy} onClick={done} className="h-11 rounded-fx-xs shadow-fx-button">{busy ? "Saving…" : "The work is completed"}</Button>}
      </div>
    </section>
  );
}
