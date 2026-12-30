import test from "node:test";
import assert from "node:assert/strict";
import { cuotaMensual, simularHipoteca } from "../../src/lib/hipotecaCalc.js";

test("cuota francesa de referencia: 150.000 € a 25 años al 3,5 %", () => {
  assert.ok(Math.abs(cuotaMensual(150000, 25, 3.5) - 750.94) < 0.01);
});

test("con tipo 0 se reparte el capital entre las cuotas", () => {
  assert.equal(cuotaMensual(120000, 10, 0), 1000);
  assert.equal(cuotaMensual(120000, 10, -1), 1000);
});

test("simula cuota actual, previa, escenarios e intereses", () => {
  const r = simularHipoteca({ capital: 150000, anios: 25, diferencial: 0.85, euribor: 2.5, euriborPrev: 3.5 });
  assert.ok(r.cuotaActual < r.cuotaPrevia);
  assert.equal(r.difMes, Math.round((r.cuotaActual - r.cuotaPrevia) * 100) / 100);
  assert.equal(r.escenarios.length, 4);
  assert.ok(r.escenarios.find((e) => e.delta === 1).dif > 0);
  assert.ok(r.escenarios.find((e) => e.delta === -1).dif < 0);
  assert.ok(r.interesesRestantes > 0);
});

test("rechaza datos fuera de rango o sin euríbor", () => {
  const ok = { capital: 100000, anios: 20, diferencial: 1, euribor: 2.5, euriborPrev: 3 };
  assert.ok(simularHipoteca(ok));
  for (const mal of [{ capital: 0 }, { capital: NaN }, { anios: 0 }, { anios: 41 }, { diferencial: -1 }, { euribor: NaN }, { euriborPrev: undefined }]) {
    assert.equal(simularHipoteca({ ...ok, ...mal }), null);
  }
});
