import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  Shield, Sun, Moon, BookOpen, RefreshCw, Search, X, Radio,
  BarChart3, Bookmark, SlidersHorizontal, Menu, Pause, Play, Download,
} from "lucide-react";
import { SECTIONS, SECTION_MAP } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { CoffeeDonateInline } from "./CoffeeDonate.jsx";
import { SectionIcon } from "./Icons.jsx";
import { getEditionLabel, timeAgo } from "../lib/textUtils.js";

function useLiveClock() {
  const fmt = () => new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  const [clock, setClock] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setClock(fmt()), 30000);
    return () => clearInterval(id);
  }, []);
  return clock;
}

export function Header({
  queryInput,
  onSearchChange,
  onClearSearch,
  onRefresh,
  refreshing = false,
  meta = null,
  tickerItems = [],
}) {
  const {
    prefs,
    cycleTheme,
    toggleTickerPaused,
    toggleTickerHidden,
    setPersonalizeOpen,
    sectionsDrawerOpen,
    setSectionsDrawerOpen,
  } = useUserPrefs();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const [fallbackQuery, setFallbackQuery] = useState("");
  const [pwaPrompt, setPwaPrompt] = useState(() => (typeof window !== "undefined" ? window.__noticiasePwaPrompt || null : null));
  useEffect(() => {
    const onReady = () => setPwaPrompt(window.__noticiasePwaPrompt || null);
    const onDone = () => setPwaPrompt(null);
    window.addEventListener("noticiase-pwa-ready", onReady);
    window.addEventListener("noticiase-pwa-installed", onDone);
    return () => {
      window.removeEventListener("noticiase-pwa-ready", onReady);
      window.removeEventListener("noticiase-pwa-installed", onDone);
    };
  }, []);
  async function handleInstallHeader() {
    if (!pwaPrompt) return;
    try {
      await pwaPrompt.prompt();
      await pwaPrompt.userChoice;
      window.__noticiasePwaPrompt = null;
      setPwaPrompt(null);
    } catch {}
  }
  const clock = useLiveClock();

  const isControlledSearch = typeof onSearchChange === "function";
  const currentSearchValue = isControlledSearch ? (queryInput ?? "") : fallbackQuery;

  useEffect(() => {
    setSectionsDrawerOpen(false);
  }, [pathname, setSectionsDrawerOpen]);

  // Cerrar cajón con Escape y enfocar buscador con "/"
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && sectionsDrawerOpen) {
        setSectionsDrawerOpen(false);
        return;
      }
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        document.activeElement &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sectionsDrawerOpen, setSectionsDrawerOpen]);

  const today = new Date().toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const ThemeIcon = prefs.theme === "dark" ? Sun : prefs.theme === "light" ? BookOpen : Moon;
  const themeLabel =
    prefs.theme === "dark"
      ? "Cambiar a tema claro"
      : prefs.theme === "light"
        ? "Cambiar a tema sepia"
        : "Cambiar a tema oscuro";

  // Repetir elementos de la corredera si hay pocos para evitar huecos en pantallas anchas
  let tickerLoop = [];
  if (tickerItems.length > 0) {
    const minTrack = [];
    while (minTrack.length < 8) {
      minTrack.push(...tickerItems);
    }
    const baseSlice = minTrack.slice(0, Math.max(8, tickerItems.length));
    tickerLoop = [...baseSlice, ...baseSlice];
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (!isControlledSearch) {
      const q = fallbackQuery.trim();
      navigate(q ? `/?q=${encodeURIComponent(q)}` : "/");
    } else {
      searchInputRef.current?.blur();
    }
  }

  function handleInput(val) {
    if (isControlledSearch) {
      onSearchChange(val);
    } else {
      setFallbackQuery(val);
    }
  }

  function handleClear() {
    if (isControlledSearch) {
      onClearSearch?.();
    } else {
      setFallbackQuery("");
    }
    searchInputRef.current?.focus();
  }

  return (
    <header>
      {/* Enlace accesible para saltar directamente al contenido */}
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[90] focus:px-4 focus:py-2 focus:rounded-md focus:bg-[#c8102e] focus:text-white focus:font-mono focus:text-xs focus:font-bold"
      >
        Saltar al contenido principal
      </a>

      {/* Corredera en directo con control Pausa / Reanudar */}
      {tickerLoop.length > 0 && !prefs.tickerHidden && (
        <div
          className="overflow-hidden flex items-center h-8 border-b"
          style={{ backgroundColor: "#071020", borderColor: "#1b2e4d" }}
          aria-label="Corredera de titulares en directo"
        >
          <div className="shrink-0 h-full px-2.5 bg-[#c8102e] text-white font-mono text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full bg-white ${prefs.tickerPaused ? "" : "animate-pulse"}`}
              aria-hidden="true"
            />
            <span>CORREDERA · {clock}</span>
            <button
              type="button"
              onClick={toggleTickerPaused}
              className="ml-1 p-0.5 rounded-xs hover:bg-black/20 cursor-pointer"
              aria-label={prefs.tickerPaused ? "Reanudar corredera de titulares" : "Pausar corredera de titulares"}
              title={prefs.tickerPaused ? "Reanudar corredera" : "Pausar corredera"}
            >
              {prefs.tickerPaused ? <Play className="w-3 h-3 fill-white" /> : <Pause className="w-3 h-3 fill-white" />}
            </button>
            <button
              type="button"
              onClick={toggleTickerHidden}
              className="p-0.5 rounded-xs hover:bg-black/20 cursor-pointer"
              aria-label="Ocultar corredera de titulares"
              title="Ocultar corredera"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <div className="overflow-hidden flex-1">
            <div className={`flex whitespace-nowrap animate-ticker ${prefs.tickerPaused ? "is-paused" : ""}`}>
              {tickerLoop.map((item, idx) => {
                const sec = SECTION_MAP[item.categoria];
                const urgent = item.urgencia === "alta";
                return (
                  <Link
                    key={`${item.id}-${idx}`}
                    to={`/noticia/${item.id}`}
                    className="font-mono text-[11px] text-[#cfe0f8] hover:text-white px-5 inline-flex items-center gap-2"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: urgent ? "#ef4444" : sec?.accent || "#c8102e" }}
                      aria-hidden="true"
                    />
                    {urgent && (
                      <span className="px-1 py-0.2 rounded-xs bg-[#c8102e] text-white text-[9px] font-bold">
                        URGENTE
                      </span>
                    )}
                    <span className="text-[#88a8cf] text-[10px] uppercase">{item.fuente}:</span>
                    <span>{item.titulo}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Barra de edición y estado autónomo */}
      <div
        className="border-b text-[10px] font-mono"
        style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
      >
        <div className="max-w-[1400px] mx-auto px-4 py-1.5 flex items-center justify-between gap-3 flex-wrap">
          <span className="capitalize">
            <strong style={{ color: "var(--text-secondary)" }}>{getEditionLabel()}</strong> · {today}
          </span>
          <div className="flex items-center gap-3 flex-wrap">
            {meta?.totalArticles > 0 && (
              <span>
                <strong style={{ color: "var(--text-primary)" }}>
                  {meta.totalArticles.toLocaleString("es-ES")}
                </strong>{" "}
                noticias activas
              </span>
            )}
            {meta?.updatedAt && <span>Actualizado {timeAgo(meta.updatedAt)}</span>}
            <Link to="/estadisticas" className="inline-flex items-center gap-1 hover:underline text-[#c8102e]">
              <BarChart3 className="w-3 h-3" aria-hidden="true" /> Estado RSS
            </Link>
          </div>
        </div>
      </div>

      {/* Cabecera principal */}
      <div
        className="border-b"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="max-w-[1400px] mx-auto px-4 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSectionsDrawerOpen(true)}
                className="lg:hidden w-10 h-10 rounded-md border flex items-center justify-center cursor-pointer"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
                aria-label="Abrir menú de secciones"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link to="/" className="flex items-center gap-2 min-w-0">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-md bg-[#c8102e] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Shield className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <div className="font-display text-2xl sm:text-4xl leading-none tracking-[0.06em] font-black truncate">
                    NOTICIASE<span className="text-[#c8102e]">·24H</span>
                  </div>
                  <p className="font-mono text-[9px] uppercase tracking-[0.18em]" style={{ color: "var(--text-muted)" }}>
                    La Corredera de Noticias · 24H
                  </p>
                </div>
              </Link>
            </div>

            {/* Acciones móviles superiores */}
            <div className="flex lg:hidden items-center gap-1.5 shrink-0">
              {pwaPrompt && (
              <button
                type="button"
                onClick={handleInstallHeader}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85 cursor-pointer"
                style={{ borderColor: "#c8102e", color: "#c8102e" }}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Instalar App</span>
              </button>
            )}
            <CoffeeDonateInline compact />
              <button
                type="button"
                onClick={cycleTheme}
                className="w-10 h-10 rounded-md border flex items-center justify-center cursor-pointer"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
                aria-label={themeLabel}
              >
                <ThemeIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Buscador universal siempre visible en todas las páginas */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-xl" role="search">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--text-muted)" }}
              aria-hidden="true"
            />
            <label htmlFor="portal-search" className="sr-only">
              Buscar noticias en todo el portal
            </label>
            <input
              ref={searchInputRef}
              id="portal-search"
              type="search"
              value={currentSearchValue}
              onChange={(e) => handleInput(e.target.value)}
              placeholder="Buscar titulares, temas, ciudades o medios…"
              className="w-full pl-10 pr-14 py-2.5 min-h-[42px] rounded-md border font-mono text-xs sm:text-sm outline-hidden"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
            {currentSearchValue ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Borrar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <kbd
                className="hidden sm:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-xs border font-mono text-[10px] pointer-events-none opacity-60"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                aria-hidden="true"
              >
                /
              </kbd>
            )}
          </form>

          {/* Acciones escritorio */}
          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPersonalizeOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85 cursor-pointer"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#c8102e]" aria-hidden="true" />
              <span>Mi Corredera</span>
            </button>
            <Link
              to="/guardados"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
            >
              <Bookmark className="w-3.5 h-3.5 text-[#c8102e]" aria-hidden="true" />
              <span>Guardados</span>
              {prefs.bookmarks.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#c8102e] text-white text-[10px]">
                  {prefs.bookmarks.length}
                </span>
              )}
            </Link>
            {pwaPrompt && (
              <button
                type="button"
                onClick={handleInstallHeader}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85 cursor-pointer"
                style={{ borderColor: "#c8102e", color: "#c8102e" }}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Instalar App</span>
              </button>
            )}
            <CoffeeDonateInline compact />
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-[#c8102e] text-white font-mono text-[11px] font-bold uppercase tracking-wider disabled:opacity-50 hover:opacity-90 cursor-pointer"
                aria-label="Actualizar noticias ahora"
                title="Actualizar noticias ahora"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              </button>
            )}
            <button
              type="button"
              onClick={cycleTheme}
              className="w-10 h-10 rounded-md border flex items-center justify-center cursor-pointer"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
              aria-label={themeLabel}
              title={themeLabel}
            >
              <ThemeIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra horizontal de las 26 secciones */}
        <nav
          aria-label="Secciones del portal"
          className="border-t"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
        >
          <div className="max-w-[1400px] mx-auto px-4 flex items-center gap-1 overflow-x-auto scrollbar-none">
            <Link
              to="/actualidad"
              aria-current={pathname.startsWith("/actualidad") ? "page" : undefined}
              className="shrink-0 flex items-center gap-1.5 px-3 py-2.5 min-h-[42px] font-mono text-[11px] uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors font-bold"
              style={{
                borderBottomColor: pathname.startsWith("/actualidad") ? "#c8102e" : "transparent",
                color: "#c8102e",
              }}
            >
              <span>★ Propia</span>
            </Link>
            {SECTIONS.map((sec) => {
              const active = pathname === `/${sec.slug}`;
              return (
                <Link
                  key={sec.slug}
                  to={`/${sec.slug}`}
                  aria-current={active ? "page" : undefined}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-2.5 min-h-[42px] font-mono text-[11px] uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors"
                  style={{
                    borderBottomColor: active ? sec.accent : "transparent",
                    color: active ? sec.accent : "var(--text-secondary)",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <SectionIcon name={sec.icon} className="w-3.5 h-3.5" style={{ color: sec.accent }} />
                  <span>{sec.label}</span>
                </Link>
              );
            })}
            <a
              href="/feed.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 flex items-center gap-1 px-3 py-2.5 min-h-[42px] font-mono text-[11px] text-[#f97316] uppercase tracking-wider whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5" aria-hidden="true" /> RSS
            </a>
          </div>
        </nav>
      </div>

      {/* Cajón deslizable de secciones (móvil/tablet) */}
      {sectionsDrawerOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs lg:hidden flex"
          onClick={() => setSectionsDrawerOpen(false)}
        >
          <aside
            className="w-[86%] max-w-xs h-full overflow-y-auto p-4 border-r flex flex-col gap-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
            onClick={(e) => e.stopPropagation()}
            aria-label="Menú lateral de secciones"
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
              <span className="font-display text-2xl tracking-wider">
                NOTICIASE<span className="text-[#c8102e]">·24H</span>
              </span>
              <button
                type="button"
                onClick={() => setSectionsDrawerOpen(false)}
                className="p-2 cursor-pointer"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {pwaPrompt && (
              <button
                type="button"
                onClick={handleInstallHeader}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85 cursor-pointer"
                style={{ borderColor: "#c8102e", color: "#c8102e" }}
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Instalar App</span>
              </button>
            )}
            <CoffeeDonateInline compact />
              <button
                type="button"
                onClick={() => {
                  setSectionsDrawerOpen(false);
                  setPersonalizeOpen(true);
                }}
                className="flex items-center gap-2 px-3 py-2.5 rounded-md border font-mono text-xs font-bold cursor-pointer"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <SlidersHorizontal className="w-4 h-4 text-[#c8102e]" aria-hidden="true" /> Personalizar Mi Corredera
              </button>
              <Link
                to="/guardados"
                className="flex items-center justify-between px-3 py-2.5 rounded-md border font-mono text-xs font-bold"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#c8102e]" aria-hidden="true" /> Guardados
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#c8102e] text-white text-[10px]">
                  {prefs.bookmarks.length}
                </span>
              </Link>
              <Link
                to="/estadisticas"
                className="flex items-center gap-2 px-3 py-2.5 rounded-md border font-mono text-xs font-bold"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <BarChart3 className="w-4 h-4 text-[#c8102e]" aria-hidden="true" /> Estadísticas y Salud RSS
              </Link>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: "var(--text-muted)" }}>
                Todas las secciones ({SECTIONS.length})
              </p>
              <div className="grid grid-cols-1 gap-1 pb-6">
                {SECTIONS.map((sec) => (
                  <Link
                    key={sec.slug}
                    to={`/${sec.slug}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-md font-mono text-xs hover:opacity-85"
                    style={{
                      backgroundColor: pathname === `/${sec.slug}` ? `${sec.accent}20` : "transparent",
                      color: pathname === `/${sec.slug}` ? sec.accent : "var(--text-primary)",
                    }}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <SectionIcon name={sec.icon} className="w-4 h-4 shrink-0" style={{ color: sec.accent }} />
                      <span className="truncate">{sec.label}</span>
                    </span>
                    {meta?.categoryCounts?.[sec.slug] !== undefined && (
                      <span className="text-[10px] opacity-70">{meta.categoryCounts[sec.slug]}</span>
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
