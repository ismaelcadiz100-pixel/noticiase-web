/**
 * Puerta de publicación fail-closed para Noticiase.
 * Comprueba que el snapshot editorial sea reciente, que la telemetría de feeds
 * corresponda con el inventario configurado y que exista actualidad verificable.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FEEDS } from "./lib/feeds.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, "..");
const MAX_SNAPSHOT_AGE_MS = 6 * 60 * 60 * 1000;
const MAX_TIMESTAMP_CLOCK_SKEW_MS = 5 * 60 * 1000;
const MAX_ARTICLE_CLOCK_SKEW_MS = 10 * 60 * 1000;
const FRESHNESS_WINDOW_MS = 48 * 60 * 60 * 1000;
const MIN_FRESH_ARTICLES = 5;
const MIN_FEED_SUCCESS_RATIO = 0.60;

function readJson(filePath, errors) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    errors.push(`No se puede leer ${path.relative(DEFAULT_ROOT, filePath) || filePath}: ${error.message}`);
    return null;
  }
}

function parseTime(value) {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function evaluateRelease({ root = DEFAULT_ROOT, now = Date.now() } = {}) {
  const errors = [];
  const dataDir = path.join(root, "public", "data");
  const news = readJson(path.join(dataDir, "news.json"), errors);
  const meta = readJson(path.join(dataDir, "meta.json"), errors);
  const health = readJson(path.join(dataDir, "feeds-health.json"), errors);

  if (!Array.isArray(news) || news.length === 0) {
    errors.push("news.json debe contener artículos.");
  }
  if (!meta || typeof meta !== "object") errors.push("meta.json no es un objeto válido.");
  if (!health || typeof health !== "object") errors.push("feeds-health.json no es un objeto válido.");
  if (errors.length) return { ok: false, errors, checks: {} };

  const checks = {};
  const expectedNames = FEEDS.map((feed) => feed.fuente);
  const expectedSet = new Set(expectedNames);
  const healthEntries = Array.isArray(health.feeds) ? health.feeds : [];
  const healthNames = healthEntries.map((feed) => feed?.fuente);
  const uniqueHealthNames = new Set(healthNames);

  checks.configuredFeeds = FEEDS.length;
  checks.configuredUniqueFeeds = expectedSet.size;
  if (expectedSet.size !== FEEDS.length) {
    errors.push(`El inventario de feeds configurados contiene duplicados (${FEEDS.length} registros, ${expectedSet.size} nombres únicos).`);
  }
  checks.healthEntries = healthEntries.length;
  checks.healthUnique = uniqueHealthNames.size;
  checks.feedInventoryMatches =
    healthEntries.length === FEEDS.length &&
    uniqueHealthNames.size === expectedSet.size &&
    expectedNames.every((name) => uniqueHealthNames.has(name));
  if (!checks.feedInventoryMatches) {
    const missing = expectedNames.filter((name) => !uniqueHealthNames.has(name));
    const unexpected = [...uniqueHealthNames].filter((name) => !expectedSet.has(name));
    errors.push(`Inventario de feeds discordante (configurados=${FEEDS.length}, health=${healthEntries.length}, únicos=${uniqueHealthNames.size}). Ausentes: ${missing.join(", ") || "ninguno"}. No configurados: ${unexpected.join(", ") || "ninguno"}.`);
  }

  const validHealthRecords = healthEntries.every((feed) =>
    feed && typeof feed.fuente === "string" && typeof feed.ok === "boolean" &&
    Number.isFinite(feed.items) && feed.items >= 0 &&
    Number.isFinite(feed.latencyMs) && feed.latencyMs >= 0
  );
  checks.healthRecordsValid = validHealthRecords;
  if (!validHealthRecords) errors.push("Hay registros de feeds sin estado, recuento o latencia válidos.");

  const actualOk = healthEntries.filter((feed) => feed?.ok === true).length;
  const actualFailed = healthEntries.filter((feed) => feed?.ok === false).length;
  const successRatio = healthEntries.length ? actualOk / healthEntries.length : 0;
  checks.feedsOk = actualOk;
  checks.feedsFailed = actualFailed;
  checks.feedSuccessRatio = Number(successRatio.toFixed(4));
  checks.minimumFeedSuccessRatio = MIN_FEED_SUCCESS_RATIO;
  if (actualOk + actualFailed !== healthEntries.length) {
    errors.push("El número de feeds correctos y fallidos no coincide con los registros de health.");
  }
  if (successRatio < MIN_FEED_SUCCESS_RATIO) {
    errors.push(`Disponibilidad insuficiente de fuentes: ${(successRatio * 100).toFixed(1)}%; mínimo ${(MIN_FEED_SUCCESS_RATIO * 100).toFixed(0)}%.`);
  }

  const feedTotalMatches = health.feedsTotal === FEEDS.length && meta.feedsTotal === FEEDS.length;
  const feedOkMatches = health.feedsOk === actualOk && meta.feedsOk === actualOk;
  const feedFailedMatches = Number.isFinite(health.feedsFailed) && health.feedsFailed === actualFailed
    && Number.isFinite(meta.feedsFailed) && meta.feedsFailed === actualFailed;
  const expectedFailureRatio = healthEntries.length ? Number((actualFailed / healthEntries.length).toFixed(4)) : 1;
  const failureRatioMatches = Number.isFinite(health.failureRatio) && Math.abs(health.failureRatio - expectedFailureRatio) <= 0.0001;
  checks.feedCountersMatch = feedTotalMatches && feedOkMatches && feedFailedMatches && failureRatioMatches;
  if (!checks.feedCountersMatch) errors.push("Los contadores de feeds de meta.json y feeds-health.json no coinciden con los registros reales.");

  const snapshotTimes = {
    metaUpdatedAt: parseTime(meta.updatedAt),
    healthCheckedAt: parseTime(health.checkedAt),
    freshnessCheckedAt: parseTime(meta.freshness?.lastCheckedAt),
  };
  const timestampsValid = Object.values(snapshotTimes).every((time) => time !== null);
  checks.timestampsValid = timestampsValid;
  if (!timestampsValid) {
    errors.push("Falta una marca temporal válida de actualización, health o comprobación de frescura.");
  } else {
    for (const [name, time] of Object.entries(snapshotTimes)) {
      const age = now - time;
      if (age < -MAX_TIMESTAMP_CLOCK_SKEW_MS) errors.push(`${name} está en el futuro fuera de tolerancia.`);
      else if (age > MAX_SNAPSHOT_AGE_MS) errors.push(`${name} tiene más de 6 horas; el snapshot no está actualizado.`);
    }
    const latestStamp = Math.max(...Object.values(snapshotTimes));
    const earliestStamp = Math.min(...Object.values(snapshotTimes));
    if (latestStamp - earliestStamp > 10 * 60 * 1000) {
      errors.push("Las marcas temporales de meta, feeds y frescura difieren más de 10 minutos.");
    }
  }

  // La ventana de frescura debe calcularse sobre el instante en que se capturó
  // el snapshot, no sobre el instante posterior en que termina la validación.
  // De otro modo, un artículo situado en el borde de 48 h puede caducar durante
  // los propios pasos de CI y producir un falso NO-GO (recuento 1240 -> 1239).
  const freshnessReferenceAt = snapshotTimes.freshnessCheckedAt ?? snapshotTimes.metaUpdatedAt;
  checks.freshnessReferenceAt = freshnessReferenceAt === null
    ? null
    : new Date(freshnessReferenceAt).toISOString();
  const freshArticles = Array.isArray(news) ? news.filter((article) => {
    const publishedAt = parseTime(article?.fecha_publicacion);
    return publishedAt !== null &&
      publishedAt <= freshnessReferenceAt + MAX_ARTICLE_CLOCK_SKEW_MS &&
      publishedAt >= freshnessReferenceAt - FRESHNESS_WINDOW_MS;
  }) : [];
  checks.articles = Array.isArray(news) ? news.length : 0;
  checks.freshArticles48h = freshArticles.length;
  checks.minimumFreshArticles48h = MIN_FRESH_ARTICLES;
  if (freshArticles.length < MIN_FRESH_ARTICLES) {
    errors.push(`Actualidad insuficiente: ${freshArticles.length} artículos en 48 horas; mínimo ${MIN_FRESH_ARTICLES}.`);
  }
  const latestFreshArticleTime = freshArticles.reduce((latest, article) => {
    const stamp = parseTime(article?.fecha_publicacion);
    return stamp !== null && (latest === null || stamp > latest) ? stamp : latest;
  }, null);
  const claimedLatestFreshArticleTime = parseTime(meta.freshness?.latestFreshArticleAt);
  checks.freshnessMetadataMatches = meta.freshness?.windowHours === 48 &&
    meta.freshness?.stale === false &&
    Number.isInteger(meta.freshness?.freshArticlesCount) &&
    meta.freshness.freshArticlesCount === freshArticles.length &&
    latestFreshArticleTime !== null &&
    claimedLatestFreshArticleTime === latestFreshArticleTime;
  checks.snapshotClaimsFresh = checks.freshnessMetadataMatches;
  if (freshArticles.length === 0) errors.push("No existe ningún artículo verificablemente publicado dentro de las últimas 48 horas.");
  if (!checks.freshnessMetadataMatches) errors.push("Los metadatos de frescura (ventana, recuento o última publicación) no coinciden con las fechas reales de news.json o declaran datos desactualizados.");

  return { ok: errors.length === 0, errors, checks };
}

function run() {
  const result = evaluateRelease();
  console.log("Noticiase — puerta de publicación R2");
  console.log(JSON.stringify(result.checks, null, 2));
  if (!result.ok) {
    console.error("\n[RELEASE BLOCKED]");
    for (const error of result.errors) console.error(`- ${error}`);
    process.exitCode = 1;
    return;
  }
  console.log("\n[RELEASE GATE PASSED] Snapshot editorial y fuentes aptos para continuar a build/deploy.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) run();
