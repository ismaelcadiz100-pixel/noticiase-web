/**
 * NOTICIASE v17.0 — Service Worker con versionado automatico por hash de compilacion
 * - Excluye de raiz *.xml, *.txt, *.webmanifest, /ad-frame/ y origenes externos (fin del 404 SPA sobre sitemaps)
 * - Purga automatica de caches obsoletas al activar
 */
const BUILD_HASH = "__SW_BUILD_HASH__";
const SHELL_CACHE = `noticiase-shell-${BUILD_HASH}`;
const SHELL_URLS = ["/offline.html", "/manifest.webmanifest", "/favicon.svg", "/icons/icon-192.png", "/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  const valid = new Set([SHELL_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !valid.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/ad-frame") || url.pathname.startsWith("/api/") || url.pathname.startsWith("/og/")) return;
  if (/\.(xml|txt|ico|webmanifest)$/i.test(url.pathname)) return;
  if (url.pathname.startsWith("/google") && url.pathname.endsWith(".html")) return;

  if (url.pathname.startsWith("/data/")) {
    // News/data endpoints are network-first but never fall back to stale cached
    // editorial snapshots: stale fallback could misrepresent old headlines as current.
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then((res) => res)
        .catch(() => caches.open(SHELL_CACHE).then((c) => c.match("/offline.html")))
    );
    return;
  }

  if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(SHELL_CACHE).then((cache) =>
        cache.match(request).then(
          (cached) =>
            cached ||
            fetch(request).then((res) => {
              if (res.ok) cache.put(request, res.clone());
              return res;
            })
        )
      )
    );
  }
});
