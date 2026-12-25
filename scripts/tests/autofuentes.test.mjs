import test from "node:test";
import assert from "node:assert/strict";
import { LIMITES, emptyAuto, dominioSeguro, anotarMedios, descubrirRss, pareceFeedValido, sondearDominio, planificar, registrarSondeo, feedsDeAuto, anotarTemas, feedsDeTemas, aplicarResultados } from "../lib/autofuentes.mjs";

test("solo dominios públicos con nombre", () => {
  assert.equal(dominioSeguro("https://www.diariodecadiz.es/x"), "diariodecadiz.es");
  for (const malo of ["http://127.0.0.1", "http://localhost", "https://192.168.1.4/", "https://intranet.local", "https://news.google.com", "https://youtube.com/c/x", "javascript:alert(1)", ""]) assert.equal(dominioSeguro(malo), "", malo);
});

test("descubre el RSS por la etiqueta link y por rutas habituales", () => {
  const html = '<head><link rel="alternate" type="application/rss+xml" href="/rss/portada.xml"><link rel="alternate" type="application/rss+xml" href="/comments/feed"></head>';
  const c = descubrirRss(html, "https://ejemplo.es/");
  assert.equal(c[0], "https://ejemplo.es/rss/portada.xml");
  assert.ok(!c.some((u) => /comments/.test(u)));
  assert.ok(c.includes("https://ejemplo.es/feed"));
});

test("un feed válido tiene al menos 3 entradas", () => {
  assert.equal(pareceFeedValido("<rss><item/><item/></rss>"), false);
  assert.equal(pareceFeedValido("<rss><item><title>a</title></item><item></item><item></item></rss>"), true);
});

test("sondeo: devuelve el primer feed válido", async () => {
  const fake = async (url) => {
    if (url === "https://ej.es/") return { ok: true, text: async () => '<link rel="alternate" type="application/rss+xml" href="/rss.xml">' };
    if (url === "https://ej.es/rss.xml") return { ok: true, text: async () => "<rss><item></item><item></item><item></item></rss>" };
    return { ok: false, status: 404, text: async () => "" };
  };
  assert.equal(await sondearDominio("ej.es", { fetchImpl: fake }), "https://ej.es/rss.xml");
  assert.equal(await sondearDominio("otro.es", { fetchImpl: async () => ({ ok: false, status: 404 }) }), "");
});

test("ciclo de vida: candidato, prueba, activa o descartada", () => {
  const st = emptyAuto();
  anotarMedios(st, new Map([["Medio Bueno", 5], ["Medio Flojo", 4], ["Poco Visto", 1]]), new Map([["Medio Bueno", "https://buenos.es"], ["Medio Flojo", "https://flojo.es"], ["Poco Visto", "https://poco.es"]]));
  const plan = planificar(st, 1);
  assert.deepEqual(plan.porSondear.sort(), ["buenos.es", "flojo.es", "poco.es"].filter((d) => st.dominios[d].vistas >= LIMITES.MIN_VISTAS).sort());
  registrarSondeo(st, "buenos.es", "https://buenos.es/feed", 1);
  registrarSondeo(st, "flojo.es", "https://flojo.es/feed", 1);
  const feeds = feedsDeAuto(st, ["buenos.es", "flojo.es"]);
  assert.equal(feeds[0].fuente, "Medio Bueno");
  for (let c = 2; c <= LIMITES.PRUEBA_CICLOS + 1; c++) {
    aplicarResultados(st, new Map([["Auto · Medio Bueno", { ok: true, nuevas: 2 }], ["Auto · Medio Flojo", { ok: true, nuevas: 0 }]]), c, "x");
  }
  assert.equal(st.dominios["buenos.es"].estado, "activa");
  assert.equal(st.dominios["flojo.es"].estado, "descartado");
});

test("un feed automático caído muchos ciclos se descarta, y se reintenta mucho más tarde", () => {
  const st = emptyAuto();
  st.dominios["x.es"] = { medio: "X", vistas: 9, estado: "activa", feedUrl: "https://x.es/feed", ciclos: 30, nuevas: 50 };
  for (let c = 1; c <= LIMITES.FALLOS_MAX; c++) aplicarResultados(st, new Map([["Auto · X", { ok: false, nuevas: 0 }]]), c, "x");
  assert.equal(st.dominios["x.es"].estado, "descartado");
  planificar(st, LIMITES.FALLOS_MAX + LIMITES.REINTENTO_CICLOS);
  assert.equal(st.dominios["x.es"].estado, "nuevo");
});

test("los temas caducan o se quitan si no aportan", () => {
  const st = emptyAuto();
  anotarTemas(st, ["Borrasca", "ab", "12345"], 1);
  assert.deepEqual(Object.keys(st.temas), ["Borrasca"]);
  assert.match(feedsDeTemas(st)[0].url, /when%3A1d|when:1d/);
  for (let c = 2; c <= LIMITES.TEMA_PRUEBA + 1; c++) aplicarResultados(st, new Map([["Auto · tema · Borrasca", { ok: true, nuevas: 0 }]]), c, "x");
  assert.equal(Object.keys(st.temas).length, 0);
});

test("los topes se respetan", () => {
  const st = emptyAuto();
  anotarTemas(st, Array.from({ length: 80 }, (_, i) => `tema numero ${i}`), 1);
  assert.equal(Object.keys(st.temas).length, LIMITES.MAX_TEMAS);
  for (let i = 0; i < 200; i++) st.dominios[`d${i}.es`] = { medio: `D${i}`, vistas: 50, estado: "nuevo" };
  assert.ok(planificar(st, 1).porSondear.length <= LIMITES.MAX_SONDEOS);
});
