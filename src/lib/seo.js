import { SITE_CONFIG } from "../config/site.js";
import { SECTION_MAP } from "../config/sections.js";

const SITE = SITE_CONFIG.name;
const BRAND = SITE_CONFIG.displayName || "NOTICIASE 24 H";
const BASE_URL = SITE_CONFIG.baseUrl;
const DEFAULT_OG_IMAGE = `${BASE_URL}/og/portada.png`;
const DEFAULT_ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";

// Igual que scripts/prerender.mjs: <title> ≤ 70 y description ≤ 160 caracteres,
// cortados en palabra. og:/twitter: conservan el texto completo.
function clampWords(text, max) {
  const t = String(text || "").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.«(—-]+$/u, "")}…`;
}

function setTitle(title) {
  const t = String(title || "").trim();
  const suffix = ` | ${BRAND}`;
  if (t.length <= 70) { document.title = t; return; }
  const bare = t.endsWith(suffix) ? t.slice(0, -suffix.length) : t;
  document.title = clampWords(bare, 70);
}

function setMeta(name, content, attr = "name") {
  if (name === "description" && attr === "name" && content) content = clampWords(content, 160);
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", String(content));
}

function setCanonical(href) {
  let el = document.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function setJsonLd(id, data) {
  const existing = document.getElementById(id);
  if (!data) {
    if (existing) existing.remove();
    return;
  }
  const el = existing || document.createElement("script");
  el.type = "application/ld+json";
  el.id = id;
  el.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(el);
}

function clearDynamicSEO(noindex = false) {
  ["seo-section-ld", "seo-article-ld", "seo-edge-ld", "seo-prerender-ld"].forEach((id) => setJsonLd(id, null));
  setMeta("article:published_time", null, "property");
  setMeta("article:author", null, "property");
  setMeta("article:section", null, "property");
  setMeta("robots", noindex ? "noindex, follow" : DEFAULT_ROBOTS);
}

function safeIso(dateStr) {
  if (!dateStr) return new Date().toISOString();
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function applyHomeSEO({ noindex = false } = {}) {
  clearDynamicSEO(noindex);
  const title = `${BRAND} — Noticias de España y datos públicos`;
  const desc = "Proyecto editorial individual de acceso abierto: crónicas propias, titulares externos enlazados a sus fuentes y paneles públicos que muestran su estado de verificación.";
  setTitle(title);
  setMeta("description", desc);
  setCanonical(`${BASE_URL}/`);
  setMeta("og:type", "website", "property");
  setMeta("og:title", title, "property");
  setMeta("og:description", desc, "property");
  setMeta("og:url", `${BASE_URL}/`, "property");
  setMeta("og:image", DEFAULT_OG_IMAGE, "property");
  setMeta("twitter:title", title);
  setMeta("twitter:description", desc);
  setMeta("twitter:image", DEFAULT_OG_IMAGE);
}

export function applySectionSEO({ title, description, path, section, count, noindex = false, ogImage = "" }) {
  clearDynamicSEO(noindex);
  const url = `${BASE_URL}${path}`;
  const img = ogImage
    ? ogImage.startsWith("http")
      ? ogImage
      : `${BASE_URL}${ogImage}`
    : DEFAULT_OG_IMAGE;

  setTitle(title);
  setMeta("description", description);
  setCanonical(url);
  setMeta("og:type", "website", "property");
  setMeta("og:title", title, "property");
  setMeta("og:description", description, "property");
  setMeta("og:url", url, "property");
  setMeta("og:image", img, "property");
  setMeta("twitter:title", title);
  setMeta("twitter:description", description);
  setMeta("twitter:image", img);

  setJsonLd("seo-section-ld", {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name: title,
    description,
    inLanguage: "es-ES",
    isPartOf: { "@id": `${BASE_URL}/#website` },
    ...(count ? { numberOfItems: count } : {}),
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: BRAND, item: `${BASE_URL}/` },
        { "@type": "ListItem", position: 2, name: section, item: url },
      ],
    },
  });
}

// Capa A (/noticia/:id): extractos RSS externos marcados siempre con noindex, follow (cumplimiento antispam 2026 y Art. 129 bis LPI)
/**
 * Título y descripción de cada titular de la corredera. Con texto propio de NOTICIASE (medio, fecha,
 * sección y dónde leerla), nunca con el resumen de otro medio. Título ≤70 y descripción ≤160.
 */
export function articleTitleAndDescription(article) {
  const titulo = String(article?.titulo || "").trim();
  const fuente = String(article?.fuente || "").trim();
  const seccion = SECTION_MAP[article?.categoria]?.label || "Actualidad";
  const d = new Date(article?.fecha_publicacion);
  const fecha = Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "long" });
  const conMedio = fuente ? `${titulo} — ${fuente} | ${BRAND}` : `${titulo} | ${BRAND}`;
  const title = conMedio.length <= 70 ? conMedio : `${titulo} | ${BRAND}`;
  if (article?.descripcion) return { title, desc: article.descripcion };
  const first = `${fuente || "Un medio"} publica «${titulo}»${fecha ? ` el ${fecha}` : ""}, en ${seccion}.`;
  const desc = [
    `${first} Léela completa en ${fuente || "su web"} y compárala con otros medios en NOTICIASE.`,
    `${first} Léela completa en ${fuente || "su web"}.`,
    `${first} Enlace al medio.`,
  ].find((t) => t.length <= 160) || first;
  return { title, desc };
}

export function applyArticleSEO(article) {
  if (!article) {
    clearDynamicSEO(true);
    setTitle(`Noticia no disponible | ${BRAND}`);
    return;
  }
  clearDynamicSEO(true);
  const url = `${BASE_URL}/noticia/${article.id}`;
  const { title, desc } = articleTitleAndDescription(article);
  const iso = safeIso(article.fecha_publicacion);

  setTitle(title);
  setMeta("description", desc);
  setCanonical(url);
  setMeta("og:type", "article", "property");
  setMeta("og:title", title, "property");
  setMeta("og:description", desc, "property");
  setMeta("og:url", url, "property");
  setMeta("og:image", DEFAULT_OG_IMAGE, "property");
  setMeta("article:published_time", iso, "property");
  setMeta("article:section", article.categoria || "Noticias", "property");
  setMeta("twitter:title", title);
  setMeta("twitter:description", desc);
  setMeta("twitter:image", DEFAULT_OG_IMAGE);
}
