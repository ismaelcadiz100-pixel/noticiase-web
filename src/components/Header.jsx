import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  Shield, Sun, Moon, BookOpen, Cpu, Zap, RefreshCw, Search, X, Radio,
  BarChart3, Bookmark, SlidersHorizontal, Menu, Pause, Play, Download, Newspaper,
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
  const [pwaPrompt, setPwaPrompt] = useState(() =>
    typeof window !== "undefined" ? window.__noticiasePwaPrompt || null : null
  );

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

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && sectionsDrawerOpen) {
        setSectionsDrawerOpen(false);
        return;
      }
      const inField =
        document.activeElement &&
        ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
      if (inField || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === ",") {
        e.preventDefault();
        setPersonalizeOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sectionsDrawerOpen, setSectionsDrawerOpen, setPersonalizeOpen]);

  const today = new Date().toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const ThemeIcon =
    prefs.theme === "dark"
      ? Moon
      : prefs.theme === "amoled"
        ? Zap
        : prefs.theme === "light"
          ? Sun
          : prefs.theme === "sepia"
            ? BookOpen
            : Cpu;

  const themeLabel = `Tema actual: ${prefs.theme} (pulsar para cambiar)`;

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
    <>
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[90] focus:px-4 focus:py-2 focus:rounded-md focus:bg-brand focus:text-white focus:font-mono focus:text-xs focus:font-bold"
      >
        Saltar al contenido principal
      </a>

      {/* Corredera superior en directo */}
      {tickerLoop.length > 0 && !prefs.tickerHidden && (
        <div
          className="overflow-hidden flex items-center h-8 border-b"
          style={{ backgroundColor: "#071020", borderColor: "#1b2e4d" }}
          aria-label="Corredera de titulares en directo de NOTICIASE 24 H"
        >
          <div className="shrink-0 h-full px-2 sm:px-2.5 bg-brand text-white font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap">
            <span
              className={`w-1.5 h-1.5 rounded-full bg-white ${prefs.tickerPaused ? "" : "animate-pulse"}`}
              aria-hidden="true"
            />
            <span className="hidden min-[420px]:inline">NOTICIASE 24 H ·</span>
            <span className="min-[420px]:hidden">24 H ·</span>
            <span>{clock}</span>
            <button
              type="button"
              onClick={toggleTickerPaused}
              className="ml-0.5 p-1 rounded-xs hover:bg-black/20 cursor-pointer"
              aria-label={prefs.tickerPaused ? "Reanudar corredera" : "Pausar corredera"}
              title={prefs.tickerPaused ? "Reanudar corredera" : "Pausar corredera"}
            >
              {prefs.tickerPaused ? <Play className="w-3 h-3 fill-white" /> : <Pause className="w-3 h-3 fill-white" />}
            </button>
            <button
              type="button"
              onClick={toggleTickerHidden}
              className="p-1 rounded-xs hover:bg-black/20 cursor-pointer"
              aria-label="Ocultar corredera"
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
                    className="font-mono text-[11px] text-[#cfe0f8] hover:text-white px-4 sm:px-5 inline-flex items-center gap-2"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: urgent ? "#ef4444" : sec?.accent || "var(--brand-accent)" }}
                      aria-hidden="true"
                    />
                    {urgent && (
                      <span className="px-1 py-0.2 rounded-xs bg-brand text-white text-[9px] font-bold">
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

      {/* Barra de edición y estado */}
      <div
        className="border-b text-[10px] font-mono"
        style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
      >
        <div className="layout-shell py-1.5 flex items-center justify-between gap-2 flex-wrap">
          <span className="whitespace-nowrap">
            <strong className="text-brand">NOTICIASE 24 H</strong> ·{" "}
            <strong style={{ color: "var(--text-secondary)" }}>{getEditionLabel()}</strong>
            <span className="hidden md:inline capitalize"> · {today}</span>
          </span>
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            {prefs.tickerHidden && tickerItems.length > 0 && (
              <button
                type="button"
                onClick={toggleTickerHidden}
                className="inline-flex items-center gap-1 text-brand font-bold hover:underline cursor-pointer"
              >
                <Play className="w-2.5 h-2.5 fill-current" /> Mostrar corredera
              </button>
            )}
            {meta?.totalArticles > 0 && (
              <span className="whitespace-nowrap">
                <strong style={{ color: "var(--text-primary)" }}>
                  {meta.totalArticles.toLocaleString("es-ES")}
                </strong>{" "}
                <span className="hidden min-[400px]:inline">noticias</span>
              </span>
            )}
            {meta?.updatedAt && <span className="hidden lg:inline">Actualizado {timeAgo(meta.updatedAt)}</span>}
            <Link to="/estadisticas" className="inline-flex items-center gap-1 hover:underline text-brand whitespace-nowrap">
              <BarChart3 className="w-3 h-3" aria-hidden="true" /> RSS
            </Link>
          </div>
        </div>
      </div>

      {/* Cabecera principal con espacio garantizado al 100% para NOTICIASE 24 H en todos los dispositivos */}
      <header
        className={`border-b transition-shadow ${prefs.stickyHeader ? "sticky top-0 z-40 backdrop-blur-md" : ""}`}
        style={{
          backgroundColor: prefs.stickyHeader
            ? "color-mix(in srgb, var(--bg-surface) 95%, transparent)"
            : "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="layout-shell py-2.5 sm:py-3 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5 xl:gap-4">
          {/* Fila 1 (Móvil / Tablet / Portátil < 1280px) o Columna Izquierda (Escritorio >= 1280px) */}
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setSectionsDrawerOpen(true)}
                className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 rounded-md border flex items-center justify-center shrink-0 cursor-pointer"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
                aria-label="Abrir menú de secciones"
              >
                <Menu className="w-5 h-5" />
              </button>

              <Link
                to="/"
                className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0"
                aria-label="NOTICIASE 24 H — Ir a Portada"
              >
                <div className="w-8 h-8 min-[380px]:w-9 min-[380px]:h-9 sm:w-11 sm:h-11 rounded-md bg-brand text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Shield className="w-4 h-4 min-[380px]:w-5 min-[380px]:h-5 sm:w-6 sm:h-6" aria-hidden="true" />
                </div>
                <div className="shrink-0">
                  <div className="font-display text-[1.52rem] min-[360px]:text-[1.72rem] min-[420px]:text-3xl sm:text-4xl leading-none tracking-[0.04em] font-black whitespace-nowrap">
                    NOTICIASE <span className="text-brand">24 H</span>
                  </div>
                  <p
                    className="font-mono text-[8.5px] sm:text-[9.5px] uppercase tracking-[0.14em] whitespace-nowrap mt-0.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    La Corredera de Noticias
                  </p>
                </div>
              </Link>
            </div>

            {/* En móvil (< lg): solo 2 iconos compactos a la derecha para dejar todo el ancho libre a NOTICIASE 24 H */}
            <div className="flex lg:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPersonalizeOpen(true)}
                className="hidden min-[345px]:flex w-9 h-9 sm:w-10 sm:h-10 rounded-md border items-center justify-center cursor-pointer shrink-0"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
                aria-label="Personalizar NOTICIASE 24 H"
                title="Personalizar NOTICIASE 24 H"
              >
                <SlidersHorizontal className="w-4 h-4 text-brand" />
              </button>
              <button
                type="button"
                onClick={cycleTheme}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-md border flex items-center justify-center cursor-pointer shrink-0"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
                aria-label={themeLabel}
                title={themeLabel}
              >
                <ThemeIcon className="w-4 h-4" />
              </button>
            </div>

            {/* En portátiles medianos / tablets horizontales (lg a xl: 1024px-1279px): botonera completa a la derecha con amplio margen */}
            <div className="hidden lg:flex xl:hidden items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPersonalizeOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85 cursor-pointer"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                <span>Personalizar</span>
              </button>
              <Link
                to="/guardados"
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
              >
                <Bookmark className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                <span>Guardados</span>
                {prefs.bookmarks.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-brand text-white text-[10px]">
                    {prefs.bookmarks.length}
                  </span>
                )}
              </Link>
              {pwaPrompt && (
                <button
                  type="button"
                  onClick={handleInstallHeader}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85 cursor-pointer"
                  style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)" }}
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-brand text-white font-mono text-[11px] font-bold uppercase tracking-wider disabled:opacity-50 hover:opacity-90 cursor-pointer"
                  aria-label="Actualizar noticias ahora"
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
              >
                <ThemeIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Fila 2 en móvil/tablet (< lg) con Buscador + App + Café; y columna central en escritorio (>= xl) */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 xl:max-w-xl min-w-0">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0" role="search">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--text-muted)" }}
                aria-hidden="true"
              />
              <label htmlFor="portal-search" className="sr-only">
                Buscar noticias en NOTICIASE 24 H
              </label>
              <input
                ref={searchInputRef}
                id="portal-search"
                type="search"
                value={currentSearchValue}
                onChange={(e) => handleInput(e.target.value)}
                placeholder="Buscar en NOTICIASE 24 H…"
                className="w-full pl-9 pr-9 py-2 min-h-[40px] sm:min-h-[42px] rounded-md border font-mono text-sm outline-hidden"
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
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 opacity-75 hover:opacity-100 cursor-pointer"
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

            {/* Botones rápidos móviles junto al buscador para no restar ni un píxel al logotipo superior */}
            <div className="flex lg:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setPersonalizeOpen(true)}
                className="flex min-[345px]:hidden w-10 h-10 rounded-md border items-center justify-center cursor-pointer shrink-0"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
                aria-label="Personalizar NOTICIASE 24 H"
              >
                <SlidersHorizontal className="w-4 h-4 text-brand" />
              </button>
              {pwaPrompt && (
                <button
                  type="button"
                  onClick={handleInstallHeader}
                  className="inline-flex items-center justify-center gap-1 px-2.5 min-h-[40px] rounded-md border font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0"
                  style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)" }}
                  aria-label="Instalar aplicación"
                  title="Instalar App"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden min-[400px]:inline">App</span>
                </button>
              )}
              <CoffeeDonateInline compact />
            </div>
          </div>

          {/* Acciones escritorio panorámico (>= 1280px xl) */}
          <div className="hidden xl:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPersonalizeOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85 cursor-pointer"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
              title="Personalizar NOTICIASE 24 H (atajo: ,)"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
              <span>Personalizar</span>
            </button>
            <Link
              to="/guardados"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
            >
              <Bookmark className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
              <span>Guardados</span>
              {prefs.bookmarks.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-brand text-white text-[10px]">
                  {prefs.bookmarks.length}
                </span>
              )}
            </Link>
            {pwaPrompt && (
              <button
                type="button"
                onClick={handleInstallHeader}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-85 cursor-pointer"
                style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)" }}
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-brand text-white font-mono text-[11px] font-bold uppercase tracking-wider disabled:opacity-50 hover:opacity-90 cursor-pointer"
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

        <nav
          aria-label="Secciones del portal"
          className="border-t"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
        >
          <div className="layout-shell flex items-center gap-1 overflow-x-auto scrollbar-none">
            <Link
              to="/actualidad"
              aria-current={pathname.startsWith("/actualidad") ? "page" : undefined}
              className="shrink-0 flex items-center gap-1.5 px-3 py-2 min-h-[40px] font-mono text-[11px] uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors font-bold text-brand"
              style={{
                borderBottomColor: pathname.startsWith("/actualidad") ? "var(--brand-accent)" : "transparent",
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
                  className="shrink-0 flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] font-mono text-[11px] uppercase tracking-wider whitespace-nowrap border-b-2 transition-colors"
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
              className="shrink-0 flex items-center gap-1 px-3 py-2 min-h-[40px] font-mono text-[11px] text-[#f97316] uppercase tracking-wider whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5" aria-hidden="true" /> RSS
            </a>
          </div>
        </nav>
      </header>

      {sectionsDrawerOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs lg:hidden flex"
          onClick={() => setSectionsDrawerOpen(false)}
        >
          <aside
            className="w-[88%] max-w-xs h-[100dvh] overflow-y-auto p-4 pb-safe border-r flex flex-col gap-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
            onClick={(e) => e.stopPropagation()}
            aria-label="Menú lateral de secciones de NOTICIASE 24 H"
          >
            <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
              <div className="flex items-center gap-2 shrink-0">
                <div className="w-8 h-8 rounded-md bg-brand text-white flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className="font-display text-2xl tracking-wider whitespace-nowrap">
                  NOTICIASE <span className="text-brand">24 H</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSectionsDrawerOpen(false)}
                className="w-9 h-9 rounded-md border flex items-center justify-center cursor-pointer shrink-0"
                style={{ borderColor: "var(--border-subtle)" }}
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
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
                  style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)" }}
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Instalar Aplicación</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSectionsDrawerOpen(false);
                  setPersonalizeOpen(true);
                }}
                className="flex items-center gap-2 px-3 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold cursor-pointer"
                style={{ borderColor: "var(--brand-accent)", backgroundColor: "color-mix(in srgb, var(--brand-accent) 12%, transparent)" }}
              >
                <SlidersHorizontal className="w-4 h-4 text-brand" aria-hidden="true" /> Estudio de Personalización
              </button>
              <Link
                to="/actualidad"
                className="flex items-center gap-2 px-3 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <Newspaper className="w-4 h-4 text-brand" aria-hidden="true" /> Redacción Propia
              </Link>
              <Link
                to="/guardados"
                className="flex items-center justify-between px-3 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <span className="inline-flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-brand" aria-hidden="true" /> Guardados Offline
                </span>
                <span className="px-2 py-0.5 rounded-full bg-brand text-white text-[10px]">
                  {prefs.bookmarks.length}
                </span>
              </Link>
              <Link
                to="/estadisticas"
                className="flex items-center gap-2 px-3 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <BarChart3 className="w-4 h-4 text-brand" aria-hidden="true" /> Estadísticas y Salud RSS
              </Link>
              <CoffeeDonateInline compact />
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest mb-2" style={{ color: "var(--text-muted)" }}>
                Todas las secciones ({SECTIONS.length})
              </p>
              <div className="grid grid-cols-1 gap-1 pb-8">
                {SECTIONS.map((sec) => (
                  <Link
                    key={sec.slug}
                    to={`/${sec.slug}`}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-md font-mono text-xs hover:opacity-85"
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
    </>
  );
}
