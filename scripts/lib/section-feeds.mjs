/**
 * RSS 2.0 por sección y OPML con todos los canales de NOTICIASE.
 * Regla editorial (PR 26): de los medios ajenos solo se publica titular, medio, hora y enlace.
 * Nunca resúmenes ni fotos de otros medios.
 */
export const SECTION_FEED_MAX_ITEMS = 60;

const escXml = (value) => String(value ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&apos;");

import { GENERAL_FEEDS, sectionFeedPath } from "../../src/lib/feedLinks.js";

export { GENERAL_FEEDS, sectionFeedPath };

export function buildSectionRss({ section, items, baseUrl, now, isExcluded = () => false, cutoffMs = 0 }) {
  const nowMs = now.getTime();
  const selected = (Array.isArray(items) ? items : [])
    .filter((item) => item && item.id && item.titulo && !isExcluded(item))
    .filter((item) => {
      const published = new Date(item.fecha_publicacion || "").getTime();
      return Number.isFinite(published) && published >= cutoffMs && published <= nowMs + 10 * 60 * 1000;
    })
    .slice(0, SECTION_FEED_MAX_ITEMS);

  const selfUrl = `${baseUrl}${sectionFeedPath(section.slug)}`;
  const itemsXml = selected.map((item) => {
    const loc = `${baseUrl}/noticia/${item.id}`;
    return [
      "    <item>",
      `      <title>${escXml(item.titulo)}</title>`,
      `      <link>${escXml(loc)}</link>`,
      `      <guid isPermaLink="true">${escXml(loc)}</guid>`,
      `      <pubDate>${new Date(item.fecha_publicacion).toUTCString()}</pubDate>`,
      `      <category>${escXml(section.label)}</category>`,
      `      <source url="${escXml(item.enlace || loc)}">${escXml(item.fuente)}</source>`,
      `      <description>${escXml(`Fuente: ${item.fuente}`)}</description>`,
      "    </item>",
    ].join("\n");
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(`NOTICIASE 24 H — ${section.label}`)}</title>
    <link>${escXml(`${baseUrl}/${section.slug}`)}</link>
    <description>${escXml(`${String(section.subtitle || "").replace(/[.\s]+$/, "")}. Titulares con medio, hora y enlace a la fuente original.`)}</description>
    <language>es-es</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <ttl>60</ttl>
    <atom:link href="${escXml(selfUrl)}" rel="self" type="application/rss+xml" />
${itemsXml ? `${itemsXml}\n` : ""}  </channel>
</rss>
`;
}


export function buildOpml({ sections, baseUrl, now }) {
  const outline = (title, xmlUrl, htmlUrl) =>
    `      <outline type="rss" text="${escXml(title)}" title="${escXml(title)}" xmlUrl="${escXml(xmlUrl)}" htmlUrl="${escXml(htmlUrl)}" />`;
  const general = GENERAL_FEEDS.map((f) => outline(f.title, `${baseUrl}${f.path}`, `${baseUrl}/`)).join("\n");
  const bySection = sections
    .map((s) => outline(`NOTICIASE — ${s.label}`, `${baseUrl}${sectionFeedPath(s.slug)}`, `${baseUrl}/${s.slug}`))
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>NOTICIASE 24 H — Todos los canales RSS</title>
    <dateCreated>${now.toUTCString()}</dateCreated>
    <ownerName>NOTICIASE 24 H</ownerName>
  </head>
  <body>
    <outline text="NOTICIASE general" title="NOTICIASE general">
${general}
    </outline>
    <outline text="NOTICIASE por secciones" title="NOTICIASE por secciones">
${bySection}
    </outline>
  </body>
</opml>
`;
}

/** Devuelve { "<archivo>": contenido } para escribir en public/feeds/. */
export function buildSectionFeeds({ sections, itemsBySlug, baseUrl, now, isExcluded, cutoffMs }) {
  const files = {};
  for (const section of sections) {
    files[`${section.slug}.xml`] = buildSectionRss({
      section,
      items: itemsBySlug(section.slug),
      baseUrl,
      now,
      isExcluded,
      cutoffMs,
    });
  }
  files["noticiase.opml"] = buildOpml({ sections, baseUrl, now });
  return files;
}

/** JSON Feed 1.1 (https://jsonfeed.org/version/1.1): mismo contenido y misma regla que el RSS (solo titular, medio, hora y enlace). */
export function buildJsonFeed({ title, homeUrl, feedUrl, description, items, baseUrl, now, isExcluded = () => false, cutoffMs = 0, max = 120 }) {
  const nowMs = now.getTime();
  const selected = (Array.isArray(items) ? items : [])
    .filter((item) => item && item.id && item.titulo && !isExcluded(item))
    .filter((item) => {
      const published = new Date(item.fecha_publicacion || "").getTime();
      return Number.isFinite(published) && published >= cutoffMs && published <= nowMs + 10 * 60 * 1000;
    })
    .slice(0, max);
  return JSON.stringify({
    version: "https://jsonfeed.org/version/1.1",
    title,
    home_page_url: homeUrl,
    feed_url: feedUrl,
    description,
    language: "es-ES",
    items: selected.map((item) => ({
      id: `${baseUrl}/noticia/${item.id}`,
      url: `${baseUrl}/noticia/${item.id}`,
      title: item.titulo,
      date_published: new Date(item.fecha_publicacion).toISOString(),
      tags: [item.categoria].filter(Boolean),
      authors: item.fuente ? [{ name: item.fuente }] : undefined,
      external_url: item.enlace || undefined
    }))
  }, null, 2) + "\n";
}
