import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router";
import { Bookmark, Trash2, Download } from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { AdSlot } from "../components/AdSlot.jsx";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { applySectionSEO } from "../lib/seo.js";
import { foldAccents, includesNormalized } from "../lib/textUtils.js";

export default function Guardados() {
  const { prefs, clearBookmarks } = useUserPrefs();
  const [query, setQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    applySectionSEO({
      title: "Noticias Guardadas — Mi Lista de Lectura | NOTICIASE",
      description: "Tu archivo personal de noticias guardadas para leer después en NOTICIASE.",
      path: "/guardados",
      section: "Guardados",
      count: prefs.bookmarks.length,
      noindex: true,
    });
  }, [prefs.bookmarks.length]);

  const filtered = useMemo(() => {
    const folded = foldAccents(query.trim());
    if (!folded) return prefs.bookmarks;
    return prefs.bookmarks.filter(
      (b) =>
        includesNormalized(b.titulo, folded) ||
        includesNormalized(b.descripcion, folded) ||
        includesNormalized(b.fuente, folded)
    );
  }, [prefs.bookmarks, query]);

  function handleExportJson() {
    try {
      const blob = new Blob([JSON.stringify(prefs.bookmarks, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `noticiase-guardados-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {}
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        queryInput={query}
        onSearchChange={setQuery}
        onClearSearch={() => setQuery("")}
      />

      <main id="contenido-principal" className="flex-1 max-w-[1400px] w-full mx-auto px-4 py-8">
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-[#c8102e]/15 text-[#c8102e] flex items-center justify-center">
              <Bookmark className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-4xl tracking-wide leading-none">NOTICIAS GUARDADAS</h1>
              <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
                Guardadas en tu dispositivo para consultar incluso sin conexión ({prefs.bookmarks.length}).
              </p>
            </div>
          </div>

          {prefs.bookmarks.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border font-mono text-xs cursor-pointer hover:opacity-85"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" /> Exportar JSON
              </button>

              {confirmClear ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearBookmarks();
                      setConfirmClear(false);
                    }}
                    className="px-3.5 py-2 rounded-md bg-[#c8102e] text-white font-mono text-xs font-bold cursor-pointer"
                  >
                    Confirmar vaciado
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2 rounded-md border font-mono text-xs cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border font-mono text-xs text-[#c8102e] border-[#c8102e]/40 cursor-pointer hover:bg-[#c8102e]/10"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Vaciar lista
                </button>
              )}
            </div>
          )}
        </div>

        {prefs.bookmarks.length === 0 ? (
          <div
            className="text-center py-16 px-4 rounded-xl border"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <Bookmark className="w-10 h-10 mx-auto mb-3 opacity-30" aria-hidden="true" />
            <p className="font-mono text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
              Todavía no has guardado ninguna noticia. Pulsa el icono de marcador en cualquier titular para añadirlo aquí.
            </p>
            <Link
              to="/"
              className="inline-block px-5 py-2.5 rounded-md bg-[#c8102e] text-white font-mono text-xs font-bold uppercase"
            >
              Explorar Portada
            </Link>
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="text-center py-12 px-4 rounded-xl border"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <p className="font-mono text-sm mb-3" style={{ color: "var(--text-secondary)" }}>
              Ninguna noticia guardada coincide con “{query}”.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="px-4 py-2 rounded-md bg-[#c8102e] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Ver todas las guardadas
            </button>
          </div>
        ) : prefs.density === "compact" ? (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--border-subtle)" }}>
            {filtered.map((item) => (
              <NewsCard key={item.id} item={item} compact />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <NewsCard key={item.id} item={item} />
            ))}
          </div>
        )}

        <AdSlot variant="horizontal" placementId="guardados-bottom" />
        <CoffeeDonateInline />
      </main>

      <Footer />
    </div>
  );
}
