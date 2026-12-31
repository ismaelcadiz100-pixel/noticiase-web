import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildArticleJsonLd } from "../../src/lib/ownArticles.js";
import { SWG_SCRIPT_URL } from "../../src/lib/swg.js";

test("los artículos declaran el producto de acceso abierto de Reader Revenue Manager", () => {
  const ld = buildArticleJsonLd({ slug: "x", titulo: "T", resumen: "R", fechaPublicacion: "2026-12-20T10:00:00Z", esNoticia: true, autor: "A" }, { baseUrl: "https://noticiase.xyz" });
  const art = ld["@graph"][0];
  assert.equal(art.isAccessibleForFree, true);
  assert.deepEqual(art.isPartOf["@type"], ["CreativeWork", "Product"]);
  assert.equal(art.isPartOf.productID, "CAow2Y_PDA:openaccess");
});

test("swg-basic.js se carga desde React con la pieza ya pintada, no en el HTML prerenderizado", () => {
  const prerender = fs.readFileSync(new URL("../prerender.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(prerender, /swgHeadTags|swgNewsletterCtaHtml/);
  const page = fs.readFileSync(new URL("../../src/pages/Actualidad.jsx", import.meta.url), "utf8");
  assert.match(page, /loadSwgBasic\(\)/);
  assert.ok(SWG_SCRIPT_URL.startsWith("https://news.google.com/"));
  const init = fs.readFileSync(new URL("../../public/swg-init.js", import.meta.url), "utf8");
  assert.match(init, /isPartOfProductId: "CAow2Y_PDA:openaccess"/);
  assert.match(init, /type: "NewsArticle"/);
});

test("la CTA insertada del boletín va al final de cada pieza", async () => {
  const { swgNewsletterCtaHtml } = await import("../../src/lib/swg.js");
  assert.equal(swgNewsletterCtaHtml(), '<div rrm-inline-cta="f7e6c9b7-3541-49a9-baae-9badc66cf161"></div>');
  const page = fs.readFileSync(new URL("../../src/pages/Actualidad.jsx", import.meta.url), "utf8");
  assert.match(page, /rrm-inline-cta=\{SITE_CONFIG\.swgNewsletterCtaId\}/);
});
