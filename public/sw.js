// Felduf Pharmacy service worker.
// Deliberately small: pages always come from the network (prices, stock and
// orders must be live), and only the offline page plus static files that never
// change are kept on the phone. Admin, checkout, account, order, Paystack and
// API traffic is never touched.
const VERSION = "v3";
const STATIC_CACHE = `felduf-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [
  OFFLINE_URL,
  "/brand/felduf-logo-full.svg",
  "/icons/app/icon-192.png",
];

// Paths the worker must leave completely alone.
const BYPASS = [/^\/admin/, /^\/api\//, /^\/checkout/, /^\/account/, /^\/order/, /^\/cart/, /^\/media\//];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("felduf-") && k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Paystack, fonts CDN, etc.
  if (BYPASS.some((re) => re.test(url.pathname))) return;

  // Pages: always the network. If there is no connection, show the offline page.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() => caches.match(OFFLINE_URL, { ignoreSearch: true }))
    );
    return;
  }

  // Built JS/CSS (file names change with every deploy) and brand images:
  // serve from the phone once fetched, so the app opens fast.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/brand/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      })
    );
  }
});
