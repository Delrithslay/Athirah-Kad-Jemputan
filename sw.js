/* Service Worker for Jemputan Athirah - handles push events */
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data.json(); } catch (e) { data = { body: event.data ? event.data.text() : 'Anda mempunyai notifikasi baru.' }; }

  const title = data.title || 'Jemputan Athirah';
  const options = {
    body: data.body || 'Klik untuk melihat.',
    icon: data.icon || '/assets/image/Background Image.jpg',
    data: data.url || '/',
    badge: data.badge || '/assets/image/Background Image.jpg'
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const openUrl = event.notification.data || '/';
  event.waitUntil(clients.matchAll({ type: 'window' }).then(windowClients => {
    for (const client of windowClients) {
      if (client.url === openUrl && 'focus' in client) return client.focus();
    }
    if (clients.openWindow) return clients.openWindow(openUrl);
  }));
});
