/**
 * Piezas automáticas de Redacción Propia hechas SOLO con datos públicos oficiales:
 *  - Precio de la luz (PVPC 2.0TD) de Red Eléctrica (REData, CC BY 4.0), para hoy y, cuando ya
 *    está publicado (hacia las 20:15), para mañana.
 *  - Sumario del Boletín Oficial del Estado (API de datos abiertos del BOE), de lunes a sábado.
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
    tiempoLectura: "2 min",
    imagen: IMAGEN,
    claves: [
      `Horas más baratas: ${baratas.map((x) => `${tramo(x.h)} (${eur(x.eurKwh)})`).join(", ")}.`,
      `Horas más caras: ${caras.map((x) => `${tramo(x.h)} (${eur(x.eurKwh)})`).join(", ")}.`,
      comparacion || `Precio medio del día: ${eur(avg)}.`,
    ],
    parrafos: [
      `Red Eléctrica ha publicado los precios horarios del PVPC (tarifa 2.0TD) para el ${dia}. El precio medio del día es de ${eur(avg)}, con un mínimo de ${eur(min.eurKwh)} entre las ${tramo(min.h)} y un máximo de ${eur(max.eurKwh)} entre las ${tramo(max.h)}.${comparacion ? ` ${comparacion}` : ""}`,
      `La diferencia entre la hora más cara y la más barata es de ${eur(max.eurKwh - min.eurKwh)}. Concentrar en las horas baratas los consumos que se pueden aplazar, como la lavadora, el lavavajillas o la carga de un coche eléctrico, reduce el coste de la factura en la tarifa regulada.`,
      "Los precios son los del término de energía del PVPC publicados por Red Eléctrica: no incluyen el término de potencia ni los impuestos. Si tienes una tarifa del mercado libre con precio fijo, estos precios no se aplican a tu factura.",
      "Esta pieza se genera automáticamente con los datos públicos de Red Eléctrica (REData, licencia CC BY 4.0), sin redacción humana. Si la fuente no publica datos completos, no se publica nada.",
    ],
    tabla: {
      caption: `Precio horario del PVPC (2.0TD) el ${dia}, en €/kWh. Fuente: Red Eléctrica.`,
      headers: ["Hora", "Precio (€/kWh)", "Nivel"],
      rows: hours.map((x) => [
        tramo(x.h),
        x.eurKwh.toFixed(4).replace(".", ","),
        x.eurKwh <= sorted[Math.floor(sorted.length / 3)].eurKwh ? "Barata" : x.eurKwh >= sorted[Math.ceil((sorted.length * 2) / 3) - 1].eurKwh ? "Cara" : "Media",
      ]),
    },
    fuentes: [
      { nombre: "Red Eléctrica — REData, precios del mercado en tiempo real (PVPC)", url: "https://www.ree.es/es/datos/mercados/precios-mercados-tiempo-real" },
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
  const destacadas = (generales?.items.length ? generales.items : boe.secciones.flatMap((s) => s.items)).slice(0, 8);
  const num = boe.numero ? ` n.º ${boe.numero}` : "";
  const nGen = generales?.items.length || 0;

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
      "El texto completo y con validez oficial de cada disposición está en boe.es; sigue los enlaces de las fuentes.",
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

// ---------- orquestación ----------
export function prune(list, now = new Date()) {
  const limit = now.getTime() - RETENTION_DAYS * 86400000;
  return list.filter((a) => new Date(a.fechaPublicacion).getTime() >= limit);
}

export async function generate(list, { now = new Date(), fetchers = { pvpc: fetchPvpc, boe: fetchBoe }, log = console.error } = {}) {
  const out = [...list];
  const has = (slug) => out.some((a) => a.slug === slug);
  const nowIso = now.toISOString();
  const today = madridYmd(now);
  let nuevas = 0;

  for (const ymd of [today, addDays(today, 1)]) {
    const slug = `precio-luz-${ymd}`;
    if (has(slug)) continue;
    try {
      const hours = await fetchers.pvpc(ymd);
      if (!hours) { log(`[luz ${ymd}] sin datos completos todavía`); continue; }
      const previous = out.find((a) => a.slug === `precio-luz-${addDays(ymd, -1)}`) || null;
      out.push(buildPvpcPiece(ymd, hours, { previous, nowIso }));
      nuevas++;
    } catch (e) {
      log(`[luz ${ymd}] ${e.message}`);
    }
  }

  // El BOE no se publica los domingos.
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  if (weekday !== 0 && !has(`boe-${today}`)) {
    try {
      const boe = await fetchers.boe(today);
      if (boe) { out.push(buildBoePiece(today, boe, { nowIso })); nuevas++; }
      else log(`[BOE ${today}] sumario vacío`);
    } catch (e) {
      log(`[BOE ${today}] ${e.message}`);
    }
  }

  const final = prune(out, now).sort((a, b) => new Date(b.fechaPublicacion) - new Date(a.fechaPublicacion));
  return { list: final, nuevas, cambios: nuevas > 0 || final.length !== list.length };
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
  if (cambios) fs.writeFileSync(file, `${JSON.stringify(list, null, 2)}\n`);
  console.log(String(nuevas));
}
