/* On The Rail service worker – hand-written, no dependencies.
 * - Hashed Next.js chunks: cache-first. Files that keep their name when replaced (photos, data, icons):
 *   stale-while-revalidate, so a new deploy reaches returning visitors on their next visit.
 * - Page navigations within the app: network-first, falling back to the last cached copy (offline).
 * - Never caches API calls, auth, Supabase or other cross-origin requests (private data stays out of the SW cache).
 */
const VERSION = "otr-v3"; // bump whenever non-hashed files (/images, /data) change in place
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;
const OFFLINE_URLS = ["/app/trips", "/"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.addAll(OFFLINE_URLS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

const isHashed = (url) => url.pathname.startsWith("/_next/static/");
const isStatic = (url) =>
  isHashed(url) ||
  url.pathname.startsWith("/icons/") ||
  url.pathname.startsWith("/images/") ||
  url.pathname.startsWith("/maplibre/") ||
  url.pathname.startsWith("/data/") ||
  url.pathname.startsWith("/_next/image");

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, map tiles, etc. are never cached here
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  if (isStatic(url)) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        const refresh = () =>
          fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          });
        if (!hit) return refresh();
        if (!isHashed(url)) event.waitUntil(refresh().catch(() => {}));
        return hit;
      }),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && (url.pathname === "/" || url.pathname.startsWith("/app"))) {
            const copy = res.clone();
            caches.open(PAGES).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match("/app/trips")) || Response.error()),
    );
  }
});
