import test from "node:test";
import assert from "node:assert/strict";
import { parsePvpc, buildPvpcPiece, parseBoe, buildBoePiece, generate, madridYmd, fechaLarga } from "../generar-piezas-datos.mjs";

function reeFixture(ymd, n = 24, title = "PVPC") {
  return {
    included: [
      { type: "Precio mercado spot", attributes: { title: "Precio mercado spot", values: [] } },
      {
        type: title,
        attributes: {
          title,
          values: Array.from({ length: n }, (_, h) => ({
            value: 100 + h * 5,
            datetime: `${ymd}T${String(h).padStart(2, "0")}:00:00.000+01:00`,
          })),
        },
      },
    ],
  };
}

const boeFixture = {
  data: {
    sumario: {
      diario: [
        {
          numero: "305",
          seccion: [
            {
              codigo: "1",
              nombre: "I. Disposiciones generales",
              departamento: [
                { nombre: "MINISTERIO DE HACIENDA", epigrafe: [{ item: [{ titulo: "Orden HAC/1/2026, de prueba.", url_html: "/diario_boe/txt.php?id=BOE-A-2026-1" }] }] },
              ],
            },
            {
              codigo: "3",
              nombre: "III. Otras disposiciones",
              departamento: { nombre: "MINISTERIO DE CULTURA", epigrafe: { item: { titulo: "Resolución de prueba.", url_html: "https://www.boe.es/x" } } },
            },
          ],
        },
      ],
    },
  },
};

test("PVPC: solo se acepta la serie PVPC completa del día pedido", () => {
  assert.equal(parsePvpc(reeFixture("2026-12-19", 12), "2026-12-19"), null);
  assert.equal(parsePvpc(reeFixture("2026-12-19", 24, "Precio mercado spot"), "2026-12-19"), null);
  assert.equal(parsePvpc(reeFixture("2026-12-18"), "2026-12-19"), null);
  const hours = parsePvpc(reeFixture("2026-12-19"), "2026-12-19");
  assert.equal(hours.length, 24);
  assert.equal(hours[0].eurKwh, 0.1);
});

test("PVPC: la pieza usa solo las cifras de la fuente y avisa de que es automática", () => {
  const hours = parsePvpc(reeFixture("2026-12-19"), "2026-12-19");
  const p = buildPvpcPiece("2026-12-19", hours, { previous: { datos: { media: 0.1575 } }, nowIso: "2026-12-18T20:48:00Z" });
  assert.equal(p.slug, "precio-luz-2026-12-19");
  assert.equal(p.automatica, true);
  assert.match(p.titulo, /sábado 19 de diciembre/);
  assert.match(p.titulo, /00 a 01 h/);
  assert.match(p.resumen, /0,1575 €\/kWh/);
  assert.equal(p.tabla.rows.length, 24);
  assert.ok(p.parrafos.some((t) => /automáticamente/.test(t)));
  assert.ok(p.titulo.length <= 140);
});

test("BOE: cuenta las publicaciones y destaca las disposiciones generales", () => {
  const boe = parseBoe(boeFixture);
  assert.equal(boe.total, 2);
  const p = buildBoePiece("2026-12-19", boe, { nowIso: "2026-12-19T07:48:00Z" });
  assert.equal(p.slug, "boe-2026-12-19");
  assert.match(p.titulo, /2 publicaciones, una de ellas disposición general/);
  assert.equal(p.fuentes[0].url, "https://www.boe.es/boe/dias/2026/12/19/");
  assert.equal(p.fuentes[1].url, "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-1");
  assert.equal(parseBoe({ data: { sumario: { diario: [{ seccion: [] }] } } }), null);
});

test("generate: no repite piezas, no publica sin datos y no hay BOE en domingo", async () => {
  const sunday = new Date("2026-12-20T10:00:00Z");
  assert.equal(madridYmd(sunday), "2026-12-20");
  let boeCalls = 0;
  const fetchers = {
    pvpc: async (ymd) => (ymd === "2026-12-20" ? parsePvpc(reeFixture(ymd), ymd) : null),
    boe: async () => { boeCalls++; return parseBoe(boeFixture); },
  };
  const first = await generate([], { now: sunday, fetchers, log: () => {} });
  assert.equal(first.nuevas, 1);
  assert.equal(boeCalls, 0);
  const second = await generate(first.list, { now: sunday, fetchers, log: () => {} });
  assert.equal(second.nuevas, 0);
  assert.equal(second.cambios, false);
  const failing = { pvpc: async () => { throw new Error("caída"); }, boe: async () => { throw new Error("caída"); } };
  const third = await generate([], { now: new Date("2026-12-19T10:00:00Z"), fetchers: failing, log: () => {} });
  assert.equal(third.nuevas, 0);
  assert.equal(fechaLarga("2026-12-19"), "sábado 19 de diciembre");
});

test("generate: borra las piezas de más de 60 días", async () => {
  const old = { slug: "boe-2026-09-01", fechaPublicacion: "2026-09-01T07:00:00Z" };
  const res = await generate([old], { now: new Date("2026-12-20T10:00:00Z"), fetchers: { pvpc: async () => null, boe: async () => null }, log: () => {} });
  assert.equal(res.list.length, 0);
  assert.equal(res.cambios, true);
});
