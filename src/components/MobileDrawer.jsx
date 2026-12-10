import { Link, useLocation } from "react-router";
import {
  Shield, X, Download, SlidersHorizontal, Newspaper, Bookmark, BarChart3, Zap, Sparkles,
} from "lucide-react";
import { SECTIONS } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { CoffeeDonateInline } from "./CoffeeDonate.jsx";
import { SectionIcon } from "./Icons.jsx";

export default function MobileDrawer({ meta, pwaPrompt, onInstall }) {
  const { pathname } = useLocation();
  const { prefs, toggleCalmMode, setPersonalizeOpen, setSectionsDrawerOpen } = useUserPrefs();

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-xs lg:hidden flex"
      onClick={() => setSectionsDrawerOpen(false)}
    >
      <aside
        className="w-[88%] max-w-xs h-[100dvh] overflow-y-auto p-4 pb-safe border-r flex flex-col gap-4 contain-panel"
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
              onClick={onInstall}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
              style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)" }}
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Instalar Aplicación</span>
            </button>
          )}
          <Link
            to="/resumen-expres"
            className="flex items-center gap-2 px-3 py-2.5 min-h-[42px] rounded-md bg-brand text-white font-mono text-xs font-bold"
          >
            <Zap className="w-4 h-4 shrink-0" aria-hidden="true" /> Resumen Diario Exprés (3 min)
          </Link>
          <Link
            to="/servicios"
            className="flex items-center gap-2 px-3 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <Sparkles className="w-4 h-4 text-brand shrink-0" aria-hidden="true" /> Luz PVPC, Gasolina y BOE Hoy
          </Link>
          <button
            type="button"
            onClick={toggleCalmMode}
            className="flex items-center justify-between px-3 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold cursor-pointer"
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
  );
}
