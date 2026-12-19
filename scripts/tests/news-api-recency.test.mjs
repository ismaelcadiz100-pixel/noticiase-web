import test from "node:test";
import assert from "node:assert/strict";
import { fetchArticleById } from "../../src/lib/newsApi.js";

const now = Date.now();
const iso = (offsetMs) => new Date(now - offsetMs).toISOString();
const articles = [
  { id: "fresh-a", clusterId: "cl-1", categoria: "politica", lang: "es", titulo: "Titular reciente sobre energía", fecha_publicacion: iso(30 * 60 * 1000) },
  { id: "fresh-b", clusterId: "cl-1", categoria: "politica", lang: "es", titulo: "Otra noticia reciente sobre energía", fecha_publicacion: iso(60 * 60 * 1000) },
  { id: "expired", clusterId: "cl-1", categoria: "politica", lang: "es", titulo: "Titular caducado sobre energía", fecha_publicacion: iso(91 * 24 * 60 * 60 * 1000) },
];
const clusters = [{
  clusterId: "cl-1", leadId: "fresh-a", sourceCount: 3,
  sources: [{ id: "fresh-a" }, { id: "fresh-b" }, { id: "expired" }],
}];

test("la ficha, los relacionados y la navegación anterior/siguiente excluyen noticias caducadas", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const path = String(url);
    if (path.includes("news.json")) return Response.json(articles);
    if (path.includes("clusters.json")) return Response.json({ clusters });
    return new Response("Not found", { status: 404 });
  };

  try {
    const result = await fetchArticleById("fresh-a", { force: true });
    assert.equal(result.article?.id, "fresh-a");
    assert.equal(result.prevArticle, null);
    assert.equal(result.nextArticle?.id, "fresh-b");
    assert.ok(result.related.every((item) => item.id !== "expired"));
    assert.equal(result.cluster?.sourceCount, 2);
    assert.deepEqual(result.cluster?.sources.map((item) => item.id), ["fresh-a", "fresh-b"]);

    const expired = await fetchArticleById("expired", { force: true });
    assert.equal(expired.article, null);
    assert.deepEqual(expired.related, []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("la página de noticia guarda y muestra el clúster devuelto por la API", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const source = fs.readFileSync(path.join(root, "src/pages/Noticia.jsx"), "utf8");
  assert.match(source, /setCluster\(res\.cluster \|\| null\)/);
});
