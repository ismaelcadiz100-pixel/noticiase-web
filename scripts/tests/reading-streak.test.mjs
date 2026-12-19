import test from "node:test";
import assert from "node:assert/strict";
import { nextStreak, dailyProgress } from "../../src/lib/readingStreak.js";

test("la racha sube con días seguidos y se reinicia si falta un día", () => {
  let s = nextStreak(null, "2026-12-17");
  assert.deepEqual(s, { last: "2026-12-17", count: 1, best: 1 });
  s = nextStreak(s, "2026-12-17");
  assert.equal(s.count, 1, "volver el mismo día no suma");
  s = nextStreak(s, "2026-12-18");
  s = nextStreak(s, "2026-12-19");
  assert.equal(s.count, 3);
  s = nextStreak(s, "2026-12-21");
  assert.deepEqual(s, { last: "2026-12-21", count: 1, best: 3 });
  assert.equal(nextStreak({ last: "basura", count: 9 }, "2026-12-21").count, 1);
});

test("las claves del día cuentan como leídas si se abrió cualquier medio del grupo", () => {
  const clusters = [
    { leadId: "a", sources: [{ id: "a" }, { id: "a2" }] },
    { leadId: "b", sources: [{ id: "b" }] },
    { leadId: "c" },
    { leadId: "d" }, { leadId: "e" }, { leadId: "f" },
  ];
  const p = dailyProgress(clusters, ["a2", "c", "zzz"]);
  assert.equal(p.total, 5);
  assert.equal(p.done, 2);
  assert.deepEqual(p.items.map((i) => i.read), [true, false, true, false, false]);
});
