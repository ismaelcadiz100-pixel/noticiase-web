// Archivo de titulares de los últimos 90 días (Ismael, 19/12).
//
// Los RSS solo traen lo reciente, así que el historial se conserva entre compilaciones:
// cada compilación descarga el archivo que ya está publicado en noticiase.xyz
// (/data/archivo/index.json y un archivo por día), le suma lo nuevo y lo vuelve a publicar.
// Así no hace falta guardar megas de datos en GitHub cada 2 horas.
//
// Estructura publicada:
//   /data/archivo/index.json          → { version, updatedAt, windowDays, total, days: [{ day, count }] }
//   /data/archivo/AAAA-MM-DD.json     → titulares de ese día (hora de Madrid), del más nuevo al más antiguo
//   /data/archivo/ids/<xx>.json       → { id: "AAAA-MM-DD" } para abrir /noticia/:id de cualquier día
//   /data/archivo/secciones/<sección>/index.json y /<AAAA-MM-DD>.json → lo mismo, solo de esa sección
//     (para los filtros de 24 h a 90 días de cada sección sin descargar el archivo entero).
//     Se generan en cada compilación a partir de los días; no se descargan del sitio publicado.
//
// Solo titular, medio, hora, enlace, sección y vídeo (nunca resúmenes ni fotos de otros medios).

import fs from "node:fs";
import path from "node:path";

export const ARCHIVE_WINDOW_DAYS = 90;
export const ARCHIVE_MAX_ARTICLES = 150000;
// Cloudflare Pages (plan gratis) rechaza cualquier archivo de más de 25 MiB y tumba toda la publicación.
// Un día con muchos titulares se parte en trozos de 10.000 (~6 MB): AAAA-MM-DD.json, AAAA-MM-DD.p2.json, ...
// El índice anota cuántos trozos tiene cada día (`parts`, solo si son más de uno).
export const ARCHIVE_PART_SIZE = 10000;
// Presupuesto de los 90 días (Ismael, 25/12: «mantener 90 días»):
// - Los días recientes (hoy y los 2 anteriores) se guardan enteros (tope de seguridad por día).
// - Se deja un 10 % de margen bajo el tope total para que la entrada diaria pueda crecer.
// - Lo que sobra se reparte entre los días antiguos; solo se recorta lo que obliga el tope,
//   y cuanto más antiguo el día, menos se guarda.
export const ARCHIVE_FULL_DAYS_AGE = 2;
export const ARCHIVE_RECENT_DAY_MAX = 40000;
export const ARCHIVE_BUDGET_RATIO = 0.9;
export const ARCHIVE_MIN_OLD_DAY = 200;
export const ARCHIVE_VERSION = 1;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Parte una lista en trozos de `size`. Siempre devuelve al menos un trozo. */
export function splitParts(list, size = ARCHIVE_PART_SIZE) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out.length ? out : [[]];
}
export function partName(day, n) { return n <= 1 ? `${day}.json` : `${day}.p${n}.json`; }

const ARCHIVE_FIELDS = ["id", "titulo", "enlace", "fuente", "lang", "categoria", "categorias", "tags", "urgencia", "fecha_publicacion", "video"];

const madridFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
});

/** Día natural de publicación en hora de Madrid (AAAA-MM-DD) o null si la fecha no vale. */
export function madridDay(value) {
  const ts = typeof value === "number" ? value : Date.parse(value || "");
  if (!Number.isFinite(ts)) return null;
  return madridFormatter.format(new Date(ts));
}

/** Copia reducida del titular: sin resumen ni imagen de terceros (art. 32.2 LPI). */
export function compactArchiveItem(item) {
  const out = {};
  for (const key of ARCHIVE_FIELDS) {
    const v = item?.[key];
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    out[key] = v;
  }
  out.descripcion = "";
  out.imagen = "";
  return out;
}

export function idShard(id) {
  const s = String(id || "").toLowerCase().replace(/[^0-9a-z]/g, "");
  return (s.slice(0, 2) || "00").padEnd(2, "0");
}

function isValidArchiveItem(item, minTs, maxTs) {
  if (!item || typeof item !== "object") return false;
  if (typeof item.id !== "string" || item.id.length < 8) return false;
  if (typeof item.titulo !== "string" || item.titulo.trim().length < 5) return false;
  if (typeof item.enlace !== "string" || !/^https?:\/\//i.test(item.enlace)) return false;
  const ts = Date.parse(item.fecha_publicacion || "");
  return Number.isFinite(ts) && ts >= minTs && ts <= maxTs;
}

/**
 * Agrupa los titulares por día. Devuelve el índice, los días y los fragmentos id → día.
 * Los titulares deben llegar ya deduplicados; aquí solo se filtran ventana, campos y tope.
 */
export function buildArchive(items, { nowMs = Date.now(), windowDays = ARCHIVE_WINDOW_DAYS, maxArticles = ARCHIVE_MAX_ARTICLES, partSize = ARCHIVE_PART_SIZE, fullAge = ARCHIVE_FULL_DAYS_AGE, budgetRatio = ARCHIVE_BUDGET_RATIO, minOld = ARCHIVE_MIN_OLD_DAY } = {}) {
  const minTs = nowMs - windowDays * 86400000;
  const maxTs = nowMs + 10 * 60 * 1000;
  const seen = new Set();
  const sorted = (Array.isArray(items) ? items : [])
    .filter((item) => isValidArchiveItem(item, minTs, maxTs))
    .sort((a, b) => Date.parse(b.fecha_publicacion) - Date.parse(a.fecha_publicacion));
  // 1) Por día, sin duplicados (la lista ya va de más nuevo a más antiguo).
  const byDay = new Map();
  for (const item of sorted) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const day = madridDay(item.fecha_publicacion);
    if (!day) continue;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(item);
  }
  // 2) Presupuesto por antigüedad: los días recientes enteros y los antiguos recortados, para que
  //    quepan los 90 días en el tope total (Ismael, 25/12: «mantener 90 días»).
  const today = madridDay(nowMs);
  const caps = planCaps([...byDay].map(([day, list]) => ({ day, count: list.length })), today, { budget: Math.floor(maxArticles * budgetRatio), fullAge, minOld });
  const days = new Map();
  const idShards = new Map();
  let total = 0;
  for (const [day, list] of byDay) {
    const keep = selectDay(list, caps.get(day) ?? 0);
    if (!keep.length) continue;
    days.set(day, keep.map(compactArchiveItem));
    for (const item of keep) {
      const shard = idShard(item.id);
      if (!idShards.has(shard)) idShards.set(shard, {});
      idShards.get(shard)[item.id] = day;
    }
    total += keep.length;
  }
  const index = {
    version: ARCHIVE_VERSION,
    updatedAt: new Date(nowMs).toISOString(),
    windowDays,
    total,
    oldestDay: [...days.keys()].at(-1) || null,
    newestDay: [...days.keys()][0] || null,
    days: [...days.entries()].map(([day, list]) => dayEntry(day, list, partSize)),
  };
  return { index, days, idShards, partSize };
}

function ageInDays(day, today) {
  return Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86400000);
}

/**
 * Tope de titulares por día. Los recientes (edad ≤ fullAge) van enteros (hasta ARCHIVE_RECENT_DAY_MAX);
 * el resto del presupuesto se reparte entre los antiguos con peso 1/(1+edad/30), sin pasar de lo que
 * cada día tiene (si todo cabe, no se recorta nada).
 */
export function planCaps(dayCounts, today, { budget, fullAge = ARCHIVE_FULL_DAYS_AGE, recentMax = ARCHIVE_RECENT_DAY_MAX, minOld = ARCHIVE_MIN_OLD_DAY } = {}) {
  const caps = new Map();
  const older = [];
  let used = 0;
  for (const { day, count } of dayCounts) {
    const age = ageInDays(day, today);
    if (age <= fullAge) { const c = Math.min(count, recentMax); caps.set(day, c); used += c; }
    else older.push({ day, count, w: 1 / (1 + age / 30) });
  }
  // Cada día antiguo conserva al menos ARCHIVE_MIN_OLD_DAY titulares (o todos, si tiene menos): ningún día queda vacío.
  const floorOf = (d) => Math.min(d.count, minOld);
  const floors = older.reduce((t, d) => t + floorOf(d), 0);
  const remaining = Math.max(0, budget - used - floors);
  const extra = (lambda) => older.reduce((t, d) => t + Math.min(d.count - floorOf(d), Math.floor(lambda * d.w)), 0);
  let lo = 0, hi = Math.max(...older.map((d) => d.count / d.w), 1);
  if (extra(hi) <= remaining) lo = hi;
  else for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (extra(mid) <= remaining) lo = mid; else hi = mid; }
  for (const d of older) caps.set(d.day, Math.min(d.count, floorOf(d) + Math.floor(lo * d.w)));
  return caps;
}

const URGENCY_RANK = { alta: 0, media: 1 };

/**
 * Si el día cabe en el tope, se guarda entero. Si no, se reparte por sección (turnos entre categorías,
 * así ninguna sección desaparece) y dentro de cada una van primero las urgentes y luego las más nuevas.
 */
export function selectDay(list, cap) {
  if (list.length <= cap) return list;
  const groups = new Map();
  for (const item of list) {
    const k = typeof item.categoria === "string" && item.categoria ? item.categoria : "otras";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(item);
  }
  const queues = [...groups.values()].map((g) =>
    g.map((item, i) => ({ item, i })).sort((a, b) => (URGENCY_RANK[a.item.urgencia] ?? 2) - (URGENCY_RANK[b.item.urgencia] ?? 2) || a.i - b.i).map((x) => x.item));
  const picked = [];
  for (let round = 0; picked.length < cap; round++) {
    let any = false;
    for (const q of queues) {
      if (round < q.length) { picked.push(q[round]); any = true; if (picked.length >= cap) break; }
    }
    if (!any) break;
  }
  return picked.sort((a, b) => Date.parse(b.fecha_publicacion) - Date.parse(a.fecha_publicacion));
}

function dayEntry(day, list, partSize = ARCHIVE_PART_SIZE) {
  const parts = Math.ceil(list.length / partSize);
  return parts > 1 ? { day, count: list.length, parts } : { day, count: list.length };
}

const SECTION_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

/** Reparte los días del archivo por sección (categoría principal y secundarias). */
export function buildSectionArchives(archive) {
  const sections = new Map();
  for (const [day, list] of archive.days) {
    for (const item of list) {
      const slugs = new Set([item.categoria, ...(Array.isArray(item.categorias) ? item.categorias : [])]);
      for (const slug of slugs) {
        if (typeof slug !== "string" || !SECTION_SLUG_RE.test(slug)) continue;
        if (!sections.has(slug)) sections.set(slug, new Map());
        const days = sections.get(slug);
        if (!days.has(day)) days.set(day, []);
        days.get(day).push(item);
      }
    }
  }
  return sections;
}

function writeSectionArchives(archive, dir) {
  const partSize = archive.partSize || ARCHIVE_PART_SIZE;
  const root = path.join(dir, "secciones");
  fs.rmSync(root, { recursive: true, force: true });
  for (const [slug, days] of buildSectionArchives(archive)) {
    const secDir = path.join(root, slug);
    fs.mkdirSync(secDir, { recursive: true });
    let total = 0;
    for (const [day, list] of days) {
      splitParts(list, partSize).forEach((chunk, i) => fs.writeFileSync(path.join(secDir, partName(day, i + 1)), JSON.stringify(chunk)));
      total += list.length;
    }
    const index = {
      version: ARCHIVE_VERSION,
      updatedAt: archive.index.updatedAt,
      windowDays: archive.index.windowDays,
      section: slug,
      total,
      days: [...days.entries()].map(([day, list]) => dayEntry(day, list, partSize)),
    };
    fs.writeFileSync(path.join(secDir, "index.json"), JSON.stringify(index));
  }
}

/** Escribe el archivo en disco y borra los días que ya salieron de la ventana. */
export function writeArchive(archive, dir) {
  const idsDir = path.join(dir, "ids");
  fs.mkdirSync(idsDir, { recursive: true });
  const keepDays = new Set(archive.days.keys());
  for (const name of fs.readdirSync(dir)) {
    const m = /^(\d{4}-\d{2}-\d{2})(?:\.p\d+)?\.json$/.exec(name);
    if (m && !keepDays.has(m[1])) fs.rmSync(path.join(dir, name), { force: true });
  }
  for (const name of fs.readdirSync(idsDir)) {
    if (/^[0-9a-z]{2}\.json$/.test(name) && !archive.idShards.has(name.slice(0, 2))) fs.rmSync(path.join(idsDir, name), { force: true });
  }
  // Trozos viejos de un día que ahora tiene menos titulares: fuera.
  for (const name of fs.readdirSync(dir)) {
    if (/^\d{4}-\d{2}-\d{2}\.p\d+\.json$/.test(name)) fs.rmSync(path.join(dir, name), { force: true });
  }
  for (const [day, list] of archive.days) {
    splitParts(list, archive.partSize || ARCHIVE_PART_SIZE).forEach((chunk, i) => fs.writeFileSync(path.join(dir, partName(day, i + 1)), JSON.stringify(chunk)));
  }
  for (const [shard, map] of archive.idShards) fs.writeFileSync(path.join(idsDir, `${shard}.json`), JSON.stringify(map));
  writeSectionArchives(archive, dir);
  fs.writeFileSync(path.join(dir, "index.json"), JSON.stringify(archive.index));
}

async function fetchJsonWithRetry(url, { fetchImpl, attempts = 3, timeoutMs = 15000 }) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, { signal: ctrl.signal, headers: { accept: "application/json", "user-agent": "NOTICIASE-archivo/1.0" } });
      if (res.status === 404) return { notFound: true };
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { data: await res.json() };
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 500 * (i + 1)));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr || new Error("sin respuesta");
}

/**
 * Descarga el archivo publicado. Si aún no existe (primera vez), recurre a /data/news.json publicado.
 * Con strict=true, un día del índice que no se puede descargar aborta (así Vercel conserva
 * el despliegue anterior y no se pierde historial en silencio).
 */
export async function loadPublishedArchive({ baseUrl, fetchImpl = globalThis.fetch, nowMs = Date.now(), windowDays = ARCHIVE_WINDOW_DAYS, strict = false, concurrency = 8, log = console } = {}) {
  const root = String(baseUrl || "").replace(/\/+$/, "");
  const minDay = madridDay(nowMs - windowDays * 86400000);
  const result = { items: [], source: "none", daysLoaded: 0, daysFailed: 0 };
  if (!root || typeof fetchImpl !== "function") return result;

  let index;
  try {
    const r = await fetchJsonWithRetry(`${root}/data/archivo/index.json`, { fetchImpl });
    index = r.notFound ? null : r.data;
  } catch (err) {
    // Sin índice (web caída o bloqueada) se sigue compilando para que la web no se quede congelada;
    // el historial se recupera en la siguiente compilación que sí lo lea.
    log.warn?.(`[archivo] índice publicado no disponible: ${err.message}`);
    index = null;
  }

  if (index && Array.isArray(index.days)) {
    const days = [];
    for (const d of index.days) {
      if (typeof d?.day !== "string" || !DAY_RE.test(d.day) || d.day < minDay) continue;
      const parts = Math.min(Math.max(Number(d.parts) || 1, 1), 50);
      for (let n = 1; n <= parts; n++) days.push({ day: d.day, file: partName(d.day, n) });
    }
    let cursor = 0;
    const worker = async () => {
      while (cursor < days.length) {
        const { day, file } = days[cursor++];
        try {
          const r = await fetchJsonWithRetry(`${root}/data/archivo/${file}`, { fetchImpl });
          if (Array.isArray(r.data)) {
            for (const item of r.data) result.items.push(item);
            result.daysLoaded++;
          } else if (!r.notFound) {
            result.daysFailed++;
          }
        } catch (err) {
          result.daysFailed++;
          log.warn?.(`[archivo] no se pudo descargar ${day}: ${err.message}`);
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, days.length) }, worker));
    if (strict && result.daysFailed > 0) {
      throw new Error(`Fallaron ${result.daysFailed} días del archivo publicado; se aborta para no perder el historial.`);
    }
    result.source = "archivo";
    return result;
  }

  // Primera vez: aún no hay archivo publicado; se parte de los titulares que ya están en la web.
  try {
    const r = await fetchJsonWithRetry(`${root}/data/news.json`, { fetchImpl });
    if (Array.isArray(r.data)) {
      result.items = r.data;
      result.source = "news.json";
    }
  } catch (err) {
    log.warn?.(`[archivo] news.json publicado no disponible: ${err.message}`);
  }
  return result;
}
