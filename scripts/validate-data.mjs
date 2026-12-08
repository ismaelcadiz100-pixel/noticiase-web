/**
 * Validador automatico estricto previo al commit de GitHub Actions.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.resolve(__dirname, "../public");

function assert(cond, msg) {
  if (!cond) {
    console.error(`[VALIDATION FAILED] ${msg}`);
    process.exit(1);
  }
}

const news = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/news.json"), "utf8"));
assert(Array.isArray(news) && news.length > 0, "public/data/news.json esta vacio");

const latest = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/latest.json"), "utf8"));
assert(Array.isArray(latest) && latest.length > 0 && latest.length <= 200, "public/data/latest.json invalido");

for (const sample of news.slice(0, 25)) {
  assert(typeof sample.id === "string" && sample.id.length >= 8, "ID de noticia invalido");
  assert(typeof sample.titulo === "string" && sample.titulo.length >= 5, "Titulo invalido");
  assert(typeof sample.enlace === "string" && sample.enlace.startsWith("http"), "Enlace invalido");
  assert(!Number.isNaN(new Date(sample.fecha_publicacion).getTime()), "Fecha ISO invalida");
}

const meta = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/meta.json"), "utf8"));
assert(meta.updatedAt && typeof meta.totalArticles === "number", "meta.json incompleto");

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

const articlesSitemap = fs.readFileSync(path.join(PUBLIC, "sitemap-articles.xml"), "utf8");
assert(articlesSitemap.includes("<url>") && articlesSitemap.trim().endsWith("</urlset>"), "sitemap-articles.xml vacio o truncado");

const rss = fs.readFileSync(path.join(PUBLIC, "feed.xml"), "utf8");
assert(rss.includes("<item>") && rss.trim().endsWith("</rss>"), "feed.xml sin items o truncado");

for (const xmlFile of ["sitemap-index.xml", "sitemap.xml", "sitemap-pages.xml"]) {
  const xml = fs.readFileSync(path.join(PUBLIC, xmlFile), "utf8");
  assert(xml.startsWith("<?xml") && xml.includes("<loc>"), `${xmlFile} invalido`);
}

console.log(`[VALIDATION OK] ${news.length} articulos, latest.json (${latest.length}), 26 secciones y 6 XML verificados.`);
