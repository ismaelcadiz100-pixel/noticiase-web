/** Canales RSS públicos de NOTICIASE (compartido por la web y los scripts de compilación). */
export const GENERAL_FEEDS = [
  { path: "/feed.xml", title: "NOTICIASE — Todas las noticias", desc: "Los últimos titulares de todas las secciones." },
  { path: "/feed-redaccion.xml", title: "NOTICIASE — Redacción propia", desc: "Noticias escritas por NOTICIASE y piezas con datos oficiales." },
  { path: "/feed-express.xml", title: "NOTICIASE — Resumen Diario Exprés", desc: "Un resumen al día con los temas de mayor consenso." },
];

export const OPML_PATH = "/feeds/noticiase.opml";

export function sectionFeedPath(slug) {
  return `/feeds/${slug}.xml`;
}

export function feedlyUrl(absoluteFeedUrl) {
  return `https://feedly.com/i/subscription/feed/${encodeURIComponent(absoluteFeedUrl)}`;
}

export function inoreaderUrl(absoluteFeedUrl) {
  return `https://www.inoreader.com/?add_feed=${encodeURIComponent(absoluteFeedUrl)}`;
}
