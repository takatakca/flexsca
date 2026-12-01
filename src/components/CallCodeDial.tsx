import { useEffect, useState } from "react";
import { QrCode } from "lucide-react";
import { dialUri } from "@/lib/account-phone";

/**
 * Two quicker ways to use a connection code: a link that dials the FLEXS number and keys the code in by itself,
 * and a QR code holding the same link, to scan with the phone when the request is open on a computer.
 * The QR picture is drawn in the browser; the code is sent nowhere.
 */
export default function CallCodeDial({ line, code }: { line: string; code: string }) {
  const [shown, setShown] = useState(false);
  const [cells, setCells] = useState<boolean[][] | null>(null);
  const uri = dialUri(line, code);

  useEffect(() => {
    if (!shown || !uri) return;
    let active = true;
    void import("qrcode-generator").then(({ default: qrcode }) => {
      const qr = qrcode(0, "M");
      qr.addData(uri);
      qr.make();
      const size = qr.getModuleCount();
      if (active) setCells(Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => qr.isDark(row, col))));
    }).catch(() => { if (active) setShown(false); });
    return () => { active = false; };
  }, [shown, uri]);

  if (!uri) return null;
  const size = cells?.length ?? 0;
  return (
    <div className="mt-2 text-sm leading-6">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <a href={uri} className="text-primary underline">Dial with the code included</a>
        <button type="button" onClick={() => setShown(value => !value)} aria-expanded={shown} className="inline-flex items-center gap-1 text-primary underline">
          <QrCode className="size-4" aria-hidden="true" />{shown ? "Hide the QR code" : "Show a QR code to scan with your phone"}
        </button>
      </div>
      {shown && cells && (
        <div className="mt-3">
          <svg role="img" aria-label="QR code that dials the FLEXS number with your code" viewBox={`0 0 ${size + 8} ${size + 8}`} className="size-44 rounded-fx-xs bg-white" shapeRendering="crispEdges">
            <rect width={size + 8} height={size + 8} fill="#ffffff" />
            {cells.flatMap((row, y) => row.map((dark, x) => dark ? <rect key={`${x}-${y}`} x={x + 4} y={y + 4} width={1} height={1} fill="#000000" /> : null))}
          </svg>
          <p className="mt-2 text-fx-secondary">Scan it with the camera of the phone on your account. It dials the number and enters the code.</p>
        </div>
      )}
    </div>
  );
}
