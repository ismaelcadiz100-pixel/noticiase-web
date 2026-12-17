import test from "node:test";
import assert from "node:assert/strict";

test("recuerda la visita anterior y marca como nuevas solo las noticias posteriores", async () => {
  const store = new Map();
  const hourAgo = Date.now() - 60 * 60 * 1000;
  store.set("noticiase-ultima-visita", JSON.stringify({ previous: null, sessionStart: hourAgo, lastSeen: hourAgo }));
  globalThis.window = {};
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  const m = await import("../../src/lib/visitTracker.js");
  assert.equal(m.PREVIOUS_VISIT_MS, hourAgo);
  assert.equal(m.isNewSinceLastVisit(new Date().toISOString()), true);
  assert.equal(m.isNewSinceLastVisit(new Date(hourAgo - 1000).toISOString()), false);
  m.saveLastTab("parati");
  assert.equal(m.readLastTab(), "parati");
  delete globalThis.window;
  delete globalThis.localStorage;
});
