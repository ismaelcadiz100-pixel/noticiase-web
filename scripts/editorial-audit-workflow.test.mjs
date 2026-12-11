import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const workflowPath = new URL("../../.github/workflows/editorial-sources-audit.yml", import.meta.url);
const workflow = await readFile(workflowPath, "utf8");

test("la auditoría editorial nueva solo se ejecuta manualmente", () => {
  assert.match(workflow, /^on:\s*\n\s+workflow_dispatch:/m);
  assert.doesNotMatch(workflow, /^\s+(schedule|push|pull_request):/m);
});

test("la auditoría editorial usa permisos de solo lectura y no despliega ni hace commits", () => {
  assert.match(workflow, /permissions:\s*\n\s+contents:\s+read/);
  assert.doesNotMatch(workflow, /contents:\s*write|git push|git commit|wrangler\s+pages\s+deploy|CLOUDFLARE_API_TOKEN/);
});

test("el diagnóstico se conserva como artefacto aunque falle la puerta editorial", () => {
  assert.match(workflow, /id: release[\s\S]*?continue-on-error:\s+true/);
  assert.match(workflow, /actions\/upload-artifact@/);
  assert.match(workflow, /if:\s+always\(\)/);
  assert.match(workflow, /AUDITORIA-EDITORIAL\.md/);
});
