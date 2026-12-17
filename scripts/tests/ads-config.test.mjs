import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveAdSlot } from "../../src/lib/adConfig.js";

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
  assert.equal(config.provider, "Adsterra");
  assert.equal(config.enabled, true);
  assert.match(component, /fetch\("\/ads\.config\.json"/);
  assert.match(component, /consent\?\.ads === true/);
  assert.match(component, /resolveAdSlot\(/);
  assert.doesNotMatch(component, /afc8086bd991ab9ef3d69a0faae3cb24|54afa5d62d64a69d47f69221d1cd8f0a|fbe59034e3030f9dbb4cb9766669f95e/);
});


test("las tres unidades documentadas por el panel coinciden con sus formatos y claves actuales", () => {
  const config = JSON.parse(read("public/ads.config.json"));
  assert.equal(config.publisherId, "3508032");
  assert.equal(config.enabled, true);
  assert.deepEqual(
    Object.fromEntries(Object.entries(config.slots).filter(([name]) => ["midFeedDesktop", "midFeedMobile", "sidebarCard"].includes(name)).map(([name, slot]) => [name, { unitId: slot.adUnitId, key: slot.adsterraKey, width: slot.width, height: slot.height }])),
    {
      midFeedDesktop: { unitId: "32807890", key: "afc8086bd991ab9ef3d69a0faae3cb24", width: 728, height: 90 },
      midFeedMobile: { unitId: "32807891", key: "54afa5d62d64a69d47f69221d1cd8f0a", width: 320, height: 50 },
      sidebarCard: { unitId: "32807889", key: "fbe59034e3030f9dbb4cb9766669f95e", width: 300, height: 250 },
    }
  );
});

test("los banners 160x600, 160x300 y 468x60 están registrados y solo se usan por nombre", () => {
  const config = JSON.parse(read("public/ads.config.json"));
  assert.deepEqual(
    ["skyscraper160x600", "tower160x300", "tablet468x60"].map((n) => [n, config.slots[n].adUnitId, config.slots[n].width, config.slots[n].height]),
    [["skyscraper160x600", "32918497", 160, 600], ["tower160x300", "32918496", 160, 300], ["tablet468x60", "32918498", 468, 60]]
  );
  assert.equal(resolveAdSlot(config, { consentGranted: true, named: "skyscraper160x600" }).width, 160);
  assert.equal(resolveAdSlot(config, { consentGranted: true, isDesktop: true }).slotName, "midFeedDesktop");
});
