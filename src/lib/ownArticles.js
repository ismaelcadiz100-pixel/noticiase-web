// Utilidades compartidas por la página de Redacción Propia (navegador) y el prerenderizado (Node):
// imagen principal, datos estructurados NewsArticle, artículos relacionados y enlaces para compartir.

import { SITE_CONFIG } from "../config/site.js";
import { swgIsPartOf } from "./swg.js";
const FALLBACK_IMAGE = "/og/discover-16x9.png";

export function absoluteUrl(baseUrl, pathOrUrl) {
  const v = String(pathOrUrl || "");
  if (/^https?:\/\//i.test(v)) return v;
  return `${String(baseUrl).replace(/\/+$/, "")}${v.startsWith("/") ? "" : "/"}${v}`;
}

// La foto propia (si la hay) manda sobre la tarjeta generada automáticamente.
export function articleImage(art) {
  // Las redes no leen SVG: si la imagen es un gráfico SVG, la tarjeta social es el PNG (imagenOg).
  const img = art?.imagen && /\.svg$/i.test(art.imagen) ? art.imagenOg : art?.imagen;
  return art?.foto?.url || img || FALLBACK_IMAGE;
}

export function wordCount(art) {
  return [art?.resumen, ...(art?.parrafos || [])].join(" ").split(/\s+/).filter(Boolean).length;
}

export function wasUpdated(art) {
  const p = new Date(art?.fechaPublicacion || "").getTime();
  const u = new Date(art?.fechaActualizacion || "").getTime();
  return Number.isFinite(p) && Number.isFinite(u) && u - p > 10 * 60 * 1000;
}

export function buildArticleJsonLd(art, { baseUrl, sectionLabel } = {}) {
  const url = absoluteUrl(baseUrl, `/actualidad/${art.slug}`);
  const isNews = art.esNoticia === true;
  const publisher = {
    "@type": "Organization",
    "@id": absoluteUrl(baseUrl, "/#organizacion"),
    name: "NOTICIASE 24 H",
    url: absoluteUrl(baseUrl, "/"),
    logo: { "@type": "ImageObject", url: absoluteUrl(baseUrl, "/icons/icon-512.png"), width: 512, height: 512 },
    publishingPrinciples: absoluteUrl(baseUrl, "/politica-editorial"),
  };
  const article = {
    "@type": isNews ? "NewsArticle" : "Article",
    "@id": `${url}#articulo`,
    headline: art.titulo,
    description: art.resumen,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: art.fechaPublicacion,
    dateModified: art.fechaActualizacion || art.fechaPublicacion,
    inLanguage: "es-ES",
    isAccessibleForFree: true,
    articleSection: sectionLabel || art.etiqueta,
    wordCount: wordCount(art),
    image: [absoluteUrl(baseUrl, articleImage(art))],
    // Las piezas automáticas no tienen autor humano: las firma la propia publicación.
    author: (art.automatica || art.sinPersona)
      ? { "@type": "Organization", name: "NOTICIASE 24 H", url: absoluteUrl(baseUrl, "/politica-editorial#piezas-automaticas") }
      : {
          "@type": "Person",
          name: art.autor,
          jobTitle: art.cargoAutor,
          url: absoluteUrl(baseUrl, "/quienes-somos#autor"),
        },
    publisher,
  };
  if (SITE_CONFIG.swgProductId) article.isPartOf = swgIsPartOf();
  if (art.fuentes?.length) {
    article.citation = art.fuentes.map((f) => ({ "@type": "CreativeWork", name: f.nombre, url: f.url }));
  }
  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "NOTICIASE 24 H", item: absoluteUrl(baseUrl, "/") },
      { "@type": "ListItem", position: 2, name: "Redacción Propia", item: absoluteUrl(baseUrl, "/actualidad") },
      { "@type": "ListItem", position: 3, name: art.titulo, item: url },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [article, breadcrumb] };
}

// Primero las de la misma sección, después las noticias propias más recientes y por último el resto.
export function getRelatedArticles(art, all, limit = 3) {
  const time = (a) => new Date(a.fechaPublicacion || 0).getTime() || 0;
  const enlazadas = art.relacionadas || [];
  const score = (a) => (enlazadas.includes(a.slug) ? 10 : 0) + (a.categoria === art.categoria ? 2 : 0) + (a.esNoticia === true ? 1 : 0);
  return all
    .filter((a) => a.slug !== art.slug)
    .sort((a, b) => score(b) - score(a) || time(b) - time(a))
    .slice(0, limit);
}

export function shareLinks(url, title) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  return [
    { id: "whatsapp", label: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}` },
    { id: "telegram", label: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}` },
    { id: "x", label: "X", href: `https://x.com/intent/tweet?url=${u}&text=${t}` },
    { id: "facebook", label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { id: "bluesky", label: "Bluesky", href: `https://bsky.app/intent/compose?text=${t}%20${u}` },
    { id: "email", label: "Correo", href: `mailto:?subject=${t}&body=${u}` },
  ];
}
