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

export async function fetchMeta(opts) {
  return await fetchJson("/data/meta.json", opts);
}

export async function fetchArticleById(id, opts) {
  const all = await fetchAllNews(opts);
  const idx = all.findIndex((item) => item.id === id);
  if (idx === -1) {
    return { article: null, related: [], prevArticle: null, nextArticle: null };
  }
  const article = all[idx];
  const prevArticle = idx > 0 ? all[idx - 1] : null;
  const nextArticle = idx < all.length - 1 ? all[idx + 1] : null;
  const related = all
    .filter(
      (item) =>
        item.id !== id &&
        (item.categoria === article.categoria ||
          item.fuente === article.fuente ||
          (Array.isArray(item.categorias) && item.categorias.includes(article.categoria)))
    )
    .slice(0, 4);
  return { article, related, prevArticle, nextArticle };
}
