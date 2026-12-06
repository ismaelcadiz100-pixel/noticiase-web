import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SITE_URL = (process.env.SITE_URL || "https://noticiase.pages.dev").replace(/\/+$/, "");
const HOST = new URL(SITE_URL).host;
const KEY = (process.env.INDEXNOW_KEY || "7d02f7c13e130cab99154639c3b36bb0").trim();

async function main() {
  if (!KEY || !HOST) return;
  const newsPath = path.join(ROOT, "public/data/news.json");
  if (!fs.existsSync(newsPath)) return;

  const items = JSON.parse(fs.readFileSync(newsPath, "utf8"));
  const urls = [
    `${SITE_URL}/`,
    `${SITE_URL}/ultima-hora`,
    ...items.slice(0, 60).map((i) => `${SITE_URL}/noticia/${i.id}`),
  ];

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: `${SITE_URL}/${KEY}.txt`,
    urlList: urls,
  };

  const res = await fetch("https://api.indexnow.org/IndexNow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  console.log(`[IndexNow] HTTP ${res.status} (${urls.length} URLs enviadas para ${HOST})`);
}

main().catch((err) => console.error("[IndexNow AVISO]", err.message));
