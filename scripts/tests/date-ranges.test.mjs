import { test } from "node:test";
import assert from "node:assert/strict";
import { DATE_RANGES, DEFAULT_RANGE_ID, inRange, rangeCutoff, rangeFromParam, rangeToParam } from "../../src/lib/dateRanges.js";

test("rangos de 24 h a 90 días, en orden", () => {
  assert.deepEqual(DATE_RANGES.map((r) => r.id), ["24h", "48h", "7d", "14d", "30d", "60d", "90d"]);
  assert.equal(DEFAULT_RANGE_ID, "90d");
});

test("?dias= admite 24h, 48h y número de días", () => {
  assert.equal(rangeFromParam("24h"), "24h");
  assert.equal(rangeFromParam("14"), "14d");
  assert.equal(rangeFromParam("90"), "90d");
  assert.equal(rangeFromParam("15"), null);
  assert.equal(rangeFromParam(""), null);
  assert.equal(rangeToParam("30d"), "30");
  assert.equal(rangeToParam("48h"), "48h");
});

test("inRange filtra por fecha de publicación", () => {
  const now = Date.parse("2026-12-19T10:00:00Z");
  const cut = rangeCutoff("48h", now);
  assert.equal(inRange({ fecha_publicacion: "2026-12-18T10:00:00Z" }, cut), true);
  assert.equal(inRange({ fecha_publicacion: "2026-12-16T10:00:00Z" }, cut), false);
  assert.equal(inRange({ fecha_publicacion: "" }, cut), false);
  assert.equal(inRange({}, null), true);
});
