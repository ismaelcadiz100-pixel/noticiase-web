import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildArchive, writeArchive, loadPublishedArchive, madridDay, idShard, compactArchiveItem } from "../lib/archive.mjs";
import { nextArchiveDays, belongsToSection, mergeNewsById } from "../../src/lib/archive.js";

const NOW = Date.parse("2026-12-19T06:00:00.000Z");
const DAY = 86400000;
const art = (id, offsetMs, extra = {}) => ({
  id, titulo: `Titular de prueba ${id}`, enlace: `https://medio.example/${id}`, fuente: "Medio", lang: "es",
  categoria: "politica", categorias: ["politica"], fecha_publicacion: new Date(NOW - offsetMs).toISOString(),
  descripcion: "resumen ajeno", imagen: "https://medio.example/foto.jpg", ...extra,
});

test("el día de archivo usa la hora de Madrid", () => {
  assert.equal(madridDay("2026-12-18T23:30:00.000Z"), "2026-12-19");
  assert.equal(madridDay("2026-07-01T21:59:00.000Z"), "2026-07-01");
  assert.equal(madridDay("no-fecha"), null);
});

test("el archivo guarda 90 días, sin resúmenes ni fotos ajenas, y descarta lo caducado o futuro", () => {
  const items = [
    art("aaaa000001", 60 * 60 * 1000),
    art("aaaa000002", 30 * DAY),
    art("bbbb000003", 89 * DAY),
    art("cccc000004", 91 * DAY),
    art("dddd000005", -2 * 60 * 60 * 1000),
    art("aaaa000001", 2 * DAY),
  ];
  const archive = buildArchive(items, { nowMs: NOW });
  assert.equal(archive.index.total, 3);
  assert.equal(archive.index.windowDays, 90);
  const all = [...archive.days.values()].flat();
  assert.deepEqual(all.map((a) => a.id).sort(), ["aaaa000001", "aaaa000002", "bbbb000003"]);
  assert.ok(all.every((a) => a.descripcion === "" && a.imagen === ""));
  assert.equal(archive.idShards.get("aa").aaaa000002, madridDay(NOW - 30 * DAY));
  assert.equal(idShard("AB12"), "ab");
  assert.equal(compactArchiveItem({ id: "x", tags: [] }).tags, undefined);
});

test("writeArchive escribe índice, días y fragmentos, y borra días fuera de la ventana", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "archivo-"));
  fs.writeFileSync(path.join(dir, "2026-01-01.json"), "[]");
  const archive = buildArchive([art("aaaa000001", DAY)], { nowMs: NOW });
  writeArchive(archive, dir);
  assert.ok(!fs.existsSync(path.join(dir, "2026-01-01.json")));
  const index = JSON.parse(fs.readFileSync(path.join(dir, "index.json"), "utf8"));
  assert.equal(index.days[0].count, 1);
  assert.ok(fs.existsSync(path.join(dir, `${index.days[0].day}.json`)));
  assert.ok(fs.existsSync(path.join(dir, "ids", "aa.json")));
});

test("la compilación recupera el archivo publicado y, la primera vez, el news.json publicado", async () => {
  const day = madridDay(NOW - DAY);
  const published = {
    "https://x.test/data/archivo/index.json": { days: [{ day, count: 1 }, { day: "2020-01-01", count: 5 }] },
    [`https://x.test/data/archivo/${day}.json`]: [art("aaaa000001", DAY)],
  };
  const fetchImpl = async (url) => (published[url] ? Response.json(published[url]) : new Response("no", { status: 404 }));
  const r = await loadPublishedArchive({ baseUrl: "https://x.test", fetchImpl, nowMs: NOW, log: { warn() {} } });
  assert.equal(r.source, "archivo");
  assert.equal(r.items.length, 1);
  assert.equal(r.daysLoaded, 1);

  const first = await loadPublishedArchive({
    baseUrl: "https://y.test", nowMs: NOW, log: { warn() {} },
    fetchImpl: async (url) => (url.endsWith("/data/news.json") ? Response.json([art("bbbb000002", DAY)]) : new Response("no", { status: 404 })),
  });
  assert.equal(first.source, "news.json");
  assert.equal(first.items.length, 1);
});

test("en modo estricto, un día del archivo que falla aborta para no perder historial", async () => {
  const day = madridDay(NOW - DAY);
  const fetchImpl = async (url) => (url.endsWith("index.json") ? Response.json({ days: [{ day, count: 1 }] }) : new Response("error", { status: 500 }));
  await assert.rejects(loadPublishedArchive({ baseUrl: "https://x.test", fetchImpl, nowMs: NOW, strict: true, log: { warn() {} } }), /no perder el historial/);
});

test("el navegador pide los días anteriores en orden y une sin repetir", () => {
  const days = [{ day: "2026-12-19" }, { day: "2026-12-18" }, { day: "2026-12-17" }, { day: "2026-12-16" }, { day: "2026-12-15" }];
  assert.deepEqual(nextArchiveDays(days, { oldestShown: "2026-12-17T10:00:00Z", loadedDays: new Set(["2026-12-17"]), batch: 2 }), ["2026-12-16", "2026-12-15"]);
  assert.ok(belongsToSection({ categoria: "deportes", categorias: ["deportes", "motor"] }, "motor"));
  assert.ok(belongsToSection({ categoria: "deportes" }, "ultima-hora"));
  assert.ok(!belongsToSection({ categoria: "deportes" }, "politica"));
  const merged = mergeNewsById([{ id: "a", fecha_publicacion: "2026-12-18T00:00:00Z" }], [{ id: "b", fecha_publicacion: "2026-12-19T00:00:00Z" }, { id: "a", fecha_publicacion: "2026-12-18T00:00:00Z" }]);
  assert.deepEqual(merged.map((m) => m.id), ["b", "a"]);
});

test("una noticia de hace semanas se abre desde el archivo", async () => {
  const { fetchArticleById } = await import("../../src/lib/newsApi.js");
  const old = { id: "eeee000001", titulo: "Titular de hace un mes", enlace: "https://medio.example/e", categoria: "politica", lang: "es", fecha_publicacion: new Date(Date.now() - 30 * DAY).toISOString() };
  const day = madridDay(old.fecha_publicacion);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("/data/news.json")) return Response.json([]);
    if (u.includes("/data/archivo/ids/ee.json")) return Response.json({ eeee000001: day });
    if (u.includes(`/data/archivo/${day}.json`)) return Response.json([old]);
    return new Response("no", { status: 404 });
  };
  try {
    const r = await fetchArticleById("eeee000001", { force: true });
    assert.equal(r.article?.id, "eeee000001");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("la web enlaza el archivo y la compilación lo genera", () => {
  const read = (p) => fs.readFileSync(path.resolve(import.meta.dirname, "../..", p), "utf8");
  assert.match(read("src/App.jsx"), /path="\/archivo\/:dia"/);
  assert.match(read("scripts/fetch-news.mjs"), /writeArchive\(archive, path\.join\(DATA_DIR, "archivo"\)\)/);
  assert.match(read("scripts/prerender.mjs"), /"\/archivo"/);
  assert.match(read(".gitignore"), /public\/data\/archivo\//);
});

test("el archivo se reparte por sección para los filtros de días", async () => {
  const { buildSectionArchives } = await import("../lib/archive.mjs");
  const NOW2 = Date.parse("2026-12-19T10:00:00Z");
  const mk = (id, iso, categoria, categorias = []) => ({ id, titulo: `Titular ${id}`, enlace: `https://ejemplo.es/${id}`, fuente: "Ejemplo", categoria, categorias, fecha_publicacion: iso });
  const archive = buildArchive([
    mk("seccion0001", "2026-12-19T08:00:00Z", "politica", ["espana"]),
    mk("seccion0002", "2026-12-18T08:00:00Z", "deportes"),
    mk("seccion0003", "2026-12-10T08:00:00Z", "politica"),
  ], { nowMs: NOW2 });
  const sections = buildSectionArchives(archive);
  assert.deepEqual([...sections.get("politica").keys()].sort(), ["2026-12-10", "2026-12-19"]);
  assert.equal(sections.get("espana").get("2026-12-19").length, 1);
  assert.equal(sections.get("deportes").get("2026-12-18")[0].id, "seccion0002");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arch-sec-"));
  writeArchive(archive, dir);
  const idx = JSON.parse(fs.readFileSync(path.join(dir, "secciones", "politica", "index.json"), "utf8"));
  assert.equal(idx.total, 2);
  assert.deepEqual(idx.days.map((d) => d.day), ["2026-12-19", "2026-12-10"]);
  assert.ok(fs.existsSync(path.join(dir, "secciones", "politica", "2026-12-10.json")));
});

test("un día enorme se parte en trozos, el índice anota `parts` y la carga los une", async () => {
  const items = Array.from({ length: 25 }, (_, i) => art(`gran-dia-${String(i).padStart(2, "0")}`, 60000 + i * 1000));
  const archive = buildArchive(items, { nowMs: NOW, partSize: 10 });
  assert.equal(archive.index.days[0].parts, 3);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "arch-"));
  writeArchive(archive, dir);
  const day = archive.index.days[0].day;
  for (const f of [`${day}.json`, `${day}.p2.json`, `${day}.p3.json`]) assert.ok(fs.existsSync(path.join(dir, f)), f);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, `${day}.p3.json`))).length, 5);
  assert.ok(fs.existsSync(path.join(dir, "secciones", "politica", `${day}.p2.json`)));
  const files = new Map();
  const walk = (d, rel = "") => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const r = rel + e.name; e.isDirectory() ? walk(path.join(d, e.name), r + "/") : files.set(r, fs.readFileSync(path.join(d, e.name), "utf8")); } };
  walk(dir);
  const fetchImpl = async (url) => {
    const key = new URL(url).pathname.replace("/data/archivo/", "");
    return files.has(key) ? { ok: true, status: 200, json: async () => JSON.parse(files.get(key)) } : { ok: false, status: 404 };
  };
  const loaded = await loadPublishedArchive({ baseUrl: "https://x.test", fetchImpl, nowMs: NOW, strict: true });
  assert.equal(loaded.items.length, 25);
  // al encoger el día, los trozos sobrantes se borran
  writeArchive(buildArchive(items.slice(0, 5), { nowMs: NOW, partSize: 10 }), dir);
  assert.ok(!fs.existsSync(path.join(dir, `${day}.p2.json`)));
});

test("90 días: los recientes enteros, los antiguos solo se recortan si no caben y sin perder secciones ni urgentes", async () => {
  const mod = await import("../lib/archive.mjs");
  const cats = ["politica", "deportes", "ciencia"];
  const mk = (id, dayOffset, i) => art(`${id}-${i}`, dayOffset * DAY + i * 1000, { categoria: cats[i % 3], categorias: [cats[i % 3]], urgencia: i === 29 ? "alta" : "normal" });
  const items = [];
  for (let i = 0; i < 30; i++) items.push(mk("noticia-hoy", 0, i), mk("noticia-viejo", 20, i));
  // Cabe todo: no se borra nada.
  assert.equal(buildArchive(items, { nowMs: NOW }).index.total, 60);
  // No cabe: presupuesto 36 (maxArticles 40 × 0,9) → hoy entero (30) y el antiguo se queda con 6.
  const { days, index } = buildArchive(items, { nowMs: NOW, maxArticles: 40, minOld: 0 });
  const lista = [...days.entries()];
  assert.equal(lista[0][1].length, 30);
  const viejo = lista[1][1];
  assert.equal(viejo.length, 6);
  assert.deepEqual([...new Set(viejo.map((x) => x.categoria))].sort(), [...cats].sort());
  assert.ok(viejo.some((x) => x.id === "noticia-viejo-29"));
  assert.equal(index.total, 36);
  // Reparto: los días más antiguos reciben menos y la suma respeta el presupuesto.
  const counts = [{ day: "2026-12-19", count: 28000 }, { day: "2026-12-10", count: 5000 }, { day: "2026-11-10", count: 5000 }, { day: "2026-09-30", count: 5000 }];
  const caps = mod.planCaps(counts, "2026-12-19", { budget: 33000 });
  assert.equal(caps.get("2026-12-19"), 28000);
  assert.ok(caps.get("2026-12-10") > caps.get("2026-11-10") && caps.get("2026-11-10") > caps.get("2026-09-30"));
  assert.ok([...caps.values()].reduce((a, b) => a + b, 0) <= 33000);
  // Mínimo por día antiguo: aunque el presupuesto sea ajustado, ningún día baja de 200 (o de lo que tenga).
  const muchos = Array.from({ length: 80 }, (_, i) => ({ day: new Date(Date.parse("2026-12-10T00:00:00Z") - i * 86400000).toISOString().slice(0, 10), count: i === 5 ? 50 : 5000 }));
  const caps2 = mod.planCaps([{ day: "2026-12-19", count: 28000 }, ...muchos], "2026-12-19", { budget: 60000 });
  assert.equal(caps2.get(muchos[5].day), 50);
  assert.ok([...caps2.entries()].filter(([d]) => d !== "2026-12-19").every(([, c]) => c >= 50 && (c === 50 || c >= 200)));
  assert.ok([...caps2.values()].reduce((a, b) => a + b, 0) <= 60000);
});
