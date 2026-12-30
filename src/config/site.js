const DEFAULT_BASE_URL = "https://noticiase.xyz";
const resolvedBaseUrl = (import.meta.env?.VITE_SITE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");

let resolvedHost = "noticiase.xyz";
try {
  resolvedHost = new URL(resolvedBaseUrl).host || "noticiase.xyz";
} catch {}

function httpsOrEmpty(value) {
  const v = String(value || "").trim();
  return /^https:\/\/[^\s"<>]+$/i.test(v) ? v : "";
}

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

  // Favoritos de Google (antes «fuentes preferidas»), enlace directo oficial:
  // https://developers.google.com/search/docs/appearance/favorites#deeplink
  googleFavoritesUrl: `https://www.google.com/preferences/favorites?q=${encodeURIComponent(resolvedHost)}`,
  googleNewsPublicationUrl: "",

  // Canales gratuitos de retencion directa (Mailrelay 80k/mes, Telegram, Bluesky)
  expressRssUrl: "/feed-express.xml",
  newsletterSignupUrl: "/resumen-expres#boletin",
  // Se rellenan con variables de entorno de Vercel (VITE_TELEGRAM_URL, VITE_WHATSAPP_URL, VITE_BLUESKY_URL)
  // cuando existan los canales. Mientras estén vacías, los botones de seguir no se muestran.
  telegramChannelUrl: httpsOrEmpty(import.meta.env?.VITE_TELEGRAM_URL),
  whatsappChannelUrl: httpsOrEmpty(import.meta.env?.VITE_WHATSAPP_URL),
  blueskyProfileUrl: httpsOrEmpty(import.meta.env?.VITE_BLUESKY_URL),

  // Datos que la LSSI (art. 10) pide en el aviso legal de una web con publicidad. Los rellena el titular;
  // lo que se escriba aquí queda publicado en la web y en el repositorio.
  // No se escriben aquí (el repositorio es público): se leen de variables de entorno de Vercel
  // VITE_TITULAR_NIF y VITE_TITULAR_DOMICILIO, que solo ve el titular en su panel.
  titularNif: (import.meta.env?.VITE_TITULAR_NIF || "").trim(),
  titularDomicilio: (import.meta.env?.VITE_TITULAR_DOMICILIO || "").trim(),

  // Integración PayPal existente: la cantidad fija de 1 EUR solo puede confirmarse en el panel alojado del proveedor.
  paypalHostedButtonId: "8TS2PD4ND9BSC",
  // Aportaciones activas. PayPal exige que el titular de la cuenta sea mayor de edad.
  paypalDonationsEnabled: true,
  paypalSuggestedAmount: 1,
  paypalCurrency: "EUR",
  // Google Reader Revenue Manager (Suscribirse con Google, acceso abierto). ID público de producto
  // que da Publisher Center. Vacío = no se carga swg-basic.js ni se añade isPartOf a los datos estructurados.
  swgProductId: "CAow2Y_PDA:openaccess",
  // CTA insertada «Suscripción a la newsletter» de Reader Revenue Manager (la suscripción la recoge Google).
  swgNewsletterCtaId: "9a162f88-c453-4b29-b583-7a49b283dc9c",

  // Amazon Afiliados España (programa de afiliación). Vacío = apagado: no se muestra ningún enlace de afiliado.
  // El identificador de afiliado (tag, p. ej. "minombre-21") es público: aparece en los enlaces. Se pone cuando Amazon apruebe la cuenta.
  amazonTag: "k208a-21",

  // Tradedoubler (afiliación). Vacío = apagado. Cada programa aprobado en el panel de Tradedoubler:
  // { tema: "luz" | "hipoteca" | "ciberseguridad", nombre: "Texto del enlace", url: "https://clk.tradedoubler.com/click?p=...&a=...&g=..." }
  tradedoublerProgramas: [],

  // Red Opositor (afiliación directa). Vacío = apagado. Código público que activa Red Opositor al aprobar el alta (p. ej. "NOTICIASE10").
  redOpositorCodigo: "",

  paypalDonateUrl: "https://www.paypal.com/donate/?hosted_button_id=8TS2PD4ND9BSC",
};

export function getPayPalDonateUrl() {
  const btnId = (SITE_CONFIG.paypalHostedButtonId || "").trim();
  if (/^[A-Z0-9]{8,20}$/i.test(btnId)) {
    return `https://www.paypal.com/donate/?hosted_button_id=${encodeURIComponent(btnId)}`;
  }
  return "https://www.paypal.com/donate/";
}
