import { supabase } from "@/integrations/supabase/client";

/** Reasons a customer or a professional can give when reporting the other side of a request. */
export const REPORT_REASONS = [
  ["no_show", "Did not show up or stopped answering"],
  ["abusive", "Rude, threatening or abusive"],
  ["fraud", "Fraud or false identity"],
  ["off_platform", "Asked to pay or deal outside FLEXS"],
  ["fake_request", "Not a real request"],
  ["other", "Something else"],
] as const;
export type ReportReason = typeof REPORT_REASONS[number][0];
export const reasonLabel = (reason: string) => REPORT_REASONS.find(([key]) => key === reason)?.[1] ?? reason;

// The generated types do not know these functions yet. Bound to the client: called bare, `rpc` loses the client and throws.
const rpc = supabase.rpc.bind(supabase) as unknown as (name: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string; code?: string } | null }>;
const KNOWN = new Set(["42501", "22023", "P0001", "P0002"]);

/** Reports the other side of a request. `proId` is given by a customer, left empty by a professional. */
export async function reportCounterpart(leadId: string, proId: string | null, reason: ReportReason, details: string): Promise<void> {
  const { error } = await rpc("report_counterpart", { p_lead_id: leadId, p_pro_id: proId, p_reason: reason, p_details: details });
  // PGRST202: the backend does not have the reporting function yet (web code deployed before its database part).
  if (error?.code === "PGRST202") throw new Error("Reports are not switched on yet. Please write to us through Support.");
  if (error) throw new Error(KNOWN.has(error.code ?? "") ? error.message : "The report could not be sent. Try again shortly.");
}

export interface OpenReport { report_id: string; created_at: string; lead_id: string; category: string; reported_side: "customer" | "professional"; reason: string; details: string; reporter_email: string | null; reported_email: string | null; reported_name: string | null; upheld_before: number }
export async function adminReports(): Promise<OpenReport[]> {
  const { data, error } = await rpc("admin_reports");
  if (error) throw new Error("The reports could not be loaded.");
  return (data ?? []) as OpenReport[];
}
export async function adminResolveReport(reportId: string, uphold: boolean, note: string): Promise<void> {
  const { error } = await rpc("admin_resolve_report", { p_report_id: reportId, p_uphold: uphold, p_note: note });
  if (error) throw new Error(KNOWN.has(error.code ?? "") ? error.message : "The decision could not be saved.");
}
