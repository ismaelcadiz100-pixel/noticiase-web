/**
 * Validador automático estricto previo al commit de GitHub Actions.
 * Impide publicar datos truncados, JSON inválido o sitemaps vacíos.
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
assert(Array.isArray(news) && news.length > 0, "public/data/news.json está vacío");

for (const sample of news.slice(0, 25)) {
  assert(typeof sample.id === "string" && sample.id.length >= 8, "ID de noticia inválido");
  assert(typeof sample.titulo === "string" && sample.titulo.length >= 5, "Título inválido");
  assert(typeof sample.enlace === "string" && sample.enlace.startsWith("http"), "Enlace inválido");
  assert(!Number.isNaN(new Date(sample.fecha_publicacion).getTime()), "Fecha ISO inválida");
}

const meta = JSON.parse(fs.readFileSync(path.join(PUBLIC, "data/meta.json"), "utf8"));
assert(meta.updatedAt && typeof meta.totalArticles === "number", "meta.json incompleto");

const secDir = path.join(PUBLIC, "data/sections");
const secFiles = fs.readdirSync(secDir).filter((f) => f.endsWith(".json"));
assert(secFiles.length === 26, `Se esperaban 26 archivos de sección y hay ${secFiles.length}`);
for (const sf of secFiles) {
  const arr = JSON.parse(fs.readFileSync(path.join(secDir, sf), "utf8"));
  assert(Array.isArray(arr), `Sección corrupta: ${sf}`);
}

const newsSitemap = fs.readFileSync(path.join(PUBLIC, "news-sitemap.xml"), "utf8");
assert(newsSitemap.includes("<url>") && newsSitemap.trim().endsWith("</urlset>"), "news-sitemap.xml vacío o truncado");

const rss = fs.readFileSync(path.join(PUBLIC, "feed.xml"), "utf8");
assert(rss.includes("<item>") && rss.trim().endsWith("</rss>"), "feed.xml sin items o truncado");

for (const xmlFile of ["sitemap.xml", "sitemap-pages.xml"]) {
  const xml = fs.readFileSync(path.join(PUBLIC, xmlFile), "utf8");
  assert(xml.startsWith("<?xml") && xml.includes("<loc>"), `${xmlFile} inválido`);
}

console.log(`[VALIDATION OK] ${news.length} artículos, 26 secciones y 4 XML verificados.`);
