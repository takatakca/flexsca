import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { askToInstall, canInstall, onInstallChange } from "@/lib/install-prompt";
import { isNativeApp } from "@/lib/platform";

/** Offers to install FLEXS on the device. Shown only where the browser can do it and the app is not already installed. */
export default function InstallAppButton({ className = "" }: { className?: string }) {
  const [ready, setReady] = useState(canInstall);
  useEffect(() => onInstallChange(() => setReady(canInstall())), []);
  if (!ready || isNativeApp()) return null;
  return (
    <button type="button" onClick={() => { void askToInstall(); }} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-fx-xs border border-fx-line bg-white px-4 text-base text-fx-ink hover:border-primary hover:text-primary ${className}`}>
      <Download className="size-5" aria-hidden="true" />Install the FLEXS app
    </button>
  );
}
