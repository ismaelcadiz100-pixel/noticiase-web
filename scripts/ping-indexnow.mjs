import { execFileSync } from "node:child_process";
import { ALL_ARTICLES as ACTUALIDAD_ARTICLES } from "./lib/all-articles.mjs";

const SITE_URL = (process.env.SITE_URL || "https://noticiase.xyz").replace(/\/+$/, "");
const HOST = new URL(SITE_URL).host;
// La clave pública y su fichero raíz se conservan; no es un secreto de autenticación.
const KEY = (process.env.INDEXNOW_KEY || "7d02f7c13e130cab99154639c3b36bb0").trim();

function changedFiles() {
  try {
    return execFileSync("git", ["diff", "--name-only", "HEAD^", "HEAD"], { encoding: "utf8" })
      .split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

async function main() {
  if (!KEY || !HOST) throw new Error("Falta la clave IndexNow o el host canónico.");

  const changed = changedFiles();
  const editorialChanged = changed.includes("src/data/actualidad.js") || changed.includes("src/data/noticias-propias.json") || changed.includes("src/data/piezas-automaticas.json");
  const basePaths = [
    "/", "/resumen-expres", "/actualidad", "/servicios", "/luz-hoy",
    "/carburantes", "/euribor-hoy", "/boe-hoy", "/ultima-hora",
    "/politica", "/internacional", "/economia", "/tecnologia", "/deportes", "/ciencia", "/salud",
  ];
  // Siempre se avisan las crónicas de los últimos 3 días (aunque el commit no toque los datos editoriales);
  // si cambió el contenido editorial, se avisan todas.
  const recentCutoff = Date.now() - 3 * 24 * 3600 * 1000;
  const articlePaths = ACTUALIDAD_ARTICLES
    .filter((article) => article?.slug && (editorialChanged || new Date(article.fechaPublicacion || 0).getTime() >= recentCutoff))
    .map((article) => `/actualidad/${article.slug}`);
  const urls = [...new Set([...basePaths, ...articlePaths].map((path) => `${SITE_URL}${path}`))];

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: `${SITE_URL}/${KEY}.txt`,
      urlList: urls,
    }),
  });
  const responseText = await response.text();
  if (!response.ok) {
    throw new Error(`IndexNow respondió HTTP ${response.status}: ${responseText.slice(0, 300)}`);
  }
  console.log(`[IndexNow] HTTP ${response.status}: ${urls.length} URLs canónicas enviadas para ${HOST}.`);
  console.log(`[IndexNow] URLs de artículos originales incluidas: ${articlePaths.length}.`);
}

main().catch((error) => {
  console.error("[IndexNow AVISO]", error.message);
  process.exitCode = 1;
});
