import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { adminReports, adminResolveReport, reasonLabel } from "@/lib/reports";
import { dateLocale } from "@/lib/dates";

/** Reports customers and professionals sent about each other, waiting for a decision. */
export default function AdminReports() {
  const client = useQueryClient();
  const { data, error, isLoading } = useQuery({ queryKey: ["admin-reports"], queryFn: adminReports });
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const decide = async (id: string, uphold: boolean) => {
    setBusy(true); setFailure("");
    try { await adminResolveReport(id, uphold, notes[id] ?? ""); await client.invalidateQueries({ queryKey: ["admin-reports"] }); }
    catch (e) { setFailure((e as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <section>
      <h3 className="text-xl font-semibold mb-4">Reports between customers and professionals</h3>
      {failure && <p role="alert" className="mb-3 text-destructive">{failure}</p>}
      {isLoading ? <p role="status">Loading reports…</p> : error ? <p role="alert">{(error as Error).message}</p>
        : !data?.length ? <p className="text-muted-foreground">No reports waiting.</p>
        : <div className="space-y-3">{data.map(report => (
          <div key={report.report_id} className="p-4 border rounded-fx-md">
            <p className="font-medium">{reasonLabel(report.reason)} · {report.category} · {new Date(report.created_at).toLocaleDateString(dateLocale())}</p>
            <p className="text-sm text-muted-foreground">{report.reported_side === "customer" ? "Customer reported" : "Professional reported"}: <span translate="no">{report.reported_name || "—"} {report.reported_email ? `(${report.reported_email})` : ""}</span>. Sent by <span translate="no">{report.reporter_email || "—"}</span>. Reports upheld before against this person: {report.upheld_before}.</p>
            {report.details && <p className="text-sm whitespace-pre-wrap mt-2" translate="no">{report.details}</p>}
            <label htmlFor={`report-note-${report.report_id}`} className="mt-3 block text-sm">Note for the file</label>
            <input id={`report-note-${report.report_id}`} maxLength={1000} value={notes[report.report_id] ?? ""} onChange={event => setNotes(current => ({ ...current, [report.report_id]: event.target.value }))} className="mt-1 h-11 w-full rounded-fx-xs border border-fx-line bg-white px-3" />
            <div className="flex gap-2 mt-3">
              <Button size="sm" disabled={busy} onClick={() => void decide(report.report_id, true)}>Uphold</Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void decide(report.report_id, false)}>Dismiss</Button>
            </div>
          </div>))}</div>}
    </section>
  );
}
