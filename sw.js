// Service worker: guarda toda la app en caché para que funcione sin conexión.
importScripts('sw-manifest.js'); // define self.ASSETS y self.VERSION

const CACHE = `pictohabla-${self.VERSION}`;

self.addEventListener('install', (event) => {
  // cache: 'reload' → descargar siempre del servidor, nunca de la caché HTTP (evita mezclar versiones).
  const requests = ['./', ...self.ASSETS].map((url) => new Request(url, { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && await cache.match('./'));
    if (hit) return hit;
    return fetch(req);
  })());
});
