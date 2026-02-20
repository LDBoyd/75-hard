const CACHE = '75hard-v1'; // 👈 bump this (v2, v3...) each time you deploy
const FILES = [
  '/75hard/index.html',
  '/75hard/manifest.json',
  '/75hard/icon-192.png',
  '/75hard/icon-512.png'
];

// ── INSTALL: cache all files ──────────────────
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(FILES))
  );
  self.skipWaiting(); // activate immediately, don't wait for old SW to finish
});

// ── ACTIVATE: delete old caches + take control ────────────────
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE) // delete anything that isn't current cache
          .map(key => caches.delete(key))
      )
    ).then(() => clients.claim()) // take control of all open tabs immediately
  );

  // Schedule daily notifications
  scheduleNext(12, 30, '🇪🇸 Hora de español', 'Time for your lunchtime Spanish practice!');
  scheduleNext(19,  0, '🇪🇸 Práctica de tarde', 'Evening Spanish session — keep it up!');
});

// ── FETCH: serve from cache, fall back to network ────────────────
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  );
});

// ── NOTIFICATIONS ────────────────────────────
function scheduleNext(hour, minute, title, body) {
  const now  = new Date();
  const next = new Date();
  next.setHours(hour, minute, 0, 0);

  // If that time has already passed today, schedule for tomorrow
  if (next <= now) next.setDate(next.getDate() + 1);

  const delay = next - now;

  setTimeout(() => {
    self.registration.showNotification(title, {
      body,
      icon:     './icon-192.png',
      badge:    './icon-192.png',
      tag:      `espanol-${hour}`, // same tag = replaces previous, no spam
      renotify: true
    });

    // Reschedule for the same time tomorrow
    scheduleNext(hour, minute, title, body);
  }, delay);
}

// ── NOTIFICATION CLICK: open the app ────────────────
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window' }).then(clientList => {
      // If app is already open, focus it
      for (const client of clientList) {
        if (client.url.includes('index.html') && 'focus' in client) {
          return client.focus();
        }
      }
      // Otherwise open a new window
      if (clients.openWindow) return clients.openWindow('./index.html');
    })
  );
});
