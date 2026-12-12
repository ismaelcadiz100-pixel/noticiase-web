import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const packageJson = JSON.parse(read("package.json"));

test("la compilación normal aplica sintaxis, integridad editorial y puerta de frescura antes de Vite", () => {
  const preflight = packageJson.scripts["prebuild:release"] || "";
  const build = packageJson.scripts.build || "";
  const required = ["npm run check:syntax", "npm run validate-data", "npm run validate-release"];
  let previous = -1;
  for (const command of required) {
    const position = preflight.indexOf(command);
    assert.ok(position > previous, `prebuild:release debe ejecutar ${command} en el orden esperado`);
    previous = position;
  }
  assert.match(build, /npm run prebuild:release/);
  assert.ok(build.indexOf("npm run prebuild:release") < build.indexOf("vite build"));
});

test("el build de diagnóstico existe y queda separado del build de producción", () => {
  const previewBuild = packageJson.scripts["build:preview"] || "";
  assert.match(previewBuild, /vite build/);
  assert.match(previewBuild, /scripts\/prerender\.mjs/);
  assert.doesNotMatch(previewBuild, /wrangler|pages deploy|vercel deploy/i);
});

test("los workflows de publicación usan siempre la compilación protegida", () => {
  for (const file of [
    ".github/workflows/deploy-cloudflare-pages.yml",
    ".github/workflows/import-zip.yml",
    ".github/workflows/update-news.yml",
  ]) {
    const workflow = read(file);
    assert.match(workflow, /npm run build(?:\s|$)/, `${file} debe usar npm run build protegido`);
    assert.doesNotMatch(workflow, /npm run build:preview/, `${file} no puede usar el build de diagnóstico`);
  }
});

test("los workflows de diagnóstico usan la compilación de preview y nunca despliegan", () => {
  for (const file of [
    ".github/workflows/quality-check.yml",
    ".github/workflows/lighthouse-ci.yml",
    ".github/workflows/scheduled-audit.yml",
    ".github/workflows/noticiase-master-autonomous.yml",
    ".github/workflows/validate-candidate-zip.yml",
    ".github/workflows/editorial-sources-audit.yml",
  ]) {
    const workflow = read(file);
    assert.match(workflow, /npm run build:preview/, `${file} debe poder compilar para diagnóstico sin liberar producción`);
    assert.doesNotMatch(workflow, /wrangler\s+pages\s+deploy|vercel\s+deploy/i);
  }
});
