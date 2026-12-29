import test from "node:test";
import assert from "node:assert/strict";
import { evaluarCabeceras } from "../vigilancia-seguridad.mjs";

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
