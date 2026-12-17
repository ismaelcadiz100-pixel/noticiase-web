import { Link, useLocation } from "react-router";
import { Home, Zap, Newspaper, Bookmark, LayoutGrid } from "lucide-react";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { prefs, setSectionsDrawerOpen } = useUserPrefs();

  const itemClass =
    "relative flex flex-col items-center justify-center gap-1 px-1 py-2 min-h-[56px] min-w-0 font-mono text-[10px] leading-none transition-colors cursor-pointer";

  return (
    <nav
      aria-label="Navegación rápida móvil"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t backdrop-blur-md pb-safe"
      style={{
        backgroundColor: "color-mix(in srgb, var(--bg-surface) 95%, transparent)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="grid grid-cols-5 max-w-lg mx-auto">
        <Link
          to="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={itemClass}
          style={{
            color: pathname === "/" ? "var(--brand-accent)" : "var(--text-secondary)",
            fontWeight: pathname === "/" ? 700 : 500,
          }}
        >
          {pathname === "/" && <span className="absolute top-0 inset-x-3 h-[2px] bg-brand rounded-b-full" />}
          <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">Portada</span>
        </Link>

        <Link
          to="/ultima-hora"
          aria-current={pathname === "/ultima-hora" ? "page" : undefined}
          className={itemClass}
          style={{
            color: pathname === "/ultima-hora" ? "#f0b44a" : "var(--text-secondary)",
            fontWeight: pathname === "/ultima-hora" ? 700 : 500,
          }}
        >
          {pathname === "/ultima-hora" && <span className="absolute top-0 inset-x-3 h-[2px] bg-[#f0b44a] rounded-b-full" />}
          <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">Directo</span>
        </Link>

        <Link
          to="/actualidad"
          aria-current={pathname.startsWith("/actualidad") ? "page" : undefined}
          className={itemClass}
          style={{
            color: pathname.startsWith("/actualidad") ? "var(--brand-accent)" : "var(--text-secondary)",
            fontWeight: pathname.startsWith("/actualidad") ? 700 : 500,
          }}
        >
          {pathname.startsWith("/actualidad") && <span className="absolute top-0 inset-x-3 h-[2px] bg-brand rounded-b-full" />}
          <Newspaper className="w-4 h-4 shrink-0 text-brand" aria-hidden="true" />
          <span className="truncate max-w-full">Propia</span>
        </Link>

        <Link
          to="/guardados"
          aria-current={pathname === "/guardados" ? "page" : undefined}
          className={itemClass}
          style={{
            color: pathname === "/guardados" ? "var(--brand-accent)" : "var(--text-secondary)",
            fontWeight: pathname === "/guardados" ? 700 : 500,
          }}
        >
          {pathname === "/guardados" && <span className="absolute top-0 inset-x-3 h-[2px] bg-brand rounded-b-full" />}
          <span className="relative inline-flex">
            <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
            {prefs.bookmarks.length > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-brand text-white text-[9px] font-bold flex items-center justify-center">
                {prefs.bookmarks.length > 99 ? "99+" : prefs.bookmarks.length}
              </span>
            )}
          </span>
          <span className="truncate max-w-full">Guardados</span>
        </Link>

        <button
          type="button"
          onClick={() => setSectionsDrawerOpen(true)}
          className={itemClass}
          style={{ color: "var(--text-secondary)" }}
        >
          <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-full">Secciones</span>
        </button>
      </div>
    </nav>
  );
}
