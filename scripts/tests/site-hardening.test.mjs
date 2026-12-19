import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("las secciones ocultan titulares y aplican noindex si el snapshot editorial no es reciente", () => {
  const section = read("src/pages/SectionPage.jsx");
  assert.match(section, /evaluateNewsSnapshotFreshness/);
  assert.match(section, /setItems\(freshness\.fresh \? filterFreshNewsItems\(sectionData\) : \[\]\)/);
  assert.match(section, /currentItems\.length === 0/);
  assert.match(section, /noindex: !currentSectionFresh/);
  assert.match(section, /Actualidad de esta sección temporalmente en pausa/);
});

test("el HTML prerenderizado aplica la misma puerta de actualidad antes de incluir titulares", () => {
  const prerender = read("scripts/prerender.mjs");
  assert.match(prerender, /evaluateNewsSnapshotFreshness/);
  assert.match(prerender, /newsIsFresh \? \(homeData\.topClusters/);
  assert.match(prerender, /noindex: !newsIsFresh/);
  assert.match(prerender, /noindex: !newsIsFresh \|\| secItems\.length < 3/);
});

test("el service worker nunca devuelve un snapshot de noticias antiguo sin conexión", () => {
  const sw = read("public/sw.js");
  assert.match(sw, /News\/data endpoints are network-first/);
  assert.match(sw, /fetch\(request, \{ cache: "no-store" \}\)/);
  assert.doesNotMatch(sw, /caches\.open\(DATA_CACHE\)/);
  assert.match(sw, /c\.match\("\/offline\.html"\)/);
  assert.doesNotMatch(sw, /cache\.put\("\/"/);
  const offline = read("public/offline.html");
  assert.match(offline, /name="robots" content="noindex, nofollow"/);
  assert.match(offline, /No mostramos titulares ni indicadores guardados como si fueran actuales/);
});

test("RUM solo acepta métricas y valores acotados del mismo origen", () => {
  const middleware = read("functions/_middleware.js");
  assert.match(middleware, /allowedNames = new Set\(\["LCP", "INP", "CLS", "TTFB"\]\)/);
  assert.match(middleware, /!origin \|\| origin !== url\.origin/);
  assert.match(middleware, /contentLength > 2048/);
  assert.match(middleware, /pathIsSafe/);
  assert.match(middleware, /rating === expectedRating/);
});

test("el código público no incluye el correo personal de respaldo de PayPal", () => {
  const site = read("src/config/site.js");
  assert.doesNotMatch(site, /paypalEmail|@gmail\.com/);
  assert.match(site, /paypalHostedButtonId/);
});

test("no se carga RRM sin producto de suscripción y la política legal coincide con los servicios activos", () => {
  const index = read("index.html");
  const legal = read("src/pages/Legal.jsx");
  assert.doesNotMatch(index, /swg-basic\.js|SWG_BASIC|CAow2vnODA/);
  assert.match(legal, /no incorpora actualmente una suscripción de pago/);
  assert.doesNotMatch(legal, /Google Reader Revenue Manager|mediante <strong>Stripe<\/strong>/);
});

test("CSP de páginas: anuncios de HilltopAds con dominios rotatorios, sin scripts en línea ni fuentes innecesarias", () => {
  const headers = read("public/_headers");
  const mainCsp = headers.split("/ad-frame/*")[0];
  // HilltopAds carga scripts (p. ej. belatedexternal.com), vídeos VAST, marcos y medidores de
  // anunciantes desde dominios que rotan: script-src, connect-src, frame-src y media-src admiten https:.
  for (const directive of ["script-src", "connect-src", "frame-src", "media-src"]) {
    assert.match(mainCsp, new RegExp(`${directive} [^;]*https:[; ]`), directive);
  }
  assert.doesNotMatch(mainCsp, /script-src[^;]*('unsafe-inline'|'unsafe-eval'|http:)/);
  assert.doesNotMatch(mainCsp, /fonts\.googleapis|fonts\.gstatic/);
  assert.match(mainCsp, /object-src 'none'/);
});


test("RUM solo se inicializa tras aceptar analítica y se detiene al retirar el consentimiento", () => {
  const main = read("src/main.jsx");
  const consent = read("src/context/ConsentContext.jsx");
  const rum = read("src/lib/rum.js");
  assert.doesNotMatch(main, /initRumTelemetry\(\)/);
  assert.match(consent, /if \(consent\?\.analytics === true\)/);
  assert.match(consent, /return initRumTelemetry\(\)/);
  assert.match(consent, /stopRumTelemetry\(\)/);
  assert.match(rum, /document\.removeEventListener\("visibilitychange"/);
  assert.match(rum, /observer\.disconnect\(\)/);
  assert.match(rum, /navigator\.sendBeacon/);
});

test("analítica y publicidad requieren selección explícita; rechazo y aceptación son visibles en el diálogo", () => {
  const consent = read("src/context/ConsentContext.jsx");
  const ads = read("src/components/HilltopAds.jsx");
  const dialog = read("src/components/CookieConsent.jsx");
  assert.match(consent, /if \(consent\?\.analytics === true\) \{\s*loadGoogleAnalytics\(\);\s*return initRumTelemetry\(\);/);
  assert.match(consent, /revokeGoogleAnalytics\(\)/);
  assert.match(ads, /consent\?\.ads !== true/);
  assert.match(dialog, /onClick=\{rejectAll\}/);
  assert.match(dialog, /onClick=\{acceptAll\}/);
  // Primera visita: aviso no bloqueante; al reabrir desde el pie sigue siendo un diálogo modal.
  assert.match(dialog, /aria-modal=\{consent === null \? "false" : "true"\}/);
  assert.match(dialog, /pointer-events-none/);
  assert.match(dialog, /event\.key !== "Tab"/);
  assert.match(dialog, /ref=\{rejectRef\}/);
  assert.match(dialog, /Google Analytics 4 \+ Web Vitals/);
  assert.match(dialog, /fixed inset-0 z-\[80\] flex items-end justify-center/);
});
