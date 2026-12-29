import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { INFOLINKS_SCRIPT_SRC } from "../../src/lib/infolinks.js";

const headers = fs.readFileSync("public/_headers", "utf8");
const csp = /Content-Security-Policy:\s*(.+)/.exec(headers)[1];
const dir = (name) => (new RegExp(`${name}\\s+([^;]+)`).exec(csp) || [])[1] || "";

test("la CSP deja cargar Infolinks (script https:, conexiones, marcos e imágenes)", () => {
  const host = new URL(INFOLINKS_SCRIPT_SRC).origin;
  assert.ok(/\bhttps:/.test(dir("script-src")) || dir("script-src").includes(host), "script-src debe admitir " + host);
  for (const d of ["connect-src", "frame-src", "img-src"]) assert.match(dir(d), /https:/, d);
  assert.doesNotMatch(csp, /unsafe-eval/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
});

test("las cabeceras no bloquean a buscadores ni a lectores de RSS", () => {
  assert.doesNotMatch(headers, /Cross-Origin-Embedder-Policy/i);
  assert.doesNotMatch(headers, /Cross-Origin-Resource-Policy:\s*same-origin/i);
  assert.doesNotMatch(headers, /X-Robots-Tag:\s*noindex[^\n]*\n[^\n]*\/\*/);
  for (const feed of ["/feed.xml", "/sitemap.xml", "/news-sitemap.xml"]) {
    const bloque = new RegExp(`${feed.replace(/\./g, "\\.")}\\n((?:  .+\\n)+)`).exec(headers);
    assert.ok(bloque, feed);
    assert.match(bloque[1], /Access-Control-Allow-Origin: \*/);
    assert.match(bloque[1], /X-Robots-Tag: all/);
  }
  const robots = fs.readFileSync("public/robots.txt", "utf8");
  for (const bot of ["Googlebot", "Googlebot-News", "Bingbot"]) assert.match(robots, new RegExp(`User-agent: ${bot}\\nAllow: /`));
  assert.doesNotMatch(robots, /User-agent: \*\s*\nDisallow: \/\s*\n/);
});

test("el middleware y _headers dicen lo mismo en las cabeceras clave", () => {
  const mw = fs.readFileSync("functions/_middleware.js", "utf8");
  for (const k of ["Strict-Transport-Security", "Referrer-Policy", "Cross-Origin-Opener-Policy", "Permissions-Policy"]) {
    const a = new RegExp(`${k}:\\s*(.+)`).exec(headers)?.[1]?.trim();
    const b = new RegExp(`h\\.set\\("${k}", "([^"]+)"`).exec(mw)?.[1];
    assert.ok(a && b && a === b, `${k} difiere entre _headers y middleware`);
  }
  const cspMw = /h\.set\("Content-Security-Policy", "([^"]+)"/.exec(mw)[1];
  assert.equal(cspMw.trim(), csp.trim());
});
