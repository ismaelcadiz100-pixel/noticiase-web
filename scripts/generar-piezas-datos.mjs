/**
 * Piezas automáticas de Redacción Propia hechas SOLO con datos públicos oficiales:
 *  - Precio de la luz (PVPC 2.0TD) de Red Eléctrica (REData, CC BY 4.0), para hoy y, cuando ya
 *    está publicado (hacia las 20:15), para mañana.
 *  - Sumario del Boletín Oficial del Estado (API de datos abiertos del BOE), de lunes a sábado.
 *  - Resumen semanal del precio de la luz (los lunes), hecho con las piezas diarias ya publicadas.
 *  - Euríbor del mes (media mensual oficial del Banco Central Europeo) con su efecto en una hipoteca tipo.
 *
 * No inventa nada: si la fuente no responde o devuelve datos incompletos, no se publica la pieza.
 * Todas llevan `automatica: true` y una nota visible que explica cómo se generan.
 *
 * Uso: node scripts/generar-piezas-datos.mjs [ruta del JSON]
 * Escribe en la salida estándar el número de piezas nuevas.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { graficoPieza } from "./lib/grafico-pieza.mjs";
import { MIN_PALABRAS, palabrasPieza, tiempoLecturaMin, buildBoeSeccionPiece, SECCIONES_BOE, contarTipos, nombreOrganismo, parseGeneracion, buildGeneracionPiece, GENERACION_URL } from "./lib/piezas-largas.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FILE = path.resolve(__dirname, "../src/data/piezas-automaticas.json");
const TZ = "Europe/Madrid";
// Ismael (19/12): las piezas automáticas, como el resto de noticias, duran 3 meses (90 días).
export const RETENTION_DAYS = 90;

const AUTOR = "NOTICIASE Datos";
const CARGO = "Pieza automática con datos oficiales";
const IMAGEN = "/og/servicios-espana.png";

// ---------- utilidades de fecha (zona de Madrid) ----------
export function madridYmd(date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
function addDays(ymd, n) {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function fechaLarga(ymd) {
  // «sábado 19 de diciembre»
  return new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" })
    .format(new Date(`${ymd}T12:00:00Z`))
    .replace(",", "");
}
const eur = (n) => `${n.toFixed(4).replace(".", ",")} €/kWh`;
const pct = (n) => `${Math.abs(n).toFixed(1).replace(".", ",")} %`;

async function fetchText(url, { timeoutMs = 10000, accept } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Noticiase24H-OpenData (+https://noticiase.xyz/politica-editorial)",
        ...(accept ? { Accept: accept } : {}),
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Red Eléctrica: PVPC ----------
export function parsePvpc(json, ymd) {
  const included = Array.isArray(json?.included) ? json.included : [];
  const serie = included.find((s) => /pvpc/i.test(s?.attributes?.title || s?.type || ""));
  const values = serie?.attributes?.values;
  if (!Array.isArray(values)) return null;
  const hours = values
    .filter((v) => String(v?.datetime || "").startsWith(ymd) && Number.isFinite(Number(v?.value)))
    .map((v) => {
      const h = Number(String(v.datetime).slice(11, 13));
      return { h, eurKwh: Number((Number(v.value) / 1000).toFixed(4)) };
    });
  // Un día normal tiene 24 horas (23 o 25 en los cambios de hora). Con menos, el dato no está completo.
  if (hours.length < 23 || hours.length > 25) return null;
  if (hours.some((x) => !(x.eurKwh > 0 && x.eurKwh < 2))) return null;
  return hours;
}

async function fetchPvpc(ymd) {
  const url = `https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real?start_date=${ymd}T00:00&end_date=${ymd}T23:59&time_trunc=hour`;
  return parsePvpc(JSON.parse(await fetchText(url, { accept: "application/json" })), ymd);
}

// Periodos de la tarifa 2.0TD (Circular 3/2020 de la CNMC): de lunes a viernes, valle 0-8 h,
// llano 8-10, 14-18 y 22-24 h, punta 10-14 y 18-22 h. Sábados y domingos, todo el día es valle.
export function periodo20td(ymd, h) {
  const wd = new Date(`${ymd}T12:00:00Z`).getUTCDay();
  if (wd === 0 || wd === 6 || h < 8) return "Valle";
  if ((h >= 10 && h < 14) || (h >= 18 && h < 22)) return "Punta";
  return "Llano";
}

// Consumos orientativos por uso (kWh) para traducir el precio a euros.
export const USOS_LUZ = [
  { nombre: "un lavado de lavadora", kwh: 1 },
  { nombre: "un lavavajillas", kwh: 1.2 },
  { nombre: "una recarga de coche eléctrico", kwh: 10 },
];
const euros = (n) => `${n.toFixed(2).replace(".", ",")} €`;

const tramo = (h) => `${String(h).padStart(2, "0")}-${String((h + 1) % 24 || 24).padStart(2, "0")} h`;

export function buildPvpcPiece(ymd, hours, { previous = null, nowIso = new Date().toISOString() } = {}) {
  const avg = hours.reduce((a, b) => a + b.eurKwh, 0) / hours.length;
  const sorted = [...hours].sort((a, b) => a.eurKwh - b.eurKwh);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const baratas = sorted.slice(0, 3).sort((a, b) => a.h - b.h);
  const caras = sorted.slice(-3).sort((a, b) => a.h - b.h);
  const dia = fechaLarga(ymd);
  const titulo = `Precio de la luz del ${dia}: la hora más barata es de ${tramo(min.h).replace("-", " a ")}`;

  let comparacion = "";
  if (previous?.datos?.media > 0) {
    const diff = ((avg - previous.datos.media) / previous.datos.media) * 100;
    comparacion = Math.abs(diff) < 0.5
      ? `La media es prácticamente igual a la del día anterior (${eur(previous.datos.media)}).`
      : `La media ${diff > 0 ? "sube" : "baja"} un ${pct(diff)} respecto al día anterior (${eur(previous.datos.media)}).`;
  }

  const porPeriodo = ["Valle", "Llano", "Punta"]
    .map((p) => {
      const hs = hours.filter((x) => periodo20td(ymd, x.h) === p);
      return hs.length ? { p, n: hs.length, media: hs.reduce((a, b) => a + b.eurKwh, 0) / hs.length } : null;
    })
    .filter(Boolean);
  const finDeSemana = porPeriodo.length === 1;
  const FRANJAS = [["la madrugada", 0, 6], ["la mañana", 6, 12], ["el mediodía", 12, 16], ["la tarde", 16, 20], ["la noche", 20, 24]];
  const franjas = FRANJAS.map(([nombre, a, b]) => {
    const hs = hours.filter((x) => x.h >= a && x.h < b);
    return hs.length ? { nombre, a, b, media: hs.reduce((t, x) => t + x.eurKwh, 0) / hs.length } : null;
  }).filter(Boolean);
  const fBarata = [...franjas].sort((x, y) => x.media - y.media)[0];
  const fCara = [...franjas].sort((x, y) => y.media - x.media)[0];
  const franjasTexto = `Por franjas del día, ${franjas.map((f) => `${f.nombre} (de ${f.a} a ${f.b} h) promedia ${eur(f.media)}`).join("; ")}. La franja más barata es ${fBarata.nombre}, con ${eur(fBarata.media)}, y la más cara es ${fCara.nombre}, con ${eur(fCara.media)}: una diferencia de ${eur(fCara.media - fBarata.media)} entre una y otra.`;
  const top5b = sorted.slice(0, 5).sort((a, b) => a.h - b.h);
  const top5c = sorted.slice(-5).sort((a, b) => a.h - b.h);
  const tresB = sorted.slice(0, 3).reduce((t, x) => t + x.eurKwh, 0) / 3;
  const tresC = sorted.slice(-3).reduce((t, x) => t + x.eurKwh, 0) / 3;
  const rankingTexto = `Las cinco horas más baratas del día son ${top5b.map((x) => `${tramo(x.h)} (${eur(x.eurKwh)})`).join(", ")}; las cinco más caras, ${top5c.map((x) => `${tramo(x.h)} (${eur(x.eurKwh)})`).join(", ")}.`;
  const ahorroTexto = `Un ejemplo con números: si un hogar concentra 3 kWh de consumo que se puede aplazar, como una lavadora, un lavavajillas y una plancha, en las tres horas más baratas en vez de en las tres más caras, el coste de la energía pasa de ${euros(3 * tresC)} a ${euros(3 * tresB)}, es decir, ${euros(3 * (tresC - tresB))} menos en un solo día. Repetido a lo largo de un mes, el hábito de mover consumos suma una cantidad apreciable, aunque nunca sustituye a contratar la tarifa que mejor encaje con cada hogar.`;
  const pvpcTexto = "El PVPC (precio voluntario para el pequeño consumidor) es la tarifa regulada a la que pueden acogerse los hogares y pequeños negocios con hasta 10 kW de potencia contratada. Su precio cambia cada hora porque sigue el del mercado mayorista de electricidad y, desde 2024, incorpora de forma gradual una parte de precios de mercados a plazo, lo que suaviza las subidas y bajadas bruscas. Quienes tienen un contrato de mercado libre pagan el precio pactado con su comercializadora, que puede ser fijo o variable, y no se rigen por esta serie.";
  const tablaTexto = "En la tabla de abajo figuran las 24 horas del día con su precio en euros por kilovatio hora, un nivel relativo (barata, media o cara, según el tercio del día en el que cae) y el periodo de la tarifa 2.0TD, que es el que determina los peajes que se aplican a cada hora.";
  const periodosTexto = finDeSemana
    ? `Al ser fin de semana, las 24 horas son periodo valle de la tarifa 2.0TD, que tiene los peajes y cargos más bajos.`
    : `Por periodos de la tarifa 2.0TD, la media es de ${porPeriodo.map((x) => `${eur(x.media)} en ${x.p.toLowerCase()} (${x.n} h)`).join(", ")}. El valle va de 0 a 8 h; la punta, de 10 a 14 h y de 18 a 22 h; el resto del día es llano.`;
  const usosTexto = `Traducido a euros, solo por el término de energía: ${USOS_LUZ.map((u) => `${u.nombre} (unos ${String(u.kwh).replace(".", ",")} kWh) cuesta ${euros(u.kwh * min.eurKwh)} en la hora más barata y ${euros(u.kwh * max.eurKwh)} en la más cara`).join("; ")}. Son consumos orientativos: el gasto real depende del aparato y del programa.`;

  return {
    slug: `precio-luz-${ymd}`,
    titulo,
    resumen: `El precio medio de la luz en la tarifa regulada (PVPC) para el ${dia} es de ${eur(avg)}, según Red Eléctrica. La hora más barata, de ${tramo(min.h)}, cuesta ${eur(min.eurKwh)} y la más cara, de ${tramo(max.h)}, ${eur(max.eurKwh)}.`,
    categoria: "economia",
    etiqueta: "Datos · Precio de la luz",
    autor: AUTOR,
    cargoAutor: CARGO,
    automatica: true,
    esNoticia: true,
    fechaPublicacion: nowIso,
    fechaActualizacion: nowIso,
    tiempoLectura: "3 min",
    imagen: IMAGEN,
    claves: [
      `Horas más baratas: ${baratas.map((x) => `${tramo(x.h)} (${eur(x.eurKwh)})`).join(", ")}.`,
      `Horas más caras: ${caras.map((x) => `${tramo(x.h)} (${eur(x.eurKwh)})`).join(", ")}.`,
      comparacion || `Precio medio del día: ${eur(avg)}.`,
    ],
    parrafos: [
      `Red Eléctrica ha publicado los precios horarios del PVPC (tarifa 2.0TD) para el ${dia}. El precio medio del día es de ${eur(avg)}, con un mínimo de ${eur(min.eurKwh)} entre las ${tramo(min.h)} y un máximo de ${eur(max.eurKwh)} entre las ${tramo(max.h)}.${comparacion ? ` ${comparacion}` : ""}`,
      periodosTexto,
      franjasTexto,
      rankingTexto,
      usosTexto,
      ahorroTexto,
      pvpcTexto,
      tablaTexto,
      `La diferencia entre la hora más cara y la más barata es de ${eur(max.eurKwh - min.eurKwh)}. Concentrar en las horas baratas los consumos que se pueden aplazar, como la lavadora, el lavavajillas o la carga de un coche eléctrico, reduce el coste de la factura en la tarifa regulada.`,
      "Los precios son los del término de energía del PVPC publicados por Red Eléctrica: no incluyen el término de potencia ni los impuestos. Si tienes una tarifa del mercado libre con precio fijo, estos precios no se aplican a tu factura.",
      "Esta pieza se genera automáticamente con los datos públicos de Red Eléctrica (REData, licencia CC BY 4.0), sin redacción humana. Si la fuente no publica datos completos, no se publica nada.",
    ],
    tabla: {
      caption: `Precio horario del PVPC (2.0TD) el ${dia}, en €/kWh. Fuente: Red Eléctrica.`,
      headers: ["Hora", "Precio (€/kWh)", "Nivel", "Periodo 2.0TD"],
      rows: hours.map((x) => [
        tramo(x.h),
        x.eurKwh.toFixed(4).replace(".", ","),
        x.eurKwh <= sorted[Math.floor(sorted.length / 3)].eurKwh ? "Barata" : x.eurKwh >= sorted[Math.ceil((sorted.length * 2) / 3) - 1].eurKwh ? "Cara" : "Media",
        periodo20td(ymd, x.h),
      ]),
    },
    fuentes: [
      { nombre: "Red Eléctrica — REData, precios del mercado en tiempo real (PVPC)", url: "https://www.ree.es/es/datos/mercados/precios-mercados-tiempo-real" },
      { nombre: "CNMC — Circular 3/2020, periodos horarios de los peajes (2.0TD)", url: "https://www.boe.es/buscar/act.php?id=BOE-A-2020-1066" },
    ],
    datos: { fecha: ymd, media: Number(avg.toFixed(4)), min: min.eurKwh, max: max.eurKwh },
  };
}

// ---------- BOE: sumario ----------
const asArray = (v) => (Array.isArray(v) ? v : v ? [v] : []);

export function parseBoe(json) {
  const sumario = json?.data?.sumario;
  const diario = asArray(sumario?.diario)[0];
  if (!diario) return null;
  const secciones = asArray(diario.seccion).map((sec) => {
    const items = [];
    for (const dep of asArray(sec?.departamento)) {
      const depItems = [
        ...asArray(dep?.epigrafe).flatMap((e) => asArray(e?.item)),
        ...asArray(dep?.item),
      ];
      for (const it of depItems) {
        if (!it?.titulo) continue;
        const html = typeof it.url_html === "string" ? it.url_html : it.url_html?.texto;
        items.push({
          departamento: String(dep?.nombre || "").trim(),
          titulo: String(it.titulo).trim(),
          url: html ? (html.startsWith("http") ? html : `https://www.boe.es${html}`) : null,
        });
      }
    }
    return { codigo: String(sec?.codigo || ""), nombre: String(sec?.nombre || "").trim(), items };
  });
  const total = secciones.reduce((a, s) => a + s.items.length, 0);
  if (!total) return null;
  return { numero: String(diario.numero || "").trim(), secciones, total };
}

async function fetchBoe(ymd) {
  const raw = await fetchText(`https://www.boe.es/datosabiertos/api/boe/sumario/${ymd.replace(/-/g, "")}`, { accept: "application/json" });
  return parseBoe(JSON.parse(raw));
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
// Sin el punto final del título oficial, para no duplicarlo al citarlo («…enero.».).
const recorta = (t, n) => {
  const limpio = t.replace(/\.\s*$/, "");
  return limpio.length > n ? `${limpio.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : limpio;
};

export function buildBoePiece(ymd, boe, { nowIso = new Date().toISOString() } = {}) {
  const dia = fechaLarga(ymd);
  const [y, m, d] = ymd.split("-");
  const sumarioUrl = `https://www.boe.es/boe/dias/${y}/${m}/${d}/`;
  const generales = boe.secciones.find((s) => /^1$|^I$/i.test(s.codigo) || /disposiciones generales/i.test(s.nombre));
  const destacadas = (generales?.items.length ? generales.items : boe.secciones.flatMap((s) => s.items)).slice(0, 12);
  const porOrganismo = new Map();
  for (const it of boe.secciones.flatMap((s) => s.items)) {
    if (it.departamento) porOrganismo.set(it.departamento, (porOrganismo.get(it.departamento) || 0) + 1);
  }
  const topOrganismos = [...porOrganismo.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es")).slice(0, 5);
  const num = boe.numero ? ` n.º ${boe.numero}` : "";
  const nGen = generales?.items.length || 0;
  const todos = boe.secciones.flatMap((s) => s.items);
  const tipos = contarTipos(todos);
  const RESUMEN_SECCION = { I: "la I, de disposiciones generales", II: "la II, de autoridades y personal", III: "la III, de otras disposiciones", IV: "la IV, de la Administración de Justicia", V: "la V, de anuncios" };
  const clavesPresentes = [...new Set(boe.secciones.filter((s) => s.items.length).map((s) => { const m = String(s.nombre).match(/^(I{1,3}|IV|V)\s*\./i); return m ? m[1].toUpperCase() : null; }).filter(Boolean))];
  const destacadasTexto = `Entre las publicaciones destacadas del día figuran: ${destacadas.map((it) => `${it.departamento ? `${nombreOrganismo(it.departamento)}: ` : ""}«${recorta(it.titulo, 230)}»`).join("; ")}.`;
  const tiposTexto = tipos.length
    ? `Por tipo de texto, según el título oficial de cada publicación, el boletín del día incluye ${tipos.map(([n, c]) => `${c} ${n}`).join(", ")}. Un texto puede encajar en más de un tipo, por ejemplo una resolución que publica un convenio, así que las cifras no tienen por qué sumar el total.`
    : "";
  const seccionesTexto = clavesPresentes.length
    ? `El BOE ordena lo que publica en secciones: ${clavesPresentes.map((k) => RESUMEN_SECCION[k]).filter(Boolean).join("; ")}. Cada una tiene su propia pieza automática del día, con los títulos oficiales organismo por organismo, cuando hay textos suficientes.`
    : "";

  return {
    slug: `boe-${ymd}`,
    titulo: `BOE del ${dia}: ${plural(boe.total, "publicación", "publicaciones")}${nGen ? `, ${nGen === 1 ? "una de ellas disposición general" : `${nGen} de ellas disposiciones generales`}` : ""}`,
    resumen: `El Boletín Oficial del Estado${num} del ${dia} publica ${plural(boe.total, "texto", "textos")}.${nGen ? ` ${nGen === 1 ? "La disposición general del día es" : `En disposiciones generales hay ${nGen}; la primera es`}: «${recorta(destacadas[0].titulo, 160)}».` : ""}`,
    categoria: "politica",
    etiqueta: "Datos · BOE",
    autor: AUTOR,
    cargoAutor: CARGO,
    automatica: true,
    esNoticia: true,
    fechaPublicacion: nowIso,
    fechaActualizacion: nowIso,
    tiempoLectura: "2 min",
    imagen: IMAGEN,
    claves: destacadas.slice(0, 3).map((it) => `${it.departamento ? `${it.departamento}: ` : ""}${recorta(it.titulo, 200)}`),
    parrafos: [
      `El BOE${num} del ${dia} reúne ${plural(boe.total, "publicación", "publicaciones")}. Por secciones: ${boe.secciones.filter((s) => s.items.length).map((s) => `${s.nombre} (${s.items.length})`).join("; ")}.`,
      nGen
        ? `Las disposiciones generales son las normas que afectan a todos: leyes, reales decretos, órdenes y resoluciones de alcance general. En la tabla de abajo están ${destacadas.length === nGen ? "todas" : `las ${destacadas.length} primeras`}, con el organismo que las firma.`
        : "Hoy no hay disposiciones generales. En la tabla de abajo están las primeras publicaciones del día, con el organismo que las firma.",
      ...(topOrganismos.length > 1
        ? [`Los organismos con más publicaciones hoy son: ${topOrganismos.map(([n, c]) => `${n.charAt(0)}${n.slice(1).toLowerCase()} (${c})`).join(", ")}.`]
        : []),
      destacadasTexto,
      ...(tiposTexto ? [tiposTexto] : []),
      ...(seccionesTexto ? [seccionesTexto] : []),
      "El texto completo y con validez oficial de cada disposición está en boe.es; sigue los enlaces de las fuentes. La edición electrónica del BOE tiene carácter oficial y auténtico, según el Real Decreto 181/2008.",
      "Esta pieza se genera automáticamente con la API de datos abiertos del BOE, sin redacción humana. Los títulos se reproducen literalmente.",
    ],
    tabla: {
      caption: `Publicaciones destacadas del BOE del ${dia}. Fuente: Agencia Estatal Boletín Oficial del Estado.`,
      headers: ["Organismo", "Publicación"],
      rows: destacadas.map((it) => [it.departamento || "—", recorta(it.titulo, 300)]),
    },
    fuentes: [
      { nombre: `Sumario del BOE${num} (${dia})`, url: sumarioUrl },
      ...destacadas.filter((it) => it.url).slice(0, 4).map((it) => ({ nombre: recorta(it.titulo, 90), url: it.url })),
    ],
    datos: { fecha: ymd, numero: boe.numero || null, total: boe.total },
  };
}

// ---------- Resumen semanal de la luz (con las piezas diarias ya publicadas) ----------
export function lunesDe(ymd) {
  const wd = new Date(`${ymd}T12:00:00Z`).getUTCDay();
  return addDays(ymd, -((wd + 6) % 7));
}

function semanaDeLuz(list, lunes) {
  const dias = Array.from({ length: 7 }, (_, i) => addDays(lunes, i));
  const datos = dias.map((d) => list.find((a) => a.slug === `precio-luz-${d}`)?.datos).filter((x) => x?.media > 0);
  return datos.length === 7 ? datos : null;
}

export function buildLuzSemanaPiece(lunes, dias, { anterior = null, nowIso = new Date().toISOString() } = {}) {
  const domingo = addDays(lunes, 6);
  const media = dias.reduce((a, b) => a + b.media, 0) / 7;
  const orden = [...dias].sort((a, b) => a.media - b.media);
  const barato = orden[0];
  const caro = orden[6];
  const minimo = [...dias].sort((a, b) => a.min - b.min)[0];
  const maximo = [...dias].sort((a, b) => b.max - a.max)[0];
  const rango = `del ${fechaLarga(lunes)} al ${fechaLarga(domingo)}`;
  let comparacion = "";
  if (anterior) {
    const mAnt = anterior.reduce((a, b) => a + b.media, 0) / 7;
    const diff = ((media - mAnt) / mAnt) * 100;
    comparacion = Math.abs(diff) < 0.5
      ? `La media semanal es prácticamente igual a la de la semana anterior (${eur(mAnt)}).`
      : `La media semanal ${diff > 0 ? "sube" : "baja"} un ${pct(diff)} respecto a la semana anterior (${eur(mAnt)}).`;
  }
  const esFinde = (d) => { const w = new Date(`${d.fecha}T12:00:00Z`).getUTCDay(); return w === 0 || w === 6; };
  const lab = dias.filter((d) => !esFinde(d));
  const fin = dias.filter(esFinde);
  const mediaDe = (l) => l.reduce((a, b) => a + b.media, 0) / l.length;
  const diaATexto = dias.map((d) => `el ${fechaLarga(d.fecha)} la media fue de ${eur(d.media)}, con horas entre ${eur(d.min)} y ${eur(d.max)}`).join("; ");
  const laborablesTexto = `Los días laborables (de lunes a viernes) la media fue de ${eur(mediaDe(lab))} y el fin de semana, de ${eur(mediaDe(fin))}: ${Math.abs(mediaDe(fin) - mediaDe(lab)) < 0.0005 ? "prácticamente igual" : mediaDe(fin) < mediaDe(lab) ? `el fin de semana resultó ${eur(mediaDe(lab) - mediaDe(fin))} más barato` : `el fin de semana resultó ${eur(mediaDe(fin) - mediaDe(lab))} más caro`}. Conviene recordar que, en la tarifa 2.0TD, sábados y domingos todo el día es periodo valle, con los peajes más bajos, pero eso solo es una parte del precio: lo que más pesa en cada hora es el precio de la energía en el mercado.`;
  const dispersion = Math.max(...dias.map((d) => d.max)) - Math.min(...dias.map((d) => d.min));
  const dispersionTexto = `Entre la hora más barata y la más cara de toda la semana hubo ${eur(dispersion)} de diferencia, lo que da una idea de lo que se juega un hogar al elegir bien cuándo pone la lavadora, el horno o la carga del coche eléctrico. En la tabla de abajo se ven, día a día, la media, la hora más barata y la más cara.`;
  const porQueTexto = "Los precios del PVPC cambian de un día a otro por varias razones a la vez: la demanda, que sube con el frío o el calor y baja en festivos y fines de semana; la producción renovable, ya que con mucho viento, sol o agua el mercado mayorista se abarata; y el precio del gas, que fija el precio en las horas en las que hace falta una central de ciclo combinado. Por eso un resumen semanal sirve para ver la tendencia y no solo el dato de un día aislado.";
  return {
    slug: `precio-luz-semana-${lunes}`,
    titulo: `La luz en la semana ${rango}: el día más barato fue el ${fechaLarga(barato.fecha)}`,
    resumen: `El precio medio del PVPC (2.0TD) en la semana ${rango} fue de ${eur(media)}. El día más barato fue el ${fechaLarga(barato.fecha)} (${eur(barato.media)}) y el más caro, el ${fechaLarga(caro.fecha)} (${eur(caro.media)}).`,
    categoria: "economia",
    etiqueta: "Datos · Precio de la luz",
    autor: AUTOR,
    cargoAutor: CARGO,
    automatica: true,
    esNoticia: true,
    fechaPublicacion: nowIso,
    fechaActualizacion: nowIso,
    tiempoLectura: "2 min",
    imagen: IMAGEN,
    claves: [
      `Media de la semana: ${eur(media)}.`,
      `Día más barato: ${fechaLarga(barato.fecha)} (${eur(barato.media)}); más caro: ${fechaLarga(caro.fecha)} (${eur(caro.media)}).`,
      comparacion || `Hora más barata de la semana: ${eur(minimo.min)} (${fechaLarga(minimo.fecha)}).`,
    ],
    parrafos: [
      `Con los precios horarios que Red Eléctrica publicó para cada día, el PVPC de la tarifa 2.0TD tuvo una media de ${eur(media)} en la semana ${rango}.${comparacion ? ` ${comparacion}` : ""}`,
      `La hora más barata de toda la semana costó ${eur(minimo.min)} (${fechaLarga(minimo.fecha)}) y la más cara, ${eur(maximo.max)} (${fechaLarga(maximo.fecha)}). Entre el día más barato y el más caro hubo ${eur(caro.media - barato.media)} de diferencia en la media diaria.`,
      `Día a día: ${diaATexto}.`,
      laborablesTexto,
      dispersionTexto,
      porQueTexto,
      `Qué puede hacer cada hogar con esta información: mirar el precio de las horas de la semana siguiente cuando Red Eléctrica lo publica, dejar para las horas baratas los consumos que no corren prisa, como la lavadora, el lavavajillas o la carga del coche eléctrico, y evitar las horas punta de lunes a viernes, de 10 a 14 h y de 18 a 22 h, para el uso del horno o la plancha. La media semanal de ${eur(media)} es una referencia útil para comparar con las semanas siguientes.`,
      "Esta pieza se genera automáticamente con las piezas diarias de NOTICIASE, que usan los datos públicos de Red Eléctrica (REData, licencia CC BY 4.0). Si falta algún día de la semana, no se publica.",
    ],
    tabla: {
      caption: `Precio del PVPC (2.0TD) por día, semana ${rango}, en €/kWh. Fuente: Red Eléctrica.`,
      headers: ["Día", "Media", "Hora más barata", "Hora más cara"],
      rows: dias.map((d) => [fechaLarga(d.fecha), d.media.toFixed(4).replace(".", ","), d.min.toFixed(4).replace(".", ","), d.max.toFixed(4).replace(".", ",")]),
    },
    fuentes: [
      { nombre: "Red Eléctrica — REData, precios del mercado en tiempo real (PVPC)", url: "https://www.ree.es/es/datos/mercados/precios-mercados-tiempo-real" },
    ],
    datos: { lunes, media: Number(media.toFixed(4)) },
  };
}

// ---------- Euríbor (media mensual oficial del BCE) ----------
export function parseEcbCsv(csv) {
  const lines = String(csv || "").trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0].split(",").map((h) => h.replace(/"/g, "").trim());
  const iT = header.indexOf("TIME_PERIOD");
  const iV = header.indexOf("OBS_VALUE");
  if (iT < 0 || iV < 0) return [];
  return lines.slice(1)
    .map((l) => l.split(",").map((c) => c.replace(/"/g, "").trim()))
    .map((c) => ({ period: c[iT], value: Number(c[iV]) }))
    .filter((o) => /^\d{4}-\d{2}$/.test(o.period) && Number.isFinite(o.value) && o.value > -2 && o.value < 15)
    .sort((a, b) => a.period.localeCompare(b.period));
}

async function fetchEuribor() {
  const base = "https://data-api.ecb.europa.eu/service/data/FM/M.U2.EUR.RT.MM";
  const q = "detail=dataonly&format=csvdata";
  const [y1, m6, m3] = await Promise.all([
    fetchText(`${base}.EURIBOR1YD_.HSTA?lastNObservations=13&${q}`, { accept: "text/csv", timeoutMs: 15000 }),
    fetchText(`${base}.EURIBOR6MD_.HSTA?lastNObservations=1&${q}`, { accept: "text/csv", timeoutMs: 15000 }).catch(() => ""),
    fetchText(`${base}.EURIBOR3MD_.HSTA?lastNObservations=1&${q}`, { accept: "text/csv", timeoutMs: 15000 }).catch(() => ""),
  ]);
  const serie = parseEcbCsv(y1);
  if (serie.length < 2) return null;
  const last = serie[serie.length - 1].period;
  const pick = (csv) => parseEcbCsv(csv).find((o) => o.period === last) || null;
  return { serie, m6: pick(m6), m3: pick(m3) };
}

// Cuota mensual de un préstamo francés.
export function cuotaHipoteca(capital, anios, tipoAnualPct) {
  const n = anios * 12;
  const i = tipoAnualPct / 100 / 12;
  if (Math.abs(i) < 1e-9) return capital / n;
  return (capital * i) / (1 - Math.pow(1 + i, -n));
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const mesLargo = (period) => `${MESES[Number(period.slice(5, 7)) - 1]} de ${period.slice(0, 4)}`;
const tasa = (n) => `${n.toFixed(3).replace(".", ",")} %`;
const HIPOTECA = { capital: 150000, anios: 25, diferencial: 0.8 };

export function buildEuriborPiece(data, { nowIso = new Date().toISOString() } = {}) {
  const { serie } = data;
  const act = serie[serie.length - 1];
  const prev = serie[serie.length - 2];
  const hace12 = serie.length >= 13 ? serie[serie.length - 13] : null;
  const dMes = act.value - prev.value;
  const mes = mesLargo(act.period);
  const verbo = Math.abs(dMes) < 0.0005 ? "repite" : dMes > 0 ? "sube" : "baja";
  const pp = (n) => `${Math.abs(n).toFixed(3).replace(".", ",")} puntos`;

  let hipoteca = "";
  let claveHipoteca = "";
  if (hace12) {
    const { capital, anios, diferencial } = HIPOTECA;
    const antes = cuotaHipoteca(capital, anios, Math.max(0, hace12.value + diferencial));
    const ahora = cuotaHipoteca(capital, anios, Math.max(0, act.value + diferencial));
    const d = ahora - antes;
    hipoteca = `Para una hipoteca variable de ${capital.toLocaleString("es-ES")} € pendientes a ${anios} años con un diferencial de ${String(diferencial).replace(".", ",")} puntos que se revise ahora con este dato, la cuota mensual pasaría de ${euros(antes)} (con el euríbor de ${mesLargo(hace12.period)}, ${tasa(hace12.value)}) a ${euros(ahora)}: ${Math.abs(d) < 0.5 ? "prácticamente lo mismo" : `unos ${euros(Math.abs(d))} ${d > 0 ? "más" : "menos"} al mes, ${euros(Math.abs(d) * 12)} al año`}. Es un ejemplo orientativo: cada banco aplica su diferencial, su fecha de revisión y sus redondeos.`;
    claveHipoteca = `Hipoteca de ejemplo (${capital.toLocaleString("es-ES")} €, ${anios} años, euríbor + ${String(diferencial).replace(".", ",")}): ${euros(ahora)} al mes frente a ${euros(antes)} hace un año.`;
  }

  const max = [...serie].sort((a, b) => b.value - a.value)[0];
  const min = [...serie].sort((a, b) => a.value - b.value)[0];
  const mediaSerie = serie.reduce((a, b) => a + b.value, 0) / serie.length;
  const serieTexto = `En los ${serie.length} meses de la serie, de ${mesLargo(serie[0].period)} a ${mes}, el euríbor a 12 meses ha oscilado entre un máximo del ${tasa(max.value)} (${mesLargo(max.period)}) y un mínimo del ${tasa(min.value)} (${mesLargo(min.period)}), con una media de ${tasa(mediaSerie)}. El dato de ${mes} está ${act.value >= mediaSerie ? "por encima" : "por debajo"} de esa media en ${pp(act.value - mediaSerie)}.`;
  const { capital: cap, anios: an, diferencial: dif } = HIPOTECA;
  const cuotaBase = cuotaHipoteca(cap, an, Math.max(0, act.value + dif));
  const escenario = (delta) => {
    const c = cuotaHipoteca(cap, an, Math.max(0, act.value + delta + dif));
    return `con el euríbor en el ${tasa(act.value + delta)} la cuota sería de ${euros(c)} (${c >= cuotaBase ? "+" : "−"}${euros(Math.abs(c - cuotaBase))} al mes)`;
  };
  const escenariosTexto = `Para ver cuánto pesa cada décima, con la misma hipoteca de ejemplo (${cap.toLocaleString("es-ES")} € a ${an} años y euríbor más ${String(dif).replace(".", ",")}): ${escenario(0.25)}; ${escenario(-0.25)}; ${escenario(0.5)}; ${escenario(-0.5)}. Son cálculos de cuota con el sistema de amortización francés y sin comisiones ni seguros vinculados.`;
  const tiposTexto = "Qué hipotecas se ven afectadas: las variables se revisan periódicamente sumando al euríbor un diferencial pactado, y por eso su cuota cambia con el índice; las fijas mantienen el mismo tipo durante todo el contrato y no se ven afectadas, y las mixtas combinan un primer tramo fijo con un segundo tramo variable. El euríbor que se aplica en cada revisión es el que indica la escritura, que suele ser el de uno o dos meses antes de la fecha de revisión.";
  const calculoTexto = "El euríbor lo calcula el European Money Markets Institute (EMMI) a partir de datos de un panel de bancos y se publica para varios plazos: una semana, uno, tres, seis y doce meses. El valor que se usa en las hipotecas es el de 12 meses y, como tipo oficial de referencia, se toma su media mensual, que es la que recoge el Banco Central Europeo en esta pieza.";
  return {
    slug: `euribor-${act.period}`,
    titulo: `El euríbor a 12 meses ${verbo === "repite" ? "repite" : verbo === "sube" ? "sube" : "baja"} en ${mes} y queda en el ${tasa(act.value)}`,
    resumen: `La media mensual del euríbor a 12 meses en ${mes} fue del ${tasa(act.value)}, según el Banco Central Europeo${verbo === "repite" ? ", igual que en el mes anterior" : `: ${verbo} ${pp(dMes)} respecto a ${mesLargo(prev.period)} (${tasa(prev.value)})`}.`,
    categoria: "economia",
    etiqueta: "Datos · Euríbor",
    autor: AUTOR,
    cargoAutor: CARGO,
    automatica: true,
    esNoticia: true,
    fechaPublicacion: nowIso,
    fechaActualizacion: nowIso,
    tiempoLectura: "3 min",
    imagen: IMAGEN,
    claves: [
      `Euríbor a 12 meses en ${mes}: ${tasa(act.value)} (${mesLargo(prev.period)}: ${tasa(prev.value)}).`,
      hace12 ? `Hace un año (${mesLargo(hace12.period)}) estaba en el ${tasa(hace12.value)}: ${act.value >= hace12.value ? "sube" : "baja"} ${pp(act.value - hace12.value)} en doce meses.` : `Variación mensual: ${dMes >= 0 ? "+" : "−"}${pp(dMes)}.`,
      claveHipoteca || `Plazos cortos: ${[data.m6 && `6 meses ${tasa(data.m6.value)}`, data.m3 && `3 meses ${tasa(data.m3.value)}`].filter(Boolean).join(", ") || "sin dato"}.`,
    ],
    parrafos: [
      `El Banco Central Europeo ha publicado la media mensual del euríbor a 12 meses de ${mes}: ${tasa(act.value)}. ${verbo === "repite" ? "Es el mismo valor que el mes anterior." : `${verbo === "sube" ? "Sube" : "Baja"} ${pp(dMes)} respecto a ${mesLargo(prev.period)}, cuando fue del ${tasa(prev.value)}.`}${hace12 ? ` Hace un año, en ${mesLargo(hace12.period)}, estaba en el ${tasa(hace12.value)}.` : ""}`,
      ...(hipoteca ? [hipoteca] : []),
      ...(data.m6 || data.m3 ? [`En los plazos más cortos, la media de ${mes} fue del ${[data.m6 && `${tasa(data.m6.value)} a seis meses`, data.m3 && `${tasa(data.m3.value)} a tres meses`].filter(Boolean).join(" y del ")}. Algunos préstamos y cuentas usan estos plazos como referencia.`] : []),
      serieTexto,
      escenariosTexto,
      tiposTexto,
      calculoTexto,
      "El euríbor a 12 meses es el índice de referencia de la mayoría de las hipotecas variables en España. Las hipotecas se revisan cada seis o doce meses con el último dato publicado, por eso el efecto llega con retraso y depende de la fecha de revisión de cada contrato.",
      "Esta pieza se genera automáticamente con el portal de datos del Banco Central Europeo (media mensual del euríbor), sin redacción humana. El dato oficial lo elabora el EMMI; el Banco de España publica también el valor como índice hipotecario oficial.",
    ],
    tabla: {
      caption: "Euríbor a 12 meses, media mensual (%). Fuente: Banco Central Europeo.",
      headers: ["Mes", "Euríbor 12 meses", "Cambio mensual"],
      rows: serie.slice().reverse().map((o, i, arr) => {
        const ant = arr[i + 1];
        return [mesLargo(o.period), tasa(o.value), ant ? `${o.value - ant.value >= 0 ? "+" : "−"}${Math.abs(o.value - ant.value).toFixed(3).replace(".", ",")}` : "—"];
      }),
    },
    fuentes: [
      { nombre: "Banco Central Europeo — Data Portal, euríbor a 12 meses (FM.M.U2.EUR.RT.MM.EURIBOR1YD_.HSTA)", url: "https://data.ecb.europa.eu/data/datasets/FM/FM.M.U2.EUR.RT.MM.EURIBOR1YD_.HSTA" },
      { nombre: "Banco de España — Tipos de interés de referencia hipotecaria", url: "https://www.bde.es/wbe/es/estadisticas/temas/tipos-interes/" },
    ],
    datos: { mes: act.period, valor: act.value, anterior: prev.value },
  };
}

// ---------- orquestación ----------
export function prune(list, now = new Date()) {
  const limit = now.getTime() - RETENTION_DAYS * 86400000;
  return list.filter((a) => new Date(a.fechaPublicacion).getTime() >= limit);
}

export async function generate(list, { now = new Date(), fetchers = { pvpc: fetchPvpc, boe: fetchBoe, euribor: fetchEuribor, generacion: fetchGeneracion }, log = console.error } = {}) {
  const out = [...list];
  const has = (slug) => out.some((a) => a.slug === slug);
  const nowIso = now.toISOString();
  const today = madridYmd(now);
  let nuevas = 0;

  // Regla de Ismael (20/12): ninguna pieza se publica con menos de MIN_PALABRAS palabras.
  const agregar = (piece) => {
    if (!piece) return false;
    const n = palabrasPieza(piece);
    if (n < MIN_PALABRAS) {
      log(`[${piece.slug}] ${n} palabras: no llega a ${MIN_PALABRAS}, no se publica`);
      return false;
    }
    piece.tiempoLectura = tiempoLecturaMin(n);
    out.push(piece);
    nuevas++;
    return true;
  };

  // Piezas de antes de la regla de 550 palabras: se rehacen (luz y BOE de los últimos días).
  // Si no se pueden rehacer, la de luz se conserva (el resumen semanal usa sus datos) y la de BOE se retira.
  const cortas = out.filter((a) => a.automatica && /^(precio-luz|boe)-\d{4}-\d{2}-\d{2}$/.test(a.slug) && palabrasPieza(a) < MIN_PALABRAS);
  for (const c of cortas) out.splice(out.indexOf(c), 1);
  const diasDe = (pref) => cortas.filter((c) => c.slug.startsWith(pref)).map((c) => c.slug.slice(-10));
  const diasLuz = [...new Set([...diasDe("precio-luz-"), today, addDays(today, 1)])].sort();
  const diasBoe = [...new Set([...diasDe("boe-"), today])].sort();

  for (const ymd of diasLuz) {
    const slug = `precio-luz-${ymd}`;
    if (has(slug)) continue;
    try {
      const hours = await fetchers.pvpc(ymd);
      if (!hours) { log(`[luz ${ymd}] sin datos completos todavía`); continue; }
      const previous = out.find((a) => a.slug === `precio-luz-${addDays(ymd, -1)}`) || null;
      agregar(buildPvpcPiece(ymd, hours, { previous, nowIso }));
    } catch (e) {
      log(`[luz ${ymd}] ${e.message}`);
    }
  }

  // El BOE no se publica los domingos. Un resumen y una pieza por cada sección con textos suficientes.
  for (const dia of diasBoe) {
    const weekday = new Date(`${dia}T12:00:00Z`).getUTCDay();
    if (weekday === 0) continue;
    const faltan = !has(`boe-${dia}`) || Object.values(SECCIONES_BOE).some((m) => !has(`boe-${m.slug}-${dia}`));
    if (!faltan) continue;
    try {
      const boe = await fetchers.boe(dia);
      if (!boe) log(`[BOE ${dia}] sumario vacío`);
      else {
        if (!has(`boe-${dia}`)) agregar(buildBoePiece(dia, boe, { nowIso }));
        for (const clave of Object.keys(SECCIONES_BOE)) {
          if (has(`boe-${SECCIONES_BOE[clave].slug}-${dia}`)) continue;
          agregar(buildBoeSeccionPiece(dia, boe, clave, { nowIso }));
        }
      }
    } catch (e) {
      log(`[BOE ${dia}] ${e.message}`);
    }
  }
  for (const c of cortas) if (c.slug.startsWith("precio-luz-") && !has(c.slug)) out.push(c);

  // Generación eléctrica: Red Eléctrica tarda uno o dos días en consolidar el día completo
  // (para «ayer» suele responder 502 «no hay datos»), así que se prueban los tres últimos días,
  // del más antiguo al más reciente, y se publica cada uno en cuanto está disponible.
  if (fetchers.generacion) {
    for (const atras of [3, 2, 1]) {
      const dia = addDays(today, -atras);
      if (has(`generacion-${dia}`)) continue;
      try {
        const data = await fetchers.generacion(dia);
        if (!data) log(`[generación ${dia}] sin datos completos`);
        else {
          const previous = out.find((a) => a.slug === `generacion-${addDays(dia, -1)}`) || null;
          agregar(buildGeneracionPiece(dia, data, { previous, nowIso }));
        }
      } catch (e) {
        log(`[generación ${dia}] ${e.message}`);
      }
    }
  }

  // Resumen de la semana pasada (lunes a domingo), cuando están los 7 días.
  const lunesPasado = addDays(lunesDe(today), -7);
  if (!has(`precio-luz-semana-${lunesPasado}`)) {
    const dias = semanaDeLuz(out, lunesPasado);
    if (dias) agregar(buildLuzSemanaPiece(lunesPasado, dias, { anterior: semanaDeLuz(out, addDays(lunesPasado, -7)), nowIso }));
  }

  // Euríbor: una pieza por mes, en cuanto el BCE publica la media mensual.
  if (fetchers.euribor) {
    try {
      const data = await fetchers.euribor();
      const ultimo = data?.serie?.[data.serie.length - 1]?.period;
      if (ultimo && !has(`euribor-${ultimo}`)) agregar(buildEuriborPiece(data, { nowIso }));
    } catch (e) {
      log(`[euríbor] ${e.message}`);
    }
  }

  const final = prune(out, now).sort((a, b) => new Date(b.fechaPublicacion) - new Date(a.fechaPublicacion));
  return { list: final, nuevas, cambios: nuevas > 0 || final.length !== list.length };
}

async function fetchGeneracion(ymd) {
  return parseGeneracion(JSON.parse(await fetchText(GENERACION_URL(ymd), { accept: "application/json", timeoutMs: 15000 })), ymd);
}

// realpath en los dos lados: en GitHub Actions la carpeta de trabajo es un enlace simbólico
// y Node da import.meta.url con la ruta real, así que una comparación directa no coincide.
function isMain() {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  const file = path.resolve(process.argv[2] || DEFAULT_FILE);
  const current = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
  const { list, nuevas, cambios } = await generate(current);
  // Gráfico propio por pieza (SVG con sus datos oficiales); la tarjeta social sigue siendo un PNG.
  const dirImg = path.resolve(path.dirname(file), "../../public/img/piezas");
  const vivos = new Set();
  let imgCambios = false;
  for (const p of list) {
    const g = /^[a-z0-9-]+$/.test(p.slug) ? graficoPieza(p) : null;
    if (!g) continue;
    fs.mkdirSync(dirImg, { recursive: true });
    fs.writeFileSync(path.join(dirImg, `${p.slug}.svg`), g.svg);
    vivos.add(`${p.slug}.svg`);
    if (p.imagen !== `/img/piezas/${p.slug}.svg`) {
      p.imagenOg = p.imagenOg || p.imagen;
      p.imagen = `/img/piezas/${p.slug}.svg`;
      p.imagenAlt = g.alt;
      imgCambios = true;
    }
  }
  if (fs.existsSync(dirImg)) for (const f of fs.readdirSync(dirImg)) if (f.endsWith(".svg") && !vivos.has(f)) fs.unlinkSync(path.join(dirImg, f));
  if (cambios || imgCambios) fs.writeFileSync(file, `${JSON.stringify(list, null, 2)}\n`);
  console.log(String(nuevas));
}
