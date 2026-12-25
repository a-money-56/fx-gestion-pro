// Service Worker f(x) Gestion Pro
// Stratégie SÛRE pour un ERP : on ne met EN CACHE que l'interface (shell + assets statiques).
// Les appels API (/api/*) ne sont JAMAIS mis en cache : vos données restent toujours fraîches.

const CACHE_NAME = 'fx-pole-shell-v1';
const SHELL_ASSETS = ['/', '/manifest.json', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // SÉCURITÉ : jamais d'interférence avec les API, ni les requêtes non-GET, ni les domaines externes
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api/') || url.origin !== self.location.origin) {
    return;
  }

  // PAGES (navigation) : réseau d'abord, repli sur le shell caché si hors ligne
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (url.pathname === '/') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          }
          return response;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // ASSETS STATICS (JS, CSS, images) : cache d'abord, puis réseau
  if (url.pathname.startsWith('/_next/static/') || /\.(png|svg|jpg|jpeg|webp|ico|css|js)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
      })
    );
  }
});