// Vigilancia de seguridad de noticiase.xyz: cabeceras, security.txt, robots y caducidad TLS.
// Solo lectura. Sale con código 1 si algo falla (el workflow abre una incidencia).
import tls from "node:tls";

const SITE = process.env.SITE_URL || "https://noticiase.xyz";

export function evaluarCabeceras(h) {
  const fallos = [];
  const get = (k) => h.get(k) || "";
  const hsts = get("strict-transport-security");
  const age = Number((/max-age=(\d+)/i.exec(hsts) || [])[1] || 0);
  if (age < 31536000) fallos.push("HSTS ausente o menor de 1 año");
  if (!/nosniff/i.test(get("x-content-type-options"))) fallos.push("Falta X-Content-Type-Options: nosniff");
  if (!get("referrer-policy")) fallos.push("Falta Referrer-Policy");
  if (!get("permissions-policy")) fallos.push("Falta Permissions-Policy");
  if (!/frame-ancestors/i.test(get("content-security-policy")) && !get("x-frame-options")) fallos.push("Sin protección anti-iframe");
  const csp = get("content-security-policy");
  if (!csp) fallos.push("Falta Content-Security-Policy");
  if (/unsafe-eval/i.test(csp)) fallos.push("La CSP permite unsafe-eval");
  if (/script-src[^;]*'unsafe-inline'/i.test(csp)) fallos.push("La CSP permite scripts inline sin hash");
  return fallos;
}

function diasTls(host) {
  return new Promise((resolve, reject) => {
    const s = tls.connect({ host, port: 443, servername: host }, () => {
      const c = s.getPeerCertificate();
      s.end();
      resolve(Math.floor((new Date(c.valid_to).getTime() - Date.now()) / 86400000));
    });
    s.setTimeout(15000, () => { s.destroy(); reject(new Error("TLS: tiempo agotado")); });
    s.on("error", reject);
  });
}

async function main() {
  const fallos = [];
  const host = new URL(SITE).hostname;
  try {
    const r = await fetch(SITE + "/", { redirect: "manual" });
    const bloqueo = r.headers.get("cf-mitigated");
    if (r.status !== 200 && (bloqueo || r.status === 403 || r.status === 429) && /cloudflare/i.test(r.headers.get("server") || "")) {
      // Cloudflare ha frenado al robot: no se sabe si la web falla. Se dice claro, no se da por bueno,
      // y las cabeceras se comprueban en el origen de Pages (sin las reglas de la zona).
      fallos.push(`BLOQUEO: Cloudflare no deja pasar al robot de vigilancia (HTTP ${r.status}, cf-mitigated=${bloqueo || "no"}); no se puede comprobar la web real en ${host}`);
    } else {
      if (r.status !== 200) fallos.push(`La portada responde ${r.status}`);
      fallos.push(...evaluarCabeceras(r.headers));
    }
  } catch (e) { fallos.push("No se pudo leer la portada: " + e.message); }
  if (process.env.SITE_ORIGIN_URL !== "") {
    const origen = process.env.SITE_ORIGIN_URL || "https://noticiase-bmf.pages.dev";
    try {
      const r = await fetch(origen + "/", { redirect: "manual" });
      if (r.status !== 200) fallos.push(`El origen (${origen}) responde ${r.status}`);
      else fallos.push(...evaluarCabeceras(r.headers).map((f) => `Origen Pages: ${f}`));
    } catch (e) { fallos.push("No se pudo leer el origen de Pages: " + e.message); }
  }
  try {
    const t = await (await fetch(SITE + "/.well-known/security.txt")).text();
    const exp = /Expires:\s*(\S+)/i.exec(t);
    if (!/Contact:/i.test(t)) fallos.push("security.txt sin Contact");
    if (!exp || new Date(exp[1]).getTime() < Date.now() + 30 * 86400000) fallos.push("security.txt caduca en menos de 30 días");
  } catch (e) { fallos.push("security.txt no accesible: " + e.message); }
  try {
    const robots = await (await fetch(SITE + "/robots.txt")).text();
    if (/^\s*Disallow:\s*\/\s*$/im.test(robots.split(/User-agent:/i).find((b) => /^\s*\*/.test(b)) || "")) fallos.push("robots.txt bloquea todo el sitio");
    if (!/Sitemap:/i.test(robots)) fallos.push("robots.txt sin Sitemap");
  } catch (e) { fallos.push("robots.txt no accesible: " + e.message); }
  for (const h of [host, "www." + host]) {
    try {
      const d = await diasTls(h);
      if (d < 14) fallos.push(`El certificado de ${h} caduca en ${d} días`);
    } catch (e) { fallos.push(`TLS de ${h}: ${e.message}`); }
  }
  if (fallos.length) {
    console.error("VIGILANCIA: " + fallos.length + " fallo(s)\n- " + fallos.join("\n- "));
    process.exit(1);
  }
  console.log("VIGILANCIA OK: cabeceras, security.txt, robots y TLS correctos.");
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
