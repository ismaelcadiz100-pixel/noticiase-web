import test from "node:test";
import assert from "node:assert/strict";
import { revisar } from "../revisar-guias.mjs";

const guias = [{ slug: "a", fuentes: [{ url: "https://x.es/1" }, { url: "https://y.es/2" }] }];
const ok = async () => ({ status: 200 });
const ko = async (u) => ({ status: u.includes("y.es") ? 404 : 200 });

test("anota la fecha solo si todas las fuentes responden", async () => {
  const ahora = new Date("2026-12-24T10:00:00Z");
  assert.equal((await revisar(guias, {}, ahora, ok)).a.revisada, ahora.toISOString());
  assert.deepEqual(await revisar(guias, {}, ahora, ko), {});
});
test("no reescribe antes de 20 h y conserva la fecha anterior si falla", async () => {
  const previo = { a: { revisada: "2026-12-24T08:00:00Z", fuentes: 2 } };
  assert.deepEqual(await revisar(guias, previo, new Date("2026-12-24T10:00:00Z"), ok), previo);
  assert.deepEqual(await revisar(guias, previo, new Date("2026-12-26T10:00:00Z"), ko), previo);
});
