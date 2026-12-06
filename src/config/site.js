const DEFAULT_BASE_URL = "https://noticiase.pages.dev";

const resolvedBaseUrl =
  typeof window !== "undefined" && window.location?.origin
    ? window.location.origin
    : DEFAULT_BASE_URL;

let resolvedHost = "noticiase.pages.dev";
try {
  resolvedHost = new URL(resolvedBaseUrl).host || "noticiase.pages.dev";
} catch {}

export const SITE_CONFIG = {
  name: "NOTICIASE",
  tagline: "LA CORREDERA DE NOTICIAS",
  baseUrl: resolvedBaseUrl,
  host: resolvedHost,
  owner: "Ismael Recio Romero",

  // Correo oficial del portal (Aviso Legal, Seguridad, OpenSearch, GitHub, Cloudflare)
  email: "soporte@desarrollo-i-a.com",

  twitterHandle: "@noticiasees",
  gaMeasurementId: "G-WEN2T01L5Y",

  // Cuando Google genere automáticamente tu ficha en Google Noticias (news.google.com/publications/...),
  // pega aquí el enlace para mostrar automáticamente el botón "Seguir en Google Noticias":
  googleNewsPublicationUrl: "",

  // ── PAYPAL (botón oficial alojado de donaciones, 0 € cuota fija) ──
  paypalEmail: "ismaelcadiz100@gmail.com",
  paypalMeUser: "Ismael726102",
  paypalHostedButtonId: "8TS2PD4ND9BSC",
  paypalDonateUrl: "https://www.paypal.com/donate/?hosted_button_id=8TS2PD4ND9BSC",
};

export function getPayPalDonateUrl() {
  const btnId = (SITE_CONFIG.paypalHostedButtonId || "").trim();
  if (btnId) {
    return `https://www.paypal.com/donate/?hosted_button_id=${encodeURIComponent(btnId)}`;
  }
  const user = (SITE_CONFIG.paypalMeUser || "").trim();
  if (user) {
    return `https://www.paypal.me/${encodeURIComponent(user)}`;
  }
  return `https://www.paypal.com/donate/?business=${encodeURIComponent(SITE_CONFIG.paypalEmail)}&currency_code=EUR&item_name=${encodeURIComponent("Un café para NOTICIASE")}`;
}
