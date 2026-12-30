import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { redOpositorCodigo, RED_OPOSITOR_URL } from "../../src/lib/redOpositor.js";

test("Red Opositor queda apagado sin código o con un código no válido", () => {
  for (const mal of [undefined, "", "abc", "CON ESPACIO", "a".repeat(21), "<script>", "CODIGO-10"]) {
    assert.equal(redOpositorCodigo({ redOpositorCodigo: mal }), "");
  }
  assert.equal(redOpositorCodigo({ redOpositorCodigo: " NOTICIASE10 " }), "NOTICIASE10");
});

test("el aviso va rotulado, con rel de afiliado y declarado en los textos legales", () => {
  const aviso = readFileSync(new URL("../../src/components/RedOpositorAviso.jsx", import.meta.url), "utf8");
  assert.match(aviso, /Enlace de afiliado/);
  assert.match(aviso, /rel=\{AFFILIATE_REL\}/);
  assert.equal(new URL(RED_OPOSITOR_URL).hostname, "redopositor.com");
  const legal = readFileSync(new URL("../../src/pages/Legal.jsx", import.meta.url), "utf8");
  assert.match(legal, /redOpositorCodigo\(\) \?/);
});
