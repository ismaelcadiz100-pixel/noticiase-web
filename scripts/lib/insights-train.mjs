// Entrena en cada actualización el modelo del análisis por noticia (insights-model.json).
// Solo usa metadatos reales de los titulares (medio, hora, sección); no lee texto de terceros.
import { buildStoryClusters } from "./cluster-engine.mjs";
import { HEADS, INSIGHT_CATS, FEATURE_COUNT, storyState, featureVector, mlpForward } from "../../src/lib/insights.js";

const HOUR = 3600e3;
const SNAPSHOTS_H = [0.5, 1, 2, 4, 8, 16, 32, 64];
const HIDDEN = 10;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Agrupa titulares en historias (grupos de varios medios o titulares sueltos). */
export function buildStories(articles, { maxItems = 3000 } = {}) {
  const items = articles
    .map((a) => ({ id: a.id, fuente: a.fuente, titulo: a.titulo, enlace: a.enlace, categoria: a.categoria, ms: Date.parse(a.fecha_publicacion) }))
    .filter((a) => a.id && a.fuente && Number.isFinite(a.ms));
  const { articleClusterMap } = buildStoryClusters(
    items.map((a) => ({ ...a, fecha_publicacion: new Date(a.ms).toISOString() })),
    { maxItems, threshold: 0.31 },
  );
  const groups = new Map();
  for (const it of items) {
    const key = articleClusterMap.get(it.id)?.clusterId || `solo-${it.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(it);
  }
  return [...groups.values()].map((members) => ({
    members,
    first: Math.min(...members.map((m) => m.ms)),
    categoria: members[0].categoria,
  }));
}

export function buildSamples(stories, nowMs) {
  const samples = [];
  for (const st of stories) {
    for (const s of SNAPSHOTS_H) {
      const t0 = st.first + s * HOUR;
      if (t0 > nowMs) break;
      const state = storyState(st.members, t0);
      const x = featureVector(state, st.categoria, t0);
      const y = {};
      for (const head of HEADS) {
        if (t0 + head.hours * HOUR > nowMs) continue; // dato aún no observable
        y[head.id] = st.members.some((m) => m.ms > t0 && m.ms <= t0 + head.hours * HOUR && !state.seen.has(m.fuente)) ? 1 : 0;
      }
      samples.push({ x, y, first: st.first, categoria: st.categoria });
    }
  }
  return samples;
}

function auc(scores, labels) {
  const pos = [], neg = [];
  scores.forEach((s, i) => (labels[i] ? pos : neg).push(s));
  if (!pos.length || !neg.length) return null;
  let wins = 0;
  for (const p of pos) for (const n of neg) wins += p > n ? 1 : p === n ? 0.5 : 0;
  return wins / (pos.length * neg.length);
}

function trainHead(data, seed, epochs = 60) {
  const rand = rng(seed);
  const init = () => (rand() - 0.5) * 0.6;
  const w = {
    W1: Array.from({ length: HIDDEN }, () => Array.from({ length: FEATURE_COUNT }, init)),
    b1: new Array(HIDDEN).fill(0),
    W2: Array.from({ length: HIDDEN }, init),
    b2: 0,
  };
  const pos = data.filter((d) => d.y === 1).length;
  const rate = pos / Math.max(1, data.length);
  w.b2 = Math.log((rate + 1e-4) / (1 - rate + 1e-4));
  const lr = 0.05;
  const idx = data.map((_, i) => i);
  for (let e = 0; e < epochs; e++) {
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (const k of idx) {
      const { x, y } = data[k];
      const { p, h } = mlpForward(w, x);
      const dz = p - y;
      for (let j = 0; j < HIDDEN; j++) {
        const dh = dz * w.W2[j] * (1 - h[j] * h[j]);
        w.W2[j] -= lr * dz * h[j];
        for (let i = 0; i < FEATURE_COUNT; i++) w.W1[j][i] -= lr * dh * x[i];
        w.b1[j] -= lr * dh;
      }
      w.b2 -= lr * dz;
    }
  }
  return w;
}

const round = (n) => Math.round(n * 1e4) / 1e4;
const roundW = (w) => ({
  W1: w.W1.map((r) => r.map(round)), b1: w.b1.map(round), W2: w.W2.map(round), b2: round(w.b2),
});

/** Muestra determinista de como mucho `max` elementos (el entrenamiento en JS puro no admite 500.000). */
function subsample(list, max, seed) {
  if (list.length <= max) return list;
  const rand = rng(seed);
  const out = [];
  // Muestreo por reservorio: cada elemento tiene la misma probabilidad de entrar.
  for (let i = 0; i < list.length; i++) {
    if (out.length < max) out.push(list[i]);
    else { const j = Math.floor(rand() * (i + 1)); if (j < max) out[j] = list[i]; }
  }
  return out;
}

// Con 500+ fuentes llegan ~8.000 titulares al día: news.json (9.000) solo cubre un día y con 3.000
// titulares agrupados casi todas las historias parecían de un solo medio. El modelo se entrena ahora
// con los 7 días del archivo, agrupando todos los titulares y limitando las muestras de entrenamiento.
export function trainInsightsModel(articles, { nowMs = Date.now(), seed = 20261219, windowDays = 7, maxItems = 80000, maxTrain = 40000, maxTest = 15000 } = {}) {
  const since = nowMs - windowDays * 24 * HOUR;
  const pool = articles
    .filter((a) => { const ms = Date.parse(a?.fecha_publicacion); return Number.isFinite(ms) && ms >= since && ms <= nowMs + HOUR; })
    .sort((a, b) => Date.parse(b.fecha_publicacion) - Date.parse(a.fecha_publicacion));
  const stories = buildStories(pool, { maxItems }).sort((a, b) => a.first - b.first);
  const samples = buildSamples(stories, nowMs);
  const cut = stories.length ? stories[Math.floor(stories.length * 0.75)].first : 0;
  const model = {
    version: 2,
    trainedAt: new Date(nowMs).toISOString(),
    windowDays,
    articles: Math.min(pool.length, maxItems),
    stories: stories.length,
    multiOutletStories: stories.filter((s) => new Set(s.members.map((m) => m.fuente)).size >= 2).length,
    samples: samples.length,
    heads: {}, metrics: {}, baseRate: {}, baseline: {},
  };
  for (const head of HEADS) {
    const all = samples.filter((s) => s.y[head.id] !== undefined).map((s) => ({ x: s.x, y: s.y[head.id], first: s.first, categoria: s.categoria }));
    // Corte temporal propio de cada horizonte: el 25 % más reciente de las muestras que ya tienen
    // resultado observable (a 24 h, las de hace más de un día) se reserva para medir el acierto.
    const firsts = all.map((s) => s.first).sort((a, b) => a - b);
    const headCut = firsts.length ? firsts[Math.floor(firsts.length * 0.75)] : cut;
    const train = subsample(all.filter((s) => s.first < headCut), maxTrain, seed + 7);
    const test = subsample(all.filter((s) => s.first >= headCut), maxTest, seed + 11);
    const rate = all.length ? all.filter((s) => s.y).length / all.length : 0;
    model.baseRate[head.id] = round(rate);
    for (const c of [...INSIGHT_CATS, "otros"]) {
      const sub = all.filter((s) => (INSIGHT_CATS.includes(s.categoria) ? s.categoria : "otros") === c);
      if (sub.length >= 30) (model.baseline[c] ||= {})[head.id] = round(sub.filter((s) => s.y).length / sub.length);
    }
    const enough = train.length >= 300 && test.length >= 100 && train.some((s) => s.y) && test.some((s) => s.y);
    if (!enough) { model.metrics[head.id] = { reliable: false, reason: "pocos datos", trainN: train.length, testN: test.length }; continue; }
    const wTrain = trainHead(train, seed);
    const scores = test.map((s) => mlpForward(wTrain, s.x).p);
    const labels = test.map((s) => s.y);
    const a = auc(scores, labels);
    const trainRate = train.filter((s) => s.y).length / train.length;
    const brier = scores.reduce((acc, p, i) => acc + (p - labels[i]) ** 2, 0) / scores.length;
    const brierBase = labels.reduce((acc, y) => acc + (trainRate - y) ** 2, 0) / labels.length;
    const acc = scores.reduce((n, p, i) => n + ((p >= 0.5 ? 1 : 0) === labels[i] ? 1 : 0), 0) / scores.length;
    model.metrics[head.id] = {
      auc: a == null ? null : round(a), brier: round(brier), brierBase: round(brierBase),
      accuracy: round(acc), trainN: train.length, testN: test.length,
      reliable: a != null && a >= 0.6 && brier < brierBase,
    };
    // El modelo publicado se reentrena con todos los datos disponibles.
    model.heads[head.id] = roundW(trainHead(subsample(all, maxTrain, seed + 13), seed + 1));
  }
  return model;
}
