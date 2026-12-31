import test from "node:test";
import assert from "node:assert/strict";
import { amazonEnabled, amazonProductUrl, amazonPromoUrl, AMAZON_PROMOS, amazonTag, AFFILIATE_REL, AMAZON_DISCLOSURE } from "../../src/lib/amazon.js";
import { SITE_CONFIG } from "../../src/config/site.js";

test("Amazon Afiliados con el tag de la web genera enlaces solo con ASIN válido", () => {
  assert.equal(amazonEnabled(SITE_CONFIG), true);
  assert.equal(amazonEnabled({ amazonTag: "" }), false);
  assert.equal(amazonProductUrl("B08N5WRWNW", { amazonTag: "" }), "");
  assert.equal(amazonProductUrl("B08N5WRWNW", SITE_CONFIG), "https://www.amazon.es/dp/B08N5WRWNW?tag=k206-21");
});

test("con tag válido genera el enlace de afiliado de Amazon.es solo para ASIN válidos", () => {
  const on = { amazonTag: "noticiase-21" };
  assert.equal(amazonTag(on), "noticiase-21");
  assert.equal(amazonProductUrl("b08n5wrwnw", on), "https://www.amazon.es/dp/B08N5WRWNW?tag=noticiase-21");
  assert.equal(amazonProductUrl("corto", on), "");
  assert.equal(amazonTag({ amazonTag: "sin-sufijo" }), "");
});

test("los enlaces de afiliado van marcados como sponsored y con el texto de identificación", () => {
  assert.match(AFFILIATE_REL, /sponsored/);
  assert.match(AFFILIATE_REL, /nofollow/);
  assert.match(AMAZON_DISCLOSURE, /afiliado de Amazon/);
});

test("los enlaces de suscripciones llevan siempre el tag y solo salen de la lista admitida", () => {
  for (const key of Object.keys(AMAZON_PROMOS)) {
    const url = new URL(amazonPromoUrl(key, SITE_CONFIG));
    assert.equal(url.searchParams.get("tag"), "k206-21");
    assert.ok(["www.amazon.es", "www.primevideo.com"].includes(url.hostname), url.hostname);
    assert.equal(url.protocol, "https:");
  }
  assert.equal(amazonPromoUrl("audible", { amazonTag: "" }), "");
  assert.equal(amazonPromoUrl("inexistente", SITE_CONFIG), "");
  assert.match(amazonPromoUrl("audible", SITE_CONFIG), /mdp\/discovery\?actionCode=AMSTM1450129210001&tag=k206-21/);
});
