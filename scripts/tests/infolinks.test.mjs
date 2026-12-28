import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { infolinksEnabled, infolinksPid, loadInfolinks, INFOLINKS_SCRIPT_SRC } from "../../src/lib/infolinks.js";
import { SITE_CONFIG } from "../../src/config/site.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

function fakeDoc() {
  const nodes = [];
  return { nodes, getElementById: (id) => nodes.find((n) => n.id === id) || null, createElement: () => ({}), head: { appendChild: (n) => nodes.push(n) } };
}

test("Infolinks apagado sin ID y no carga nada", () => {
  const off = { infolinksPid: 0 };
  assert.equal(infolinksEnabled(off), false);
  const doc = fakeDoc(); const win = {};
  assert.equal(loadInfolinks(off, doc, win), false);
  assert.equal(doc.nodes.length, 0);
});

test("Infolinks con ID carga su script una sola vez y fija pid/wsid", () => {
  const on = { infolinksPid: 3450974, infolinksWsid: 0 };
  const doc = fakeDoc(); const win = {};
  assert.equal(loadInfolinks(on, doc, win), true);
  assert.equal(loadInfolinks(on, doc, win), false);
  assert.equal(doc.nodes.length, 1);
  assert.equal(doc.nodes[0].src, INFOLINKS_SCRIPT_SRC);
  assert.equal(win.infolinks_pid, 3450974);
  assert.equal(win.infolinks_wsid, 0);
});

test("el script de Infolinks no está en index.html: se carga siempre desde el contexto, sin esperar al consentimiento (decisión del titular, 24/12)", () => {
  assert.doesNotMatch(read("index.html"), /infolinks/i);
  assert.ok(infolinksPid(SITE_CONFIG) > 0);
  const ctx = read("src/context/ConsentContext.jsx");
  assert.match(ctx, /useEffect\(\(\) => \{\s*loadInfolinks\(\);\s*\}, \[\]\)/);
});

