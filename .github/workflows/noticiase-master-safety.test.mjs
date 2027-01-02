import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const workflowDir = path.join(root, ".github", "workflows");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("solo quedan los workflows en uso", () => {
  const ymls = fs.readdirSync(workflowDir).filter((n) => /\.ya?ml$/i.test(n)).sort();
  assert.deepEqual(ymls, [
    "actualizar-web.yml",
    "auditoria-seo.yml",
    "desplegar-cloudflare.yml",
    "desplegar-presencia.yml",
    "editorial-sources-audit.yml",
    "lighthouse-ci.yml",
    "publicar-noticia.yml",
    "quality-check.yml",
    "scheduled-audit.yml",
    "vigilancia-seguridad.yml",
  ]);
});

test("la actualización automática corre cada 2 horas y solo toca .actualizacion con un commit verificado", () => {
  const w = read(".github/workflows/actualizar-web.yml");
  assert.match(w, /cron:\s*"7,17,27,37,47,57 \* \* \* \*"/);
  assert.match(w, /saltar != '1'/);
  assert.match(w, /repos\/\$REPO\/contents\/\.actualizacion/);
  assert.match(w, /gh workflow run quality-check\.yml/);
  assert.doesNotMatch(w, /git push|git commit|secrets\./);
});

test("el aviso a buscadores solo lee el repositorio", () => {
  const w = read(".github/workflows/actualizar-web.yml");
  const job = w.slice(w.indexOf("avisar-buscadores:"));
  assert.match(job, /contents: read/);
  assert.match(job, /ping-indexnow\.mjs/);
  assert.doesNotMatch(job, /contents: write|git push/);
});

test("el control de calidad es de solo lectura", () => {
  const w = read(".github/workflows/quality-check.yml");
  assert.match(w, /test-build:/);
  assert.match(w, /contents: read/);
  assert.doesNotMatch(w, /contents: write|git push/);
});

test("la auditoría editorial no tiene permisos de escritura", () => {
  const w = read(".github/workflows/editorial-sources-audit.yml");
  assert.match(w, /contents: read/);
  assert.doesNotMatch(w, /contents: write|actions: write|git push/i);
});

test("la auditoría programada es de solo lectura y no publica", () => {
  const w = read(".github/workflows/scheduled-audit.yml");
  assert.match(w, /cron:\s*['"]17 6 \* \* 1['"]/);
  assert.match(w, /contents:\s+read/);
  assert.doesNotMatch(w, /contents:\s+write|git push|secrets\./i);
});

test("no se guardan ZIP dentro de .github/workflows", () => {
  const nestedZips = fs.readdirSync(workflowDir).filter((name) => /\.zip$/i.test(name));
  assert.deepEqual(nestedZips, []);
});

test("los workflows usan checkout v7 (el repositorio usa objetos Git SHA-256)", () => {
  for (const name of fs.readdirSync(workflowDir).filter((n) => /\.ya?ml$/i.test(n))) {
    const w = read(`.github/workflows/${name}`);
    assert.doesNotMatch(w, /actions\/checkout@v[1-6]\b/, `${name} usa una versión de checkout que falla con SHA-256`);
  }
});

test("solo el propietario puede publicar noticias desde una incidencia, sin interpolar su texto en el shell", () => {
  const w = read(".github/workflows/publicar-noticia.yml");
  assert.match(w, /github\.event\.issue\.user\.login == github\.repository_owner/);
  assert.match(w, /ISSUE_BODY: \$\{\{ github\.event\.issue\.body \}\}/);
  const uses = w.split("\n").filter((l) => /github\.event\.issue\.(body|title)/.test(l));
  assert.deepEqual(uses.map((l) => l.trim()), ["ISSUE_BODY: ${{ github.event.issue.body }}"]);
});
