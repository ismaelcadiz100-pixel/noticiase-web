import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("HilltopAds y Ezoic están retirados", () => {
  for (const file of ["index.html", "public/_headers", "vercel.json", "src/App.jsx", "src/pages/Home.jsx", "src/pages/Noticia.jsx"]) {
    assert.doesNotMatch(read(file), /hilltop|upset-judgment|massive-hall|pitifulgap|ezoic|ezojs|gatekeeperconsent/i, file);
  }
  assert.equal(fs.existsSync(path.join(ROOT, "public/ads.config.json")), false);
});

test("no queda ninguna red de publicidad (ni Infolinks ni AdSense) (sin restos de otras redes en código, CSP ni textos)", () => {
  const OTRAS = /infolinks|adsense|adsbygoogle|googlesyndication|ca-pub-|hilltop|upset-judgment|massive-hall|pitifulgap|ezoic|ezojs|gatekeeperconsent|adsterra|highperformanceformat|effectivegatecpm|profitablecpm|monetag|propellerads|media\.net|setupad|clickio|popads|adcash/i;
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.join(dir, e.name);
      if (e.isDirectory()) { if (!["data", "og", "icons", "marca"].includes(e.name)) walk(rel); }
      else if (/\.(jsx?|mjs|html|json|txt|css|xml)$|^_headers$|^_redirects$/.test(e.name)) files.push(rel);
    }
  };
  for (const dir of ["src", "public", "functions"]) walk(dir);
  for (const file of [...files, "index.html", "vite.config.js", "vercel.json"]) assert.doesNotMatch(read(file), OTRAS, file);
  const site = read("src/config/site.js");
  assert.match(site, /amazonTag: "[a-z0-9-]*-21"|amazonTag: ""/);
  assert.doesNotMatch(site, /adsense/i);
});

test("la etiqueta rel=sitemap anuncia el índice canónico y robots.txt anuncia el mismo índice", () => {
  const index = read("index.html");
  const robots = read("public/robots.txt");
  assert.match(index, /rel="sitemap"[^>]+sitemap-index\.xml/);
  assert.match(robots, /Sitemap: https:\/\/noticiase\.xyz\/sitemap-index\.xml/);
});

test("las instrucciones evitan confundir el registro Vercel con el hosting Cloudflare", () => {
  const guide = read("PUBLICACION-GLOBAL-BUSCADORES-VERCEL-CLOUDFLARE.md");
  assert.match(guide, /Vercel.*registrador/i);
  assert.match(guide, /Hosting único de producción.*Cloudflare Pages/i);
  assert.match(guide, /no comprar un segundo dominio/i);
});


test("la auditoría semanal es de solo lectura, programada y no contiene pasos de despliegue", () => {
  const workflow = read(".github/workflows/scheduled-audit.yml");
  assert.match(workflow, /cron:\s*['\"]17 6 \* \* 1['\"]/);
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /permissions:\s*\n\s+contents:\s+read/);
  assert.doesNotMatch(workflow, /contents:\s+write|wrangler\s+pages\s+deploy|vercel\s+deploy|secrets\./i);
  assert.match(workflow, /npm run validate-release/);
});


test("la página de estadísticas no presenta RUM como medición sin cookies: lo supedita al consentimiento", () => {
  const page = read("src/pages/Estadisticas.jsx");
  const legal = read("src/pages/Legal.jsx");
  assert.match(page, /Rendimiento de este dispositivo \(RUM opcional\)/);
  assert.match(page, /Medición desactivada hasta aceptar analítica/);
  assert.match(page, /Revisar preferencias de analítica/);
  assert.doesNotMatch(page, /RUM 0 % Cookies|RUM sin cookies/i);
  assert.doesNotMatch(legal, /analítica anónima/i);
});

test("los recuentos de clústeres coinciden entre datos y manifiestos", () => {
  const clusters = JSON.parse(read("public/data/clusters.json"));
  const meta = JSON.parse(read("public/data/meta.json"));
  const manifest = JSON.parse(read("public/data/manifest.json"));
  assert.equal(clusters.totalClusters, clusters.clusters.length);
  assert.equal(meta.totalClusters, clusters.clusters.length);
  assert.equal(manifest.totalClusters, clusters.clusters.length);
});

test("sitemap-pages no envía paneles que prerender marca noindex por datos sin verificar", () => {
  const fetchNews = read("scripts/fetch-news.mjs");
  const prerender = read("scripts/prerender.mjs");
  for (const [hub, key] of [["luz-hoy", "pvpc"], ["carburantes", "carburantes"], ["euribor-hoy", "euribor"], ["boe-hoy", "boe"]]) {
    assert.match(prerender, new RegExp(`"/${hub}" \\? !utilityFreshness\\.${key}`));
    assert.match(fetchNews, new RegExp(`"?${hub}"?: Boolean\\(utilityFreshness\\.${key}\\)`));
  }
  assert.match(fetchNews, /servicios: Object\.values\(utilityFreshness\)\.some\(Boolean\)/);
  assert.match(fetchNews, /if \(hubIndexable\[hSlug\]\) addPageUrl/);
});
