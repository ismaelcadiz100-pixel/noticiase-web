/**
 * Validador automatico estricto v7.0 (8 puertas de calidad bloqueantes)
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

const latest = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/latest.json"), "utf8"));
assert(Array.isArray(latest) && latest.length > 0 && latest.length <= 200, "public/data/latest.json invalido");

const homeRaw = fs.readFileSync(path.join(PUBLIC, "data/home.json"), "utf8");
assert(Buffer.byteLength(homeRaw, "utf8") <= 95_000, `home.json excede 95 KB (${Buffer.byteLength(homeRaw, "utf8")} B)`);
const homeObj = JSON.parse(homeRaw);
assert(Array.isArray(homeObj.items) && homeObj.items.length > 0, "home.json sin items");

const manifestObj = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/manifest.json"), "utf8"));
assert(manifestObj.updatedAt && Array.isArray(manifestObj.latestIds), "manifest.json incompleto");

for (const sample of news.slice(0, 30)) {
  assert(typeof sample.id === "string" && sample.id.length >= 8, "ID invalido");
  assert(typeof sample.titulo === "string" && sample.titulo.length >= 5, "Titulo invalido");
  assert(typeof sample.enlace === "string" && sample.enlace.startsWith("http"), "Enlace invalido");
  assert(!Number.isNaN(new Date(sample.fecha_publicacion).getTime()), "Fecha ISO invalida");
  assert(sample.lang === "es" || sample.lang === "en", `Idioma faltante o invalido en ${sample.id}`);
}

const meta = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/meta.json"), "utf8"));
assert(meta.updatedAt && typeof meta.totalArticles === "number", "meta.json incompleto");
const badTrends = (meta.trendingTopics || []).filter((t) => /^(dhabi|millones|euros|horas)$/i.test(String(t.term || "")));
assert(badTrends.length === 0, `Tendencias basura detectadas: ${badTrends.map((t) => t.term).join(", ")}`);

const secDir = path.join(PUBLIC, "data/sections");
const secFiles = fs.readdirSync(secDir).filter((f) => f.endsWith(".json"));
assert(secFiles.length === 26, `Se esperaban 26 archivos de seccion y hay ${secFiles.length}`);
for (const sf of secFiles) {
  const arr = JSON.parse(fs.readFileSync(path.join(secDir, sf), "utf8"));
  assert(Array.isArray(arr), `Seccion corrupta: ${sf}`);
}

const newsSitemap = fs.readFileSync(path.join(PUBLIC, "news-sitemap.xml"), "utf8");
const newsUrlCount = (newsSitemap.match(/<url>/g) || []).length;
assert(newsUrlCount >= 1 && newsUrlCount <= 500 && newsSitemap.trim().endsWith("</urlset>"), `news-sitemap.xml invalido (${newsUrlCount} URLs)`);
assert(!/\/(cupones|shopping|descuentos)\//i.test(newsSitemap), "news-sitemap.xml contiene enlaces comerciales/cupones");

const articlesSitemap = fs.readFileSync(path.join(PUBLIC, "sitemap-articles.xml"), "utf8");
assert(articlesSitemap.includes("<url>") && articlesSitemap.trim().endsWith("</urlset>"), "sitemap-articles.xml truncado");

const rss = fs.readFileSync(path.join(PUBLIC, "feed.xml"), "utf8");
assert(rss.includes("<item>") && rss.trim().endsWith("</rss>"), "feed.xml truncado");

for (const xmlFile of ["sitemap-index.xml", "sitemap.xml", "sitemap-pages.xml"]) {
  const xml = fs.readFileSync(path.join(PUBLIC, xmlFile), "utf8");
  assert(xml.startsWith("<?xml") && xml.includes("<loc>"), `${xmlFile} invalido`);
}

const idxHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
assert(idxHtml.includes("CAow2vnODA:openaccess") && idxHtml.includes("swg-basic.js"), "Falta Google Reader Revenue Manager en index.html");
assert(idxHtml.includes("4b06c79ed3e1f5b5"), "Falta verificacion GSC en index.html");

console.log(`[VALIDATION OK v7.0] ${news.length} articulos, home.json (${Buffer.byteLength(homeRaw, "utf8")} B), 26 secciones y 6 XML verificados.`);
