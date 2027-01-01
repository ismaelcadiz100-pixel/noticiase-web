// Auditoría SEO automática de la web publicada (solo lectura, sin claves, gratis en GitHub Actions).
// Lee los sitemaps en vivo, revisa cada URL (estado, título, descripción, canónica, robots, h1, datos
// estructurados, texto mínimo) y una muestra de enlaces internos. Escribe un informe en Markdown y
// termina con código 1 si hay problemas, para que el workflow abra o actualice una incidencia.
import fs from "node:fs";

const SITE = (process.env.SITE_URL || "https://noticiase.xyz").replace(/\/+$/, "");
const OUT = process.env.SEO_REPORT || "seo-report.md";
const UA = "Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36 NOTICIASE-SEO-audit";

async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(30000) });
  return { status: res.status, body: await res.text(), redirected: res.redirected };
}

export function checkPage(url, html, status) {
  const problems = [];
  const one = (re) => (re.exec(html) || [])[1];
  const title = one(/<title>([^<]*)<\/title>/i);
  const desc = one(/<meta name="description" content="([^"]*)"/i);
  const canon = one(/<link rel="canonical" href="([^"]*)"/i);
  const robots = one(/<meta name="robots" content="([^"]*)"/i) || "";
  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  if (status !== 200) problems.push(`HTTP ${status}`);
  if (!title) problems.push("sin <title>");
  else if (title.length > 70) problems.push(`título de ${title.length} caracteres (máx. 70)`);
  if (!desc) problems.push("sin meta description");
  else if (desc.length > 160) problems.push(`descripción de ${desc.length} caracteres (máx. 160)`);
  else if (desc.length < 50) problems.push(`descripción muy corta (${desc.length})`);
  if (canon !== url) problems.push(`canónica distinta (${canon || "ninguna"})`);
  if (h1 !== 1) problems.push(`${h1} etiquetas h1 (debe haber 1)`);
  if (!/application\/ld\+json/.test(html)) problems.push("sin datos estructurados");
  if (!/og:image/.test(html)) problems.push("sin imagen social (og:image)");
  if (text < 60) problems.push(`muy poco texto en el HTML (${text} palabras)`);
  return { problems, noindex: /noindex/i.test(robots), title, desc };
}

async function main() {
  const idx = await get(`${SITE}/sitemap-index.xml`);
  const maps = [...idx.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !u.includes("news-sitemap"));
  const urls = new Set();
  for (const m of maps) {
    const s = await get(m);
    if (s.status !== 200) continue;
    for (const x of s.body.matchAll(/<loc>([^<]+)<\/loc>/g)) if (x[1].startsWith(SITE) && !/\.(png|jpe?g|webp)$/i.test(x[1])) urls.add(x[1]);
  }
  const list = [...urls];
  const report = [];
  const seenTitles = new Map();
  const internal = new Set();
  let idxPos = 0;
  async function worker() {
    while (idxPos < list.length) {
      const url = list[idxPos++];
      try {
        const r = await get(url);
        const c = checkPage(url, r.body, r.status);
        if (c.noindex) c.problems.push("la página está en el sitemap pero lleva noindex");
        if (c.title) seenTitles.set(c.title, [...(seenTitles.get(c.title) || []), url]);
        for (const h of r.body.matchAll(/href="(\/[^"#?]*)"/g)) internal.add(h[1]);
        if (c.problems.length) report.push({ url, problems: c.problems });
      } catch (e) {
        report.push({ url, problems: [`no se pudo leer: ${e.message}`] });
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  for (const [t, us] of seenTitles) if (us.length > 1) report.push({ url: us.join(" · "), problems: [`título repetido: «${t}»`] });

  const broken = [];
  const links = [...internal].filter((h) => !h.startsWith("/cdn-cgi/")).slice(0, 400);
  let lp = 0;
  async function linkWorker() {
    while (lp < links.length) {
      const h = links[lp++];
      try {
        const r = await fetch(`${SITE}${h}`, { headers: { "User-Agent": UA }, method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(20000) });
        if (r.status >= 400) broken.push(`${h} → ${r.status}`);
      } catch (e) {
        broken.push(`${h} → ${e.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, linkWorker));
  if (broken.length) report.push({ url: "Enlaces internos rotos", problems: broken });

  const lines = [`# Informe SEO automático`, ``, `Web: ${SITE} · URL revisadas: ${list.length} · enlaces internos comprobados: ${links.length}`, ``];
  if (!report.length) lines.push("Sin problemas detectados.");
  for (const r of report) lines.push(`- **${r.url}**: ${r.problems.join("; ")}`);
  fs.writeFileSync(OUT, lines.join("\n") + "\n");
  console.log(lines.join("\n"));
  process.exitCode = report.length ? 1 : 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error("[SEO AUDIT]", e.message);
    process.exitCode = 2;
  });
}
