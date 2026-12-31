// Google Reader Revenue Manager (swg-basic.js) en las páginas de artículo de NOTICIASE.
// Es el fragmento oficial de Publisher Center, sin script en línea (la CSP solo admite el
// script anti-flash por hash): el arranque está en /swg-init.js y ambos se cargan una vez.
import { SITE_CONFIG } from "../config/site.js";

export const SWG_SCRIPT_URL = "https://news.google.com/swg/js/v1/swg-basic.js";
export const SWG_INIT_PATH = "/swg-init.js";

export function swgEnabled() {
  return Boolean(SITE_CONFIG.swgProductId);
}

// Datos estructurados que Reader Revenue Manager lee para asociar el artículo al producto.
export function swgIsPartOf() {
  return { "@type": ["CreativeWork", "Product"], name: "NOTICIASE 24 H", productID: SITE_CONFIG.swgProductId };
}

// Etiquetas para el HTML prerenderizado (las ve el rastreador de Google sin ejecutar JS).
export function swgHeadTags() {
  if (!swgEnabled()) return "";
  return `<script async type="application/javascript" src="${SWG_SCRIPT_URL}"></script>\n    <script src="${SWG_INIT_PATH}" defer></script>`;
}

// Hueco de la CTA insertada del boletín: swg-basic.js lo rellena con el formulario de Google.
export function swgNewsletterCtaHtml() {
  const id = SITE_CONFIG.swgNewsletterCtaId;
  return swgEnabled() && id ? `<div rrm-inline-cta="${id}"></div>` : "";
}

// swg-basic.js busca los <div rrm-inline-cta> UNA sola vez, 2 s después de cargarse, y guarda
// esos nodos. Por eso no va en el HTML prerenderizado: React (createRoot) sustituye ese HTML y las
// piezas automáticas llegan por fetch, así que en móviles lentos Google encontraba un hueco que
// luego desaparecía o ninguno. Se carga desde React cuando la pieza ya está pintada con su hueco.
export function loadSwgBasic(doc = typeof document !== "undefined" ? document : null) {
  if (!doc || !swgEnabled()) return false;
  const has = (src) => Array.from(doc.scripts || []).some((s) => (s.getAttribute("src") || "").endsWith(src));
  if (!has(SWG_INIT_PATH)) {
    const init = doc.createElement("script");
    init.src = SWG_INIT_PATH;
    doc.head.appendChild(init);
  }
  if (!has("/swg/js/v1/swg-basic.js")) {
    const lib = doc.createElement("script");
    lib.async = true;
    lib.type = "application/javascript";
    lib.src = SWG_SCRIPT_URL;
    doc.head.appendChild(lib);
  }
  return true;
}
