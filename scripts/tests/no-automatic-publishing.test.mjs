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

test("la actualización automática no despliega por su cuenta: solo marca main y Vercel compila", () => {
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/actualizar-web.yml"), "utf8");
  assert.doesNotMatch(workflow, /wrangler|vercel deploy|git push/);
  assert.match(workflow, /\.actualizacion/);
});

test("la ingesta consulta los indicadores españoles una sola vez", () => {
  const ingester = fs.readFileSync(path.join(root, "scripts/fetch-news.mjs"), "utf8");
  assert.match(ingester, /refreshSpainUtilities\(\)/);
});
