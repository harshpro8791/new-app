/* Ritual service worker: quote notifications, subscription reminders (incl. Web Push), tap-to-open. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow(target);
    }),
  );
});

/* Server push: "your subscription is getting over soon…" — arrives even when the app is closed. */
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Subscription reminder", {
      body: data.body || "",
      tag: data.tag || "subscription-expiry",
      renotify: true,
      requireInteraction: true,
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "show-quote") {
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon,
      badge: data.icon,
      tag: "ritual-quote",
      renotify: true,
      data: { url: "/" },
    });
  }
  if (data.type === "show-expiry") {
    self.registration.showNotification(data.title, {
      body: data.body,
      tag: "subscription-expiry",
      renotify: true,
      requireInteraction: true,
      data: { url: "/" },
    });
  }
});
