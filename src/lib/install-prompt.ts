/** The browser's offer to install FLEXS as an app. Browsers that support it fire one event early; it is kept here until a button asks for it. */
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let pending: InstallEvent | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(listener => listener());

/** Starts listening. Call once, as early as possible. */
export function watchInstallPrompt(target: Window = window) {
  target.addEventListener("beforeinstallprompt", event => { event.preventDefault(); pending = event as InstallEvent; tell(); });
  target.addEventListener("appinstalled", () => { pending = null; tell(); });
}

export const canInstall = () => pending !== null;

/** Shows the browser's install dialog. Resolves to true when the visitor accepted. The offer can be used once. */
export async function askToInstall(): Promise<boolean> {
  const event = pending;
  if (!event) return false;
  pending = null; tell();
  try { await event.prompt(); return (await event.userChoice).outcome === "accepted"; } catch { return false; }
}

export function onInstallChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
