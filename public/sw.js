/**
 * NOTICIASE v4.0 — Service Worker Offline-First limpio y optimizado
 * - Normaliza claves de caché en /data/*.json (evita fugas por ?t=...)
 * - Cachea tipografías de Google Fonts para lectura offline idéntica
 */
const SHELL_CACHE = "noticiase-shell-v9";
const DATA_CACHE = "noticiase-data-v9";
const FONT_CACHE = "noticiase-fonts-v9";
const SHELL_URLS = ["/", "/manifest.webmanifest", "/favicon.svg", "/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .then(() => self.skipWaiting())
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

  // Tipografías de Google Fonts (Cache-First con actualización silenciosa)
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

  // Datos JSON (/data/*): Network-First con clave canónica sin query params (?t=...)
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

  // Navegación SPA: Network-First con fallback offline a "/"
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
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

  // Bundles compilados de Vite (/assets/*): Cache-First inmutable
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
