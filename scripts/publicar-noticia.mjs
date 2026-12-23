/**
 * Convierte el cuerpo de una incidencia «Nueva noticia propia» en una entrada de
 * src/data/noticias-propias.json.
 *
 * Uso: ISSUE_BODY="..." node scripts/publicar-noticia.mjs <ruta-json-entrada> <ruta-json-salida>
 * Escribe el slug publicado en la salida estándar.
 */
import fs from "node:fs";
import { SECTIONS } from "../src/config/sections.js";

const LABELS = {
  titulo: "Titular",
  resumen: "Entradilla",
  categoria: "Sección",
  cuerpo: "Texto",
  claves: "Claves (opcional)",
  foto: "Foto (opcional)",
  pie: "Pie de foto y autoría",
  licencia: "Licencia de la foto",
  origen: "Página de origen de la foto",
  fuentes: "Fuentes",
};

// Solo licencias que permiten reutilizar la foto con atribución, o foto propia / con permiso expreso.
export const LICENCIA_OK = /^(propia|cc0(\s+1\.0)?|cc by(-sa)?\s+[1-4]\.0|dominio p[uú]blico|permiso expreso del autor)$/i;

export function parseIssueForm(body) {
  const out = {};
  const parts = String(body || "").replace(/\r\n/g, "\n").split(/^### /m).slice(1);
  for (const part of parts) {
    const nl = part.indexOf("\n");
    const label = (nl === -1 ? part : part.slice(0, nl)).trim();
    let value = (nl === -1 ? "" : part.slice(nl + 1)).trim();
    if (value === "_No response_") value = "";
    const key = Object.keys(LABELS).find((k) => LABELS[k] === label);
    if (key) out[key] = value;
  }
  return out;
}

export function slugify(text) {
  const base = String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return base || "noticia";
}

const clean = (s) => String(s || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();

export function buildArticle(fields, { now = new Date(), existingSlugs = new Set() } = {}) {
  const titulo = clean(fields.titulo).replace(/\s+/g, " ");
  const resumen = clean(fields.resumen).replace(/\s+/g, " ");
  const categoria = clean(fields.categoria);
  const parrafos = clean(fields.cuerpo).split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
  const claves = clean(fields.claves).split("\n").map((l) => l.replace(/^[-*•]\s*/, "").trim()).filter(Boolean).slice(0, 6);
  const fuentes = clean(fields.fuentes)
    .split("\n")
    .map((l) => l.replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean)
    .map((l) => {
      const [nombre, url] = l.split("|").map((x) => x.trim());
      return { nombre, url };
    });

  const fotoUrl = clean(fields.foto).split(/\s+/)[0] || "";
  const pie = clean(fields.pie).replace(/\s+/g, " ");

  const licencia = clean(fields.licencia).replace(/\s+/g, " ");
  const origen = clean(fields.origen).split(/\s+/)[0] || "";
  const propia = /^propia$/i.test(licencia);

  const errors = [];
  if (fotoUrl && !LICENCIA_OK.test(licencia)) errors.push("Si pones foto, indica su licencia: «Propia», «CC0», «CC BY 4.0», «CC BY-SA 4.0», «Dominio público» o «Permiso expreso del autor».");
  if (fotoUrl && !propia && !/^https:\/\/[^\s"<>]+$/i.test(origen)) errors.push("Si la foto no es tuya, pon la página de origen (https://…) donde se ve su autor y su licencia.");
  if (fotoUrl && !/^https:\/\/[^\s"<>]+$/i.test(fotoUrl)) errors.push("La foto debe ser una dirección que empiece por https://");
  if (fotoUrl && !pie) errors.push("Si pones foto, escribe el pie de foto con su autoría (por ejemplo: «Foto: Ismael»).");
  if (titulo.length < 20 || titulo.length > 140) errors.push("El titular debe tener entre 20 y 140 caracteres.");
  if (resumen.length < 40) errors.push("La entradilla es demasiado corta (mínimo 40 caracteres).");
  if (!SECTIONS.some((s) => s.slug === categoria)) errors.push(`La sección «${categoria}» no existe.`);
  if (parrafos.length < 2) errors.push("El texto necesita al menos dos párrafos (sepáralos con una línea en blanco).");
  if (fuentes.length === 0) errors.push("Falta al menos una fuente.");
  for (const f of fuentes) {
    if (!f.nombre || !/^https?:\/\/[^\s"<>]+$/i.test(f.url || "")) {
      errors.push(`Fuente mal escrita: «${f.nombre || ""} | ${f.url || ""}». Formato: Nombre | https://direccion`);
    }
  }
  if (errors.length) return { errors };

  let slug = slugify(titulo);
  if (existingSlugs.has(slug)) slug = `${slug}-${now.toISOString().slice(0, 10)}`;
  let n = 2;
  while (existingSlugs.has(slug)) slug = `${slugify(titulo)}-${n++}`;

  const words = parrafos.join(" ").split(/\s+/).length;
  const iso = now.toISOString().replace(/\.\d{3}Z$/, "Z");
  const section = SECTIONS.find((s) => s.slug === categoria);
  return {
    article: {
      slug,
      titulo,
      resumen,
      categoria,
      etiqueta: section?.label || "Actualidad",
      autor: "Ismael Recio Romero",
      cargoAutor: "Dirección Editorial · NOTICIASE 24 H",
      fechaPublicacion: iso,
      fechaActualizacion: iso,
      tiempoLectura: `${Math.max(1, Math.round(words / 200))} min`,
      imagen: `/og/${slug}.png`,
      ...(fotoUrl ? { foto: { url: fotoUrl, pie, licencia, ...(origen && !propia ? { origen } : {}) } } : {}),
      esNoticia: true,
      claves,
      parrafos,
      fuentes,
    },
  };
}

async function main() {
  const [inPath, outPath] = process.argv.slice(2);
  if (!inPath || !outPath) throw new Error("Uso: node scripts/publicar-noticia.mjs <entrada.json> <salida.json>");
  const current = JSON.parse(fs.readFileSync(inPath, "utf8"));
  const { ALL_ARTICLES: ACTUALIDAD_ARTICLES } = await import("./lib/all-articles.mjs");
  const existingSlugs = new Set([...ACTUALIDAD_ARTICLES, ...current].map((a) => a.slug));
  const { article, errors } = buildArticle(parseIssueForm(process.env.ISSUE_BODY), { existingSlugs });
  if (errors) {
    fs.writeFileSync(process.env.ERRORS_FILE || "/dev/stderr", errors.map((e) => `- ${e}`).join("\n") + "\n");
    process.exitCode = 2;
    return;
  }
  fs.writeFileSync(outPath, JSON.stringify([article, ...current], null, 2) + "\n");
  console.log(article.slug);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
