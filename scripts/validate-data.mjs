/**
 * Validador automatico estricto v22.1.2 (10 puertas de calidad bloqueantes)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");

function assert(cond, msg) {
  if (!cond) {
    console.error(`[VALIDATION FAILED] ${msg}`);
    process.exit(1);
  }
}

const news = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/news.json"), "utf8"));
assert(Array.isArray(news) && news.length > 0, "public/data/news.json vacio");

const homeRaw = fs.readFileSync(path.join(PUBLIC, "data/home.json"), "utf8");
assert(Buffer.byteLength(homeRaw, "utf8") <= 95_000, `home.json excede 95 KB (${Buffer.byteLength(homeRaw, "utf8")} B)`);
const homeObj = JSON.parse(homeRaw);
assert(Array.isArray(homeObj.items) && homeObj.items.length > 0, "home.json sin items");

const clustersObj = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/clusters.json"), "utf8"));
assert(Array.isArray(clustersObj.clusters), "clusters.json invalido");
assert(clustersObj.totalClusters === clustersObj.clusters.length, "clusters.json.totalClusters no coincide con la lista real");

const expressObj = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/express-briefing.json"), "utf8"));
assert(Array.isArray(expressObj.stories) && typeof expressObj.whatsappText === "string", "express-briefing.json invalido");

const spainUtil = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/spain/utilities.json"), "utf8"));
assert(spainUtil.pvpc && spainUtil.carburantes && spainUtil.euriborFx && !spainUtil.ibex35, "spain/utilities.json invalido o contiene IBEX restringido");

const feedsHealth = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/feeds-health.json"), "utf8"));
assert(typeof feedsHealth.feedsOk === "number" && Array.isArray(feedsHealth.feeds), "feeds-health.json invalido");

const seenArticleIds = new Set();
const seenArticleLinks = new Set();
const futureLimit = Date.now() + 10 * 60 * 1000;
for (const [index, article] of news.entries()) {
  assert(article && typeof article === "object" && !Array.isArray(article), `Artículo ${index + 1} no es un objeto`);
  assert(typeof article.id === "string" && article.id.trim().length >= 8, `ID inválido en artículo ${index + 1}`);
  assert(!seenArticleIds.has(article.id), `ID duplicado: ${article.id}`);
  seenArticleIds.add(article.id);
  assert(typeof article.titulo === "string" && article.titulo.trim().length >= 5, `Título inválido en ${article.id}`);
  assert(typeof article.enlace === "string", `Enlace ausente en ${article.id}`);
  let articleUrl;
  try { articleUrl = new URL(article.enlace); } catch { assert(false, `URL inválida en ${article.id}`); }
  assert(["http:", "https:"].includes(articleUrl.protocol), `Protocolo no permitido en ${article.id}`);
  assert(!seenArticleLinks.has(article.enlace), `URL duplicada: ${article.enlace}`);
  seenArticleLinks.add(article.enlace);
  const publishedAt = new Date(article.fecha_publicacion).getTime();
  assert(Number.isFinite(publishedAt), `Fecha ISO inválida en ${article.id}`);
  assert(publishedAt <= futureLimit, `Fecha futura fuera de tolerancia en ${article.id}`);
  assert(article.lang === "es" || article.lang === "en", `Idioma inválido en ${article.id}`);
}

const meta = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/meta.json"), "utf8"));
assert(meta.totalClusters === clustersObj.clusters.length, "meta.json.totalClusters no coincide con clusters.json");
const manifest = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/manifest.json"), "utf8"));
assert(manifest.totalArticles === news.length, "manifest.json.totalArticles no coincide con news.json");
assert(manifest.totalClusters === clustersObj.clusters.length, "manifest.json.totalClusters no coincide con clusters.json");
const badTrends = (meta.trendingTopics || []).filter((t) => /^(dhabi|millones|euros|horas)$/i.test(String(t.term || "")));
assert(badTrends.length === 0, "Tendencias basura detectadas");

const secDir = path.join(PUBLIC, "data/sections");
const secFiles = fs.readdirSync(secDir).filter((f) => f.endsWith(".json"));
assert(secFiles.length === 26, `Se esperaban 26 secciones y hay ${secFiles.length}`);

const newsSitemap = fs.readFileSync(path.join(PUBLIC, "news-sitemap.xml"), "utf8");
assert(newsSitemap.startsWith("<?xml") && newsSitemap.trim().endsWith("</urlset>"), "news-sitemap.xml mal formado");
assert(!newsSitemap.includes("/noticia/"), "Contradiccion SEO: news-sitemap.xml no debe incluir fichas RSS /noticia/");
const newsEntries = [...newsSitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
for (const entry of newsEntries) {
  const dateText = entry.match(/<news:publication_date>([^<]+)<\/news:publication_date>/)?.[1];
  const published = new Date(dateText || "").getTime();
  assert(Number.isFinite(published), "Entrada News sin fecha de publicación válida");
  assert(published <= Date.now() + 10 * 60 * 1000 && published >= Date.now() - 48 * 60 * 60 * 1000, "News sitemap contiene artículo fuera de la ventana de 48 horas");
  assert(entry.includes("https://noticiase.xyz/"), "News sitemap no usa el dominio canónico HTTPS");
}

const articlesSitemap = fs.readFileSync(path.join(PUBLIC, "sitemap-articles.xml"), "utf8");
assert(articlesSitemap.includes("<url>") && articlesSitemap.trim().endsWith("</urlset>"), "sitemap-articles.xml truncado");
assert(!articlesSitemap.includes("/noticia/"), "Contradiccion SEO: sitemap-articles.xml no debe incluir fichas RSS /noticia/");

for (const rssFile of ["feed.xml", "feed-express.xml"]) {
  const rss = fs.readFileSync(path.join(PUBLIC, rssFile), "utf8");
  assert(rss.startsWith("<?xml") && rss.includes("<channel>") && rss.trim().endsWith("</rss>"), `${rssFile} mal formado`);
  if (meta.freshness?.stale === true) assert(!rss.includes("<item>"), `${rssFile} no debe distribuir titulares de un snapshot caducado`);
}
for (const xmlFile of ["sitemap-index.xml", "sitemap.xml", "sitemap-pages.xml"]) {
  const xml = fs.readFileSync(path.join(PUBLIC, xmlFile), "utf8");
  assert(xml.startsWith("<?xml") && xml.includes("<loc>"), `${xmlFile} invalido`);
}

const ogDir = path.join(PUBLIC, "og");
const ogPngs = fs.existsSync(ogDir) ? fs.readdirSync(ogDir).filter((f) => f.endsWith(".png")) : [];
assert(ogPngs.length >= 3, "Faltan tarjetas PNG en public/og/");
for (const png of ogPngs) {
  const sz = fs.statSync(path.join(ogDir, png)).size;
  assert(sz >= 10_000 && sz <= 500_000, `Tarjeta OG fuera de rango (${png}: ${sz} B)`);
}

const robots = fs.readFileSync(path.join(PUBLIC, "robots.txt"), "utf8");
assert(robots.includes("OAI-SearchBot") && robots.includes("PerplexityBot"), "robots.txt sin reglas GEO");
assert(robots.includes("Sitemap: https://noticiase.xyz/sitemap-index.xml"), "robots.txt no apunta al dominio canónico HTTPS");
assert(fs.existsSync(path.join(PUBLIC, "llms.txt")), "Falta public/llms.txt");
const headers = fs.readFileSync(path.join(PUBLIC, "_headers"), "utf8");
assert(headers.includes("Strict-Transport-Security: max-age=63072000; includeSubDomains"), "Falta HSTS de dos años con subdominios");
assert(headers.includes("Cross-Origin-Opener-Policy"), "Falta COOP");
assert(!headers.includes("unsafe-eval"), "CSP no debe permitir unsafe-eval");

const idxHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
assert(!idxHtml.includes("CAow2vnODA:openaccess") && !idxHtml.includes("swg-basic.js"), "Google Reader Revenue Manager no configurado no debe cargarse en index.html");
assert(idxHtml.includes("4b06c79ed3e1f5b5"), "Falta verificacion GSC en index.html");

console.log(`[VALIDATION OK v22.1.2] ${news.length} articulos, ${clustersObj.clusters.length} clusters, home.json (${Buffer.byteLength(homeRaw, "utf8")} B), ${ogPngs.length} tarjetas OG y 7 XML verificados; ${news.length} artículos inspeccionados individualmente.`);
