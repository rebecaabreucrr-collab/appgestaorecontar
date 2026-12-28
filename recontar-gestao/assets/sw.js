/* Service worker do Recontar Gestão — gerado pelo plugin. */
const VERSION = 'rcg-__VERSION__';
const SHELL = __SHELL__;
const APP_URL = __APP_URL__;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(SHELL)).catch(() => null)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rcg-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isApi(url) {
  const u = decodeURIComponent(url);
  return u.includes('/rcg/v1/');
}

async function networkFirst(request, cacheKey) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      cache.put(cacheKey || request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(cacheKey || request);
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Página do app: sempre tenta a rede (nonce novo), com cópia offline.
  if (req.mode === 'navigate') {
    const app = new URL(APP_URL);
    if (url.pathname === app.pathname && url.search === app.search) {
      event.respondWith(networkFirst(req, APP_URL));
    }
    return;
  }

  // Dados da API: rede primeiro, cache quando estiver sem internet.
  if (isApi(req.url)) {
    event.respondWith(networkFirst(req));
    return;
  }

  // Arquivos do app: cache primeiro.
  if (SHELL.includes(req.url)) {
    event.respondWith(caches.match(req).then((r) => r || fetch(req)));
  }
});
