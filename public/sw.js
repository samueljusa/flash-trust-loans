// Service worker Flash Pret : reçoit et affiche les notifications de rappel.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = { title: "Flash Pret", body: "Vous avez un nouveau message.", url: "/tableau-de-bord" };
  try { data = { ...data, ...event.data.json() }; } catch (_) { /* message sans JSON : valeurs par défaut */ }
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, data: { url: data.url } }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(self.clients.openWindow(url));
});
