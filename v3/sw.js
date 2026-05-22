/* Atelier — service worker
 *
 * Strategy:
 *   - HTML  : network-first, fall back to cached /v3/ when offline
 *   - Fonts/CSS/JS/icons : stale-while-revalidate
 *   - Skip non-GET, skip third-party POST/streams
 */

const VERSION = 'v1.0.1';
const STATIC_CACHE = `atelier-static-${VERSION}`;
const RUNTIME_CACHE = `atelier-runtime-${VERSION}`;

const PRECACHE = [
  '/v3/',
  '/v3/index.html',
  '/v3/styles.css',
  '/v3/app.js',
  '/v3/manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('atelier-') && k !== STATIC_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // HTML: network-first, fallback to cache
  const acceptHeader = req.headers.get('accept') || '';
  if (req.mode === 'navigate' || acceptHeader.includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() =>
          caches.match(req).then((c) => c || caches.match('/v3/'))
        )
    );
    return;
  }

  // Static same-origin assets (CSS/JS/manifest): stale-while-revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetchPromise = fetch(req).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }

  // Cross-origin (fonts, CDNs): cache-first, then network
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
    })
  );
});
