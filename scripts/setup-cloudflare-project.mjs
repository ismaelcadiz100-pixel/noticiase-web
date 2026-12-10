/**
 * Comprueba un proyecto Cloudflare Pages existente para Noticiase.
 * No crea proyectos ni cambia dominios/DNS: esas operaciones deben hacerse
 * explícitamente en el panel después de verificar la cuenta y el dominio.
 * Requiere CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN y CF_PROJECT_NAME.
 */
import fs from "node:fs";

const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || "").trim();
const apiToken = (process.env.CLOUDFLARE_API_TOKEN || "").trim();
const projectName = (process.env.CF_PROJECT_NAME || "").trim().toLowerCase();
const siteUrl = (process.env.SITE_URL || "https://noticiase.xyz").trim().replace(/\/+$/, "");

function exportEnv(key, value) {
  if (process.env.GITHUB_ENV) fs.appendFileSync(process.env.GITHUB_ENV, `${key}=${value}\n`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}

async function main() {
  if (!/^[-a-f0-9]{32}$/i.test(accountId)) {
    throw new Error("Debes configurar CLOUDFLARE_ACCOUNT_ID con el ID real de tu cuenta.");
  }
  if (!apiToken) {
    throw new Error("Falta CLOUDFLARE_API_TOKEN. Usa un token restringido a la cuenta y al proyecto necesarios.");
  }
  if (!/^[a-z0-9][a-z0-9-]{0,58}[a-z0-9]$/.test(projectName)) {
    throw new Error("Debes configurar CF_PROJECT_NAME con el nombre exacto del proyecto Pages ya existente.");
  }
  const parsedUrl = new URL(siteUrl);
  if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "noticiase.xyz") {
    throw new Error("SITE_URL debe ser exactamente un origen HTTPS de noticiase.xyz.");
  }

  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${encodeURIComponent(projectName)}`, {
    headers: { Authorization: `Bearer ${apiToken}`, Accept: "application/json" },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.success === false || !body?.result?.name) {
    throw new Error(`No se pudo verificar el proyecto Pages existente (HTTP ${res.status}). No se ha creado ni modificado ningún proyecto.`);
  }

  exportEnv("CLOUDFLARE_ACCOUNT_ID", accountId);
  exportEnv("CF_PROJECT_NAME", projectName);
  exportEnv("SITE_URL", siteUrl);
  console.log(`[OK] Proyecto Pages existente verificado: ${projectName}`);
  console.log(`[OK] Dominio canónico configurado para el build: ${siteUrl}`);
  console.log("No se han modificado DNS, dominios personalizados, certificados ni configuración de producción.");
}

main().catch((error) => {
  console.error(`[ERROR setup-cloudflare] ${error.message}`);
  process.exitCode = 1;
});
