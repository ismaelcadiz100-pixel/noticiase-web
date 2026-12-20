import test from "node:test";
import assert from "node:assert/strict";
import { articleTitleAndDescription } from "../../src/lib/seo.js";

test("cada titular de la corredera tiene descripción propia de NOTICIASE (≤160) con medio, fecha y sección", () => {
  const largo = { titulo: "Sergio Scariolo regresa a los banquillos como entrenador del Hapoel Tel Aviv tras varios meses", fuente: "The Objective", categoria: "deportes", fecha_publicacion: "2026-12-20T19:34:00Z", descripcion: "" };
  const corto = { titulo: "Sánchez y Feijóo chocan", fuente: "El País", categoria: "politica", fecha_publicacion: "2026-12-20T19:34:00Z", descripcion: "" };
  for (const a of [largo, corto]) {
    const { desc } = articleTitleAndDescription(a);
    assert.ok(desc.length <= 160, desc);
    assert.match(desc, new RegExp(a.fuente));
    assert.match(desc, /20 de diciembre/);
  }
  assert.match(articleTitleAndDescription(corto).desc, /Política/);
  assert.match(articleTitleAndDescription(corto).title, /— El País \| /);
});
