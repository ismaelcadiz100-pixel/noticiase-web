import test from "node:test";
import assert from "node:assert/strict";
import { evaluateNewsSnapshotFreshness } from "../../src/lib/newsFreshness.js";

const NOW = Date.parse("2026-12-11T12:00:00.000Z");
const freshSnapshot = {
  updatedAt: "2026-12-11T11:00:00.000Z",
  freshness: {
    lastCheckedAt: "2026-12-11T11:05:00.000Z",
    latestFreshArticleAt: "2026-12-11T10:30:00.000Z",
    freshArticlesCount: 12,
    stale: false,
  },
};

test("news snapshot freshness accepts coherent recent evidence", () => {
  const result = evaluateNewsSnapshotFreshness(freshSnapshot, NOW);
  assert.equal(result.fresh, true);
  assert.deepEqual(result.reasons, []);
});

test("news snapshot freshness fails closed when telemetry is absent", () => {
  const result = evaluateNewsSnapshotFreshness({ updatedAt: freshSnapshot.updatedAt }, NOW);
  assert.equal(result.fresh, false);
  assert.ok(result.reasons.includes("freshness_check_missing_or_old"));
});

test("news snapshot freshness rejects data older than six hours", () => {
  const result = evaluateNewsSnapshotFreshness({
    ...freshSnapshot,
    updatedAt: "2026-12-11T05:00:00.000Z",
  }, NOW);
  assert.equal(result.fresh, false);
  assert.ok(result.reasons.includes("snapshot_missing_or_old"));
});

test("news snapshot freshness rejects fewer than five recent articles", () => {
  const result = evaluateNewsSnapshotFreshness({
    ...freshSnapshot,
    freshness: { ...freshSnapshot.freshness, freshArticlesCount: 4 },
  }, NOW);
  assert.equal(result.fresh, false);
  assert.ok(result.reasons.includes("not_enough_recent_articles"));
});

test("news snapshot freshness rejects stale declarations and future timestamps", () => {
  const stale = evaluateNewsSnapshotFreshness({
    ...freshSnapshot,
    freshness: { ...freshSnapshot.freshness, stale: true },
  }, NOW);
  assert.equal(stale.fresh, false);
  const future = evaluateNewsSnapshotFreshness({
    ...freshSnapshot,
    updatedAt: "2026-12-11T13:00:00.000Z",
  }, NOW);
  assert.equal(future.fresh, false);
});

test("la portada conserva solo noticias verificables de los últimos 3 días (72 horas)", async () => {
  const { filterFreshNewsItems } = await import("../../src/lib/newsFreshness.js");
  const items = [
    { id: "recent", fecha_publicacion: "2026-12-11T11:00:00.000Z" },
    { id: "tres-dias", fecha_publicacion: "2026-12-08T13:00:00.000Z" },
    { id: "old", fecha_publicacion: "2026-12-08T11:59:59.000Z" },
    { id: "future", fecha_publicacion: "2026-12-11T12:20:00.000Z" },
    { id: "invalid", fecha_publicacion: "no-es-fecha" },
  ];
  assert.deepEqual(
    filterFreshNewsItems(items, NOW).map((item) => item.id),
    ["recent", "tres-dias"],
  );
});

test("el filtro de noticias recientes maneja entradas inválidas y listas vacías", async () => {
  const { filterFreshNewsItems } = await import("../../src/lib/newsFreshness.js");
  assert.deepEqual(filterFreshNewsItems(null, NOW), []);
  assert.deepEqual(filterFreshNewsItems([], NOW), []);
  assert.deepEqual(filterFreshNewsItems([{ id: "missing" }], NOW), []);
});

test("los clústeres publicados requieren lead reciente y al menos dos fuentes recientes", async () => {
  const { filterFreshClusters } = await import("../../src/lib/newsFreshness.js");
  const clusters = [
    {
      clusterId: "stale-lead",
      leadId: "expired-lead",
      sourceCount: 2,
      sources: [{ id: "expired-lead" }, { id: "fresh-source" }],
    },
    {
      clusterId: "fresh-cluster",
      leadId: "fresh-lead",
      sourceCount: 3,
      sources: [{ id: "fresh-lead" }, { id: "fresh-two" }, { id: "expired-source" }],
    },
  ];
  assert.deepEqual(
    filterFreshClusters(clusters, new Set(["fresh-lead", "fresh-two", "fresh-source"])),
    [{ ...clusters[1], sourceCount: 2, sources: clusters[1].sources.slice(0, 2) }],
  );
});
