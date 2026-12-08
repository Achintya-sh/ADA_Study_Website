const CACHE_NAME = 'ada-atlas-v8';
// Runtime cache for the CSES sandbox's CDN files (Monaco, Pyodide). It has its own name and its own
// lifetime: the activate step below removes old atlas caches but keeps this one, so the sandbox keeps
// working offline across site updates. The CDN URLs are version-pinned, so their content never changes.
const CDN_CACHE = 'ada-cdn-v1';
const CDN_HOSTS = ['cdn.jsdelivr.net'];
const CORE_ASSETS = [
  './',
  './index.html',
  './hub.html',
  './ladder.html',
  './sandbox.html',
  './manifest.json',
  './assets/site.css',
  './assets/store.js',
  './assets/site_shell.js',
  './assets/focus_mode.js',
  './assets/search-text.js',
  './assets/apple-touch-icon.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-192.png',
  './assets/icon-maskable-512.png',
  './assets/icon.svg',
  './assets/route_init.js',
  './assets/runtime-1.js',
  './assets/runtime-2.js',
  './assets/runtime-3.js',
  './assets/runtime-4.js',
  './assets/runtime-5.js',
  './assets/runtime-6.js',
  './assets/runtime-7.js',
  './assets/runtime-8.js',
  './assets/runtime-9.js',
  './stops/ch0.html',
  './stops/b0.html',
  './stops/ch1.html',
  './stops/b1.html',
  './stops/ch2.html',
  './stops/b2.html',
  './stops/ch3.html',
  './stops/b3.html',
  './stops/ch4.html',
  './stops/b4.html',
  './stops/ch5.html',
  './stops/b5.html',
  './stops/ch6.html',
  './stops/b6.html',
  './stops/ch7.html',
  './stops/b7.html',
  './stops/ch8.html',
  './stops/b8.html',
  './stops/ch9.html',
  './stops/b9.html',
  './stops/ch10.html',
  './stops/b10.html',
  './stops/ch11.html',
  './stops/ch12.html',
  './stops/ch13.html',
  './stops/ch14.html',
  './stops/ch15.html',
  './stops/ch16.html',
  './stops/ch17.html',
  './stops/ch18.html',
  './stops/ch19.html',
  './stops/ch20.html',
  './stops/ch21.html',
  './stops/ch22.html',
  './stops/ch23.html',
  './stops/ch24.html',
  './stops/ch25.html',
  './stops/ch26.html',
  './exam/mock.html',
  './exam/drills.html',
  './exam/bugs.html',
  './exam/order.html',
  './exam/mistakes.html',
  './exam/practice.html',
  './exam/cards.html',
  './exam/cheat.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== CDN_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// CDN files: cache first, then network. The request is repeated in CORS mode (jsDelivr sends
// Access-Control-Allow-Origin: *) so the response is readable: only complete 200 answers are stored,
// never a 206 partial or an opaque response whose status cannot be checked (and which browsers charge
// a large padded size against the storage quota). If the CORS request fails, fall back to the original
// request untouched and do not cache it.
function cdnFirst(event, req) {
  return caches.open(CDN_CACHE).then((cache) => cache.match(req.url).then((hit) => {
    if (hit) return hit;
    return fetch(req.url, { mode: 'cors', credentials: 'omit' }).then((res) => {
      if (res && res.status === 200 && res.type !== 'opaque') {
        event.waitUntil(cache.put(req.url, res.clone()).catch(() => {}));
      }
      return res;
    }, () => fetch(req));
  }));
}

// Everything else: network first, so a fresh deploy shows up at once. But a click must never hang on a slow or
// flaky connection: if the network has not answered within NAV_TIMEOUT_MS and a cached copy
// exists, serve that copy and let the network response refresh the cache in the background.
const NAV_TIMEOUT_MS = 3500;

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers && req.headers.has('range')) return; // partial-content requests go straight to the network
  if (req.cache === 'only-if-cached' && req.mode !== 'same-origin') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (CDN_HOSTS.indexOf(url.hostname) !== -1) {
    event.respondWith(cdnFirst(event, req));
    return;
  }
  const network = fetch(req).then((res) => {
    // status 200 only: never store a 206 partial or an error page as if it were the page
    if (res && (res.status === 200 || res.type === 'opaque')) {
      const clone = res.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
    }
    return res;
  });
  event.waitUntil(network.then(() => {}, () => {}));
  event.respondWith(new Promise((resolve, reject) => {
    let done = false;
    const finish = (res) => { if (!done && res) { done = true; resolve(res); } };
    const timer = setTimeout(() => { caches.match(req).then(finish); }, NAV_TIMEOUT_MS);
    network.then((res) => { clearTimeout(timer); finish(res); }, () => {
      clearTimeout(timer);
      if (done) return;
      caches.match(req)
        .then((hit) => hit || (req.mode === 'navigate' ? caches.match('./hub.html') : undefined))
        .then((hit) => { if (hit) finish(hit); else if (!done) { done = true; reject(new TypeError('offline and not cached')); } });
    });
  }));
});
