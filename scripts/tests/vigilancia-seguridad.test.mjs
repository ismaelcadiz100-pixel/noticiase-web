import test from "node:test";
import assert from "node:assert/strict";
import { evaluarCabeceras, evaluarPortada } from "../vigilancia-seguridad.mjs";

const buenas = () => new Headers({
  "strict-transport-security": "max-age=63072000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=()",
  "content-security-policy": "default-src 'self'; script-src 'self' 'sha256-x'; frame-ancestors 'self'",
});

test("cabeceras correctas no dan fallos", () => assert.deepEqual(evaluarCabeceras(buenas()), []));
test("detecta HSTS corto, unsafe-eval y falta de CSP", () => {
  const h = buenas(); h.set("strict-transport-security", "max-age=100"); h.set("content-security-policy", "script-src 'unsafe-eval'");
  const f = evaluarCabeceras(h);
  assert.ok(f.some((x) => /HSTS/.test(x)) && f.some((x) => /unsafe-eval/.test(x)));
  h.delete("content-security-policy");
  assert.ok(evaluarCabeceras(h).some((x) => /Falta Content-Security-Policy/.test(x)));
});

const desafio = () => new Headers({ "cf-mitigated": "challenge", server: "cloudflare" });
test("desafío de Cloudflare con origen comprobado: aviso, no fallo", () => {
  const r = evaluarPortada(403, desafio(), "noticiase.xyz", true);
  assert.deepEqual(r.fallos, []);
  assert.ok(r.avisos.some((x) => /ZONA NO COMPROBADA/.test(x)));
});
test("desafío sin comprobar el origen sigue siendo fallo", () => {
  const r = evaluarPortada(403, desafio(), "noticiase.xyz", false);
  assert.equal(r.avisos.length, 0);
  assert.ok(r.fallos.some((x) => /ZONA NO COMPROBADA/.test(x)));
});
test("un 403 o 500 sin desafío, o un desafío sin Cloudflare, siguen siendo fallo", () => {
  assert.ok(evaluarPortada(403, new Headers({ server: "cloudflare" }), "x", true).fallos.some((x) => /403/.test(x)));
  assert.ok(evaluarPortada(500, buenas(), "x", true).fallos.some((x) => /500/.test(x)));
  assert.ok(evaluarPortada(403, new Headers({ "cf-mitigated": "challenge" }), "x", true).fallos.length > 0);
});
test("portada 200 con cabeceras malas sigue siendo fallo", () => {
  const h = buenas(); h.delete("strict-transport-security");
  assert.ok(evaluarPortada(200, h, "x", true).fallos.some((x) => /HSTS/.test(x)));
});
