/**
 * NOTICIASE v13.0 — Service Worker con invalidación inmediata de cachés antiguas (v4-v8)
 * - Purga automáticamente cualquier shell antiguo que mostrara botones obsoletos
 * - Navegación HTML siempre fresca desde red (cache: "no-store") con respaldo offline
 */
const SHELL_CACHE = "noticiase-shell-v9";
const DATA_CACHE = "noticiase-data-v9";
const FONT_CACHE = "noticiase-fonts-v9";
const SHELL_URLS = ["/manifest.webmanifest", "/favicon.svg", "/apple-touch-icon.png"];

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
  const valid = new Set([SHELL_CACHE, DATA_CACHE, FONT_CACHE]);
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

  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          const network = fetch(request)
            .then((res) => {
              if (res.ok) cache.put(request, res.clone());
              return res;
            })
            .catch(() => cached);
          return cached || network;
        })
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/ad-frame")) return;

  if (url.pathname.startsWith("/data/")) {
    const canonicalKey = new Request(url.origin + url.pathname);
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(DATA_CACHE).then((c) => c.put(canonicalKey, copy));
          }
          return res;
        })
        .catch(() => caches.open(DATA_CACHE).then((c) => c.match(canonicalKey)))
    );
    return;
  }

  // Navegación HTML: siempre fresca desde red sin caché intermedia
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-store" })
        .then((res) => {
          if (res.ok && url.pathname === "/") {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put("/", copy));
          }
          return res;
        })
        .catch(() => caches.open(SHELL_CACHE).then((c) => c.match("/")))
    );
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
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
