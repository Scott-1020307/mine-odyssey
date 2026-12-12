
const CACHE_NAME = 'mine-odyssey-pwa-v4';

const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// 安裝：逐一快取，避免單一資源失敗導致整個安裝中斷
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    await Promise.all(
      APP_SHELL.map(async path => {
        try {
          const response = await fetch(path, { cache: 'reload' });

          if (response.ok) {
            await cache.put(path, response);
          } else {
            console.warn('快取資源失敗：', path, response.status);
          }
        } catch (error) {
          console.warn('無法快取資源：', path, error);
        }
      })
    );

    await self.skipWaiting();
  })());
});

// 啟用：清除舊版快取
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys
        .filter(key =>
          key.startsWith('mine-odyssey-') &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

// 請求：頁面優先使用網路，靜態資源優先使用快取
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', response.clone());
        }

        return response;
      } catch {
        return (
          await caches.match(request) ||
          await caches.match('./index.html') ||
          Response.error()
        );
      }
    })());

    return;
  }

  // JavaScript and CSS must be network-first so a deployment never keeps stale app code.
  const isCode = /\\.(js|css)(?:$|\\?)/i.test(url.pathname);
  event.respondWith((async () => {
    if (isCode) {
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return (await caches.match(request)) || Response.error();
      }
    }

    const cached = await caches.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      return Response.error();
    }
  })());
});
