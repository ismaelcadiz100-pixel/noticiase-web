// Google AdSense: todo queda apagado mientras SITE_CONFIG.adsenseClient esté vacío.
// El ID de editor (ca-pub-…) es público: aparece en el código de cualquier web con AdSense.
import { SITE_CONFIG } from "../config/site.js";

const CLIENT_RE = /^ca-pub-\d{10,20}$/;
const SLOT_RE = /^\d{6,20}$/;

export function adsenseClient(config = SITE_CONFIG) {
  const value = String(config?.adsenseClient || "").trim();
  return CLIENT_RE.test(value) ? value : "";
}

export function adsenseEnabled(config = SITE_CONFIG) {
  return adsenseClient(config) !== "";
}

export function adsenseSlot(name, config = SITE_CONFIG) {
  if (!adsenseEnabled(config)) return "";
  const value = String(config?.adsenseSlots?.[name] || "").trim();
  return SLOT_RE.test(value) ? value : "";
}

// Línea oficial de ads.txt: google.com, pub-…, DIRECT, f08c47fec0942fa0
export function adsTxtContent(config = SITE_CONFIG) {
  const client = adsenseClient(config);
  if (!client) return "";
  return `google.com, ${client.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`;
}

// Etiquetas que AdSense pide en <head> (verificación y código del sitio).
export function adsenseHeadTags(config = SITE_CONFIG) {
  const client = adsenseClient(config);
  if (!client) return "";
  return [
    `<meta name="google-adsense-account" content="${client}" />`,
    `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}" crossorigin="anonymous"></script>`,
  ].join("\n    ");
}
