import { SITE_CONFIG } from "../config/site.js";

const SITE = SITE_CONFIG.name;
const BRAND = SITE_CONFIG.displayName || "NOTICIASE 24 H";
const BASE_URL = SITE_CONFIG.baseUrl;
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-default.png`;
const DEFAULT_ROBOTS = "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1";

function setMeta(name, content, attr = "name") {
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
  ["seo-section-ld", "seo-article-ld", "seo-edge-ld"].forEach((id) => setJsonLd(id, null));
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

export function applyHomeSEO() {
  clearDynamicSEO(false);
  const title = `${BRAND} — La Corredera de Noticias en Tiempo Real`;
  const desc = "Corredera de noticias en tiempo real de España y el mundo en 26 secciones personalizables.";
  document.title = title;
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

export function applySectionSEO({ title, description, path, section, count, noindex = false }) {
  clearDynamicSEO(noindex);
  const url = `${BASE_URL}${path}`;
  document.title = title;
  setMeta("description", description);
  setCanonical(url);
  setMeta("og:type", "website", "property");
  setMeta("og:title", title, "property");
  setMeta("og:description", description, "property");
  setMeta("og:url", url, "property");
  setMeta("og:image", DEFAULT_OG_IMAGE, "property");
  setMeta("twitter:title", title);
  setMeta("twitter:description", description);
  setMeta("twitter:image", DEFAULT_OG_IMAGE);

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
        { "@type": "ListItem", position: 1, name: "Inicio", item: `${BASE_URL}/` },
        { "@type": "ListItem", position: 2, name: section, item: url },
      ],
    },
  });
}

export function applyArticleSEO(article) {
  if (!article) {
    clearDynamicSEO(true);
    document.title = `Noticia no disponible | ${BRAND}`;
    return;
  }
  clearDynamicSEO(false);
  const url = `${BASE_URL}/noticia/${article.id}`;
  const title = `${article.titulo} | ${BRAND}`;
  const desc = (article.descripcion || article.titulo || "").slice(0, 155);
  const img = article.imagen && article.imagen.startsWith("https://") ? article.imagen : DEFAULT_OG_IMAGE;
  const iso = safeIso(article.fecha_publicacion);

  document.title = title;
  setMeta("description", desc);
  setCanonical(url);
  setMeta("og:type", "article", "property");
  setMeta("og:title", title, "property");
  setMeta("og:description", desc, "property");
  setMeta("og:url", url, "property");
  setMeta("og:image", img, "property");
  setMeta("article:published_time", iso, "property");
  setMeta("article:author", article.fuente || SITE, "property");
  setMeta("article:section", article.categoria || "Noticias", "property");
  setMeta("twitter:title", title);
  setMeta("twitter:description", desc);
  setMeta("twitter:image", img);

  setJsonLd("seo-article-ld", {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": `${url}#article`,
    headline: (article.titulo || "").slice(0, 110),
    description: desc,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: iso,
    dateModified: iso,
    inLanguage: "es-ES",
    isAccessibleForFree: true,
    author: { "@type": "Organization", name: article.fuente || SITE, url: article.enlace || BASE_URL },
    publisher: {
      "@type": "NewsMediaOrganization",
      "@id": `${BASE_URL}/#organization`,
      name: SITE,
      url: BASE_URL,
      logo: { "@type": "ImageObject", url: DEFAULT_OG_IMAGE, width: 1200, height: 630 },
    },
    image: [img],
    sameAs: article.enlace ? [article.enlace] : [],
  });
}
