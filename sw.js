// Service Worker — Cantiques App
const CACHE_NAME = 'cantiques-v1';
const MEDIA_CACHE = 'cantiques-media-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './app.js',
  './manifest.json',
  './data/cantiques.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  // CDN assets cached for offline
  'https://cdn.tailwindcss.com',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700;900&family=Playfair+Display:wght@600;700&display=swap',
];

// Install: pre-cache core assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Cache local assets reliably; CDN ones best-effort
      const localAssets = ['./', './index.html', './app.js', './manifest.json', './data/cantiques.js', './icons/icon-192.png', './icons/icon-512.png'];
      return cache.addAll(localAssets).catch((err) => console.warn('Cache install warning:', err));
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME && k !== MEDIA_CACHE).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// Fetch strategy
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const isMedia = /\.(mp3|wav|ogg|png|jpg|jpeg|webp|pdf)$/i.test(url.pathname);

  if (isMedia) {
    // Media: Network first, fallback to cache
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(MEDIA_CACHE).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
  } else {
    // All other: Cache first, fallback to network
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200 && event.request.method === 'GET') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        });
      })
    );
  }
});
