import { supabase } from "@/integrations/supabase/client";

/** State of the phone service and of the phone on the signed-in account. */
export interface PhoneService { enabled: boolean; line: string | null }

let servicePromise: Promise<PhoneService> | null = null;
/** Asks once per visit whether the phone service is switched on, and what the FLEXS number is. */
export function phoneService(): Promise<PhoneService> {
  servicePromise ??= supabase.functions.invoke("account-phone", { body: { task: "status" } })
    .then(({ data, error }) => (!error && data?.enabled === true ? { enabled: true, line: typeof data.line === "string" ? data.line : null } : { enabled: false, line: null }),
      () => ({ enabled: false, line: null }));
  return servicePromise;
}

export interface AccountPhone { phone: string | null; verified_at: string | null; changed_at: string | null }
export async function getAccountPhone(): Promise<AccountPhone | null> {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return null;
  // The generated types do not know this table yet.
  const { data } = await (supabase as unknown as { from: (table: string) => { select: (columns: string) => { eq: (column: string, value: string) => { maybeSingle: () => Promise<{ data: AccountPhone | null }> } } } })
    .from("account_phones").select("phone,verified_at,changed_at").eq("user_id", user.user.id).maybeSingle();
  return data ?? { phone: null, verified_at: null, changed_at: null };
}

/** The message a function returned, or a fallback. */
async function failure(error: unknown, fallback: string): Promise<string> {
  const detail = error && typeof error === "object" && "context" in error ? await (error.context as Response).json().catch(() => null) : null;
  return typeof detail?.error === "string" ? detail.error : fallback;
}

export async function sendPhoneCode(phone: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke("account-phone", { body: { task: "start", phone } });
  if (error || !data?.sent) throw new Error(await failure(error, "The code could not be sent. Try again shortly."));
}

export async function confirmPhoneCode(code: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke("account-phone", { body: { task: "confirm", code } });
  if (error || !data?.confirmed) throw new Error(await failure(error, "The code could not be confirmed. Try again."));
}

/** +15145550100 shown as 514 555-0100. */
export function showPhone(value: string | null | undefined): string {
  const digits = (value ?? "").replace(/\D/g, "").slice(-10);
  return digits.length === 10 ? `${digits.slice(0, 3)} ${digits.slice(3, 6)}-${digits.slice(6)}` : value ?? "";
}

/** 123456 shown as 123 456, easier to read aloud and to key in. */
export const showCode = (code: string) => (/^\d{6}$/.test(code) ? `${code.slice(0, 3)} ${code.slice(3)}` : code);

/** A phone link that dials the FLEXS number, waits, then keys in the code: tel:+15145550100,,123456. Null when either part is not valid. */
export function dialUri(line: string | null | undefined, code: string | null | undefined): string | null {
  return line && code && /^\+1[2-9]\d{9}$/.test(line) && /^\d{6}$/.test(code) ? `tel:${line},,${code}` : null;
}

export async function myCallCode(leadId: string): Promise<string | null> {
  const { data, error } = await (supabase.rpc as unknown as (name: string, args: Record<string, string>) => Promise<{ data: string | null; error: unknown }>)("my_call_code", { p_lead_id: leadId });
  return error ? null : data;
}

export async function myRequestCallCodes(leadId: string): Promise<Record<string, string>> {
  const { data, error } = await (supabase.rpc as unknown as (name: string, args: Record<string, string>) => Promise<{ data: { pro_id: string; code: string }[] | null; error: unknown }>)("my_request_call_codes", { p_lead_id: leadId });
  return error || !data ? {} : Object.fromEntries(data.map(row => [row.pro_id, row.code]));
}
