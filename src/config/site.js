const DEFAULT_BASE_URL = "https://noticiase.xyz";
const resolvedBaseUrl = (import.meta.env?.VITE_SITE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");

let resolvedHost = "noticiase.xyz";
try {
  resolvedHost = new URL(resolvedBaseUrl).host || "noticiase.xyz";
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

  // Google Favorites oficial (dic. 2026)
  googleFavoritesUrl: `https://www.google.com/preferences/favorites?q=${encodeURIComponent(resolvedHost)}`,
  googleNewsPublicationUrl: "",

  // Canales gratuitos de retencion directa (Mailrelay 80k/mes, Telegram, Bluesky)
  expressRssUrl: "/feed-express.xml",
  newsletterSignupUrl: "/resumen-expres#boletin",
  telegramChannelUrl: "",
  blueskyProfileUrl: "",

  // Integración PayPal existente: la cantidad fija de 1 EUR solo puede confirmarse en el panel alojado del proveedor.
  paypalEmail: "ismaelcadiz100@gmail.com",
  paypalMeUser: "Ismael726102",
  paypalHostedButtonId: "8TS2PD4ND9BSC",
  paypalDonateUrl: "https://www.paypal.com/donate/?hosted_button_id=8TS2PD4ND9BSC",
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
  return `https://www.paypal.com/donate/?business=${encodeURIComponent(SITE_CONFIG.paypalEmail)}&currency_code=EUR&item_name=${encodeURIComponent("Un café para NOTICIASE 24 H")}`;
}
