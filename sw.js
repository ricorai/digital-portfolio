const CACHE_NAME = 'portfolio-v4-49';
const CORE_ASSETS = [
  './',
  './index.html',
  './src/css/base.css?v=portfolio-v4-23',
  './src/css/canvas-bg.css?v=37',
  './src/css/slide-01-hero.css?v=portfolio-v4-47',
  './src/css/slide-02-cards.css?v=portfolio-v4-47',
  './src/css/slide-03-experience.css?v=portfolio-v4-47',
  './src/css/slide-04-tools.css?v=portfolio-v4-47',
  './src/css/slide-05-projects.css?v=portfolio-v4-48',
  './src/css/unified-trail.css?v=portfolio-v4-40',
  './src/css/slide-06-direction.css?v=portfolio-v4-47',
  './src/css/slide-07-contact.css?v=portfolio-v4-47',
  './src/css/loader.css?v=portfolio-v4-24',
  './src/js/loader.js?v=portfolio-v4-49',
  './src/js/main.js?v=portfolio-v4-49',
  './assets/hero-portrait-float.webp',
  './src/assets/bg-1.webp',
  './src/assets/bg-2.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        CORE_ASSETS.map((url) =>
          cache.add(url).catch(() => {})
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML navigations so index.html never lags behind new CSS/JS
  const isHtml = request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  if (isHtml) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
