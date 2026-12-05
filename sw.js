// Service Worker: macht das Spiel offline spielbar.
// Strategie "Netz zuerst": Mit Internet gibt es immer die neueste Version, ohne Internet die gespeicherte.
const CACHE = 'jaegerhort-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Die Seite schickt nach dem Laden alle genutzten Dateien – so muss hier keine Liste gepflegt werden.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'precache') {
    caches.open(CACHE).then((c) => Promise.all(event.data.urls.map((u) => c.add(u).catch(() => null))));
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))),
  );
});
