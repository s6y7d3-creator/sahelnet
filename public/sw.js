// SAHELNET SW v123
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', () => {});

self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data ? event.data.text() : 'Nouvelle activité sur SAHELNET' }; }
  const title = data.title || 'SAHELNET';
  const options = {
    body: data.body || 'Vous avez une nouvelle notification',
    icon: data.icon || '/icon-512.png',
    badge: '/icon-512.png',
    vibrate: [200, 100, 200],
    tag: 'sahelnet-' + (data.id || Date.now()),
    renotify: true,
    data: { url: '/', actorId: data.actorId || 0, postId: data.postId || 0, type: data.type || 'notif' }
  };
  const badgePromise = (self.navigator && self.navigator.setAppBadge && typeof data.badgeCount === 'number')
    ? (data.badgeCount > 0 ? self.navigator.setAppBadge(data.badgeCount).catch(() => {}) : self.navigator.clearAppBadge().catch(() => {}))
    : Promise.resolve();
  event.waitUntil(Promise.all([self.registration.showNotification(title, options), badgePromise]));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('/');
    })
  );
});


self.addEventListener('periodicsync', (event) => { if (event.tag === 'sahelnet-bg-check') { event.waitUntil(self.registration.showNotification('SAHELNET', { body: 'Vérifiez vos nouveaux messages sur SAHELNET', icon: '/icon-512.png?v=6', tag: 'sn-bg' }).catch(() => {})); } });
















