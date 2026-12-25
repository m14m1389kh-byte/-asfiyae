const CACHE_PREFIX = 'asfiyae-static-';
const BUILD_ID = '__ASFIYAE_BUILD_ID__';
const CACHE_NAME = CACHE_PREFIX + BUILD_ID;
const MAX_CACHED_ASSETS = 120;

const STATIC_ASSET_PATTERN = /\\.(?:css|js|mjs|woff2?|ttf|otf|svg|png|webp|avif|jpe?g|gif|ico)$/i;
const VIDEO_PATTERN = /\\.(?:mp4|m4v|webm|mov|avi|m3u8|mpd|ts|m4s|ogv)$/i;

self.addEventListener('install', () => {
  // No precache: installation must not compete with the first page load.
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
        .map(name => caches.delete(name))
    );
    await self.clients.claim();
  })());
});

async function storeResponse(cache, request, response) {
  if (!response || !response.ok || response.type !== 'basic') return response;
  const cacheControl = response.headers.get('Cache-Control') || '';
  if (/\\b(?:no-store|private)\\b/i.test(cacheControl)) return response;

  try {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    if (keys.length > MAX_CACHED_ASSETS) {
      await Promise.all(keys.slice(0, keys.length - MAX_CACHED_ASSETS).map(key => cache.delete(key)));
    }
  } catch {
    // Quota or storage errors must never prevent the network response.
  }
  return response;
}

async function fetchAndStore(cache, request) {
  const response = await fetch(request);
  return storeResponse(cache, request, response);
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  if (!['style', 'script', 'font', 'image'].includes(request.destination)) return;

  const url = new URL(request.url);
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scopePath)) return;
  if (VIDEO_PATTERN.test(url.pathname) || !STATIC_ASSET_PATTERN.test(url.pathname)) return;

  const isFingerprintAsset = url.pathname.includes('/_astro/');
  const cachePromise = caches.open(CACHE_NAME);
  const cachedPromise = cachePromise.then(cache => cache.match(request));
  const responsePromise = cachedPromise.then(cached => {
    if (cached && isFingerprintAsset) return cached;
    return cachePromise.then(cache => fetchAndStore(cache, request).catch(error => {
      if (cached) return cached;
      throw error;
    }));
  });

  event.respondWith(responsePromise);

  // Mutable public assets use stale-while-revalidate. Hashed Astro assets are cache-first.
  if (!isFingerprintAsset) {
    const refreshPromise = cachedPromise.then(cached => {
      if (!cached) return undefined;
      return cachePromise.then(cache => fetchAndStore(cache, request)).catch(() => undefined);
    });
    event.waitUntil(refreshPromise);
  }
});
