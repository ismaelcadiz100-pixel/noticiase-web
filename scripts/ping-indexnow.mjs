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
  const latestPath = path.join(ROOT, "public/data/latest.json");
  const newsPath = path.join(ROOT, "public/data/news.json");
  const targetPath = fs.existsSync(latestPath) ? latestPath : newsPath;
  if (!fs.existsSync(targetPath)) return;

  const items = JSON.parse(fs.readFileSync(targetPath, "utf8"));
  const cutoff = Date.now() - 90 * 60 * 1000;
  const fresh = items.filter((i) => new Date(i.fecha_publicacion).getTime() >= cutoff).slice(0, 45);
  const picked = fresh.length > 0 ? fresh : items.slice(0, 20);

  const urls = [
    `${SITE_URL}/`,
    `${SITE_URL}/ultima-hora`,
    ...picked.map((i) => `${SITE_URL}/noticia/${i.id}`),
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
