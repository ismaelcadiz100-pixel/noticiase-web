import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("la auditoría editorial no tiene permisos de escritura ni despliega", () => {
  const w = read(".github/workflows/editorial-sources-audit.yml");
  assert.match(w, /contents: read/);
  assert.doesNotMatch(w, /contents: write|actions: write|git push|wrangler pages deploy/i);
});

test("el importador de ZIP no escribe en main ni despacha despliegues", () => {
  const w = read(".github/workflows/import-zip.yml");
  assert.match(w, /contents: read/);
  assert.doesNotMatch(w, /contents: write|actions: write|git push|git commit|wrangler pages deploy|deploy-cloudflare-pages\.yml\/dispatches/);
});

test("el despliegue requiere despacho manual y SHA completo aprobado", () => {
  const w = read(".github/workflows/deploy-cloudflare-pages.yml");
  assert.match(w, /workflow_dispatch/);
  assert.match(w, /approved_commit_sha/);
  assert.match(w, /git rev-parse HEAD/);
  assert.doesNotMatch(w, /^\s+push:/m);
});

test("la auditoría programada es de solo lectura y no publica", () => {
  const w = read(".github/workflows/scheduled-audit.yml");
  assert.match(w, /cron:\s*['"]17 6 \* \* 1['"]/);
  assert.match(w, /contents:\s+read/);
  assert.doesNotMatch(w, /contents:\s+write|wrangler pages deploy|git push|secrets\./i);
});

test("la actualización editorial solo genera un artefacto temporal y no escribe ni publica", () => {
  const w = read(".github/workflows/update-news.yml");
  assert.match(w, /contents: read/);
  assert.match(w, /actions\/upload-artifact/);
  assert.doesNotMatch(w, /contents: write|actions: write|git push|git commit|wrangler pages deploy|deploy-cloudflare-pages\.yml\/dispatches/);
});
test("el resumen de despliegue registra el SHA aprobado explícitamente", () => {
  const w = read(".github/workflows/deploy-cloudflare-pages.yml");
  assert.match(w, /- name: Resumen[\s\S]*?APPROVED_COMMIT_SHA: \$\{\{ inputs\.approved_commit_sha \}\}/);
  assert.match(w, /SHA aprobado: \$APPROVED_COMMIT_SHA/);
});



test("el despliegue acepta SHA-1 de 40 y SHA-256 de 64 caracteres, y rechaza longitudes parciales", () => {
  const w = read(".github/workflows/deploy-cloudflare-pages.yml");
  const pattern = w.match(/APPROVED_COMMIT_SHA"\s*=~\s*(\^\S+)/)?.[1];
  assert.ok(pattern, "debe existir un patrón explícito de validación del SHA aprobado");
  const sha = new RegExp(pattern);
  assert.equal(sha.test("a".repeat(40)), true, "acepta SHA-1 completo");
  assert.equal(sha.test("b".repeat(64)), true, "acepta SHA-256 completo");
  assert.equal(sha.test("c".repeat(39)), false, "rechaza SHA truncado");
  assert.equal(sha.test("d".repeat(41)), false, "rechaza longitud intermedia");
  assert.equal(sha.test("e".repeat(63)), false, "rechaza SHA-256 truncado");
  assert.equal(sha.test("f".repeat(65)), false, "rechaza SHA demasiado largo");
});


test("no se guardan ZIP históricos dentro de .github/workflows", () => {
  const workflowDir = path.join(root, ".github", "workflows");
  const nestedZips = fs.readdirSync(workflowDir).filter((name) => /\.zip$/i.test(name));
  assert.deepEqual(nestedZips, [], "los ZIP de trabajo deben permanecer fuera de la carpeta de workflows");
});


test("el build de ZIP registra la huella exacta del candidato y el formato de objetos Git", () => {
  const w = read(".github/workflows/NOTICIASE-BUILD-VITE-CANDIDATO-2026-12-11.yml");
  assert.match(w, /sha256sum[^\n]*ZIP_NAME/);
  assert.match(w, /CANDIDATE_ZIP_SHA256:\s*\$\{\{ steps\.candidate\.outputs\.sha256 \}\}/);
  assert.match(w, /SHA-256 ZIP candidato: \$CANDIDATE_ZIP_SHA256/);
  assert.match(w, /rev-parse --show-object-format/);
  assert.match(w, /Git object format:/);
});
