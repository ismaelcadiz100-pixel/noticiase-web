import test from "node:test";
import assert from "node:assert/strict";
import { esHostNoPublico, leerLimitado } from "../lib/safe-fetch.mjs";

test("detecta destinos no públicos", () => {
  for (const u of ["http://127.0.0.1/x", "http://169.254.169.254/latest", "http://10.0.0.5/", "http://192.168.1.1/", "http://localhost/", "http://[::1]/", "http://foo.internal/", "not a url"]) assert.equal(esHostNoPublico(u), true, u);
  for (const u of ["https://www.boe.es/rss", "https://news.google.com/rss"]) assert.equal(esHostNoPublico(u), false, u);
});

test("corta respuestas que superan el límite", async () => {
  const grande = new Response(new Uint8Array(2000));
  await assert.rejects(() => leerLimitado(grande, 1000), /demasiado grande/);
  const ok = new Response("hola");
  assert.equal(new TextDecoder().decode(await leerLimitado(ok, 1000)), "hola");
});
