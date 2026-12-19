import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (file) => fs.readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
const config = JSON.parse(read("vercel.json"));
const rule = (source) => config.headers.find((item) => item.source === source);
const value = (source, key) => rule(source)?.headers.find((h) => h.key === key)?.value;

test("Vercel recoge noticias actuales antes de compilar con la puerta de publicación", () => {
  assert.equal(config.buildCommand, "npm run fetch-news && npm run build");
  assert.equal(config.outputDirectory, "dist");
});

test("Vercel aplica las mismas políticas de seguridad que public/_headers", () => {
  const headers = read("public/_headers");
  for (const source of ["/((?!ad-frame).*)", "/ad-frame/(.*)"]) {
    const csp = value(source, "Content-Security-Policy");
    assert.ok(csp && headers.includes(csp), `CSP distinta en ${source}`);
  }
  assert.equal(value("/ads.config.json", "Access-Control-Allow-Origin"), "*");
});

test("las rutas sin página propia van a la aplicación y el resto da 404", () => {
  assert.deepEqual(config.rewrites.map((r) => r.source), ["/noticia/:id", "/guardados", "/archivo/:dia"]);
  assert.match(read("public/404.html"), /noindex/);
});

test("la actualización programada crea un commit verificado por la API y no usa claves", () => {
  const workflow = read(".github/workflows/actualizar-web.yml");
  assert.match(workflow, /cron: "17 \*\/2 \* \* \*"/);
  assert.match(workflow, /--method PUT "repos\/\$REPO\/contents\/\.actualizacion"/);
  assert.doesNotMatch(workflow, /secrets\.|git push|git commit|author\[|committer\[/);
  assert.match(workflow, /actions: write/);
  assert.match(workflow, /gh workflow run quality-check\.yml --repo "\$REPO" --ref main/);
  assert.match(read(".github/workflows/quality-check.yml"), /workflow_dispatch:[\s\S]*\n  test-build:/);
});
