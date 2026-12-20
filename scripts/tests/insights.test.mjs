import test from "node:test";
import assert from "node:assert/strict";
import { FEATURE_COUNT, featureVector, storyState, likelyScenario, describeOutcome, describeTarget, probabilityBand, predictHeads } from "../../src/lib/insights.js";
import { trainInsightsModel } from "../lib/insights-train.mjs";

const H = 3600e3;
const T = Date.parse("2026-12-19T10:00:00Z");

test("el estado de la historia cuenta medios y titulares con tope de 8", () => {
  const members = Array.from({ length: 12 }, (_, i) => ({ id: `a${i}`, fuente: `M${i}`, ms: T + i * 60000 }));
  const s = storyState(members, T + 20 * 60000);
  assert.equal(s.outlets, 8);
  assert.equal(s.articles, 8);
  assert.equal(featureVector(s, "politica", T).length, FEATURE_COUNT);
});

test("el escenario más probable es coherente con la probabilidad", () => {
  const solo = likelyScenario({ h24: { p: 0.1 } }, { outlets: 1, sinceLastH: 2 });
  assert.match(solo.text, /solo medio/);
  assert.ok(Math.abs(solo.p - 0.9) < 1e-9);
  assert.match(likelyScenario({ h24: { p: 0.7 } }, { outlets: 3, sinceLastH: 1 }).text, /Se sumarán/);
  assert.equal(likelyScenario(null, null), null);
  // sin datos a 24 h se usa la ventana de 6 h, nunca un 0 % inventado
  assert.equal(likelyScenario({ h24: { p: null }, h6: { p: 0.02 } }, { outlets: 1, sinceLastH: 1 }).text.includes("solo medio"), true);
  const sinDatos = predictHeads({ heads: { h6: null }, metrics: { h24: { reason: "pocos datos" } }, baseRate: { h24: 0 } }, [], "politica");
  assert.equal(sinDatos.h24.p, null);
});

test("objetivo, público y resultado se deducen sin inventar", () => {
  const t = describeTarget({ categoria: "economia", lang: "es", titulo: "El IBEX sube un 2 %" });
  assert.equal(t.kind, "Dato económico");
  const o = describeOutcome([{ fuente: "A", ms: T, titulo: "x", enlace: "u" }, { fuente: "B", ms: T + H, titulo: "y", enlace: "u" }], T + 2 * H);
  assert.equal(o.outlets, 2);
  assert.equal(o.firstFuente, "A");
  assert.match(o.state, /En expansión/);
  assert.equal(probabilityBand(0.05), "muy baja");
});

test("el modelo se entrena solo, es determinista y declara si es fiable", () => {
  const rand = (() => { let a = 7; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const arts = [];
  for (let i = 0; i < 900; i++) {
    const base = T - 6 * 24 * H + i * 9 * 60000 * 8;
    const n = rand() < 0.15 ? 3 : 1;
    for (let k = 0; k < n; k++) {
      arts.push({ id: `s${i}-${k}`, fuente: `Medio${(i + k) % 40}`, titulo: `Titular distinto numero ${i} sobre tema${i % 97} suceso${i}`, enlace: "https://x/" + i, categoria: "politica", fecha_publicacion: new Date(base + k * 40 * 60000).toISOString() });
    }
  }
  const a = trainInsightsModel(arts, { nowMs: T });
  const b = trainInsightsModel(arts, { nowMs: T });
  assert.deepEqual(a.heads, b.heads);
  assert.ok(a.stories > 100);
  for (const id of ["h6", "h24"]) assert.equal(typeof a.metrics[id].reliable, "boolean");
  const heads = predictHeads(a, featureVector(storyState([{ fuente: "A", ms: T }], T + H), "politica", T + H), "politica");
  assert.ok(heads.h24.p >= 0 && heads.h24.p <= 1);
});

test("la página de noticia muestra el análisis y el build reentrena el modelo", async () => {
  const fs = await import("node:fs");
  assert.match(fs.readFileSync("src/pages/Noticia.jsx", "utf8"), /<NewsInsights article=\{article\}/);
  assert.match(fs.readFileSync("scripts/fetch-news.mjs", "utf8"), /insights-model\.json/);
});

test("el análisis manual guarda el voto solo en el dispositivo y da un resultado coherente", async () => {
  const { solutionOptions, saveVote, readVotes, tallyByKind, expectedResult, describeTarget } = await import("../../src/lib/insights.js");
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.equal(solutionOptions("Suceso").length, 4);
  saveVote("n1", "info", "Suceso", storage);
  saveVote("n2", "inventada", "Suceso", storage); // opción no válida: se ignora
  saveVote("n3", "medidas", "Suceso", storage);
  const votes = readVotes(storage);
  assert.deepEqual(Object.keys(votes).sort(), ["n1", "n3"]);
  assert.equal(tallyByKind(votes, "Suceso").total, 2);
  const r = expectedResult("info", { scenario: { text: "X" }, outcome: { outlets: 1 } });
  assert.match(r.cobertura, /un solo medio/);
  assert.match(r.auto, /cada 2 h/);
  assert.ok(describeTarget({ categoria: "sucesos", lang: "es", titulo: "Detenido un hombre" }).problem.length > 10);
});

test("cada noticia dice para qué le sirve al lector y las opciones encajan con su tipo", async () => {
  const { describeTarget, solutionOptions } = await import("../../src/lib/insights.js");
  const t = describeTarget({ categoria: "deportes", titulo: "Sergio Scariolo regresa a los banquillos como entrenador del Hapoel Tel Aviv" });
  assert.equal(t.kindId, "Resultado o novedad deportiva");
  assert.match(t.purpose, /^Te sirve para .+\.$/);
  assert.ok(!solutionOptions(t.kindId).some((o) => /responsabilidades/.test(o.label)));
  assert.match(describeTarget({ categoria: "politica", titulo: "Algo pasa" }).purpose, /^Te sirve para/);
});

test("el modelo solo entrena con los últimos días pedidos y declara la ventana", () => {
  const T = Date.parse("2026-12-20T12:00:00Z");
  const old = { id: "viejo", fuente: "A", titulo: "x", categoria: "politica", fecha_publicacion: new Date(T - 30 * 864e5).toISOString() };
  const m = trainInsightsModel([old], { nowMs: T, windowDays: 7 });
  assert.equal(m.windowDays, 7);
  assert.equal(m.stories, 0);
});
