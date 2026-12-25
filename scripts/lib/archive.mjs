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
// Cada titular pesa ~620 bytes: 20.000 por día son ~12 MB, con margen aunque los titulares se alarguen.
// Si un día trae más, se conservan los más nuevos (la lista ya va ordenada de más nuevo a más antiguo).
export const ARCHIVE_MAX_PER_DAY = 20000;
export const ARCHIVE_VERSION = 1;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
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
export function buildArchive(items, { nowMs = Date.now(), windowDays = ARCHIVE_WINDOW_DAYS, maxArticles = ARCHIVE_MAX_ARTICLES, maxPerDay = ARCHIVE_MAX_PER_DAY } = {}) {
  const minTs = nowMs - windowDays * 86400000;
  const maxTs = nowMs + 10 * 60 * 1000;
  const seen = new Set();
  const sorted = (Array.isArray(items) ? items : [])
    .filter((item) => isValidArchiveItem(item, minTs, maxTs))
    .sort((a, b) => Date.parse(b.fecha_publicacion) - Date.parse(a.fecha_publicacion));
  const days = new Map();
  const idShards = new Map();
  let total = 0;
  for (const item of sorted) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    if (total >= maxArticles) break;
    const day = madridDay(item.fecha_publicacion);
    if (!day) continue;
    if (!days.has(day)) days.set(day, []);
    if (days.get(day).length >= maxPerDay) continue;
    days.get(day).push(compactArchiveItem(item));
    const shard = idShard(item.id);
    if (!idShards.has(shard)) idShards.set(shard, {});
    idShards.get(shard)[item.id] = day;
    total++;
  }
  const index = {
    version: ARCHIVE_VERSION,
    updatedAt: new Date(nowMs).toISOString(),
    windowDays,
    total,
    oldestDay: [...days.keys()].at(-1) || null,
    newestDay: [...days.keys()][0] || null,
    days: [...days.entries()].map(([day, list]) => ({ day, count: list.length })),
  };
  return { index, days, idShards };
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
  const root = path.join(dir, "secciones");
  fs.rmSync(root, { recursive: true, force: true });
  for (const [slug, days] of buildSectionArchives(archive)) {
    const secDir = path.join(root, slug);
    fs.mkdirSync(secDir, { recursive: true });
    let total = 0;
    for (const [day, list] of days) {
      fs.writeFileSync(path.join(secDir, `${day}.json`), JSON.stringify(list));
      total += list.length;
    }
    const index = {
      version: ARCHIVE_VERSION,
      updatedAt: archive.index.updatedAt,
      windowDays: archive.index.windowDays,
      section: slug,
      total,
      days: [...days.entries()].map(([day, list]) => ({ day, count: list.length })),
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
    const m = /^(\d{4}-\d{2}-\d{2})\.json$/.exec(name);
    if (m && !keepDays.has(m[1])) fs.rmSync(path.join(dir, name), { force: true });
  }
  for (const name of fs.readdirSync(idsDir)) {
    if (/^[0-9a-z]{2}\.json$/.test(name) && !archive.idShards.has(name.slice(0, 2))) fs.rmSync(path.join(idsDir, name), { force: true });
  }
  for (const [day, list] of archive.days) fs.writeFileSync(path.join(dir, `${day}.json`), JSON.stringify(list));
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
    const days = index.days.map((d) => d?.day).filter((d) => typeof d === "string" && DAY_RE.test(d) && d >= minDay);
    let cursor = 0;
    const worker = async () => {
      while (cursor < days.length) {
        const day = days[cursor++];
        try {
          const r = await fetchJsonWithRetry(`${root}/data/archivo/${day}.json`, { fetchImpl });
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
