export type PushEventKind = "new_lead" | "message" | "reminder";
export type PushPath = "/app/leads" | "/app/notifications" | "/app/reminders";

const PUSH_PATHS: Record<PushEventKind, PushPath> = {
  new_lead: "/app/leads",
  message: "/app/notifications",
  reminder: "/app/reminders",
};

export function isSafePushPath(path: unknown): path is PushPath {
  return typeof path === "string" && Object.values(PUSH_PATHS).includes(path as PushPath);
}

export function pushNotificationCopy(kind: PushEventKind, language: string): { title: string; body: string } {
  const french = language.toLowerCase().startsWith("fr");
  const copy = {
    new_lead: french
      ? { title: "Nouvelle demande FLEXS", body: "Une nouvelle demande correspond à vos services." }
      : { title: "New FLEXS request", body: "A new request matches your services." },
    message: french
      ? { title: "Nouveau message FLEXS", body: "Ouvrez FLEXS pour consulter votre mise à jour." }
      : { title: "New FLEXS message", body: "Open FLEXS to view your update." },
    reminder: french
      ? { title: "Rappel FLEXS à échéance", body: "Ouvrez vos rappels pour faire votre suivi." }
      : { title: "FLEXS reminder due", body: "Open your reminders to follow up." },
  };
  return copy[kind];
}

/** VAPID public keys are uncompressed P-256 points; the private key never enters the browser build. */
export function decodeVapidPublicKey(value: string): Uint8Array {
  const invalid = () => new Error("Invalid VAPID public key.");
  try {
    if (typeof value !== "string" || value.length !== 87 || !/^[A-Za-z0-9_-]+$/.test(value)) {
      throw invalid();
    }
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const raw = atob(base64 + "=".repeat((4 - base64.length % 4) % 4));
    const bytes = Uint8Array.from(raw, character => character.charCodeAt(0));
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    const canonical = btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    if (bytes.length !== 65 || bytes[0] !== 4 || canonical !== value) throw invalid();
    return bytes;
  } catch {
    throw invalid();
  }
}

export function webPushSupported(): boolean {
  return typeof window !== "undefined"
    && window.isSecureContext
    && "serviceWorker" in navigator
    && "PushManager" in window
    && "Notification" in window;
}

export function getWebPushPublicKey(): string {
  return import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY?.trim() ?? "";
}

export async function currentWebPushSubscription(): Promise<PushSubscription | null> {
  if (!webPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  return registration ? registration.pushManager.getSubscription() : null;
}

/** Permission is requested only from the explicit Enable button. */
export async function requestWebPushSubscription(publicKey: string): Promise<{
  permission: NotificationPermission;
  subscription: PushSubscription | null;
}> {
  if (!webPushSupported()) throw new Error("Web Push is not supported in this browser.");
  const applicationServerKey = decodeVapidPublicKey(publicKey);
  const permission = Notification.permission === "granted"
    ? "granted"
    : await Notification.requestPermission();
  if (permission !== "granted") return { permission, subscription: null };

  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    const configuredKey = subscription.options.applicationServerKey;
    const current = configuredKey ? new Uint8Array(configuredKey) : new Uint8Array();
    const sameKey = current.length === applicationServerKey.length
      && current.every((value, index) => value === applicationServerKey[index]);
    if (!sameKey) {
      await subscription.unsubscribe();
      subscription = null;
    }
  }
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });
  }
  return { permission, subscription };
}
