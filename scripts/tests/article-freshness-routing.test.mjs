import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

test("la ruta de noticia rechaza artículos agregados si la verificación de frescura falla", () => {
  const page = read("src/pages/Noticia.jsx");
  assert.match(page, /evaluateNewsSnapshotFreshness\(m\)/);
  assert.match(page, /if \(!freshness\.fresh\)/);
  assert.match(page, /setSnapshotUnavailable\(true\)/);
  assert.doesNotMatch(page, /bookmarksRef\.current\.find\(\(b\) => b\.id === id\)/);
});

test("la ruta de sección limpia los titulares anteriores antes de cambiar de sección o recargar", () => {
  const page = read("src/pages/SectionPage.jsx");
  const clearItems = page.indexOf("setItems([]);");
  const clearFreshness = page.indexOf("setDataFresh(false);", clearItems);
  const fetchSection = page.indexOf("fetchSectionNews(slug", clearFreshness);
  assert.ok(clearItems >= 0 && clearFreshness > clearItems && fetchSection > clearFreshness);
  assert.match(page, /loadedSlug === slug/);
  assert.match(page, /const baseItems = sectionIsLoaded \? items : \[\]/);
  assert.match(read("src/hooks/useArchiveRange.js"), /extra\.scope === scope/);
});

test("el generador del RSS principal solo distribuye artículos dentro de la ventana fresca", () => {
  const generator = read("scripts/fetch-news.mjs");
  assert.match(generator, /const rssEligibleArticles = freshness\.stale \? \[\] : recent/);
  assert.match(generator, /published >= freshnessCutoff && published <= Date\.now\(\) \+ 10 \* 60 \* 1000/);
  assert.match(generator, /for \(const item of rssEligibleArticles\)/);
});

test("robots.txt declara un único sitemap index y no enumera mapas potencialmente obsoletos", () => {
  const robots = read("public/robots.txt");
  const sitemapLines = robots.split(/\r?\n/).filter((line) => /^\s*Sitemap:/i.test(line));
  assert.deepEqual(sitemapLines, ["Sitemap: https://noticiase.xyz/sitemap-index.xml"]);
});


test("la telemetría recién generada expone contadores completos para la puerta de publicación", () => {
  const generator = read("scripts/fetch-news.mjs");
  const payload = generator.slice(generator.indexOf("const feedsHealthPayload ="), generator.indexOf("const meta = {", generator.indexOf("const feedsHealthPayload =")));
  assert.match(payload, /feedsOk: okFeeds/);
  assert.match(payload, /feedsFailed:\s*failedFeeds/);
  assert.doesNotMatch(payload, /^\s*feedsFailed\s*,/m);
  assert.match(payload, /feedsTotal: FEEDS\.length/);
});

test("la ingesta mantiene sincronizados los contadores de clústeres en clusters, meta y manifest", () => {
  const generator = read("scripts/fetch-news.mjs");
  const clustersBlock = generator.slice(generator.indexOf("const topClusters ="), generator.indexOf("const utilities ="));
  const metaBlock = generator.slice(generator.indexOf("const meta = {"), generator.indexOf("fs.writeFileSync(path.join(DATA_DIR, " + '"meta.json"' + "))"));
  const manifestBlock = generator.slice(generator.indexOf("path.join(DATA_DIR, " + '"manifest.json"' + ")"));
  assert.match(clustersBlock, /totalClusters:\s*topClusters\.length/);
  assert.match(metaBlock, /totalClusters:\s*topClusters\.length/);
  assert.match(manifestBlock, /totalClusters:\s*topClusters\.length/);
});

test("el sitemap de artículos no mezcla paneles de servicios ni rutas de utilidades", () => {
  const sitemap = read("public/sitemap-articles.xml");
  const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  assert.ok(locations.every((url) => url.startsWith("https://noticiase.xyz/actualidad/")));
  assert.doesNotMatch(sitemap, /\/carburantes|\/euribor-hoy|\/luz-hoy|\/boe-hoy|\/servicios/);
});

test("los metadatos de secciones no prometen información en tiempo real", () => {
  const sections = read("src/config/sections.js");
  assert.doesNotMatch(sections, /en tiempo real|noticias en directo/i);
});
