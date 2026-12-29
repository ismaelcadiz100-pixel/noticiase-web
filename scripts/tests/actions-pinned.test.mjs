import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("todas las acciones de GitHub están fijadas por SHA de commit", () => {
  const dir = ".github/workflows";
  const sueltas = [];
  for (const f of fs.readdirSync(dir).filter((n) => /\.ya?ml$/.test(n))) {
    for (const l of fs.readFileSync(`${dir}/${f}`, "utf8").split("\n")) {
      const m = /uses:\s*(\S+)@(\S+)/.exec(l);
      if (m && !m[1].startsWith("./") && !/^[0-9a-f]{40}$/.test(m[2])) sueltas.push(`${f}: ${m[1]}@${m[2]}`);
    }
  }
  assert.deepEqual(sueltas, []);
});
