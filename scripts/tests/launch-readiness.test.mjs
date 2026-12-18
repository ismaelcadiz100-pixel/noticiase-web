import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("los anuncios siguen exigiendo activación explícita de build", () => {
  const component = read("src/components/AdSlot.jsx");
  assert.match(read(".env.production"), /^VITE_ADS_ENABLED=true$/m);
  assert.match(component, /VITE_ADS_ENABLED === "true"/);
  assert.match(component, /if \(!ADS_ENABLED\) return null/);
});

async function executeAdFrame(config, parentAnswer = null) {
  const frame = read("public/ad-frame/index.html");
  const match = frame.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match, "el iframe debe contener su script de control");
  const appended = [];
  const root = {
    style: {},
    querySelector: () => null,
    appendChild: (node) => appended.push(node.src),
  };
  const origin = "https://noticiase.xyz";
  let listener = null;
  const window = {
    location: { origin, search: "?key=afc8086bd991ab9ef3d69a0faae3cb24&w=728&h=90" },
    addEventListener: (_type, fn) => { listener = fn; },
    removeEventListener: () => { listener = null; },
    setTimeout: (callback) => { if (parentAnswer === null) queueMicrotask(callback); return 1; },
    clearTimeout: () => {},
  };
  window.parent = parentAnswer === null ? window : {
    postMessage: () => queueMicrotask(() => listener?.({
      source: parentAnswer.source === "otro" ? {} : window.parent,
      origin: parentAnswer.origin || origin,
      data: { type: "noticiase-ad-consent", ads: parentAnswer.ads },
    })),
  };
  if (parentAnswer && (parentAnswer.source === "otro" || parentAnswer.origin)) {
    window.setTimeout = (callback) => { setImmediate(callback); return 1; };
  }
  const document = {
    getElementById: () => root,
    createElement: () => ({ setAttribute() {}, async: false, src: "", onload: null, onerror: null }),
  };
  const context = {
    URLSearchParams,
    window,
    document,
    fetch: async () => ({ ok: true, json: async () => config }),
  };
  await vm.runInNewContext(match[1], context, { timeout: 1000 });
  return appended;
}

test("la página pública del iframe no hace peticiones al proveedor si la configuración está apagada", async () => {
  const frame = read("public/ad-frame/index.html");
  assert.match(frame, /fetch\("\/ads\.config\.json"/);
  assert.match(frame, /config\?\.provider !== "Adsterra"/);
  assert.match(frame, /config\?\.enabled !== true/);
  assert.match(frame, /config\?\.requireAepdConsent !== true/);
  assert.match(frame, /askParentForAdsConsent\(\)/);
  assert.match(frame, /noticiase-ad-consent/);
  assert.match(frame, /slot\.adsterraKey === key/);
  const appended = await executeAdFrame({ enabled: false, requireAepdConsent: true, slots: {} });
  assert.deepEqual(appended, []);
});

test("el iframe solo inicia el proveedor si existe consentimiento y la key pertenece a un slot permitido", async () => {
  const allowedKey = "afc8086bd991ab9ef3d69a0faae3cb24";
  const allowedConfig = {
    provider: "Adsterra",
    enabled: true,
    requireAepdConsent: true,
    slots: {
      midFeedDesktop: {
        adUnitId: "32807890",
        width: 728,
        height: 90,
        adsterraKey: allowedKey,
      },
    },
  };
  const noConsent = await executeAdFrame(allowedConfig);
  assert.deepEqual(noConsent, []);
  const refused = await executeAdFrame(allowedConfig, { ads: false });
  assert.deepEqual(refused, []);
  const otherSender = await executeAdFrame(allowedConfig, { ads: true, source: "otro" });
  assert.deepEqual(otherSender, []);
  const otherOrigin = await executeAdFrame(allowedConfig, { ads: true, origin: "https://ejemplo.invalid" });
  assert.deepEqual(otherOrigin, []);
  const wrongKey = await executeAdFrame({
    enabled: true,
    requireAepdConsent: true,
    slots: { top: { adsterraKey: "00000000000000000000000000000000" } },
  }, { ads: true });
  assert.deepEqual(wrongKey, []);
  const allowed = await executeAdFrame(allowedConfig, { ads: true });
  assert.deepEqual(allowed, [`https://bauval.org/22/${allowedKey}`]);
});

test("la etiqueta rel=sitemap anuncia el índice canónico y robots.txt anuncia el mismo índice", () => {
  const index = read("index.html");
  const robots = read("public/robots.txt");
  assert.match(index, /rel="sitemap"[^>]+sitemap-index\.xml/);
  assert.match(robots, /Sitemap: https:\/\/noticiase\.xyz\/sitemap-index\.xml/);
});

test("las instrucciones evitan confundir el registro Vercel con el hosting Cloudflare", () => {
  const guide = read("PUBLICACION-GLOBAL-BUSCADORES-VERCEL-CLOUDFLARE-ADSTERRA.md");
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
