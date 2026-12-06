import { getLanguage } from "@/lib/i18n";

const preferenceKey = (userId: string) => `flexs.browser-alerts.${userId}`;
const preferenceChangedEvent = "flexs-browser-alerts-changed";

function announcePreferenceChange(userId: string) {
  window.dispatchEvent(new CustomEvent(preferenceChangedEvent, { detail: { userId } }));
}

export type BrowserAlertPermission = NotificationPermission | "unsupported";

export function browserAlertPermission(): BrowserAlertPermission {
  return typeof Notification === "undefined" ? "unsupported" : Notification.permission;
}

export function browserAlertsEnabled(userId: string): boolean {
  try {
    return window.localStorage.getItem(preferenceKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function shouldShowBrowserAlert(
  previousCount: number | null,
  currentCount: number,
  permission: BrowserAlertPermission,
  enabled: boolean,
  visibility: DocumentVisibilityState,
): boolean {
  return previousCount !== null
    && currentCount > previousCount
    && permission === "granted"
    && enabled
    && visibility === "hidden";
}

/** Ask only from an explicit user gesture; permission is never requested on page load. */
export async function requestBrowserAlerts(userId: string): Promise<BrowserAlertPermission> {
  if (typeof Notification === "undefined") return "unsupported";
  try {
    const permission = Notification.permission === "granted"
      ? "granted"
      : await Notification.requestPermission();
    if (permission === "granted") window.localStorage.setItem(preferenceKey(userId), "1");
    else window.localStorage.removeItem(preferenceKey(userId));
    announcePreferenceChange(userId);
    return permission;
  } catch {
    return Notification.permission;
  }
}

export function disableBrowserAlerts(userId: string): void {
  try { window.localStorage.removeItem(preferenceKey(userId)); } catch { /* storage may be unavailable */ }
  announcePreferenceChange(userId);
}

/** Generic alert only: never put a customer's name, contact details, quote or message in the OS notification. */
export function notifyBrowserUnreadIncrease(userId: string, previousCount: number | null, currentCount: number): boolean {
  const permission = browserAlertPermission();
  if (!shouldShowBrowserAlert(
    previousCount,
    currentCount,
    permission,
    browserAlertsEnabled(userId),
    document.visibilityState,
  )) return false;

  try {
    const french = getLanguage() === "fr";
    const notification = new Notification(french ? "Nouvelle mise à jour FLEXS" : "New FLEXS update", {
      body: french ? "Ouvrez FLEXS pour consulter votre nouvelle notification." : "Open FLEXS to view your latest update.",
      icon: "/icons/icon-192.png",
      tag: "flexs-unread-update",
    });
    notification.onclick = () => {
      window.focus();
      window.location.assign("/app/notifications");
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
