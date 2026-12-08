import { useEffect, useState, useMemo, useRef } from "react";
import { Link } from "react-router";
import { Bookmark, Trash2, Download, LayoutGrid, Newspaper, List } from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { AdSlot } from "../components/AdSlot.jsx";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { searchNewsFuzzy } from "../lib/searchEngine.js";
import { applySectionSEO } from "../lib/seo.js";

export default function Guardados() {
  const { prefs, setDensity, clearBookmarks, importPrefsJson } = useUserPrefs();
  const [query, setQuery] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const importRef = useRef(null);

  useEffect(() => {
    applySectionSEO({
      title: "Noticias Guardadas — Mi Lista de Lectura | NOTICIASE 24 H",
      description: "Tu archivo personal de noticias guardadas para leer después incluso sin conexión en NOTICIASE.",
      path: "/guardados",
      section: "Guardados",
      count: prefs.bookmarks.length,
      noindex: true,
    });
  }, [prefs.bookmarks.length]);

  const filtered = useMemo(() => {
    if (!query.trim()) return prefs.bookmarks;
    return searchNewsFuzzy(prefs.bookmarks, query);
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

  function handleImportFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") importPrefsJson(reader.result);
    };
    reader.readAsText(f);
    e.target.value = "";
  }

  const gridColsClass = prefs.wideLayout
    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4"
    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4";

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        queryInput={query}
        onSearchChange={setQuery}
        onClearSearch={() => setQuery("")}
      />

      <main id="contenido-principal" className="flex-1 layout-shell py-8">
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
              <Bookmark className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand mb-1 whitespace-nowrap">
                NOTICIASE 24 H · ARCHIVO OFFLINE
              </p>
              <h1 className="font-display text-3xl sm:text-4xl tracking-wide leading-none">NOTICIAS GUARDADAS</h1>
              <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
                Almacenadas en tu dispositivo para consultar incluso sin conexión ({prefs.bookmarks.length}).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 mr-1">
              {[
                { id: "editorial", label: "Vista Editorial", icon: LayoutGrid },
                { id: "magazine", label: "Vista Revista", icon: Newspaper },
                { id: "compact", label: "Vista Corredera", icon: List },
              ].map(({ id, label, icon: Icon }) => {
                const active = prefs.density === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDensity(id)}
                    aria-pressed={active}
                    className="p-2 min-w-[36px] min-h-[36px] rounded-md border flex items-center justify-center cursor-pointer"
                    style={{
                      borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                      color: active ? "var(--brand-accent)" : "var(--text-muted)",
                    }}
                    aria-label={label}
                    title={label}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border font-mono text-xs cursor-pointer hover:opacity-85"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              Importar JSON
            </button>
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            {prefs.bookmarks.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border font-mono text-xs cursor-pointer hover:opacity-85"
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
                      className="px-3.5 py-2 min-h-[38px] rounded-md bg-brand text-white font-mono text-xs font-bold cursor-pointer"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-2 min-h-[38px] rounded-md border font-mono text-xs cursor-pointer"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border font-mono text-xs text-brand cursor-pointer hover:opacity-85"
                    style={{ borderColor: "color-mix(in srgb, var(--brand-accent) 45%, transparent)" }}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> Vaciar
                  </button>
                )}
              </>
            )}
          </div>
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
              className="inline-block px-5 py-2.5 rounded-md bg-brand text-white font-mono text-xs font-bold uppercase"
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
              className="px-4 py-2 rounded-md bg-brand text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Ver todas las guardadas
            </button>
          </div>
        ) : prefs.density === "compact" ? (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}>
            {filtered.map((item) => (
              <NewsCard key={item.id} item={item} compact />
            ))}
          </div>
        ) : prefs.density === "magazine" ? (
          <div className="space-y-4">
            {filtered.map((item) => (
              <NewsCard key={item.id} item={item} magazine />
            ))}
          </div>
        ) : (
          <div className={gridColsClass}>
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
