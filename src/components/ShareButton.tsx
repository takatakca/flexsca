import { useState } from "react";
import { Share2 } from "lucide-react";

/** Shares a page with the device's share sheet, or copies its link where there is none. */
export default function ShareButton({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true); window.setTimeout(() => setCopied(false), 3000);
    } catch { /* the visitor closed the share sheet, or the browser refused the clipboard */ }
  };
  return (
    <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-2 rounded-fx-xs border border-fx-line bg-white px-3 text-sm text-fx-secondary hover:border-primary hover:text-primary">
      <Share2 className="size-5" aria-hidden="true" /><span aria-live="polite">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}
