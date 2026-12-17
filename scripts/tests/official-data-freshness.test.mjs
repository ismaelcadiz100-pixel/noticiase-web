import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getSpainUtilityFreshness, isOfficialSourceFresh } from "../../src/lib/sourceFreshness.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const NOW = Date.parse("2026-12-11T12:00:00.000Z");
const fresh = { automated: true, ok: true, checkedAt: "2026-12-11T11:00:00.000Z" };

test("una fuente oficial solo es vigente si la última comprobación automatizada fue correcta", () => {
  assert.equal(isOfficialSourceFresh(fresh, NOW), true);
  assert.equal(isOfficialSourceFresh({ ...fresh, automated: false }, NOW), false);
  assert.equal(isOfficialSourceFresh({ ...fresh, ok: false }, NOW), false);
  assert.equal(isOfficialSourceFresh({ ...fresh, ok: null }, NOW), false);
});

test("una fuente sin marca temporal o con marca inválida no se considera vigente", () => {
  assert.equal(isOfficialSourceFresh({ automated: true, ok: true }, NOW), false);
  assert.equal(isOfficialSourceFresh({ ...fresh, checkedAt: "fecha-invalida" }, NOW), false);
});

test("una marca de comprobación antigua o demasiado futura no se considera vigente", () => {
  assert.equal(isOfficialSourceFresh({ ...fresh, checkedAt: "2026-12-11T05:59:59.000Z" }, NOW), false);
  assert.equal(isOfficialSourceFresh({ ...fresh, checkedAt: "2026-12-11T12:06:00.000Z" }, NOW), false);
});

test("el Euríbor requiere comprobaciones recientes correctas del BCE y del Banco de España", () => {
  const allFresh = getSpainUtilityFreshness({ fxBce: fresh, euriborBde: fresh }, NOW);
  assert.equal(allFresh.euribor, true);
  assert.equal(getSpainUtilityFreshness({ fxBce: fresh }, NOW).euribor, false);
  assert.equal(getSpainUtilityFreshness({ fxBce: fresh, euriborBde: { ...fresh, ok: false } }, NOW).euribor, false);
});

test("las fuentes no automatizadas de R2 no aparecen como verificadas", () => {
  const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, "public/data/spain/utilities.json"), "utf8"));
  const freshness = getSpainUtilityFreshness(snapshot.sourceStatus, NOW);
  assert.equal(freshness.carburantes, false);
  assert.equal(freshness.aemet, false);
  assert.equal(freshness.dgt, false);
  assert.equal(freshness.pvpc, false);
  assert.equal(freshness.boe, false);
});

test("la franja de utilidades no contiene valores de reserva que simulen datos actuales", () => {
  const strip = fs.readFileSync(path.join(ROOT, "src/components/SpainUtilitiesStrip.jsx"), "utf8");
  assert.doesNotMatch(strip, /0\.1466|1\.494|1\.403|2\.462|1\.0568/);
  assert.match(strip, /getSpainUtilityFreshness/);
});

test("la página de servicios no recurre a valores predeterminados antiguos si no hay verificación", () => {
  const services = fs.readFileSync(path.join(ROOT, "src/pages/ServiciosEspana.jsx"), "utf8");
  assert.doesNotMatch(services, /2\.462|3\.679|1\.0568|0\.1466/);
  assert.match(services, /freshness\.pvpc/);
  assert.match(services, /freshness\.carburantes/);
  assert.match(services, /freshness\.dgt/);
});

test("el prerenderizado comprueba vigencia antes de insertar cifras oficiales", () => {
  const prerender = fs.readFileSync(path.join(ROOT, "scripts/prerender.mjs"), "utf8");
  assert.match(prerender, /getSpainUtilityFreshness/);
  assert.match(prerender, /utilityFreshness\.pvpc \?/);
  assert.match(prerender, /utilityFreshness\.carburantes \?/);
  assert.doesNotMatch(prerender, /0\.1466|1\.494|1\.403|2\.462|1\.0568/);
});

test("la ingesta no conserva cifras de reserva para luz, carburantes, Euríbor o divisas", () => {
  const fetchNews = fs.readFileSync(path.join(ROOT, "scripts/fetch-news.mjs"), "utf8");
  assert.match(fetchNews, /getSpainUtilityFreshness\(utilities\?\.sourceStatus\)/);
  assert.match(fetchNews, /pvpcAvg: utilityFreshness\.pvpc/);
  assert.match(fetchNews, /g95Avg: utilityFreshness\.carburantes/);
  assert.match(fetchNews, /euribor12m: utilityFreshness\.euribor/);
  assert.doesNotMatch(fetchNews, /0\.1466|0\.0945|1\.494|1\.403|2\.462|1\.0568/);
  assert.match(fetchNews, /Los indicadores no verificados se omiten/);
});

test("WhatsApp, RSS y voz no anuncian indicadores no verificados", () => {
  const fetchNews = fs.readFileSync(path.join(ROOT, "scripts/fetch-news.mjs"), "utf8");
  const summary = fs.readFileSync(path.join(ROOT, "src/pages/ResumenExpres.jsx"), "utf8");
  const social = fs.readFileSync(path.join(ROOT, "scripts/syndicate-social.mjs"), "utf8");
  assert.match(fetchNews, /verifiedKpiLines/);
  assert.match(fetchNews, /Indicadores oficiales: pendientes de comprobación automática/);
  assert.match(summary, /Los indicadores oficiales están pendientes de comprobación automática/);
  assert.match(social, /Indicadores oficiales pendientes de comprobación/);
  for (const source of [fetchNews, summary, social]) {
    assert.doesNotMatch(source, /0\.1466|1\.494|1\.403|2\.462|1\.0568/);
  }
});

test("la página de servicios no presenta como actuales datos cuya comprobación no existe", () => {
  const services = fs.readFileSync(path.join(ROOT, "src/pages/ServiciosEspana.jsx"), "utf8");
  assert.doesNotMatch(services, /PVPC HOY|EURÍBOR HOY|BOE HOY|issueNumber \|\| "296"/);
  assert.match(services, /freshness\.boe && util\?\.boe\?\.issueNumber/);
  assert.match(services, /freshness\.dgt \?/);
});

test("la portada bloquea snapshots caducados y solo carga noticias con frescura completa", () => {
  const home = fs.readFileSync(path.join(ROOT, "src/pages/Home.jsx"), "utf8");
  assert.match(home, /evaluateNewsSnapshotFreshness/);
  assert.match(home, /if \(!freshness\.fresh\)/);
  assert.match(home, /setSnapshotStale\(true\)/);
  assert.match(home, /No se muestran artículos almacenados como si fueran actuales/);
  assert.doesNotMatch(home, /fetchClusters\(/);
});

test("el resumen exprés no muestra ni comparte la edición guardada caducada", () => {
  const summaryPage = fs.readFileSync(path.join(ROOT, "src/pages/ResumenExpres.jsx"), "utf8");
  const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, "public/data/express-briefing.json"), "utf8"));
  assert.match(summaryPage, /briefingFresh/);
  assert.match(summaryPage, /briefing\?\.freshness\?\.stale === false/);
  assert.match(summaryPage, /Edición no vigente/);
  assert.equal(snapshot.status, "stale_snapshot_hidden_until_regeneration");
  assert.equal(snapshot.stories.length, 0);
  assert.equal(snapshot.kpis.pvpcAvg, null);
  assert.equal(snapshot.freshness.stale, true);
  assert.doesNotMatch(snapshot.whatsappText, /0\.1468|1\.494|1\.403|2\.462|1\.0568/);
});

test("el RSS estático de resumen no distribuye la edición caducada ni sus cifras", () => {
  const feed = fs.readFileSync(path.join(ROOT, "public/feed-express.xml"), "utf8");
  assert.match(feed, /Boletín temporalmente suspendido/);
  assert.match(feed, /No se distribuyen noticias ni cifras oficiales antiguas como actuales/);
  assert.doesNotMatch(feed, /0\.1468|1\.494|1\.403|2\.462|1\.0568/);
});

test("los titulares y etiquetas generales no prometen datos actuales sin verificación", () => {
  const summaryPage = fs.readFileSync(path.join(ROOT, "src/pages/ResumenExpres.jsx"), "utf8");
  const strip = fs.readFileSync(path.join(ROOT, "src/components/SpainUtilitiesStrip.jsx"), "utf8");
  assert.doesNotMatch(summaryPage, /Consenso y Datos Hoy/);
  assert.match(summaryPage, /Consenso en Prensa y Fuentes Oficiales/);
  assert.doesNotMatch(strip, /datos oficiales verificados/);
  assert.match(strip, /verificación de fuentes oficiales/);
});
