import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildArticleJsonLd } from "../../src/lib/ownArticles.js";
import { swgHeadTags, SWG_SCRIPT_URL } from "../../src/lib/swg.js";

test("los artículos declaran el producto de acceso abierto de Reader Revenue Manager", () => {
  const ld = buildArticleJsonLd({ slug: "x", titulo: "T", resumen: "R", fechaPublicacion: "2026-12-20T10:00:00Z", esNoticia: true, autor: "A" }, { baseUrl: "https://noticiase.xyz" });
  const art = ld["@graph"][0];
  assert.equal(art.isAccessibleForFree, true);
  assert.deepEqual(art.isPartOf["@type"], ["CreativeWork", "Product"]);
  assert.equal(art.isPartOf.productID, "CAow2Y_PDA:openaccess");
});

test("el HTML prerenderizado carga swg-basic.js y el arranque sin script en línea", () => {
  const tags = swgHeadTags();
  assert.match(tags, new RegExp(SWG_SCRIPT_URL.replace(/[.\/]/g, "\\$&")));
  assert.match(tags, /src="\/swg-init\.js"/);
  const init = fs.readFileSync(new URL("../../public/swg-init.js", import.meta.url), "utf8");
  assert.match(init, /isPartOfProductId: "CAow2Y_PDA:openaccess"/);
  assert.match(init, /type: "NewsArticle"/);
});

test("la CTA insertada del boletín va al final de cada pieza", async () => {
  const { swgNewsletterCtaHtml } = await import("../../src/lib/swg.js");
  assert.equal(swgNewsletterCtaHtml(), '<div rrm-inline-cta="9a162f88-c453-4b29-b583-7a49b283dc9c"></div>');
  const page = fs.readFileSync(new URL("../../src/pages/Actualidad.jsx", import.meta.url), "utf8");
  assert.match(page, /rrm-inline-cta=\{SITE_CONFIG\.swgNewsletterCtaId\}/);
});
