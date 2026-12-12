import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FEEDS } from "../lib/feeds.mjs";
import { evaluateRelease } from "../validate-release.mjs";

function makeFixture(now = Date.now()) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "noticiase-release-"));
  const dir = path.join(root, "public", "data");
  fs.mkdirSync(dir, { recursive: true });
  const iso = new Date(now).toISOString();
  const news = Array.from({ length: 5 }, (_, index) => ({
    id: `fixture-news-${String(index + 1).padStart(4, "0")}`,
    titulo: `Noticia de prueba ${index + 1} para validar la puerta de publicación`,
    enlace: `https://example.com/noticia-prueba-${index + 1}`,
    fecha_publicacion: iso,
    lang: "es",
    fuente: "Fuente de prueba",
  }));
  const feeds = FEEDS.map((feed) => ({ fuente: feed.fuente, categoria: feed.categoria, ok: true, items: 1, latencyMs: 120 }));
  const health = { checkedAt: iso, feedsOk: feeds.length, feedsFailed: 0, feedsTotal: feeds.length, failureRatio: 0, feeds };
  const meta = {
    updatedAt: iso,
    feedsOk: feeds.length,
    feedsFailed: 0,
    feedsTotal: feeds.length,
    freshness: { windowHours: 48, freshArticlesCount: 5, latestFreshArticleAt: iso, stale: false, lastCheckedAt: iso },
  };
  fs.writeFileSync(path.join(dir, "news.json"), JSON.stringify(news));
  fs.writeFileSync(path.join(dir, "feeds-health.json"), JSON.stringify(health));
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify(meta));
  return { root, dir, news, health, meta, cleanup: () => fs.rmSync(root, { recursive: true, force: true }) };
}

test("bloquea un snapshot sintético antiguo y con inventario incompleto", () => {
  const now = Date.now();
  const fixture = makeFixture(now - 7 * 60 * 60 * 1000);
  try {
    fixture.health.feeds.pop();
    fixture.health.feedsTotal -= 1;
    fixture.health.feedsOk -= 1;
    fixture.meta.feedsTotal -= 1;
    fixture.meta.feedsOk -= 1;
    fixture.health.failureRatio = Number((1 - fixture.health.feedsOk / fixture.health.feedsTotal).toFixed(4));
    fs.writeFileSync(path.join(fixture.dir, "feeds-health.json"), JSON.stringify(fixture.health));
    fs.writeFileSync(path.join(fixture.dir, "meta.json"), JSON.stringify(fixture.meta));
    const result = evaluateRelease({ root: fixture.root, now });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((item) => item.includes("Inventario de feeds discordante")));
    assert.ok(result.errors.some((item) => item.includes("más de 6 horas")));
  } finally { fixture.cleanup(); }
});

test("acepta un snapshot sintético reciente con inventario completo", () => {
  const now = Date.now();
  const fixture = makeFixture(now);
  try {
    const result = evaluateRelease({ root: fixture.root, now });
    assert.equal(result.ok, true, result.errors.join("\n"));
    assert.equal(result.checks.configuredFeeds, FEEDS.length);
    assert.equal(result.checks.freshArticles48h, 5);
  } finally { fixture.cleanup(); }
});

test("bloquea un feed ausente del snapshot de salud", () => {
  const now = Date.now();
  const fixture = makeFixture(now);
  try {
    fixture.health.feeds.pop();
    fixture.health.feedsTotal -= 1;
    fixture.health.feedsOk -= 1;
    fixture.meta.feedsTotal -= 1;
    fixture.meta.feedsOk -= 1;
    fixture.health.failureRatio = Number((1 - fixture.health.feedsOk / fixture.health.feedsTotal).toFixed(4));
    fs.writeFileSync(path.join(fixture.dir, "feeds-health.json"), JSON.stringify(fixture.health));
    fs.writeFileSync(path.join(fixture.dir, "meta.json"), JSON.stringify(fixture.meta));
    const result = evaluateRelease({ root: fixture.root, now });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((item) => item.includes("Inventario de feeds discordante")));
  } finally { fixture.cleanup(); }
});

test("bloquea una disponibilidad de feeds inferior al 60 %", () => {
  const now = Date.now();
  const fixture = makeFixture(now);
  try {
    const threshold = Math.ceil(FEEDS.length * 0.60);
    fixture.health.feeds.forEach((feed, index) => { feed.ok = index < threshold - 1; });
    fixture.health.feedsOk = threshold - 1;
    fixture.health.feedsFailed = FEEDS.length - (threshold - 1);
    fixture.health.failureRatio = Number((1 - fixture.health.feedsOk / FEEDS.length).toFixed(4));
    fixture.meta.feedsOk = fixture.health.feedsOk;
    fixture.meta.feedsFailed = FEEDS.length - fixture.health.feedsOk;
    fs.writeFileSync(path.join(fixture.dir, "feeds-health.json"), JSON.stringify(fixture.health));
    fs.writeFileSync(path.join(fixture.dir, "meta.json"), JSON.stringify(fixture.meta));
    const result = evaluateRelease({ root: fixture.root, now });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((item) => item.includes("Disponibilidad insuficiente")));
  } finally { fixture.cleanup(); }
});


test("bloquea un snapshot con menos de cinco artículos recientes", () => {
  const now = Date.now();
  const fixture = makeFixture(now);
  try {
    fixture.news.splice(1);
    fixture.meta.freshness.freshArticlesCount = 1;
    fs.writeFileSync(path.join(fixture.dir, "news.json"), JSON.stringify(fixture.news));
    fs.writeFileSync(path.join(fixture.dir, "meta.json"), JSON.stringify(fixture.meta));
    const result = evaluateRelease({ root: fixture.root, now });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((item) => item.includes("mínimo 5")));
  } finally { fixture.cleanup(); }
});

test("bloquea las marcas temporales de un snapshot de más de seis horas", () => {
  const now = Date.now();
  const fixture = makeFixture(now - 7 * 60 * 60 * 1000);
  try {
    const result = evaluateRelease({ root: fixture.root, now });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((item) => item.includes("más de 6 horas")));
  } finally { fixture.cleanup(); }
});


test("bloquea metadatos de frescura que falsean la última publicación", () => {
  const now = Date.now();
  const fixture = makeFixture(now);
  try {
    fixture.meta.freshness.latestFreshArticleAt = new Date(now - 3 * 60 * 60 * 1000).toISOString();
    fs.writeFileSync(path.join(fixture.dir, "meta.json"), JSON.stringify(fixture.meta));
    const result = evaluateRelease({ root: fixture.root, now });
    assert.equal(result.ok, false);
    assert.equal(result.checks.freshnessMetadataMatches, false);
    assert.ok(result.errors.some((item) => item.includes("última publicación")));
  } finally { fixture.cleanup(); }
});


test("bloquea un contador feedsFailed ausente o incoherente en feeds-health", () => {
  const now = Date.now();
  const fixture = makeFixture(now);
  try {
    delete fixture.health.feedsFailed;
    fs.writeFileSync(path.join(fixture.dir, "feeds-health.json"), JSON.stringify(fixture.health));
    const result = evaluateRelease({ root: fixture.root, now });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((item) => item.includes("contadores de feeds")));
  } finally { fixture.cleanup(); }
});

test("evalúa la frescura respecto al instante de captura y no respecto al tiempo de validación", () => {
  const snapshotAt = Date.now() - 2 * 60 * 60 * 1000;
  const validationAt = Date.now();
  const fixture = makeFixture(snapshotAt);
  try {
    // El primer artículo estaba dentro de las 48 h al generar el snapshot,
    // pero ya ha cruzado ese límite cuando se ejecuta la puerta unos minutos después.
    fixture.news[0].fecha_publicacion = new Date(snapshotAt - 48 * 60 * 60 * 1000 + 60_000).toISOString();
    fixture.news.sort((a, b) => Date.parse(b.fecha_publicacion) - Date.parse(a.fecha_publicacion));
    fixture.meta.freshness.freshArticlesCount = 5;
    fixture.meta.freshness.latestFreshArticleAt = fixture.news[0].fecha_publicacion;
    fs.writeFileSync(path.join(fixture.dir, "news.json"), JSON.stringify(fixture.news));
    fs.writeFileSync(path.join(fixture.dir, "meta.json"), JSON.stringify(fixture.meta));

    const result = evaluateRelease({ root: fixture.root, now: validationAt });
    assert.equal(result.ok, true, result.errors.join("\n"));
    assert.equal(result.checks.freshArticles48h, 5);
    assert.equal(result.checks.freshnessReferenceAt, new Date(snapshotAt).toISOString());
  } finally { fixture.cleanup(); }
});
