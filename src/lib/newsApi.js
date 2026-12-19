import { filterFreshClusters, filterFreshNewsItems } from "./newsFreshness.js";

const memoryCache = new Map();
const CACHE_TTL_MS = 2 * 60 * 1000;

async function fetchJson(url, { force = false, signal } = {}) {
  const cached = memoryCache.get(url);
  if (!force && cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }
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

export async function fetchArticleById(id, opts) {
  const [all, clusters] = await Promise.all([
    fetchAllNews(opts),
    fetchClusters(opts).catch(() => []),
  ]);
  const recentItems = filterFreshNewsItems(all);
  const article = recentItems.find((item) => item.id === id) || null;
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
