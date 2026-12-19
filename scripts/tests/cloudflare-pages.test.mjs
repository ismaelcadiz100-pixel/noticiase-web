import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// Preparación de la migración a Cloudflare Pages: lo que Vercel hace con vercel.json lo hacen
// en Pages public/_headers, public/_redirects, public/_routes.json y functions/_middleware.js.
const read = (file) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
const vercel = JSON.parse(read("vercel.json"));
const headers = read("public/_headers");
const redirects = read("public/_redirects");
const routes = JSON.parse(read("public/_routes.json"));
const middleware = read("functions/_middleware.js");
const workflow = read(".github/workflows/desplegar-cloudflare.yml");

test("las redirecciones de Vercel existen también en Pages (_redirects y middleware)", () => {
  for (const r of vercel.redirects) {
    assert.match(redirects, new RegExp(`^${r.source} ${r.destination} 301$`, "m"), r.source);
    assert.ok(middleware.includes(`pathname === "${r.source}"`), `middleware: ${r.source}`);
  }
});

test("_headers respeta los límites de Pages (100 reglas, 2.000 caracteres por línea)", () => {
  const rules = headers.split("\n").filter((l) => /^(\/|https:)/.test(l));
  assert.ok(rules.length <= 100, `${rules.length} reglas`);
  assert.ok(headers.split("\n").every((l) => l.length <= 2000));
  assert.match(headers, /^https:\/\/:version\.:project\.pages\.dev\/\*\n {2}X-Robots-Tag: noindex, nofollow/m);
});

test("las páginas prerrenderizadas pasan por el middleware para servirse sin barra final", () => {
  for (const ruta of ["/actualidad", "/actualidad/*", "/luz-hoy", "/carburantes", "/boe-hoy", "/euribor-hoy", "/servicios", "/resumen-expres"]) {
    assert.ok(!routes.exclude.includes(ruta), `${ruta} no debe excluirse de Functions`);
  }
  assert.match(middleware, /url\.pathname\.endsWith\("\/"\)[\s\S]*?308/);
});

test("las rutas de la aplicación de vercel.json se sirven con la carcasa en Pages", () => {
  assert.deepEqual(vercel.rewrites.map((r) => r.source), ["/noticia/:id", "/guardados", "/archivo/:dia"]);
  assert.match(middleware, /\\\/noticia\\\/\[\^\/\]\+\$/);
  assert.match(middleware, /\\\/archivo\\\/\[\^\/\]\+\$/);
  assert.match(middleware, /pathname === "\/guardados"/);
});

test("NIF y domicilio solo llegan desde variables del panel de Cloudflare, nunca del repositorio", () => {
  assert.match(middleware, /env\?\.TITULAR_NIF/);
  assert.match(middleware, /env\?\.TITULAR_DOMICILIO/);
  assert.doesNotMatch(workflow, /TITULAR/);
  assert.match(read("src/pages/Legal.jsx"), /fetch\("\/api\/titular"/);
});

test("el despliegue a Cloudflare está apagado hasta que el titular lo active", () => {
  assert.match(workflow, /if: vars\.CLOUDFLARE_PAGES_ACTIVO == 'true'/);
  assert.match(workflow, /secrets\.CLOUDFLARE_API_TOKEN/);
  assert.match(workflow, /npm run fetch-news && npm run build/);
  assert.match(workflow, /NOTICIASE_ARCHIVO_ESTRICTO: "1"/);
  assert.match(workflow, /wrangler@4 pages deploy dist/);
  for (const f of [".github/workflows/actualizar-web.yml", ".github/workflows/publicar-noticia.yml"]) {
    assert.match(read(f), /if: vars\.CLOUDFLARE_PAGES_ACTIVO == 'true'[\s\S]*?gh workflow run desplegar-cloudflare\.yml/, f);
  }
});
