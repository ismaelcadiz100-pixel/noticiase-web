import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveAdSlot, resolveAdScripts, resolveSmartlink } from "../../src/lib/adConfig.js";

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


test("no hay red publicitaria activa ni códigos de Adsterra en la configuración", () => {
  const config = JSON.parse(read("public/ads.config.json"));
  assert.equal(config.enabled, false);
  assert.deepEqual(config.formats, {});
  assert.deepEqual(config.slots, {});
  assert.deepEqual(resolveAdScripts(config, { consentGranted: true }), []);
  assert.equal(resolveSmartlink(config), null);
  assert.doesNotMatch(read("public/ads.config.json"), /bauval|abscloud|araplhn/);
  for (const file of ["vercel.json", "public/_headers", "functions/_middleware.js"]) {
    assert.doesNotMatch(read(file).split("/ad-frame")[0], /bauval|abscloud/, file);
  }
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
