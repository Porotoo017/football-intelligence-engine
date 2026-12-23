const CACHE_NAME = 'campo90-v7.0.1';
const SHELL_ASSETS = [
  './',
  './index.html',
  './index.html?v=7.0.1',
  './app.js?v=7.0.1.1',
  './manifest.json?v=7.0.1',
  './icons/icon-192.png?v=7.0.1',
  './icons/icon-512.png?v=7.0.1',
  './icons/icon-maskable-512.png?v=7.0.1',
  './icons/apple-touch-icon.png?v=7.0.1',
  './assets/campo90_mark.png?v=7.0.1',
  './assets/hero_aerial.jpg?v=7.0.1',
  './assets/mls_spotlight.jpg?v=7.0.1',
  './assets/tunnel_bench.jpg?v=7.0.1',
  './assets/ball_penalty.jpg?v=7.0.1'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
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
  if (event.request.method !== 'GET') return;
  const url = event.request.url;

  if (url.includes('espn.com') || url.includes('.json') || url.includes('.html') || url.includes('.js')) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.status === 200 && url.startsWith(self.location.origin)) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200 && url.startsWith(self.location.origin)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone)).catch(() => {});
        }
        return res;
      });
    })
  );
});
