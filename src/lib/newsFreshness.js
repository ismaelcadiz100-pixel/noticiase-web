// Margen de frescura del «snapshot»: 12 h (antes 6 h). La actualización automática corre en GitHub sin garantía
// de hora exacta (a veces 6-7 h entre pasadas) y la portada no debe marcarse caducada por eso.
const SNAPSHOT_MAX_AGE_MS = 12 * 60 * 60 * 1000;
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;
// Ventana pública de titulares (Ismael, 19/12): desde 3 meses atrás (90 días) hasta lo más reciente.
// La comprobación de «web viva» (latestArticleRecent) sigue exigiendo un titular de menos de 48 h.
export const NEWS_WINDOW_MS = 90 * 24 * 60 * 60 * 1000;
const FUTURE_SKEW_MS = 5 * 60 * 1000;
const ARTICLE_FUTURE_SKEW_MS = 10 * 60 * 1000;
export const MIN_FRESH_ARTICLES = 5;

function parseTimestamp(value) {
  const parsed = Date.parse(value || "");
  return Number.isFinite(parsed) ? parsed : null;
}


/**
 * Returns only articles that the public recent-news route is allowed to serve.
 * Invalid dates, expired items and timestamps too far in the future fail closed.
 */
export function filterFreshNewsItems(items, nowMs = Date.now()) {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => {
    const publishedAt = parseTimestamp(item?.fecha_publicacion);
    return Number.isFinite(publishedAt)
      && nowMs - publishedAt <= NEWS_WINDOW_MS
      && nowMs - publishedAt >= -ARTICLE_FUTURE_SKEW_MS;
  });
}

/**
 * A multi-source card is publishable only when its lead and at least two
 * represented source articles are inside the same active 90-day window.
 */
export function filterFreshClusters(clusters, freshArticleIds) {
  if (!Array.isArray(clusters) || !(freshArticleIds instanceof Set)) return [];
  return clusters.flatMap((cluster) => {
    if (!cluster?.leadId || !freshArticleIds.has(cluster.leadId)) return [];
    const seen = new Set();
    const sources = (Array.isArray(cluster.sources) ? cluster.sources : []).filter((source) => {
      if (!source?.id || !freshArticleIds.has(source.id) || seen.has(source.id)) return false;
      seen.add(source.id);
      return true;
    });
    if (sources.length < 2) return [];
    return [{ ...cluster, sources, sourceCount: sources.length }];
  });
}

/**
 * A cached editorial snapshot is public as current only when all freshness
 * claims are recent, internally coherent and backed by at least five recent
 * articles. Missing or malformed telemetry always fails closed.
 */
export function evaluateNewsSnapshotFreshness(snapshot, nowMs = Date.now()) {
  const updatedAtMs = parseTimestamp(snapshot?.updatedAt);
  const checkedAtMs = parseTimestamp(snapshot?.freshness?.lastCheckedAt);
  const latestArticleMs = parseTimestamp(snapshot?.freshness?.latestFreshArticleAt);
  const count = Number(snapshot?.freshness?.freshArticlesCount);

  const timestampIsRecent = (stamp, maxAge) => Number.isFinite(stamp)
    && nowMs - stamp >= -FUTURE_SKEW_MS
    && nowMs - stamp <= maxAge;

  const snapshotRecent = timestampIsRecent(updatedAtMs, SNAPSHOT_MAX_AGE_MS);
  const checkRecent = timestampIsRecent(checkedAtMs, SNAPSHOT_MAX_AGE_MS);
  const latestArticleRecent = Number.isFinite(latestArticleMs)
    && nowMs - latestArticleMs >= -ARTICLE_FUTURE_SKEW_MS
    && nowMs - latestArticleMs <= FORTY_EIGHT_HOURS_MS;
  const countValid = Number.isInteger(count) && count >= MIN_FRESH_ARTICLES;
  const declaredFresh = snapshot?.freshness?.stale === false;

  const reasons = [];
  if (!snapshotRecent) reasons.push("snapshot_missing_or_old");
  if (!checkRecent) reasons.push("freshness_check_missing_or_old");
  if (!latestArticleRecent) reasons.push("latest_article_missing_or_old");
  if (!countValid) reasons.push("not_enough_recent_articles");
  if (!declaredFresh) reasons.push("snapshot_declares_stale");

  return {
    fresh: reasons.length === 0,
    reasons,
    snapshotAgeMs: Number.isFinite(updatedAtMs) ? nowMs - updatedAtMs : null,
    checkAgeMs: Number.isFinite(checkedAtMs) ? nowMs - checkedAtMs : null,
    latestArticleAgeMs: Number.isFinite(latestArticleMs) ? nowMs - latestArticleMs : null,
    freshArticlesCount: Number.isInteger(count) ? count : 0,
  };
}
