import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const workflowPath = path.join(process.cwd(), '.github/workflows/lighthouse-ci.yml');
const workflow = fs.readFileSync(workflowPath, 'utf8');

test('la auditoría Lighthouse dispone de tiempo suficiente para todas las rutas móviles', () => {
  assert.match(workflow, /^\s*timeout-minutes:\s*25\s*$/m);
  assert.match(workflow, /timeout-minutes:\s*20/);
});

test('las ejecuciones Lighthouse concurrentes no se cancelan entre sí', () => {
  assert.match(workflow, /concurrency:/);
  assert.match(workflow, /cancel-in-progress:\s*false/);
});

test('el workflow conserva evidencias aunque Lighthouse termine con error', () => {
  assert.match(workflow, /if:\s*always\(\)/);
  assert.match(workflow, /actions\/upload-artifact@/);
  assert.match(workflow, /\.lighthouseci\//);
});
