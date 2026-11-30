import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS, reportCounterpart, type ReportReason } from "@/lib/reports";

/**
 * Reports the other side of a request to the FLEXS team. The person reported is not told who reported them.
 * A customer passes the professional's id; a professional passes none (the request has one customer).
 */
export default function ReportButton({ leadId, proId = null, label }: { leadId: string; proId?: string | null; label: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !reason) return;
    setBusy(true);
    try {
      await reportCounterpart(leadId, proId, reason, details);
      toast.success("Report sent. Our team reads every report.");
      setOpen(false); setReason(""); setDetails("");
    } catch (error) { toast.error(error instanceof Error ? error.message : "The report could not be sent. Try again shortly."); } finally { setBusy(false); }
  };
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-fx-secondary underline hover:text-destructive"><Flag className="size-4" aria-hidden="true" />{label}</button>;
  return (
    <form onSubmit={send} className="mt-3 space-y-3 rounded-fx-xs border border-fx-line bg-card p-4">
      <p className="text-sm leading-6 text-fx-ink">Tell us what happened. Only the FLEXS team reads this; the other person is not told who sent it.</p>
      <label htmlFor={`report-reason-${leadId}`} className="block text-sm text-fx-ink">Reason</label>
      <select id={`report-reason-${leadId}`} required value={reason} onChange={event => setReason(event.target.value as ReportReason)} className="h-[50px] w-full rounded-fx-xs border border-fx-line bg-white px-3 text-base text-fx-ink">
        <option value="">Choose a reason</option>
        {REPORT_REASONS.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      <label htmlFor={`report-details-${leadId}`} className="block text-sm text-fx-ink">Details</label>
      <textarea id={`report-details-${leadId}`} value={details} onChange={event => setDetails(event.target.value)} maxLength={1000} rows={4} className="w-full rounded-fx-xs border border-fx-line bg-white p-3 text-base text-fx-ink" />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !reason} className="h-11 rounded-fx-xs">{busy ? "Sending…" : "Send report"}</Button>
        <Button type="button" variant="outline" className="h-11 rounded-fx-xs" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
