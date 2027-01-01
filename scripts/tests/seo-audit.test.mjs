import test from "node:test";
import assert from "node:assert/strict";
import { checkPage } from "../seo-audit.mjs";

const ok = `<html><head><title>Portada</title><meta name="description" content="${"d".repeat(80)}"><link rel="canonical" href="https://x.test/a"><meta property="og:image" content="i"><script type="application/ld+json">{}</script></head><body><h1>Hola</h1>${"palabra ".repeat(80)}</body></html>`;

test("una página correcta no tiene problemas", () => {
  assert.deepEqual(checkPage("https://x.test/a", ok, 200).problems, []);
});

test("detecta título largo, sin h1 y canónica distinta", () => {
  const bad = ok.replace("<title>Portada", `<title>${"t".repeat(80)}`).replace("<h1>Hola</h1>", "").replace("/a\"", "/b\"");
  const p = checkPage("https://x.test/a", bad, 200).problems.join("|");
  assert.match(p, /título de 80/);
  assert.match(p, /0 etiquetas h1/);
  assert.match(p, /canónica distinta/);
});

test("marca noindex", () => {
  assert.equal(checkPage("https://x.test/a", ok.replace("<head>", '<head><meta name="robots" content="noindex, follow">'), 200).noindex, true);
});
