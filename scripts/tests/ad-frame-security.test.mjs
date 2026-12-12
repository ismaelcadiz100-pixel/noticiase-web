import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const html = fs.readFileSync(path.join(ROOT, "public/ad-frame/index.html"), "utf8");

test("el marco publicitario solo carga el endpoint suministrado para Adsterra", () => {
  assert.match(html, /https:\/\/bauval\.org\/22\//);
  assert.doesNotMatch(html, /highperformanceformat\.com/);
});

test("el marco publicitario exige clave y dimensiones exactas de una unidad permitida", () => {
  assert.match(html, /slot\.adsterraKey\s*===\s*key/);
  assert.match(html, /Number\(allowedSlot\.width\)\s*!==\s*requestedWidth/);
  assert.match(html, /Number\(allowedSlot\.height\)\s*!==\s*requestedHeight/);
});

test("la política CSP permite el script fijo de Adsterra sin unsafe-inline", async () => {
  const crypto = await import("node:crypto");
  const headers = fs.readFileSync(path.join(ROOT, "public/_headers"), "utf8");
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(scriptMatch, "debe existir un único script de control en el marco");
  const hash = crypto.createHash("sha256").update(scriptMatch[1], "utf8").digest("base64");
  const adFramePolicy = headers.split("/ad-frame/*")[1]?.split("\n/")[0] || "";
  assert.match(adFramePolicy, new RegExp(`'sha256-${hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}'`));
  assert.doesNotMatch(adFramePolicy, /script-src[^;]*unsafe-inline/i);
  assert.match(adFramePolicy, /script-src[^;]*https:\/\/bauval\.org/i);
});
