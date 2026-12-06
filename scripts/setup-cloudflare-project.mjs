/**
 * Auto-descubrimiento y creación automática del proyecto gratuito en Cloudflare Pages (.pages.dev)
 * - Usa CLOUDFLARE_ACCOUNT_ID (por defecto 939d4bce0c944603d12c6cc9f6a0ed20) y CLOUDFLARE_API_TOKEN.
 * - Si ya creaste un proyecto Pages en tu cuenta, detecta su nombre y su subdominio HTTPS exacto.
 * - Si aún no existe ningún proyecto, lo crea automáticamente sin tocar la interfaz ni pedir tarjeta.
 */
import fs from "node:fs";

const DEFAULT_ACCOUNT_ID = "939d4bce0c944603d12c6cc9f6a0ed20";
const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || DEFAULT_ACCOUNT_ID).trim();
const apiToken = (process.env.CLOUDFLARE_API_TOKEN || "").trim();
const preferredProject = (process.env.CF_PROJECT_NAME || "").trim().toLowerCase();
const explicitSiteUrl = (process.env.SITE_URL || "").trim().replace(/\/+$/, "");

function exportEnv(key, value) {
  if (process.env.GITHUB_ENV) {
    fs.appendFileSync(process.env.GITHUB_ENV, `${key}=${value}\n`);
  }
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  }
}

async function cfFetch(endpoint, options = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok && body.success !== false, status: res.status, body };
}

async function main() {
  if (!apiToken) {
    console.error(
      "[ERROR] Falta el secreto CLOUDFLARE_API_TOKEN en GitHub (Settings -> Secrets and variables -> Actions -> New repository secret)."
    );
    process.exit(1);
  }

  const listRes = await cfFetch(`/accounts/${accountId}/pages/projects`);
  if (!listRes.ok) {
    console.error(
      `[ERROR] Cloudflare rechazó el token (HTTP ${listRes.status}). Revisa que CLOUDFLARE_API_TOKEN tenga permiso Account -> Cloudflare Pages -> Edit.`
    );
    process.exit(1);
  }

  const projects = Array.isArray(listRes.body?.result) ? listRes.body.result : [];
  let chosen = null;

  if (preferredProject) {
    chosen = projects.find((p) => p.name === preferredProject) || null;
  } else {
    chosen =
      projects.find((p) => p.name === "noticiase") ||
      projects.find((p) => p.name.startsWith("noticiase") || p.name.includes("corredera")) ||
      (projects.length === 1 ? projects[0] : null);
  }

  if (!chosen) {
    const candidates = preferredProject
      ? [preferredProject]
      : [
          "noticiase",
          "noticiase-es",
          "noticiase-corredera",
          "noticiase-24h",
          `noticiase-${accountId.slice(0, 6)}`,
        ];

    for (const candidate of candidates) {
      console.log(`[Cloudflare Pages] Intentando crear proyecto gratuito '${candidate}'...`);
      const createRes = await cfFetch(`/accounts/${accountId}/pages/projects`, {
        method: "POST",
        body: JSON.stringify({
          name: candidate,
          production_branch: "main",
        }),
      });
      if (createRes.ok && createRes.body?.result) {
        chosen = createRes.body.result;
        console.log(`[Cloudflare Pages] Proyecto creado con éxito: ${chosen.name}`);
        break;
      }
    }
  }

  if (!chosen) {
    console.error("[ERROR] No se pudo localizar ni crear automáticamente el proyecto en Cloudflare Pages.");
    process.exit(1);
  }

  const projectName = chosen.name;
  const customDomain = Array.isArray(chosen.domains)
    ? chosen.domains.find((d) => typeof d === "string" && !d.endsWith(".pages.dev"))
    : "";
  const subdomain = chosen.subdomain || `${projectName}.pages.dev`;
  const resolvedUrl = explicitSiteUrl || `https://${customDomain || subdomain}`;

  exportEnv("CLOUDFLARE_ACCOUNT_ID", accountId);
  exportEnv("CF_PROJECT", projectName);
  exportEnv("SITE_URL", resolvedUrl);

  console.log(`[OK Cloudflare] Proyecto: ${projectName} | URL HTTPS 100% Gratis: ${resolvedUrl}`);
}

main().catch((err) => {
  console.error("[FATAL setup-cloudflare]", err.message);
  process.exit(1);
});
