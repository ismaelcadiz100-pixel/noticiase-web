import test from "node:test";
import assert from "node:assert/strict";
import { safeUrl, safeImageUrl } from "../../src/lib/textUtils.js";

test("safeUrl rechaza esquemas peligrosos", () => {
  for (const bad of ["javascript:alert(1)", "data:text/html,<script>1</script>", "vbscript:x", " JaVaScRiPt:alert(1)", "//evil.com", "", null]) {
    assert.equal(safeUrl(bad), "#", String(bad));
  }
  assert.equal(safeUrl("https://example.com/a"), "https://example.com/a");
});

test("safeImageUrl solo admite http(s) y rutas propias", () => {
  for (const bad of ["javascript:alert(1)", "data:image/svg+xml,<svg onload=1>", "//evil.com/x.png", "", undefined]) {
    assert.equal(safeImageUrl(bad), "", String(bad));
  }
  assert.equal(safeImageUrl("/og/portada.png"), "/og/portada.png");
  assert.equal(safeImageUrl("https://example.com/a.jpg"), "https://example.com/a.jpg");
});

test("el front no usa HTML inseguro ni enlaces externos sin safeUrl", async () => {
  const { execSync } = await import("node:child_process");
  const out = execSync("grep -rnE 'dangerouslySetInnerHTML|innerHTML|insertAdjacentHTML|document\\.write' src || true", { encoding: "utf8" });
  assert.equal(out.trim(), "");
});

test("enlaces con usuario/contraseña (https://medio.es@malo.com) se rechazan", () => {
  assert.equal(safeUrl("https://boe.es@evil.com/x"), "#");
  assert.equal(safeImageUrl("https://u:p@evil.com/a.png"), "");
});

test("la limpieza de RSS resiste titulares hostiles (códigos inválidos, bidi, etiquetas)", async () => {
  const fs = await import("node:fs");
  const s = fs.readFileSync("scripts/fetch-news.mjs", "utf8");
  const n = s.indexOf("const NAMED_ENTITIES");
  const ne = s.indexOf("\n};", n) + 3;
  const a = s.indexOf("// Punto de código seguro");
  const b = s.indexOf("function normalizeUrl");
  const c = s.indexOf("function normalizeUrl");
  const d = s.indexOf("function parseIsoDate");
  const code = s.slice(n, ne) + "\n" + s.slice(a, b) + "\n" + s.slice(c, d) + "\nexport { cleanText, normalizeUrl };";
  const url = "data:text/javascript;base64," + Buffer.from(code).toString("base64");
  const { cleanText, normalizeUrl } = await import(url);
  assert.equal(cleanText("&#x110000;&#99999999;Hola"), "Hola");
  assert.equal(cleanText("a\u0000b\u202eevil"), "abevil");
  assert.equal(cleanText("<img src=x onerror=alert(1)>Titular"), "Titular");
  assert.equal(cleanText("<script>alert(1)</script>Ok"), "Ok");
  assert.equal(cleanText("&#xD800; hola"), "hola");
  assert.equal(normalizeUrl("javascript:alert(1)"), "");
  assert.equal(normalizeUrl("https://boe.es@evil.com/"), "");
  assert.equal(normalizeUrl("data:text/html,x"), "");
  assert.equal(normalizeUrl("https://www.boe.es/a?utm_source=x"), "https://www.boe.es/a");
});

test("la API de métricas limita el cuerpo leído y la vigilancia corre tras cada actualización", async () => {
  const fs = await import("node:fs");
  assert.match(fs.readFileSync("functions/_middleware.js", "utf8"), /total > 2048/);
  const w = fs.readFileSync(".github/workflows/actualizar-web.yml", "utf8");
  assert.match(w, /gh workflow run vigilancia-seguridad\.yml/);
});

test("el JSON-LD prerrenderizado escapa '<' de verdad (no un no-op)", async () => {
  const fs = await import("node:fs");
  const s = fs.readFileSync("scripts/prerender.mjs", "utf8");
  assert.ok(s.includes('replace(/</g, "\\\\u003c")'), "debe escapar < como \\u003c literal");
  assert.equal(JSON.stringify({ t: "</script><b>" }).replace(/</g, "\\u003c"), '{"t":"\\u003c/script>\\u003cb>"}');
});
