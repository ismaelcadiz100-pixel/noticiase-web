import { ACTUALIDAD_ARTICLES } from "../src/data/actualidad.js";

const SITE_URL = (process.env.SITE_URL || "https://noticiase.xyz").replace(/\/+$/, "");
const HOST = new URL(SITE_URL).host;
const KEY = (process.env.INDEXNOW_KEY || "7d02f7c13e130cab99154639c3b36bb0").trim();

async function main() {
  if (!KEY || !HOST) return;
  const urls = [
    `${SITE_URL}/`,
    `${SITE_URL}/resumen-expres`,
    `${SITE_URL}/actualidad`,
    `${SITE_URL}/servicios`,
    `${SITE_URL}/luz-hoy`,
    `${SITE_URL}/carburantes`,
    `${SITE_URL}/euribor-hoy`,
    `${SITE_URL}/boe-hoy`,
    `${SITE_URL}/ultima-hora`,
    ...ACTUALIDAD_ARTICLES.map((a) => `${SITE_URL}/actualidad/${a.slug}`),
  ];

  const res = await fetch("https://api.indexnow.org/IndexNow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE_URL}/${KEY}.txt`, urlList: urls }),
  });
  console.log(`[IndexNow] HTTP ${res.status} (${urls.length} URLs canonicas Capa B enviadas para ${HOST})`);
}

main().catch((err) => console.error("[IndexNow AVISO]", err.message));
