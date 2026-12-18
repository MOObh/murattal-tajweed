const CACHE_NAME = 'murattal-tajweed-v2';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Cache API responses for Quran text so previously opened Surahs work offline
  if (req.url.includes('api.alquran.cloud')) {
    event.respondWith(
      caches.open('murattal-api-v1').then(async (cache) => {
        try {
          const networkRes = await fetch(req);
          if (networkRes.ok) cache.put(req, networkRes.clone());
          return networkRes;
        } catch (err) {
          const cached = await cache.match(req);
          return cached || new Response('', { status: 503 });
        }
      })
    );
    return;
  }

  // App shell: cache-first
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
