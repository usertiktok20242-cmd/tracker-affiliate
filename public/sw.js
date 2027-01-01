const CACHE_PREFIX = 'tracker-affiliate-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const CORE_FILES = [
  '/manifest.webmanifest',
  '/manifest.json',
  '/favicon.ico',
  '/favicon-32x32.png',
  '/apple-touch-icon.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-512-maskable.png'
];

function isApi(url) {
  return url.pathname === '/api' || url.pathname.startsWith('/api/') ||
    url.pathname === '/__' || url.pathname.startsWith('/__/');
}

function isStatic(url) {
  return url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/src/assets/') ||
    CORE_FILES.includes(url.pathname);
}

function cacheable(response, url) {
  if (!response || !response.ok || response.status !== 200 || response.type !== 'basic' || response.redirected) return false;
  const cc = response.headers.get('Cache-Control') || '';
  if (/no-store|private/i.test(cc)) return false;
  const type = response.headers.get('Content-Type') || '';
  // Never store an SPA fallback or error page in place of a static asset.
  if (url && isStatic(url) && type.includes('text/html')) return false;
  return true;
}

async function cacheShell(response) {
  const cache = await caches.open(CACHE_NAME);
  const html = await response.clone().text();
  const assets = new Set();
  const re = /(?:src|href)=["'](\/assets\/[^"']+)["']/g;
  let match;
  while ((match = re.exec(html)) !== null) assets.add(match[1]);

  await cache.put('/', response.clone());
  await Promise.all([...assets, ...CORE_FILES].map(async (path) => {
    try {
      const existing = path.startsWith('/assets/') ? await cache.match(path) : undefined;
      if (existing) return;
      const res = await fetch(path, { cache: 'no-cache' });
      if (cacheable(res, new URL(path, self.location.origin))) await cache.put(path, res);
    } catch (err) {
      // A missing optional asset should not prevent the app shell from being saved.
    }
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const response = await fetch('/', { cache: 'no-cache' });
    if (!cacheable(response)) throw new Error('Unable to cache app shell');
    await cacheShell(response);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (request.headers.has('Authorization')) return;

  const url = new URL(request.url);
  // Leave API, Firebase, Google and all other cross-origin traffic to the network.
  if (url.origin !== self.location.origin || isApi(url)) return;
  if (url.pathname === '/sw.js') return;

  if (request.mode === 'navigate') {
    const navigation = (async () => {
      try {
        const response = await fetch(request);
        const type = response.headers.get('Content-Type') || '';
        if (cacheable(response) && type.includes('text/html')) {
          caching = cacheShell(response.clone()).catch(() => {});
        }
        return response;
      } catch (err) {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match('/');
        if (cached) return cached;
        throw err;
      }
    })();
    let caching = Promise.resolve();
    event.respondWith(navigation);
    event.waitUntil(navigation.then(() => caching).catch(() => {}));
    return;
  }

  if (isStatic(url)) {
    let caching = Promise.resolve();
    const result = (async () => {
      try {
        const response = await fetch(request);
        if (cacheable(response, url)) {
          const copy = response.clone();
          caching = caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      } catch (err) {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        throw err;
      }
    })();
    event.respondWith(result);
    event.waitUntil(result.then(() => caching).catch(() => {}));
  }
});
