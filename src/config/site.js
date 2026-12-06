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

  // Enlace oficial de Google Favorites / Fuentes Preferidas con parámetro obligatorio ?q=<dominio>
  googleFavoritesUrl: `https://www.google.com/preferences/source?q=${encodeURIComponent(resolvedHost)}`,

  // ── PAYPAL (cuenta independiente para donaciones voluntarias de café, 0 € cuota fija) ──
  paypalEmail: "ismaelcadiz100@gmail.com",
  paypalMeUser: "Ismael726102",
  donationAmounts: [1, 2, 5],
};

export function getGoogleFavoritesUrl() {
  const host =
    typeof window !== "undefined" && window.location?.host
      ? window.location.host
      : SITE_CONFIG.host || "noticiase.pages.dev";
  return `https://www.google.com/preferences/source?q=${encodeURIComponent(host)}`;
}

export function getPayPalDonateUrl(amountEur) {
  const user = (SITE_CONFIG.paypalMeUser || "").trim();
  if (user) {
    return `https://www.paypal.me/${encodeURIComponent(user)}/${amountEur}EUR`;
  }
  return `https://www.paypal.com/donate/?business=${encodeURIComponent(SITE_CONFIG.paypalEmail)}&currency_code=EUR&amount=${amountEur}&item_name=${encodeURIComponent("Un café para NOTICIASE")}`;
}
