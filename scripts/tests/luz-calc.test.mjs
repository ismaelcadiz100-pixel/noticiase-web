import test from "node:test";
import assert from "node:assert/strict";
import { calcularCoste, madridHour, tramoActual } from "../../src/lib/luzCalc.js";

const hours = [
  { hour: "00-01", eurKwh: 0.2 },
  { hour: "04-05", eurKwh: 0.1 },
  { hour: "20-21", eurKwh: 0.4 },
];

test("calcula tramo barato, caro y ahorro", () => {
  const r = calcularCoste(hours, 2, 20);
  assert.equal(r.cheap.hour, "04-05");
  assert.equal(r.cheap.cost, 0.2);
  assert.equal(r.dear.hour, "20-21");
  assert.equal(r.dear.cost, 0.8);
  assert.equal(r.saveVsDear, 0.6);
  assert.equal(r.now.cost, 0.8);
  assert.equal(r.saveVsNow, 0.6);
});

test("sin datos o consumo inválido devuelve null; sin tramo actual no inventa", () => {
  assert.equal(calcularCoste([], 1, 3), null);
  assert.equal(calcularCoste(hours, 0, 3), null);
  const r = calcularCoste(hours, 1, 10);
  assert.equal(r.now, null);
  assert.equal(r.saveVsNow, null);
});

test("madridHour devuelve 0-23", () => {
  const h = madridHour(new Date("2026-12-29T12:30:00Z"));
  assert.equal(h, 13);
});

test("tramoActual etiqueta barato, normal y caro frente a la media", () => {
  assert.equal(tramoActual(hours, 0.2, 4).nivel, "barata");
  assert.equal(tramoActual(hours, 0.2, 0).nivel, "normal");
  assert.equal(tramoActual(hours, 0.2, 20).nivel, "cara");
  assert.equal(tramoActual(hours, 0.2, 9), null);
});
