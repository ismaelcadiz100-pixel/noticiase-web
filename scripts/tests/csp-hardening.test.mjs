import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const headers = fs.readFileSync(path.join(ROOT, "public/_headers"), "utf8");
const middleware = fs.readFileSync(path.join(ROOT, "functions/_middleware.js"), "utf8");

test("la CSP principal autoriza únicamente el script anti-flash mediante hash, sin unsafe-inline", () => {
  const match = html.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match, "debe existir el bootstrap anti-flash");
  const hash = crypto.createHash("sha256").update(match[1], "utf8").digest("base64");
  for (const [source, label] of [[headers, "_headers"], [middleware, "middleware"]]) {
    assert.match(source, new RegExp(`'sha256-${hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}'`), label);
    assert.doesNotMatch(source, /script-src[^;]*unsafe-inline/i, label);
  }
});
