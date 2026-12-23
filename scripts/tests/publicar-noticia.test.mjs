import test from "node:test";
import assert from "node:assert/strict";
import { parseIssueForm, buildArticle, slugify } from "../publicar-noticia.mjs";

const body = `### Titular

El Ayuntamiento aprueba el presupuesto de 2027 con más gasto en vivienda

### Entradilla

El pleno aprobó este jueves las cuentas municipales con 12 votos a favor y 9 en contra.

### Sección

politica

### Texto

Primer párrafo con los hechos.

Segundo párrafo con el contexto.

### Claves (opcional)

- Más dinero para vivienda
- Aprobado por mayoría

### Fuentes

Acta del pleno | https://example.org/acta
BOP | https://example.org/bop`;

test("lee la incidencia y crea una noticia propia válida", () => {
  const fields = parseIssueForm(body);
  const { article, errors } = buildArticle(fields, { now: new Date("2026-12-17T12:00:00Z") });
  assert.equal(errors, undefined);
  assert.equal(article.esNoticia, true);
  assert.equal(article.categoria, "politica");
  assert.equal(article.parrafos.length, 2);
  assert.deepEqual(article.claves, ["Más dinero para vivienda", "Aprobado por mayoría"]);
  assert.equal(article.fuentes[1].url, "https://example.org/bop");
  assert.equal(article.fechaPublicacion, "2026-12-17T12:00:00Z");
  assert.match(article.slug, /^el-ayuntamiento-aprueba-el-presupuesto/);
});

test("rechaza fuentes sin enlace y secciones inexistentes", () => {
  const bad = body.replace("politica", "inventada").replace("https://example.org/bop", "no-es-url");
  const { errors } = buildArticle(parseIssueForm(bad));
  assert.ok(errors.some((e) => e.includes("inventada")));
  assert.ok(errors.some((e) => e.includes("Fuente mal escrita")));
});

test("el slug quita acentos y no repite uno existente", () => {
  assert.equal(slugify("Ñandú: ¿Qué pasó en Cádiz?"), "nandu-que-paso-en-cadiz");
  const { article } = buildArticle(parseIssueForm(body), {
    now: new Date("2026-12-17T12:00:00Z"),
    existingSlugs: new Set([slugify("El Ayuntamiento aprueba el presupuesto de 2027 con más gasto en vivienda")]),
  });
  assert.match(article.slug, /-2026-12-17$/);
});

test("acepta una foto propia con pie y la exige con autoría", () => {
  const withFoto = body.replace("### Fuentes", "### Foto (opcional)\n\nhttps://example.org/foto.jpg\n\n### Pie de foto y autoría\n\nPleno municipal. Foto: Ismael\n\n### Licencia de la foto\n\nPropia\n\n### Fuentes");
  const { article, errors } = buildArticle(parseIssueForm(withFoto));
  assert.equal(errors, undefined);
  assert.deepEqual(article.foto, { url: "https://example.org/foto.jpg", pie: "Pleno municipal. Foto: Ismael", licencia: "Propia" });

  const sinPie = body.replace("### Fuentes", "### Foto (opcional)\n\nhttps://example.org/foto.jpg\n\n### Fuentes");
  assert.ok(buildArticle(parseIssueForm(sinPie)).errors.some((e) => e.includes("pie de foto")));

  const http = withFoto.replace("https://example.org/foto.jpg", "http://example.org/foto.jpg");
  assert.ok(buildArticle(parseIssueForm(http)).errors.some((e) => e.includes("https://")));
});

test("una foto ajena exige licencia libre y página de origen", () => {
  const base = body.replace("### Fuentes", "### Foto (opcional)\n\nhttps://upload.wikimedia.org/a.jpg\n\n### Pie de foto y autoría\n\nPuerto. Foto: Ana Pérez\n\n### Licencia de la foto\n\nCC BY-SA 4.0\n\n### Fuentes");
  assert.ok(buildArticle(parseIssueForm(base)).errors.some((e) => e.includes("página de origen")));
  const ok = buildArticle(parseIssueForm(base.replace("### Fuentes", "### Página de origen de la foto\n\nhttps://commons.wikimedia.org/wiki/File:A.jpg\n\n### Fuentes")));
  assert.equal(ok.article.foto.origen, "https://commons.wikimedia.org/wiki/File:A.jpg");
  const copiada = base.replace("CC BY-SA 4.0", "Todos los derechos reservados");
  assert.ok(buildArticle(parseIssueForm(copiada)).errors.some((e) => e.includes("licencia")));
});
