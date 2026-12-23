import test from "node:test";
import assert from "node:assert/strict";
import { graficoPieza, numeroEs } from "../lib/grafico-pieza.mjs";
import { articleImage } from "../../src/lib/ownArticles.js";

test("numeroEs entiende el formato español", () => {
  assert.equal(numeroEs("0,1760"), 0.176);
  assert.equal(numeroEs("47,1 %"), 47.1);
  assert.equal(numeroEs("−0,008"), -0.008);
  assert.ok(Number.isNaN(numeroEs("Barata")));
});

test("el gráfico sale de la tabla y se escapa el texto", () => {
  const g = graficoPieza({ slug: "boe-i-2026-01-01", titulo: "A & B <x>", tabla: { headers: ["Organismo", "Textos"], rows: [["Uno", "3"], ["Dos", "1"]], caption: "x. Fuente: BOE." } });
  assert.match(g.svg, /^<svg /);
  assert.ok(!g.svg.includes("<x>"));
  assert.match(g.svg, /Fuente: BOE/);
});

test("sin columna numérica no hay gráfico y la imagen social de un SVG es el PNG", () => {
  assert.equal(graficoPieza({ slug: "boe-2026-01-01", titulo: "t", tabla: { headers: ["a", "b"], rows: [["x", "texto"]] } }), null);
  assert.equal(articleImage({ imagen: "/img/piezas/a.svg", imagenOg: "/og/servicios-espana.png" }), "/og/servicios-espana.png");
});
