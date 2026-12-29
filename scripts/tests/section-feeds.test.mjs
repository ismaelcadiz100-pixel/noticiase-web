import test from "node:test";
import assert from "node:assert/strict";
import { buildSectionRss, buildSectionFeeds, buildOpml } from "../lib/section-feeds.mjs";
import { SECTIONS } from "../../src/config/sections.js";

const now = new Date("2026-12-18T22:00:00Z");
const section = { slug: "deportes", label: "Deportes", subtitle: "Fútbol & más" };
const items = [
  { id: "a1", titulo: "Gol <final>", fuente: "Marca", enlace: "https://marca.com/x?a=1&b=2", fecha_publicacion: "2026-12-18T21:00:00Z", descripcion: "RESUMEN AJENO", imagen: "https://img/x.jpg" },
  { id: "a2", titulo: "Vieja", fuente: "AS", enlace: "https://as.com/v", fecha_publicacion: "2026-12-10T21:00:00Z" },
];

test("el RSS de sección solo lleva titular, medio, hora y enlace", () => {
  const xml = buildSectionRss({ section, items, baseUrl: "https://noticiase.xyz", now, cutoffMs: now.getTime() - 48 * 3600e3 });
  assert.match(xml, /<title>Gol &lt;final&gt;<\/title>/);
  assert.match(xml, /<link>https:\/\/noticiase\.xyz\/noticia\/a1<\/link>/);
  assert.match(xml, /<source url="https:\/\/marca\.com\/x\?a=1&amp;b=2">Marca<\/source>/);
  assert.match(xml, /rel="self" type="application\/rss\+xml"/);
  assert.doesNotMatch(xml, /RESUMEN AJENO|img\/x\.jpg|enclosure|media:/);
  assert.doesNotMatch(xml, /Vieja/, "las noticias de más de 48 h no entran");
});

test("hay un canal por sección y un OPML con todos", () => {
  const files = buildSectionFeeds({ sections: SECTIONS, itemsBySlug: () => [], baseUrl: "https://noticiase.xyz", now, cutoffMs: 0 });
  for (const s of SECTIONS) assert.ok(files[`${s.slug}.xml`], `falta ${s.slug}`);
  const opml = buildOpml({ sections: SECTIONS, baseUrl: "https://noticiase.xyz", now });
  assert.match(opml, /xmlUrl="https:\/\/noticiase\.xyz\/feed\.xml"/);
  assert.match(opml, /xmlUrl="https:\/\/noticiase\.xyz\/feeds\/deportes\.xml"/);
});

test("el JSON Feed lleva lo mismo que el RSS: titular, medio, hora y enlace, sin resumen ni foto ajenos", async () => {
  const { buildJsonFeed } = await import("../lib/section-feeds.mjs");
  const out = buildJsonFeed({ title: "T", homeUrl: "https://noticiase.xyz/", feedUrl: "https://noticiase.xyz/feed.json", description: "D", items, baseUrl: "https://noticiase.xyz", now, cutoffMs: now.getTime() - 48 * 3600e3 });
  const j = JSON.parse(out);
  assert.equal(j.version, "https://jsonfeed.org/version/1.1");
  assert.equal(j.items.length, 1);
  assert.equal(j.items[0].url, "https://noticiase.xyz/noticia/a1");
  assert.equal(j.items[0].authors[0].name, "Marca");
  assert.doesNotMatch(out, /RESUMEN AJENO|img\/x\.jpg|content_html|image/);
});
