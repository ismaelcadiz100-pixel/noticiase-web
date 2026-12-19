import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router";
import {
  Shield, X, Download, SlidersHorizontal, Newspaper, Bookmark, BarChart3, Zap, Sparkles,
  CalendarDays,
} from "lucide-react";
import { SECTIONS } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { CoffeeDonateInline } from "./CoffeeDonate.jsx";
import { SectionIcon } from "./Icons.jsx";

export default function MobileDrawer({ meta, pwaPrompt, onInstall }) {
  const { pathname } = useLocation();
  const { prefs, toggleCalmMode, setPersonalizeOpen, setSectionsDrawerOpen } = useUserPrefs();
  const panelRef = useRef(null);
  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    const focusFrame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSectionsDrawerOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = [...(panelRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ) || [])].filter((element) =>
        element.getAttribute("aria-hidden") !== "true" && element.getClientRects().length > 0
      );
      if (!focusable.length) {
        event.preventDefault();
        panelRef.current?.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKeyDown);
      const previousFocus = previousFocusRef.current;
      if (previousFocus?.isConnected) previousFocus.focus();
      previousFocusRef.current = null;
    };
  }, [setSectionsDrawerOpen]);

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs lg:hidden flex"
      onClick={() => setSectionsDrawerOpen(false)}
    >
      <aside
        id="noticiase-mobile-drawer"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-drawer-title"
        tabIndex={-1}
        className="w-[88%] max-w-xs h-[100dvh] overflow-y-auto p-4 pb-safe border-r flex flex-col gap-4 contain-panel"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-primary)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-md bg-brand text-white flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" aria-hidden="true" />
            </div>
            <h2 id="mobile-drawer-title" className="font-display text-2xl tracking-wider whitespace-nowrap">
              NOTICIASE <span className="text-brand">24 H</span>
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setSectionsDrawerOpen(false)}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-md border flex items-center justify-center cursor-pointer shrink-0"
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
              onClick={onInstall}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
              style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)" }}
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Instalar Aplicación</span>
            </button>
          )}
          <Link
            to="/resumen-expres"
            aria-current={pathname === "/resumen-expres" ? "page" : undefined}
            className="flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-md bg-brand text-white font-mono text-xs font-bold"
          >
            <Zap className="w-4 h-4 shrink-0" aria-hidden="true" /> Resumen Diario Exprés (3 min)
          </Link>
          <Link
            to="/servicios"
            aria-current={pathname === "/servicios" ? "page" : undefined}
            className="flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <Sparkles className="w-4 h-4 text-brand shrink-0" aria-hidden="true" /> Paneles públicos: PVPC, carburantes y BOE
          </Link>
          <button
            type="button"
            onClick={toggleCalmMode}
            className="flex items-center justify-between px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold cursor-pointer"
            aria-pressed={prefs.calmMode}
            style={{
              borderColor: prefs.calmMode ? "var(--brand-accent)" : "var(--border-subtle)",
              color: prefs.calmMode ? "var(--brand-accent)" : "var(--text-primary)",
            }}
          >
            <span>Modo Lectura Calma</span>
            <span className="text-[10px] uppercase">{prefs.calmMode ? "ACTIVO" : "OFF"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSectionsDrawerOpen(false);
              setPersonalizeOpen(true);
            }}
            className="flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold cursor-pointer"
            style={{ borderColor: "var(--brand-accent)", backgroundColor: "color-mix(in srgb, var(--brand-accent) 12%, transparent)" }}
          >
            <SlidersHorizontal className="w-4 h-4 text-brand" aria-hidden="true" /> Estudio de Personalización
          </button>
          <Link
            to="/actualidad"
            aria-current={pathname.startsWith("/actualidad") ? "page" : undefined}
            className="flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <Newspaper className="w-4 h-4 text-brand" aria-hidden="true" /> Redacción Propia
          </Link>
          <Link
            to="/guardados"
            aria-current={pathname === "/guardados" ? "page" : undefined}
            className="flex items-center justify-between px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold"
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
            to="/archivo"
            aria-current={pathname.startsWith("/archivo") ? "page" : undefined}
            className="flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <CalendarDays className="w-4 h-4 text-brand" aria-hidden="true" /> Archivo: últimos 3 meses
          </Link>
          <Link
            to="/estadisticas"
            aria-current={pathname === "/estadisticas" ? "page" : undefined}
            className="flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <BarChart3 className="w-4 h-4 text-brand" aria-hidden="true" /> Estadísticas, CWV y Salud RSS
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
                aria-current={pathname === `/${sec.slug}` ? "page" : undefined}
                className="flex items-center justify-between gap-2 px-3 py-2.5 min-h-[44px] rounded-md font-mono text-xs hover:opacity-85"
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
  );
}
