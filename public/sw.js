self.addEventListener("push", (e) => {
  const d = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(d.title || "تذكير بالدعاء", {
    body: d.body, icon: "/icon-192.png", dir: "rtl", lang: "ar",
    data: { url: d.url },
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  let target = "/";
  try {
    const requested = new URL(e.notification.data?.url || "/", self.location.origin);
    if (requested.origin === self.location.origin) target = requested.href;
  } catch {}
  e.waitUntil(clients.openWindow(target));
});
