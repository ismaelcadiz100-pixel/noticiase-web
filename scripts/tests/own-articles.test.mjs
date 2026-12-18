import test from "node:test";
import assert from "node:assert/strict";
import { buildArticleJsonLd, getRelatedArticles, articleImage, wasUpdated } from "../../src/lib/ownArticles.js";

const base = {
  slug: "pleno-presupuesto-2027",
  titulo: "El Ayuntamiento aprueba el presupuesto de 2027 con más gasto en vivienda",
  resumen: "El pleno aprobó este jueves las cuentas municipales.",
  categoria: "politica",
  etiqueta: "Política",
  autor: "Ismael Recio Romero",
  cargoAutor: "Dirección Editorial",
  fechaPublicacion: "2026-12-17T12:00:00Z",
  fechaActualizacion: "2026-12-17T12:00:00Z",
  imagen: "/og/pleno-presupuesto-2027.png",
  esNoticia: true,
  parrafos: ["Uno dos tres.", "Cuatro cinco."],
  fuentes: [{ nombre: "Acta", url: "https://example.org/acta" }],
};

test("NewsArticle con editor, logo, sección, citas y migas", () => {
  const ld = buildArticleJsonLd(base, { baseUrl: "https://noticiase.xyz", sectionLabel: "Política" });
  const [art, crumbs] = ld["@graph"];
  assert.equal(art["@type"], "NewsArticle");
  assert.equal(art.publisher["@type"], "Organization");
  assert.match(art.publisher.logo.url, /^https:\/\/noticiase\.xyz\/icons\//);
  assert.equal(art.articleSection, "Política");
  assert.deepEqual(art.image, ["https://noticiase.xyz/og/pleno-presupuesto-2027.png"]);
  assert.equal(art.citation[0].url, "https://example.org/acta");
  assert.equal(crumbs["@type"], "BreadcrumbList");
});

test("la foto propia sustituye a la tarjeta automática", () => {
  assert.equal(articleImage({ ...base, foto: { url: "https://example.org/f.jpg" } }), "https://example.org/f.jpg");
  assert.equal(articleImage(base), "/og/pleno-presupuesto-2027.png");
});

test("relacionadas: misma sección primero y sin repetir la actual", () => {
  const all = [
    base,
    { ...base, slug: "otra-tecnologia", categoria: "tecnologia", fechaPublicacion: "2026-12-18T10:00:00Z" },
    { ...base, slug: "otra-politica", fechaPublicacion: "2026-12-10T10:00:00Z" },
  ];
  const rel = getRelatedArticles(base, all, 2).map((a) => a.slug);
  assert.deepEqual(rel, ["otra-politica", "otra-tecnologia"]);
});

test("solo marca «actualizada» si cambió de verdad", () => {
  assert.equal(wasUpdated(base), false);
  assert.equal(wasUpdated({ ...base, fechaActualizacion: "2026-12-17T15:00:00Z" }), true);
});
