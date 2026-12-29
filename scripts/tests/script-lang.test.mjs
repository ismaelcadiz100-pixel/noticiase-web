import test from "node:test";
import assert from "node:assert/strict";
import { isForeignScript, effectiveLang } from "../../src/lib/scriptLang.js";

test("detecta coreano, chino y cirílico; no toca español ni inglés", () => {
  assert.equal(isForeignScript("AI 파이낸셜 나스닥 요건 회복…상장폐지 사안 종결"), true);
  assert.equal(isForeignScript("LigaPro de Ecuador: 懂球帝 报道 比赛结果"), true);
  assert.equal(isForeignScript("Путин заявил о переговорах"), true);
  assert.equal(isForeignScript("La luz sube: 0,2138 €/kWh con ñ y acentos"), false);
  assert.equal(isForeignScript("Fed holds rates steady"), false);
  assert.equal(isForeignScript("Final 2026 · OK"), false);
});

test("un nombre propio en otro alfabeto dentro de un titular español no lo descarta", () => {
  assert.equal(isForeignScript("El cantante Park Jimin (박지민) vuelve a España con su gira mundial"), false);
});

test("effectiveLang respeta la etiqueta y marca xx el alfabeto ajeno", () => {
  assert.equal(effectiveLang({ lang: "es", titulo: "재경일보 서울 이태원 한남 부모님" }), "xx");
  assert.equal(effectiveLang({ lang: "en", titulo: "Hello world" }), "en");
  assert.equal(effectiveLang({ titulo: "Hola mundo" }), "es");
});
