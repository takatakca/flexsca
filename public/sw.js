/* FLEXS Web Push service worker. Payloads contain an event kind and allowlisted path only. */
const PUSH_PATHS = Object.freeze({
  new_lead: "/app/leads",
  message: "/app/notifications",
  reminder: "/app/reminders",
});

const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isEventId = (value) =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

function copyFor(kind) {
  const french = String(self.navigator.language || "").toLowerCase().startsWith("fr");
  const copy = {
    new_lead: french
      ? ["Nouvelle demande FLEXS", "Une nouvelle demande correspond à vos services."]
      : ["New FLEXS request", "A new request matches your services."],
    message: french
      ? ["Nouveau message FLEXS", "Ouvrez FLEXS pour consulter votre mise à jour."]
      : ["New FLEXS message", "Open FLEXS to view your update."],
    reminder: french
      ? ["Rappel FLEXS à échéance", "Ouvrez vos rappels pour faire votre suivi."]
      : ["FLEXS reminder due", "Open your reminders to follow up."],
  };
  return hasOwn(copy, kind) ? copy[kind] : null;
}

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data;
  try { data = event.data.json(); } catch { return; }
  const kind = data && typeof data.kind === "string" && hasOwn(PUSH_PATHS, data.kind)
    ? data.kind
    : null;
  const path = kind ? PUSH_PATHS[kind] : null;
  const copy = kind ? copyFor(kind) : null;
  if (!path || !copy || !isEventId(data.id)) return;
  event.waitUntil(self.registration.showNotification(copy[0], {
    body: copy[1], icon: "/icons/icon-192.png", badge: "/icons/icon-192.png",
    tag: "flexs-" + kind + "-" + data.id.replace(/-/g, ""), data: { path },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const candidate = event.notification.data && event.notification.data.path;
  const path = typeof candidate === "string" && Object.values(PUSH_PATHS).includes(candidate)
    ? candidate
    : "/app/notifications";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
    for (const client of clients) {
      if (new URL(client.url).origin !== self.location.origin) continue;
      await client.navigate(path);
      return client.focus();
    }
    return self.clients.openWindow(path);
  }));
});
