import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveSmartlink, resolvePopunderLink, resolveHilltopScripts, resolveHilltopSlot, resolveVastVideo } from "../../src/lib/adConfig.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("HilltopAds: popunder por enlace directo y sin formatos de otras redes", () => {
  const config = JSON.parse(read("public/ads.config.json"));
  assert.equal(config.provider, "HilltopAds");
  assert.deepEqual(config.allowedScriptHosts, ["upset-judgment.com"]);
  assert.equal(resolveSmartlink(config), "https://massive-hall.com/r6hNXz");
  assert.equal(resolveSmartlink(config, "directLink"), "https://massive-hall.com/QpRgIb");
  assert.equal(resolveSmartlink(config, "popunderLink"), null);
  assert.equal(resolveSmartlink({ ...config, formats: { smartlink: { url: "https://evil.example/r6hNXz" } } }), null);
  assert.equal(resolveSmartlink({ ...config, formats: { smartlink: { url: "https://massive-hall.com/r6hNXz?x=1" } } }), null);
  assert.equal(resolvePopunderLink(config, { consentGranted: false }), null);
  assert.deepEqual(resolvePopunderLink(config, { consentGranted: true }), {
    url: "https://massive-hall.com/bA3_V.0/P-3jpJvMb/mxVhJyZGDz0K3VNqzZQV3ENpDoMd3/L_TgcG3UNhD/cs0mNvDAEU",
    frequencyMs: 24 * 3600 * 1000,
  });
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
  assert.deepEqual(resolveHilltopScripts(config, { consentGranted: true }).map((s) => s.name), ["inPagePush", "videoSlider"]);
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

test("vídeo VAST: solo con consentimiento, host permitido y marco aislado", () => {
  const config = JSON.parse(read("public/ads.config.json"));
  assert.equal(resolveVastVideo(config, { consentGranted: false }), null);
  assert.deepEqual(resolveVastVideo(config, { consentGranted: true }), { host: "pitifulgap.com" });
  assert.equal(resolveVastVideo({ ...config, formats: { vastVideo: { url: "https://evil.example/x" } } }, { consentGranted: true }), null);
  assert.equal(resolveVastVideo({ ...config, formats: { vastVideo: { url: "http://pitifulgap.com/x" } } }, { consentGranted: true }), null);
  assert.equal(resolveVastVideo({ ...config, enabled: false }, { consentGranted: true }), null);
  const component = read("src/components/VastVideo.jsx");
  assert.match(component, /consent\?\.ads === true/);
  assert.match(component, /sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"/);
  assert.doesNotMatch(component, /allow-same-origin/);
  const player = read("public/ad-frame/vast-player.js");
  assert.match(player, /askParentForConsent\(\)/);
  assert.match(player, /allowedVastHosts/);
  for (const file of ["vercel.json", "public/_headers"]) {
    assert.doesNotMatch(read(file), /bauval/, file);
  }
});
