import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveAdSlot, resolveAdScripts, resolveSmartlink, resolvePopunderLink, resolveHilltopScripts, resolveHilltopSlot } from "../../src/lib/adConfig.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

const baseConfig = {
  provider: "Adsterra",
  enabled: true,
  requireAepdConsent: true,
  slots: {
    midFeedDesktop: { width: 728, height: 90, adsterraKey: "afc8086bd991ab9ef3d69a0faae3cb24" },
    midFeedMobile: { width: 320, height: 50, adsterraKey: "54afa5d62d64a69d47f69221d1cd8f0a" },
    sidebarCard: { width: 300, height: 250, adsterraKey: "fbe59034e3030f9dbb4cb9766669f95e" },
  },
};

test("Adsterra requiere interruptor de proveedor y consentimiento publicitario explícito", () => {
  assert.equal(resolveAdSlot({ ...baseConfig, enabled: false }, { consentGranted: true }), null);
  assert.equal(resolveAdSlot({ ...baseConfig, requireAepdConsent: false }, { consentGranted: true }), null);
  assert.equal(resolveAdSlot(baseConfig, { consentGranted: false }), null);
  assert.equal(resolveAdSlot({ ...baseConfig, provider: "unknown" }, { consentGranted: true }), null);
});

test("Adsterra selecciona un único formato autorizado según dispositivo y tipo de hueco", () => {
  assert.deepEqual(resolveAdSlot(baseConfig, { consentGranted: true, isDesktop: true }), {
    slotName: "midFeedDesktop", key: "afc8086bd991ab9ef3d69a0faae3cb24", width: 728, height: 90,
  });
  assert.deepEqual(resolveAdSlot(baseConfig, { consentGranted: true, isDesktop: false }), {
    slotName: "midFeedMobile", key: "54afa5d62d64a69d47f69221d1cd8f0a", width: 320, height: 50,
  });
  assert.deepEqual(resolveAdSlot(baseConfig, { consentGranted: true, isDesktop: true, isRectangle: true }), {
    slotName: "sidebarCard", key: "fbe59034e3030f9dbb4cb9766669f95e", width: 300, height: 250,
  });
});

test("la configuración de anuncios rechaza claves y dimensiones malformadas", () => {
  const invalidKey = structuredClone(baseConfig);
  invalidKey.slots.midFeedDesktop.adsterraKey = "https://bad.example/script.js";
  assert.equal(resolveAdSlot(invalidKey, { consentGranted: true }), null);

  const invalidDimensions = structuredClone(baseConfig);
  invalidDimensions.slots.midFeedDesktop.width = 99999;
  assert.equal(resolveAdSlot(invalidDimensions, { consentGranted: true }), null);
});

test("AdSlot obtiene claves de ads.config.json y no mantiene copias de identificadores en el componente", () => {
  const component = read("src/components/AdSlot.jsx");
  const config = JSON.parse(read("public/ads.config.json"));
  assert.match(component, /fetch\("\/ads\.config\.json"/);
  assert.match(component, /consent\?\.ads === true/);
  assert.match(component, /resolveAdSlot\(/);
  assert.doesNotMatch(component, /afc8086bd991ab9ef3d69a0faae3cb24|54afa5d62d64a69d47f69221d1cd8f0a|fbe59034e3030f9dbb4cb9766669f95e/);
});


test("HilltopAds: enlaces patrocinados y ningún formato de Adsterra", () => {
  const config = JSON.parse(read("public/ads.config.json"));
  assert.equal(config.provider, "HilltopAds");
  assert.deepEqual(config.allowedScriptHosts, ["upset-judgment.com"]);
  assert.deepEqual(resolveAdScripts(config, { consentGranted: true }), []);
  assert.equal(resolveSmartlink(config), "https://massive-hall.com/r6hNXz");
  assert.equal(resolveSmartlink(config, "directLink"), "https://massive-hall.com/QpRgIb");
  assert.equal(resolveSmartlink(config, "popunderLink"), null);
  assert.equal(resolveSmartlink({ ...config, formats: { smartlink: { url: "https://evil.example/r6hNXz" } } }), null);
  assert.equal(resolveSmartlink({ ...config, formats: { smartlink: { url: "https://massive-hall.com/r6hNXz?x=1" } } }), null);
  assert.equal(resolvePopunderLink(config, { consentGranted: false }), null);
  assert.equal(resolvePopunderLink(config, { consentGranted: true }), null);
  assert.doesNotMatch(read("public/ads.config.json"), /bauval|abscloud|araplhn/);
  for (const file of ["vercel.json", "public/_headers", "functions/_middleware.js"]) {
    assert.doesNotMatch(read(file).split("/ad-frame")[0], /bauval|abscloud/, file);
  }
});

test("el popunder rechaza hosts no permitidos, http, parámetros y frecuencias fuera de rango", () => {
  const base = JSON.parse(read("public/ads.config.json"));
  const withUrl = (url, extra = {}) => ({ ...base, formats: { popunderLink: { url, frequencyHours: 24, ...extra } } });
  const good = "https://massive-hall.com/bA3_V.0/P-3jpJvMb/mxVhJyZGDz0K3VNqzZQV3ENpDoMd3/L_TgcG3UNhD/cs0mNvDAEU";
  assert.ok(resolvePopunderLink(withUrl(good), { consentGranted: true }));
  assert.equal(resolvePopunderLink(withUrl(good.replace("https:", "http:")), { consentGranted: true }), null);
  assert.equal(resolvePopunderLink(withUrl(good.replace("massive-hall.com", "evil.example")), { consentGranted: true }), null);
  assert.equal(resolvePopunderLink(withUrl(`${good}?x=1`), { consentGranted: true }), null);
  assert.equal(resolvePopunderLink(withUrl(good, { frequencyHours: 0 }), { consentGranted: true }), null);
  assert.equal(resolvePopunderLink({ ...base, enabled: false }, { consentGranted: true }), null);
  const component = read("src/components/PopunderLink.jsx");
  assert.match(component, /consent\?\.ads !== true/);
  assert.match(component, /"noopener"/);
});

test("Google News: sin popunder ni avisos tipo notificación (experiencias abusivas de Chrome)", () => {
  const config = JSON.parse(read("public/ads.config.json"));
  assert.equal(config.formats.popunderLink, undefined);
  assert.equal(config.formats.inPagePush, undefined);
  assert.equal(resolvePopunderLink(config, { consentGranted: true }), null);
  assert.doesNotMatch(read("src/App.jsx"), /<PopunderLink\b/);
});

test("una red nueva solo se activa con proveedor, interruptor, consentimiento y host permitido", () => {
  const config = {
    provider: "OtraRed", enabled: true, requireAepdConsent: true,
    allowedScriptHosts: ["ads.example"], allowedLinkHosts: ["go.example"],
    formats: {
      socialBar: { src: "https://ads.example/14/e3556b7f5ccc2450e3b337c61ac76b91" },
      popunder: { src: "http://ads.example/1/71dea849c013336abbee838cb322ff4f" },
      smartlink: { url: "https://go.example/4/01444637bc1396272ff836e5c7843b84" },
    },
  };
  assert.deepEqual(resolveAdScripts(config, { consentGranted: false }), []);
  assert.deepEqual(resolveAdScripts(config, { consentGranted: true }), [
    { name: "socialBar", src: "https://ads.example/14/e3556b7f5ccc2450e3b337c61ac76b91" },
  ]);
  assert.equal(resolveSmartlink(config), "https://go.example/4/01444637bc1396272ff836e5c7843b84");
  assert.equal(resolveSmartlink({ ...config, enabled: false }), null);
  const loader = read("src/components/AdsterraScripts.jsx");
  assert.match(loader, /consent\?\.ads !== true/);
});

test("no quedan huecos de banner vacíos en las páginas; el enlace patrocinado va rotulado", () => {
  for (const page of ["Home", "Noticia", "SectionPage", "Actualidad", "Estadisticas", "Guardados"]) {
    assert.doesNotMatch(read(`src/pages/${page}.jsx`), /<AdSlot\b/, page);
  }
  const link = read("src/components/SponsoredLink.jsx");
  assert.match(link, /rel="sponsored nofollow noopener noreferrer"/);
  assert.match(link, /Publicidad/);
});

test("HilltopAds: multitag global y banners solo con consentimiento y host permitido", () => {
  const config = JSON.parse(read("public/ads.config.json"));
  assert.deepEqual(resolveHilltopScripts(config, { consentGranted: false }), []);
  assert.deepEqual(resolveHilltopScripts(config, { consentGranted: true }).map((s) => s.name), ["videoSlider"]);
  for (const { src } of resolveHilltopScripts(config, { consentGranted: true })) assert.match(src, /^https:\/\/upset-judgment\.com\//);
  assert.equal(resolveHilltopSlot(config, "banner300x100Mobile", { consentGranted: false }), null);
  assert.equal(resolveHilltopSlot(config, "banner300x100Mobile", { consentGranted: true }).mobileOnly, true);
  assert.equal(resolveHilltopSlot(config, "banner300x250", { consentGranted: true }).height, 250);
  assert.equal(resolveHilltopSlot(config, "otro", { consentGranted: true }), null);
  const evil = structuredClone(config);
  evil.slots.banner300x250.src = "//evil.example/b/XOV.s-ddGcl/0xYKWlcE/deGmH9Fu";
  assert.equal(resolveHilltopSlot(evil, "banner300x250", { consentGranted: true }), null);
  assert.equal(resolveHilltopSlot({ ...config, enabled: false }, "banner300x250", { consentGranted: true }), null);
  for (const file of ["vercel.json", "public/_headers", "functions/_middleware.js"]) {
    assert.match(read(file), /script-src[^;]*https:\/\/upset-judgment\.com/, file);
  }
  const component = read("src/components/HilltopAds.jsx");
  assert.match(component, /consent\?\.ads !== true/);
  assert.doesNotMatch(component, /innerHTML/);
});
