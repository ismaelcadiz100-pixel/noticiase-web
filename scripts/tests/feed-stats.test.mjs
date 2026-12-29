import test from "node:test";
import assert from "node:assert/strict";
import { emptyStats, planCycle, applyResults, DISCARD_AFTER, PROBE_EVERY, MIN_ACTIVE_PER_CATEGORY, SLOW_MS, SLOW_STREAK } from "../lib/feed-stats.mjs";

const feeds = Array.from({ length: 20 }, (_, i) => ({ fuente: `f${i}`, categoria: "x" }));
const run = (stats, res, n) => {
  const plan = planCycle(feeds, stats);
  return applyResults(stats, feeds, res, { cycle: plan.cycle, nowIso: "2026-12-25T00:00:00Z" });
};

test("descarta tras DISCARD_AFTER lecturas sin novedad y los fallos no cuentan", () => {
  let st = emptyStats();
  for (let i = 0; i < DISCARD_AFTER - 1; i++) st = run(st, new Map([["f0", { ok: true, nuevas: 0 }]]));
  st = run(st, new Map([["f0", { ok: false, nuevas: 0 }]]));
  assert.ok(!st.feeds.f0.discarded);
  st = run(st, new Map([["f0", { ok: true, nuevas: 0 }]]));
  assert.equal(st.feeds.f0.discarded, true);
});

test("una novedad reinicia la racha y reactiva", () => {
  let st = emptyStats();
  for (let i = 0; i < DISCARD_AFTER; i++) st = run(st, new Map([["f1", { ok: true, nuevas: 0 }]]));
  assert.equal(st.feeds.f1.discarded, true);
  st = run(st, new Map([["f1", { ok: true, nuevas: 3 }]]));
  assert.equal(st.feeds.f1.discarded, false);
  assert.equal(st.feeds.f1.streak, 0);
});

test("los descartados se saltan salvo una prueba cada PROBE_EVERY ciclos", () => {
  let st = emptyStats();
  for (let i = 0; i < DISCARD_AFTER; i++) st = run(st, new Map([["f2", { ok: true, nuevas: 0 }]]));
  let probes = 0, skipped = 0;
  for (let i = 0; i < PROBE_EVERY; i++) {
    const p = planCycle(feeds, st);
    if (p.probes.has("f2")) probes++;
    if (p.skipped.has("f2")) skipped++;
    st = applyResults(st, feeds, new Map(), { cycle: p.cycle, nowIso: "x" });
  }
  assert.equal(probes, 1);
  assert.equal(skipped, PROBE_EVERY - 1);
});

test("cada categoría conserva un mínimo de feeds activos", () => {
  let st = emptyStats();
  const todos = new Map(feeds.map((f) => [f.fuente, { ok: true, nuevas: 0 }]));
  for (let i = 0; i < DISCARD_AFTER; i++) st = run(st, todos);
  const p = planCycle(feeds, st);
  assert.ok(feeds.length - p.skipped.size - p.probes.size >= MIN_ACTIVE_PER_CATEGORY);
});

import { loadPublishedFeedStats } from "../lib/feed-stats.mjs";
test("el historial publicado se pide con User-Agent y se reintenta", async () => {
  let calls = 0, ua = null;
  const fake = async (_u, opts) => {
    calls++; ua = opts.headers["user-agent"];
    if (calls === 1) return { ok: false, status: 403 };
    return { ok: true, status: 200, json: async () => ({ cycle: 7, feeds: { a: { streak: 3 } } }) };
  };
  const s = await loadPublishedFeedStats({ baseUrl: "https://x.test", fetchImpl: fake, log: {} });
  assert.equal(s.cycle, 7);
  assert.equal(calls, 2);
  assert.ok(ua);
});

test("una fuente directa lenta y sin novedad se descarta antes que una rápida; una de Google nunca por lentitud", () => {
  let st = emptyStats();
  for (let i = 0; i < SLOW_STREAK; i++) st = run(st, new Map([["f2", { ok: true, nuevas: 0, latencyMs: SLOW_MS + 2000 }], ["f3", { ok: true, nuevas: 0, latencyMs: 300 }], ["f4", { ok: true, nuevas: 0, latencyMs: SLOW_MS + 2000, google: true }]]));
  assert.equal(st.feeds.f2.discarded, true);
  assert.ok(!st.feeds.f3.discarded);
  assert.ok(!st.feeds.f4.discarded);
});

test("presupuesto de Google: por encima del tope se dejan sin leer los que menos han aportado", () => {
  const gf = Array.from({ length: 12 }, (_, i) => ({ fuente: `g${i}`, categoria: "y", google: true }));
  const st = emptyStats();
  gf.forEach((f, i) => { st.feeds[f.fuente] = { streak: 0, totalNew: i * 10, discarded: false }; });
  const plan = planCycle(gf, st, { maxGoogle: 10 });
  assert.equal(plan.skipped.size, 2);
  assert.ok(plan.skipped.has("g0") && plan.skipped.has("g1"));
  assert.equal(planCycle(gf, st, { maxGoogle: 12 }).skipped.size, 0);
});
