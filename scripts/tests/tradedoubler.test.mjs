import test from "node:test";
import assert from "node:assert/strict";
import { esEnlaceTradedoubler, programasTradedoubler, tradedoublerEnabled } from "../../src/lib/tradedoubler.js";
import { SITE_CONFIG } from "../../src/config/site.js";

const ok = { tema: "luz", nombre: "Comparar tarifas", url: "https://clk.tradedoubler.com/click?p=1&a=2&g=3" };

test("Tradedoubler está apagado por defecto", () => {
  assert.equal(tradedoublerEnabled(SITE_CONFIG), false);
  assert.deepEqual(programasTradedoubler("luz", SITE_CONFIG), []);
});

test("solo acepta enlaces https de tradedoubler.com con nombre y tema", () => {
  assert.equal(esEnlaceTradedoubler(ok.url), true);
  for (const mal of ["http://clk.tradedoubler.com/x", "https://evil.com/?tradedoubler.com", "https://tradedoubler.com.evil.com/x", "https://user:p@clk.tradedoubler.com/x", "javascript:alert(1)", "", null]) {
    assert.equal(esEnlaceTradedoubler(mal), false);
  }
  const cfg = { tradedoublerProgramas: [ok, { ...ok, nombre: "" }, { ...ok, url: "https://evil.com/" }, { ...ok, tema: "otro" }] };
  assert.equal(programasTradedoubler("luz", cfg).length, 1);
  assert.equal(tradedoublerEnabled(cfg), true);
});
