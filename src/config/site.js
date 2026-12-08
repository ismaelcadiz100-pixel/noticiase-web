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
  displayName: "NOTICIASE 24 H",
  tagline: "LA CORREDERA DE NOTICIAS · 24 H",
  baseUrl: resolvedBaseUrl,
  host: resolvedHost,
  owner: "Ismael Recio Romero",
  location: "España",
  email: "soporte@desarrollo-i-a.com",
  twitterHandle: "@noticiasees",
  gaMeasurementId: "G-WEN2T01L5Y",
  logoRrmUrl: "/icons/logo-rrm-1000.png",

  // Enlace directo de Google Favorites (unificado dic. 2026)
  googleFavoritesUrl: `https://www.google.com/preferences/favorites?q=${encodeURIComponent(resolvedHost)}`,
  googleNewsPublicationUrl: "",

  // ── Donaciones voluntarias (PayPal oficial + hueco listo para Stripe Payment Link) ──
  paypalEmail: "ismaelcadiz100@gmail.com",
  paypalMeUser: "Ismael726102",
  paypalHostedButtonId: "8TS2PD4ND9BSC",
  paypalDonateUrl: "https://www.paypal.com/donate/?hosted_button_id=8TS2PD4ND9BSC",
  // Cuando crees tu Stripe Payment Link (1,5% + 0,25 € con Apple/Google Pay y Bizum), pega la URL aquí:
  stripeDonateUrl: "",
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
