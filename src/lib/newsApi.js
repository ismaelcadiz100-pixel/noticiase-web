import { filterFreshClusters, filterFreshNewsItems } from "./newsFreshness.js";

const memoryCache = new Map();
const CACHE_TTL_MS = 2 * 60 * 1000;

// Peticiones en vuelo: dos componentes que piden el mismo JSON a la vez comparten una sola descarga.
const inFlight = new Map();

async function fetchJson(url, opts = {}) {
  const { force = false } = opts;
  const cached = memoryCache.get(url);
  if (!force && cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }
  if (force) return fetchJsonNetwork(url, opts);
  let p = inFlight.get(url);
  if (!p) {
    // La descarga compartida no se cancela: si un lector cancela, el resultado queda en caché.
    p = fetchJsonNetwork(url, {});
    inFlight.set(url, p);
    p.finally(() => inFlight.delete(url)).catch(() => {});
  }
  return withAbort(p, opts.signal);
}

function withAbort(promise, signal) {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(new DOMException("Aborted", "AbortError"));
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (v) => { signal.removeEventListener("abort", onAbort); resolve(v); },
      (e) => { signal.removeEventListener("abort", onAbort); reject(e); }
    );
  });
}

async function fetchJsonNetwork(url, { force = false, signal } = {}) {
  const sep = url.includes("?") ? "&" : "?";
  const reqUrl = force ? `${url}${sep}t=${Date.now()}` : url;
  const res = await fetch(reqUrl, { signal, cache: force ? "no-store" : "default" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  memoryCache.set(url, { ts: Date.now(), data });
  return data;
}

export async function fetchHomeData(opts) {
  try {
    const data = await fetchJson("/data/home.json", opts);
    if (data && Array.isArray(data.items) && data.items.length > 0) return data;
  } catch {}
  const items = await fetchLatestNews(opts);
  return { items, updatedAt: null, totalArticles: items.length };
}

export async function fetchManifest(opts) {
  try {
    return await fetchJson("/data/manifest.json", opts);
  } catch {
    return fetchMeta(opts);
  }
}

export async function fetchClusters(opts) {
  try {
    const data = await fetchJson("/data/clusters.json", opts);
    return Array.isArray(data?.clusters) ? data.clusters : [];
  } catch {
    return [];
  }
}

export async function fetchSpainUtilities(opts) {
  return await fetchJson("/data/spain/utilities.json", opts);
}

export async function fetchExpressBriefing(opts) {
  return await fetchJson("/data/express-briefing.json", opts);
}

export async function fetchFeedsHealth(opts) {
  return await fetchJson("/data/feeds-health.json", opts);
}

export async function fetchLatestNews(opts) {
  try {
    const data = await fetchJson("/data/latest.json", opts);
    if (Array.isArray(data) && data.length > 0) return data;
  } catch {}
  return fetchAllNews(opts);
}

export async function fetchAllNews(opts) {
  const data = await fetchJson("/data/news.json", opts);
  return Array.isArray(data) ? data : [];
}

export async function fetchSectionNews(slug, opts) {
  const data = await fetchJson(`/data/sections/${encodeURIComponent(slug)}.json`, opts);
  return Array.isArray(data) ? data : [];
}

export async function fetchInsightsModel(opts) {
  try {
    const data = await fetchJson("/data/insights-model.json", opts);
    return data && data.heads ? data : null;
  } catch {
    return null;
  }
}

export async function fetchMeta(opts) {
  return await fetchJson("/data/meta.json", opts);
}

// Archivo de 90 días: un JSON por día (hora de Madrid) y un índice id → día por fragmentos.
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isArchiveDay(day) {
  return typeof day === "string" && DAY_RE.test(day);
}

export async function fetchArchiveIndex(opts) {
  try {
    const data = await fetchJson("/data/archivo/index.json", opts);
    return data && Array.isArray(data.days) ? data : null;
  } catch {
    return null;
  }
}

// Un día con más de 10.000 titulares va en trozos: AAAA-MM-DD.json, AAAA-MM-DD.p2.json… (`parts` en el índice).
async function fetchDayParts(base, day, index, opts) {
  const parts = Math.min(Math.max(Number(index?.days?.find((d) => d?.day === day)?.parts) || 1, 1), 50);
  const files = Array.from({ length: parts }, (_, i) => `${base}/${i === 0 ? day : `${day}.p${i + 1}`}.json`);
  const chunks = await Promise.all(files.map((f) => fetchJson(f, opts).catch(() => [])));
  return chunks.flatMap((c) => (Array.isArray(c) ? c : []));
}

export async function fetchArchiveDay(day, opts) {
  if (!isArchiveDay(day)) return [];
  try {
    const index = await fetchArchiveIndex(opts);
    return await fetchDayParts("/data/archivo", day, index, opts);
  } catch {
    return [];
  }
}

// Archivo por sección (para los filtros de 24 h a 90 días). Si aún no existe, se usa el general.
const SECTION_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

export async function fetchSectionArchiveIndex(slug, opts) {
  if (!SECTION_SLUG_RE.test(String(slug || ""))) return null;
  try {
    const data = await fetchJson(`/data/archivo/secciones/${slug}/index.json`, opts);
    return data && Array.isArray(data.days) ? data : null;
  } catch {
    return null;
  }
}

export async function fetchSectionArchiveDay(slug, day, opts) {
  if (!SECTION_SLUG_RE.test(String(slug || "")) || !isArchiveDay(day)) return [];
  try {
    const index = await fetchSectionArchiveIndex(slug, opts);
    return await fetchDayParts(`/data/archivo/secciones/${slug}`, day, index, opts);
  } catch {
    return [];
  }
}

function archiveShard(id) {
  const s = String(id || "").toLowerCase().replace(/[^0-9a-z]/g, "");
  return (s.slice(0, 2) || "00").padEnd(2, "0");
}

export async function fetchArchiveDayForId(id, opts) {
  try {
    const map = await fetchJson(`/data/archivo/ids/${archiveShard(id)}.json`, opts);
    const day = map && typeof map === "object" ? map[id] : null;
    return isArchiveDay(day) ? day : null;
  } catch {
    return null;
  }
}

function cachedJson(url) {
  const cached = memoryCache.get(url);
  return cached && Date.now() - cached.ts < CACHE_TTL_MS ? cached.data : null;
}

// Busca la noticia en el archivo de su día (índice id → día de ~1 KB y un JSON por día),
// mucho más ligero que news.json (~1 MB comprimido) para quien entra directo a una noticia.
async function findInArchiveDay(id, opts) {
  const day = await fetchArchiveDayForId(id, opts);
  if (!day) return null;
  const dayItems = filterFreshNewsItems(await fetchArchiveDay(day, opts));
  const found = dayItems.find((item) => item.id === id) || null;
  return found ? { article: found, items: dayItems } : null;
}

export async function fetchArticleById(id, opts) {
  const clustersPromise = fetchClusters(opts).catch(() => []);
  let recentItems = [];
  let article = null;
  const cachedAll = cachedJson("/data/news.json");
  if (!cachedAll && !opts?.force) {
    const hit = await findInArchiveDay(id, opts).catch(() => null);
    if (hit) {
      recentItems = hit.items;
      article = hit.article;
    }
  }
  if (!article) {
    recentItems = filterFreshNewsItems(cachedAll || (await fetchAllNews(opts)));
    article = recentItems.find((item) => item.id === id) || null;
  }
  const clusters = await clustersPromise;
  if (!article) {
    // Titulares de hasta 3 meses atrás: se buscan en el archivo del día correspondiente.
    const hit = await findInArchiveDay(id, opts).catch(() => null);
    if (hit) {
      recentItems = hit.items;
      article = hit.article;
    }
  }
  if (!article) {
    return { article: null, related: [], prevArticle: null, nextArticle: null, cluster: null, clusterMembers: [] };
  }

  const rawCluster = article.clusterId
    ? clusters.find((c) => c.clusterId === article.clusterId) || null
    : null;
  const recentIds = new Set(recentItems.map((item) => item.id));
  const cluster = rawCluster
    ? filterFreshClusters([rawCluster], recentIds)[0] || null
    : null;

  const artLang = article.lang || "es";
  const sameScope = recentItems.filter(
    (item) => item.categoria === article.categoria && (item.lang || "es") === artLang
  );
  const scopeIdx = sameScope.findIndex((item) => item.id === id);
  const prevArticle = scopeIdx > 0 ? sameScope[scopeIdx - 1] : null;
  const nextArticle = scopeIdx >= 0 && scopeIdx < sameScope.length - 1 ? sameScope[scopeIdx + 1] : null;

  const titleWords = new Set(
    String(article.titulo || "")
      .toLowerCase()
      .split(/[^a-záéíóúñ0-9]+/i)
      .filter((w) => w.length >= 4)
  );
  const related = sameScope
    .filter((item) => item.id !== id)
    .map((item) => {
      const words = String(item.titulo || "").toLowerCase().split(/[^a-záéíóúñ0-9]+/i);
      let overlap = 0;
      for (const w of words) if (titleWords.has(w)) overlap++;
      return { item, overlap };
    })
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 4)
    .map((x) => x.item);

  const clusterMembers = article.clusterId
    ? recentItems.filter((item) => item.clusterId === article.clusterId)
    : [article];

  return { article, related, prevArticle, nextArticle, cluster, clusterMembers };
}
