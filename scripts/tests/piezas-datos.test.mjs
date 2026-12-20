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

test("generate: borra las piezas de más de 2 días", async () => {
  const old = { slug: "boe-2026-09-01", fechaPublicacion: "2026-09-01T07:00:00Z" };
  const res = await generate([old], { now: new Date("2026-12-20T10:00:00Z"), fetchers: { pvpc: async () => null, boe: async () => null }, log: () => {} });
  assert.equal(res.list.length, 0);
  assert.equal(res.cambios, true);
});

import { buildEuriborPiece, parseEcbCsv, cuotaHipoteca, buildLuzSemanaPiece, lunesDe, periodo20td } from "../generar-piezas-datos.mjs";

const ecbCsv = (vals, start = [2025, 11]) => {
  let [y, m] = start;
  const rows = vals.map((v) => {
    const r = `FM.M.U2.EUR.RT.MM.EURIBOR1YD_.HSTA,${y}-${String(m).padStart(2, "0")},${v}`;
    m++; if (m > 12) { m = 1; y++; }
    return r;
  });
  return ["KEY,TIME_PERIOD,OBS_VALUE", ...rows].join("\n");
};

test("2.0TD: periodos de lunes a viernes y fin de semana todo valle", () => {
  assert.equal(periodo20td("2026-12-21", 7), "Valle");
  assert.equal(periodo20td("2026-12-21", 9), "Llano");
  assert.equal(periodo20td("2026-12-21", 11), "Punta");
  assert.equal(periodo20td("2026-12-21", 19), "Punta");
  assert.equal(periodo20td("2026-12-21", 23), "Llano");
  assert.equal(periodo20td("2026-12-20", 11), "Valle");
});

test("PVPC: la pieza diaria explica periodos y cuánto cuesta cada uso", () => {
  const hours = parsePvpc(reeFixture("2026-12-21"), "2026-12-21");
  const p = buildPvpcPiece("2026-12-21", hours, { nowIso: "2026-12-20T20:48:00Z" });
  const texto = p.parrafos.join(" ");
  assert.match(texto, /en valle \(8 h\)/);
  assert.match(texto, /un lavado de lavadora .* cuesta 0,10 €/);
  assert.equal(p.tabla.headers.length, 4);
  assert.equal(p.tabla.rows[11][3], "Punta");
});

test("Euríbor: lee el CSV del BCE y calcula la cuota de la hipoteca de ejemplo", () => {
  const serie = parseEcbCsv(ecbCsv([2.506, 2.525, 2.407, 2.398, 2.143, 2.081, 2.08, 2.079, 2.114, 2.172, 2.169, 2.187, 2.221]));
  assert.equal(serie.length, 13);
  assert.equal(serie.at(-1).period, "2026-11");
  assert.ok(Math.abs(cuotaHipoteca(150000, 25, 3) - 711.32) < 0.01);
  const p = buildEuriborPiece({ serie, m6: { value: 2.1 }, m3: null }, { nowIso: "2026-12-20T17:00:00Z" });
  assert.equal(p.slug, "euribor-2026-11");
  assert.match(p.titulo, /sube en noviembre de 2026 y queda en el 2,221 %/);
  assert.match(p.parrafos.join(" "), /la cuota mensual pasaría de .* €/);
  assert.equal(p.tabla.rows.length, 13);
  assert.equal(p.automatica, true);
});

test("Luz semanal: solo con los 7 días y compara con la semana anterior", () => {
  assert.equal(lunesDe("2026-12-27"), "2026-12-21");
  const dias = Array.from({ length: 7 }, (_, i) => ({ fecha: `2026-12-${21 + i}`, media: 0.1 + i / 100, min: 0.05, max: 0.2 + i / 100 }));
  const ant = dias.map((d) => ({ ...d, media: d.media - 0.01 }));
  const p = buildLuzSemanaPiece("2026-12-21", dias, { anterior: ant, nowIso: "2026-12-28T06:00:00Z" });
  assert.equal(p.slug, "precio-luz-semana-2026-12-21");
  assert.match(p.titulo, /el día más barato fue el lunes 21 de diciembre/);
  assert.match(p.parrafos[0], /sube un/);
  assert.equal(p.tabla.rows.length, 7);
});

test("generate: crea la pieza del euríbor y la semanal sin duplicarlas", async () => {
  const lista = Array.from({ length: 7 }, (_, i) => ({ slug: `precio-luz-2026-12-${21 + i}`, fechaPublicacion: "2026-12-27T10:00:00Z", datos: { fecha: `2026-12-${21 + i}`, media: 0.12, min: 0.05, max: 0.2 } }));
  const euribor = async () => ({ serie: parseEcbCsv(ecbCsv([2.506, 2.525, 2.407, 2.398, 2.143, 2.081, 2.08, 2.079, 2.114, 2.172, 2.169, 2.187, 2.221])) });
  const fetchers = { pvpc: async () => null, boe: async () => null, euribor };
  const now = new Date("2026-12-28T09:00:00Z");
  const r1 = await generate(lista, { now, fetchers, log: () => {} });
  assert.ok(r1.list.some((a) => a.slug === "precio-luz-semana-2026-12-21"));
  assert.ok(r1.list.some((a) => a.slug === "euribor-2026-11"));
  const r2 = await generate(r1.list, { now, fetchers, log: () => {} });
  assert.equal(r2.nuevas, 0);
});


import { palabrasPieza, MIN_PALABRAS, buildBoeSeccionPiece, SECCIONES_BOE, parseGeneracion, buildGeneracionPiece, claveSeccion, nombreOrganismo } from "../lib/piezas-largas.mjs";

const DEPS = ["MINISTERIO DE HACIENDA", "MINISTERIO DE TRANSPORTES Y MOVILIDAD SOSTENIBLE", "COMUNIDAD AUTÓNOMA DE ANDALUCÍA", "MINISTERIO DE TRABAJO Y ECONOMÍA SOCIAL", "UNIVERSIDADES", "BANCO DE ESPAÑA", "MINISTERIO DE CULTURA", "MINISTERIO DE SANIDAD", "TRIBUNAL SUPREMO"];
const mkItems = (n, dep, pre) => Array.from({ length: n }, (_, i) => ({ departamento: dep, titulo: `${pre} número ${i + 1}/2026, de 12 de diciembre, por la que se aprueba una medida administrativa relativa a la gestión ordinaria del servicio`, url: `https://www.boe.es/x${i}` }));
const mkSec = (codigo, nombre, n) => ({ codigo, nombre, items: DEPS.flatMap((d, k) => mkItems(Math.ceil(n / DEPS.length), d, k % 2 ? "Resolución" : "Orden")) });
const boeRico = () => ({ numero: "305", total: 300, secciones: [mkSec("1", "I. Disposiciones generales", 30), mkSec("2A", "II. Autoridades y personal. - A. Nombramientos", 40), mkSec("3", "III. Otras disposiciones", 90), mkSec("4", "IV. Administración de Justicia", 20), mkSec("5A", "V. Anuncios. - A. Contratación del sector público", 60)] });
const genFixture = (ymd = "2026-12-20") => ({
  included: [["Eólica", 120000], ["Hidráulica", 40000], ["Solar fotovoltaica", 80000], ["Nuclear", 150000], ["Ciclo combinado", 50000], ["Cogeneración", 30000], ["Carbón", 2000]].map(([t, v]) => ({
    type: t, attributes: { title: t, values: [{ value: v, datetime: `${ymd}T00:00:00.000+01:00` }] },
  })),
});

test("regla de 550 palabras: todas las piezas con datos reales de tamaño normal la cumplen", () => {
  assert.equal(MIN_PALABRAS, 550);
  const hours = parsePvpc(reeFixture("2026-12-21"), "2026-12-21");
  assert.ok(palabrasPieza(buildPvpcPiece("2026-12-21", hours)) >= MIN_PALABRAS);
  const boe = boeRico();
  assert.ok(palabrasPieza(buildBoePiece("2026-12-21", boe)) >= MIN_PALABRAS);
  for (const k of Object.keys(SECCIONES_BOE)) {
    const p = buildBoeSeccionPiece("2026-12-21", boe, k);
    assert.ok(p && palabrasPieza(p) >= MIN_PALABRAS, `sección ${k}`);
    assert.equal(p.slug, `boe-${SECCIONES_BOE[k].slug}-2026-12-21`);
  }
  const g = parseGeneracion(genFixture(), "2026-12-20");
  assert.ok(palabrasPieza(buildGeneracionPiece("2026-12-20", g)) >= MIN_PALABRAS);
  const serie = parseEcbCsv(ecbCsv([2.506, 2.525, 2.407, 2.398, 2.143, 2.081, 2.08, 2.079, 2.114, 2.172, 2.169, 2.187, 2.221]));
  assert.ok(palabrasPieza(buildEuriborPiece({ serie, m6: null, m3: null })) >= MIN_PALABRAS);
  const dias = Array.from({ length: 7 }, (_, i) => ({ fecha: `2026-12-${21 + i}`, media: 0.1 + i / 100, min: 0.05, max: 0.2 + i / 100 }));
  assert.ok(palabrasPieza(buildLuzSemanaPiece("2026-12-21", dias, { anterior: dias })) >= MIN_PALABRAS);
});

test("BOE por secciones: sin textos suficientes no hay pieza y se agrupan bien las secciones", () => {
  const pobre = { numero: "1", total: 2, secciones: [{ codigo: "4", nombre: "IV. Administración de Justicia", items: mkItems(3, "JUZGADO", "Edicto") }] };
  assert.equal(buildBoeSeccionPiece("2026-12-21", pobre, "IV"), null);
  assert.equal(claveSeccion({ nombre: "II. Autoridades y personal. - B. Oposiciones y concursos", codigo: "2B" }), "II");
  assert.equal(claveSeccion({ nombre: "", codigo: "5C" }), "V");
  assert.equal(nombreOrganismo("MINISTERIO DE TRABAJO Y ECONOMÍA SOCIAL"), "Ministerio de Trabajo y Economía Social");
});

test("generación eléctrica: solo se acepta un día completo y creíble", () => {
  assert.equal(parseGeneracion(genFixture("2026-12-19"), "2026-12-20"), null);
  assert.equal(parseGeneracion({ included: genFixture().included.slice(0, 3) }, "2026-12-20"), null);
  const pocos = { included: genFixture().included.map((s) => ({ ...s, attributes: { ...s.attributes, values: [{ value: 10, datetime: "2026-12-20T00:00:00.000+01:00" }] } })) };
  assert.equal(parseGeneracion(pocos, "2026-12-20"), null);
  const g = parseGeneracion(genFixture(), "2026-12-20");
  const p = buildGeneracionPiece("2026-12-20", g, { nowIso: "2026-12-21T07:00:00Z" });
  assert.equal(p.slug, "generacion-2026-12-20");
  assert.match(p.resumen, /Nuclear \(3[0-9],[0-9] %\)/);
  assert.equal(p.tabla.rows[0][0], "Nuclear");
});

test("generate: publica el resumen y las secciones del BOE y la generación, y descarta lo que no llega a 550 palabras", async () => {
  const now = new Date("2026-12-21T07:48:00Z");
  const fetchers = { pvpc: async () => null, boe: async () => boeRico(), generacion: async (ymd) => parseGeneracion(genFixture(ymd), ymd) };
  const logs = [];
  const r = await generate([], { now, fetchers, log: (m) => logs.push(m) });
  const slugs = r.list.map((a) => a.slug).sort();
  assert.deepEqual(slugs, ["boe-2026-12-21", "boe-i-2026-12-21", "boe-ii-2026-12-21", "boe-iii-2026-12-21", "boe-iv-2026-12-21", "boe-v-2026-12-21", "generacion-2026-12-18", "generacion-2026-12-19", "generacion-2026-12-20"]);
  assert.ok(r.list.every((a) => palabrasPieza(a) >= MIN_PALABRAS && a.automatica === true));
  const r2 = await generate(r.list, { now, fetchers, log: () => {} });
  assert.equal(r2.nuevas, 0);
  const corto = await generate([], { now, fetchers: { pvpc: async () => null, boe: async () => parseBoe(boeFixture) }, log: (m) => logs.push(m) });
  assert.equal(corto.list.length, 0);
  assert.ok(logs.some((m) => /no llega a 550/.test(m)));
});

test("generación eléctrica: si Red Eléctrica aún no tiene «ayer» (502), se publica el último día disponible", async () => {
  const now = new Date("2026-12-21T07:48:00Z");
  const generacion = async (ymd) => {
    if (ymd === "2026-12-20") throw new Error("HTTP 502");
    return parseGeneracion(genFixture(ymd), ymd);
  };
  const logs = [];
  const r = await generate([], { now, fetchers: { pvpc: async () => null, boe: async () => null, generacion }, log: (m) => logs.push(m) });
  const slugs = r.list.map((a) => a.slug).sort();
  assert.deepEqual(slugs, ["generacion-2026-12-18", "generacion-2026-12-19"]);
  assert.ok(logs.some((m) => /generación 2026-12-20\] HTTP 502/.test(m)));
  const r2 = await generate(r.list, { now, fetchers: { pvpc: async () => null, boe: async () => null, generacion: async (ymd) => parseGeneracion(genFixture(ymd), ymd) }, log: () => {} });
  assert.deepEqual(r2.list.map((a) => a.slug).filter((s) => s.startsWith("generacion-")).sort(), ["generacion-2026-12-18", "generacion-2026-12-19", "generacion-2026-12-20"]);
});
