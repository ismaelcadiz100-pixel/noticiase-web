import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

 test("la ingesta RSS no llama a la difusión social ni envía alertas", () => {
  const source = fs.readFileSync(path.join(root, "scripts/fetch-news.mjs"), "utf8");
  assert.doesNotMatch(source, /runSyndicationAndAlerts|syndicate-social\.mjs/);
 });

test("la automatización editorial no despacha ni ejecuta un despliegue", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/update-news.yml"), "utf8");
  assert.doesNotMatch(workflow, /gh workflow run deploy-cloudflare-pages\.yml|wrangler pages deploy/);
 });

test("la validación remota del ZIP es de solo lectura y no despliega", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/validate-candidate-zip.yml"), "utf8");
  assert.match(workflow, /contents: read/);
  assert.doesNotMatch(workflow, /contents: write|actions: write|wrangler pages deploy|git push/);
 });


test("el importador valida el candidato de forma aislada y no modifica main", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/import-zip.yml"), "utf8");
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /npm run validate-release/);
  assert.match(workflow, /npm run test:release-gate/);
  assert.doesNotMatch(workflow, /contents: write|actions: write|rsync -a --delete|git push|git commit|wrangler pages deploy|workflow_dispatch.*deploy/i);
});

test("el importador no solicita una segunda actualización editorial ni permisos de escritura", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/import-zip.yml"), "utf8");
  assert.doesNotMatch(workflow, /request-editorial|gh workflow run update-news\.yml|actions: write|contents: write/);
});


test("la actualización editorial no duplica la consulta de indicadores españoles", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/update-news.yml"), "utf8");
  const ingester = fs.readFileSync(path.join(root, "scripts/fetch-news.mjs"), "utf8");
  assert.match(ingester, /refreshSpainUtilities\(\)/);
  assert.doesNotMatch(workflow, /npm run fetch-spain/);
});

test("el despliegue Pages queda serializado con los escritores de main y fija el SHA aprobado", () => {
  const deploy = fs.readFileSync(path.join(root, ".github/workflows/deploy-cloudflare-pages.yml"), "utf8");
  const importer = fs.readFileSync(path.join(root, ".github/workflows/import-zip.yml"), "utf8");
  const updater = fs.readFileSync(path.join(root, ".github/workflows/update-news.yml"), "utf8");
  assert.match(deploy, /approved_commit_sha/);
  assert.match(deploy, /ref: \$\{\{ inputs\.approved_commit_sha \}\}/);
  assert.match(deploy, /APPROVED_COMMIT_SHA.*GITHUB_SHA/s);
  assert.match(deploy, /git rev-parse HEAD/);
  assert.match(deploy, /--commit-hash="\$\{\{ inputs\.approved_commit_sha \}\}"/);
  const getGroup = (text) => text.match(/group:\s*([^\s]+)/)?.[1];
  assert.equal(getGroup(deploy), getGroup(importer));
  assert.equal(getGroup(deploy), getGroup(updater));
});

test("la actualización editorial es de solo lectura y no escribe en main ni despliega", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/update-news.yml"), "utf8");
  assert.match(workflow, /contents: read/);
  assert.doesNotMatch(workflow, /contents: write|actions: write|git push|git commit|wrangler pages deploy|deploy-cloudflare-pages\.yml\/dispatches/);
  assert.match(workflow, /actions\/upload-artifact/);
});
