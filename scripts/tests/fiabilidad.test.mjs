import test from "node:test";
import assert from "node:assert/strict";
import { nivelMedio, apareceEnPortada } from "../lib/fiabilidad.mjs";

test("excluye sátira y medios sancionados", async () => {
  assert.equal(nivelMedio("El Mundo Today").nivel, "X");
  assert.equal(nivelMedio("Sputnik Mundo").nivel, "X");
  assert.ok(nivelMedio("RT en Español").motivo.includes("UE"));
  const { registroFiabilidad } = await import("../lib/fiabilidad.mjs");
  const r = JSON.stringify(registroFiabilidad({ nowIso: "x", excluidas: { Sputnik: { motivo: "m", titulares: 2 } }, porNivel: { X: 2 } }));
  assert.ok(!r.includes("Sputnik"));
});
test("agencias, organismos y medios de referencia son A", () => {
  for (const n of ["Europa Press", "EFE", "El País", "Ministerio de Sanidad", "AEMET", "Reuters", "La Vanguardia"]) assert.equal(nivelMedio(n).nivel, "A", n);
});
test("desconocido por Google es C y directo es B", () => {
  assert.equal(nivelMedio("Diario Inventado 24").nivel, "C");
  assert.equal(nivelMedio("Diario Inventado 24", { directo: true }).nivel, "B");
});
test("portada: C solo si otro medio coincide", () => {
  assert.equal(apareceEnPortada("C", 1), false);
  assert.equal(apareceEnPortada("C", 2), true);
  assert.equal(apareceEnPortada("A", 1), true);
});
test("no excluye medios legítimos por parecido de nombre", () => {
  for (const n of ["Marca", "Mundo Deportivo", "Heraldo de Aragón", "Antena 3", "Telecinco", "Rtve", "RTVE Noticias"]) assert.notEqual(nivelMedio(n).nivel, "X", n);
});
