import { useEffect, useState } from "react";
import { ShieldCheck, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmPhoneCode, getAccountPhone, phoneService, sendPhoneCode, showPhone, type AccountPhone as Held } from "@/lib/account-phone";

/**
 * The phone on the account. FLEXS texts a code to the number; once confirmed, calls through FLEXS ring this
 * phone only and the FLEXS line accepts calls from this phone only. Hidden while the phone service is off.
 */
export default function AccountPhone({ onConfirmed }: { onConfirmed?: () => void } = {}) {
  const [enabled, setEnabled] = useState(false);
  const [held, setHeld] = useState<Held | null>(null);
  const [editing, setEditing] = useState(false);
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void phoneService().then(service => { if (active) setEnabled(service.enabled); });
    void getAccountPhone().then(value => { if (active) setHeld(value); });
    return () => { active = false; };
  }, []);
  if (!enabled || !held) return null;

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await work(); } catch (error) { toast.error(error instanceof Error ? error.message : "Something went wrong. Try again."); } finally { setBusy(false); }
  };
  const send = (event: React.FormEvent) => { event.preventDefault(); void run(async () => { await sendPhoneCode(number); setSent(true); toast.success("We sent a six-digit code by text message."); }); };
  const confirm = (event: React.FormEvent) => { event.preventDefault(); void run(async () => {
    await confirmPhoneCode(code.replace(/\D/g, ""));
    setHeld(await getAccountPhone()); setEditing(false); setSent(false); setCode(""); setNumber("");
    toast.success("Your phone is confirmed.");
    onConfirmed?.();
  }); };

  return (
    <section aria-labelledby="account-phone-title" className="rounded-fx-xs border border-fx-line bg-card p-5">
      <h2 id="account-phone-title" className="flex items-center gap-2 text-lg text-fx-ink"><Smartphone className="size-5" aria-hidden="true" />Phone on your account</h2>
      <p className="mt-2 text-sm leading-6 text-fx-secondary">Calls through FLEXS use this phone only. The other person never sees your number, and nobody can place a call in your name from another phone.</p>
      {held.phone && !editing ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-fx-ink"><ShieldCheck className="size-5 text-success" aria-hidden="true" /><span translate="no">{showPhone(held.phone)}</span><span className="text-sm text-success">Confirmed</span></p>
          <Button type="button" variant="outline" className="h-11 rounded-fx-xs" onClick={() => setEditing(true)}>Change number</Button>
        </div>
      ) : !sent ? (
        <form onSubmit={send} className="mt-4 space-y-3">
          <label htmlFor="account-phone-number" className="block text-sm text-fx-ink">Mobile number</label>
          <Input id="account-phone-number" type="tel" inputMode="tel" autoComplete="tel" placeholder="514 555 0100" value={number} onChange={event => setNumber(event.target.value)} className="h-[50px] rounded-fx-xs" required />
          <p className="text-xs leading-5 text-fx-muted">We send one text message with a code. A confirmed number can be changed once every 7 days.</p>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || number.replace(/\D/g, "").length < 10} className="h-11 rounded-fx-xs shadow-fx-button">{busy ? "Sending…" : "Send me a code"}</Button>
            {held.phone && <Button type="button" variant="outline" className="h-11 rounded-fx-xs" onClick={() => setEditing(false)}>Cancel</Button>}
          </div>
        </form>
      ) : (
        <form onSubmit={confirm} className="mt-4 space-y-3">
          <label htmlFor="account-phone-code" className="block text-sm text-fx-ink">Code received by text message</label>
          <Input id="account-phone-code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="123 456" value={code} onChange={event => setCode(event.target.value)} className="h-[50px] rounded-fx-xs" required />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || code.replace(/\D/g, "").length !== 6} className="h-11 rounded-fx-xs shadow-fx-button">{busy ? "Checking…" : "Confirm my phone"}</Button>
            <Button type="button" variant="outline" className="h-11 rounded-fx-xs" onClick={() => { setSent(false); setCode(""); }}>Use another number</Button>
          </div>
        </form>
      )}
    </section>
  );
}
