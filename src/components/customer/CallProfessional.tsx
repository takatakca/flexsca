import { useEffect, useState } from "react";
import { PhoneCall } from "lucide-react";
import CallCodeDial from "@/components/CallCodeDial";
import AccountPhone from "@/components/AccountPhone";
import { getAccountPhone, myRequestCallCodes, phoneService, showCode, showPhone } from "@/lib/account-phone";

/**
 * How a customer phones a professional without either side seeing the other's number: call the FLEXS number
 * from the phone given on the request and enter this professional's code. Hidden while the phone service is off.
 */
export default function CallProfessional({ leadId, proId }: { leadId: string; proId: string }) {
  const [line, setLine] = useState<string | null>(null);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [own, setOwn] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const refreshOwn = () => getAccountPhone().then(held => setOwn(held?.phone ?? null));
  useEffect(() => {
    let active = true;
    void phoneService().then(service => { if (active && service.enabled) { setLine(service.line); void myRequestCallCodes(leadId).then(value => { if (active) setCodes(value); });  void getAccountPhone().then(held => { if (active) setOwn(held?.phone ?? null); }); } });
    return () => { active = false; };
  }, [leadId]);
  const code = codes[proId];
  if (!line || !code) return null;
  return (
    <div className="mt-3 flex items-start gap-2 rounded-fx-xs bg-fx-soft p-3 text-sm leading-6 text-fx-ink">
      <PhoneCall className="mt-1 size-4 shrink-0" aria-hidden="true" />
      <span>To phone this professional, call <a href={`tel:${line}`} translate="no" className="text-primary underline">{showPhone(line)}</a> {own ? <>from your confirmed phone, <span translate="no">{showPhone(own)}</span>,</> : "from the phone number on your request"} and enter the code <strong translate="no">{showCode(code)}</strong>. Your number stays private.<CallCodeDial line={line} code={code} />
        {!own && <button type="button" onClick={() => setConfirming(value => !value)} aria-expanded={confirming} className="mt-2 block text-left text-primary underline">Confirm my phone so that only it can make this call</button>}
        {!own && confirming && <span className="mt-3 block"><AccountPhone onConfirmed={() => void refreshOwn()} /></span>}
      </span>
    </div>
  );
}
