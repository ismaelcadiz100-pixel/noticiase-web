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

test("un día con más titulares que el tope conserva los más nuevos (límite de 25 MiB por archivo en Pages)", () => {
  const items = Array.from({ length: 10 }, (_, i) => art(`dia-lleno-${i}`, 60000 + i * 1000));
  const { days, index } = buildArchive(items, { nowMs: NOW, maxPerDay: 4 });
  const lista = [...days.values()][0];
  assert.equal(lista.length, 4);
  assert.deepEqual(lista.map((x) => x.id), ["dia-lleno-0", "dia-lleno-1", "dia-lleno-2", "dia-lleno-3"]);
  assert.equal(index.total, 4);
});
