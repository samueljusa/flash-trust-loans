self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Réseau d'abord : soldes et webhooks ne doivent jamais être périmés.
});

// Notification reçue du serveur (rappels, validation KYC, prêt approuvé, argent envoyé).
self.addEventListener("push", (event) => {
  let data = { title: "Flash Pret", body: "Vous avez une nouvelle notification.", url: "/" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch (e) {
    if (event.data) data.body = event.data.text();
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/logo.jpg",
      badge: "/logo.jpg",
      data: { url: data.url || "/" },
    })
  );
});

// Clic sur la notification : ouvre l'application à la bonne page (ou la remet au premier plan).
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const cible = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(cible).catch(() => {});
          return client.focus();
        }
      }
      return self.clients.openWindow(cible);
    })
  );
});
