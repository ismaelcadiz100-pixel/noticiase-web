import { Link, useLocation } from "react-router";
import { Home, Zap, SlidersHorizontal, Bookmark, LayoutGrid } from "lucide-react";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { prefs, setPersonalizeOpen, setSectionsDrawerOpen } = useUserPrefs();

  const itemClass = "flex-1 flex flex-col items-center justify-center gap-0.5 py-2 min-h-[54px] font-mono text-[10px] transition-colors cursor-pointer";

  return (
    <nav
      aria-label="Navegación rápida móvil"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t backdrop-blur-md pb-safe"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-surface) 92%, transparent)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="flex items-stretch justify-around max-w-lg mx-auto">
        <Link
          to="/"
          className={itemClass}
          style={{ color: pathname === "/" ? "#c8102e" : "var(--text-secondary)", fontWeight: pathname === "/" ? 700 : 500 }}
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Portada</span>
        </Link>

        <Link
          to="/ultima-hora"
          className={itemClass}
          style={{
            color: pathname === "/ultima-hora" ? "#f0b44a" : "var(--text-secondary)",
            fontWeight: pathname === "/ultima-hora" ? 700 : 500,
          }}
        >
          <Zap className="w-4 h-4" aria-hidden="true" />
          <span>Última Hora</span>
        </Link>

        <button
          type="button"
          onClick={() => setPersonalizeOpen(true)}
          className={itemClass}
          style={{ color: "var(--text-secondary)" }}
        >
          <SlidersHorizontal className="w-4 h-4 text-[#c8102e]" aria-hidden="true" />
          <span>Mi Corredera</span>
        </button>

        <Link
          to="/guardados"
          className={`${itemClass} relative`}
          style={{
            color: pathname === "/guardados" ? "#c8102e" : "var(--text-secondary)",
            fontWeight: pathname === "/guardados" ? 700 : 500,
          }}
        >
          <span className="relative inline-flex">
            <Bookmark className="w-4 h-4" aria-hidden="true" />
            {prefs.bookmarks.length > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#c8102e] text-white text-[9px] font-bold flex items-center justify-center">
                {prefs.bookmarks.length}
              </span>
            )}
          </span>
          <span>Guardados</span>
        </Link>

        <button
          type="button"
          onClick={() => setSectionsDrawerOpen(true)}
          className={itemClass}
          style={{ color: "var(--text-secondary)" }}
        >
          <LayoutGrid className="w-4 h-4" aria-hidden="true" />
          <span>Secciones</span>
        </button>
      </div>
    </nav>
  );
}
