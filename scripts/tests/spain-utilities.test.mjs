import test from "node:test";
import assert from "node:assert/strict";
import { parseEcbCsvSeries, summarizeCarburantes } from "../fetch-spain-utilities.mjs";

test("lee la serie mensual del Euríbor del CSV del BCE", () => {
  const csv = [
    "KEY,FREQ,REF_AREA,TIME_PERIOD,OBS_VALUE,OBS_STATUS",
    "FM.M.U2.EUR.RT.MM.EURIBOR1YD_.HSTA,M,U2,2025-11,2.217,A",
    "FM.M.U2.EUR.RT.MM.EURIBOR1YD_.HSTA,M,U2,2026-11,2.462,A",
  ].join("\n");
  const serie = parseEcbCsvSeries(csv);
  assert.equal(serie.length, 2);
  assert.deepEqual(serie.at(-1), { period: "2026-11", value: 2.462 });
  assert.deepEqual(parseEcbCsvSeries("sin datos"), []);
});

test("calcula medias de carburantes nacionales y por provincia con la API del Ministerio", () => {
  const lista = Array.from({ length: 1200 }, (_, i) => ({
    IDProvincia: i % 2 ? "11" : "28",
    "Precio Gasolina 95 E5": i % 2 ? "1,500" : "1,600",
    "Precio Gasoleo A": i % 2 ? "1,400" : "1,500",
    "Precio Gases licuados del petróleo": i % 3 ? "" : "0,950",
  }));
  const out = summarizeCarburantes(
    { Fecha: "19/12/2026 1:10:00", ListaEESSPrecio: lista },
    [{ code: "11", name: "Cádiz", g95: 9, diesel: 9 }, { code: "99", name: "X", g95: 1, diesel: 1 }],
  );
  assert.equal(out.date, "2026-12-19");
  assert.equal(out.nationalAvgG95, 1.55);
  assert.equal(out.nationalAvgDieselA, 1.45);
  assert.equal(out.nationalAvgGLP, 0.95);
  assert.equal(out.provinces[0].g95, 1.5);
  assert.equal(out.provinces[1].g95, 1, "una provincia sin estaciones conserva su valor");
  assert.equal(summarizeCarburantes({ ListaEESSPrecio: lista.slice(0, 10) }), null, "una respuesta incompleta no se usa");
});
