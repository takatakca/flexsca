import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PhoneCall } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import CallCodeDial from "@/components/CallCodeDial";
import { getAccountPhone, myCallCode, phoneService, showCode, showPhone } from "@/lib/account-phone";

/**
 * "Call through FLEXS". Two ways, both through the FLEXS number and both tied to the phone on the account:
 * FLEXS rings the professional's confirmed phone and then connects the customer, or the professional dials
 * the FLEXS number from that phone and enters the connection code of this request.
 * Shown only when the phone service is configured.
 */
export default function CallCustomer({ leadId }: { leadId: string }) {
  const [line, setLine] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [phone, setPhone] = useState<string | null | undefined>(undefined);
  const [code, setCode] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [calling, setCalling] = useState(false);

  useEffect(() => { let active = true; void phoneService().then(service => { if (active) { setEnabled(service.enabled); setLine(service.line); } }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!open) return;
    let active = true;
    void getAccountPhone().then(held => { if (active) setPhone(held?.phone ?? null); });
    void myCallCode(leadId).then(value => { if (active) setCode(value); });
    return () => { active = false; };
  }, [open, leadId]);

  if (!enabled) return null;

  const start = async () => {
    if (calling) return;
    setCalling(true);
    try {
      const { data, error } = await supabase.functions.invoke("lead-call", { body: { task: "call", leadId } });
      if (error || !data?.callId) {
        const detail = error && "context" in error ? await (error.context as Response).json().catch(() => null) : null;
        throw new Error(detail?.error ?? "The call could not be started. Try again shortly.");
      }
      toast.success("Your phone will ring in a moment. Answer it and we connect you to the customer.");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The call could not be started. Try again shortly.");
    } finally { setCalling(false); }
  };

  return (
    <div className="mt-3">
      {!open ? (
        <Button type="button" variant="outline" onClick={() => setOpen(true)} className="h-11 gap-2 rounded-fx-xs border-primary text-primary">
          <PhoneCall className="size-4" aria-hidden="true" />Call through FLEXS
        </Button>
      ) : phone === undefined ? <p role="status" className="text-sm text-fx-muted">Loading…</p>
        : phone === null ? (
        <div className="space-y-3 rounded-fx-xs border border-fx-line bg-card p-4">
          <p className="text-sm leading-6 text-fx-ink">Confirm the phone on your account first. Calls through FLEXS ring that phone only.</p>
          <div className="flex gap-2">
            <Button asChild className="h-11 rounded-fx-xs shadow-fx-button"><Link to="/app/settings/account">Confirm my phone</Link></Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="h-11 rounded-fx-xs">Cancel</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-fx-xs border border-fx-line bg-card p-4">
          <p className="text-sm leading-6 text-fx-ink">We ring your phone, <span translate="no">{showPhone(phone)}</span>, then connect you to the customer. The customer sees the FLEXS number, not yours. Calls are not recorded.</p>
          <div className="flex gap-2">
            <Button type="button" onClick={start} disabled={calling} className="h-11 gap-2 rounded-fx-xs shadow-fx-button"><PhoneCall className="size-4" aria-hidden="true" />{calling ? "Calling…" : "Call me now"}</Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="h-11 rounded-fx-xs">Cancel</Button>
          </div>
          {line && code && <p className="border-t border-fx-line pt-3 text-sm leading-6 text-fx-secondary">Or call <a href={`tel:${line}`} translate="no" className="text-primary underline">{showPhone(line)}</a> from that phone and enter the code <strong translate="no" className="text-fx-ink">{showCode(code)}</strong>.</p>}
          {line && code && <CallCodeDial line={line} code={code} />}
        </div>
      )}
    </div>
  );
}
