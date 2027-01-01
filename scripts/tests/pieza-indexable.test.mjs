import test from "node:test";
import assert from "node:assert/strict";
import { esIndexable, serieDePieza } from "../../src/data/actualidad.js";

const p = (slug, fecha, automatica = true) => ({ slug, fechaPublicacion: fecha, automatica });

test("solo la pieza diaria más reciente de cada serie es indexable", () => {
  const todas = [
    p("boe-2026-12-31", "2026-12-31T08:00:00Z"),
    p("boe-2026-12-30", "2026-12-30T08:00:00Z"),
    p("boe-ii-2026-12-30", "2026-12-30T08:00:00Z"),
    p("precio-luz-2026-12-31", "2026-12-31T06:00:00Z"),
    p("guia-fija", "2026-12-01T00:00:00Z", false),
  ];
  assert.equal(esIndexable(todas[0], todas), true);
  assert.equal(esIndexable(todas[1], todas), false);
  assert.equal(esIndexable(todas[2], todas), true, "boe-ii es otra serie");
  assert.equal(esIndexable(todas[3], todas), true);
  assert.equal(esIndexable(todas[4], todas), true, "las guías fijas siempre indexables");
  assert.equal(serieDePieza("precio-luz-semana"), null);
});
