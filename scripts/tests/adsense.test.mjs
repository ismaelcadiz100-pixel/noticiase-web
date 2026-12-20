import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { adsenseClient, adsenseEnabled, adsenseSlot, adsTxtContent, adsenseHeadTags } from "../../src/lib/adsense.js";
import { SITE_CONFIG } from "../../src/config/site.js";

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const ON = { adsenseClient: "ca-pub-1234567890123456", adsenseSlots: { portada: "1111111111", noticia: "bad" } };

test("AdSense apagado sin ID: sin etiquetas, sin ads.txt, sin huecos", () => {
  const off = { adsenseClient: "", adsenseSlots: { portada: "1111111111" } };
  assert.equal(adsenseEnabled(off), false);
  assert.equal(adsenseHeadTags(off), "");
  assert.equal(adsTxtContent(off), "");
  assert.equal(adsenseSlot("portada", off), "");
  assert.equal(adsenseEnabled({ adsenseClient: "pub-123" }), false);
});

test("AdSense con ID: ads.txt oficial, etiquetas de <head> y solo huecos válidos", () => {
  assert.equal(adsenseClient(ON), "ca-pub-1234567890123456");
  assert.equal(adsTxtContent(ON), "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
  const tags = adsenseHeadTags(ON);
  assert.match(tags, /<meta name="google-adsense-account" content="ca-pub-1234567890123456" \/>/);
  assert.match(tags, /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-1234567890123456" crossorigin="anonymous"/);
  assert.equal(adsenseSlot("portada", ON), "1111111111");
  assert.equal(adsenseSlot("noticia", ON), "");
});

test("no hay ads.txt fijo en public/ ni otras redes: lo genera la compilación desde site.js", () => {
  assert.equal(fs.existsSync(path.join(ROOT, "public/ads.txt")), false);
  assert.match(read("vite.config.js"), /adsensePlugin\(\)/);
  assert.equal(typeof SITE_CONFIG.adsenseClient, "string");
});

test("la CSP deja cargar AdSense y su aviso de privacidad (https:)", () => {
  const csp = read("public/_headers").split("/assets/*")[0];
  for (const d of ["script-src", "frame-src", "connect-src", "img-src"]) assert.match(csp, new RegExp(`${d} [^;]*https:[; ]`), d);
});

test("los bloques de AdSense de la web (display, Multiplex, In-article) tienen ID válido", async () => {
  const { SITE_CONFIG } = await import("../../src/config/site.js");
  const { adsenseSlot } = await import("../../src/lib/adsense.js");
  for (const name of ["portada", "noticia", "multiplex", "inArticle"]) {
    assert.match(adsenseSlot(name, SITE_CONFIG), /^\d{10}$/, name);
  }
});
