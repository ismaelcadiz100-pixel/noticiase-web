import test from "node:test";
import assert from "node:assert/strict";
import { decodeFeedBytes, hasBrokenText, resolveFeedLink } from "../lib/decode-feed.mjs";

const latin1 = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));

test("lee ISO-8859-1 declarado en la cabecera HTTP", () => {
  const out = decodeFeedBytes(latin1("<rss><title>Ejército y vehículos</title></rss>"), "text/xml; charset=iso-8859-1");
  assert.match(out, /Ejército y vehículos/);
});

test("lee ISO-8859-1 declarado solo en el prólogo XML", () => {
  const out = decodeFeedBytes(latin1('<?xml version="1.0" encoding="ISO-8859-1"?><title>Señal aérea</title>'), "text/xml");
  assert.match(out, /Señal aérea/);
});

test("respeta UTF-8 válido aunque la cabecera diga otra cosa", () => {
  const out = decodeFeedBytes(new TextEncoder().encode("Ejército"), "text/xml; charset=iso-8859-1");
  assert.equal(out, "Ejército");
});

test("detecta artículos guardados con acentos rotos", () => {
  assert.equal(hasBrokenText({ titulo: "Ej\uFFFDrcito" }), true);
  assert.equal(hasBrokenText({ titulo: "Ejército", descripcion: "" }), false);
});

test("resuelve enlaces relativos y respeta los absolutos", () => {
  const base = "https://www.defensa.gob.es/comun/rssChannel/rssNotasPrensa.xml";
  assert.equal(resolveFeedLink("../../gabinete/nota.html", base), "https://www.defensa.gob.es/gabinete/nota.html");
  assert.equal(resolveFeedLink("https://ejemplo.es/a", base), "https://ejemplo.es/a");
  assert.equal(resolveFeedLink("", base), "");
});
