const DEFAULT_BASE_URL = "https://noticiase.pages.dev";

export const SITE_CONFIG = {
  name: "NOTICIASE",
  tagline: "LA CORREDERA DE NOTICIAS",
  baseUrl:
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : DEFAULT_BASE_URL,
  owner: "Ismael Recio Romero",

  // Correo oficial del portal (Aviso Legal, Seguridad, OpenSearch, GitHub, Cloudflare)
  email: "soporte@desarrollo-i-a.com",

  twitterHandle: "@noticiasees",
  gaMeasurementId: "G-WEN2T01L5Y",
  googleFavoritesUrl: "https://www.google.com/preferences/source",

  // ── PAYPAL (cuenta independiente para donaciones voluntarias de café, 0 € cuota fija) ──
  paypalEmail: "ismaelcadiz100@gmail.com",
  paypalMeUser: "Ismael726102",
  donationAmounts: [1, 2, 5],
};

export function getPayPalDonateUrl(amountEur) {
  const user = (SITE_CONFIG.paypalMeUser || "").trim();
  if (user) {
    return `https://www.paypal.me/${encodeURIComponent(user)}/${amountEur}EUR`;
  }
  return `https://www.paypal.com/donate/?business=${encodeURIComponent(SITE_CONFIG.paypalEmail)}&currency_code=EUR&amount=${amountEur}&item_name=${encodeURIComponent("Un café para NOTICIASE")}`;
}
