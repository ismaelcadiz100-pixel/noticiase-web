import { useEffect } from "react";
import { X, SlidersHorizontal, Moon, Sun, BookOpen, RotateCcw, VolumeX, Check } from "lucide-react";
import { SECTIONS } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";

export function PersonalizeModal() {
  const {
    prefs,
    setTheme,
    setFontSize,
    setDensity,
    setAutoRefresh,
    toggleFavoriteSection,
    toggleMuteSource,
    resetPrefs,
    personalizeOpen,
    setPersonalizeOpen,
  } = useUserPrefs();

  useEffect(() => {
    if (!personalizeOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setPersonalizeOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [personalizeOpen, setPersonalizeOpen]);

  if (!personalizeOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar Mi Corredera"
      className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => setPersonalizeOpen(false)}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-xl border shadow-2xl p-5 sm:p-6 space-y-6"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-primary)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b pb-3" style={{ borderColor: "var(--border-subtle)" }}>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-[#c8102e]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-2xl tracking-wide leading-none">MI CORREDERA · PERSONALIZAR</h2>
              <p className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                Se guarda en tu dispositivo automáticamente, sin crear cuentas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPersonalizeOpen(false)}
            className="p-2 rounded-md hover:opacity-80 cursor-pointer"
            aria-label="Cerrar personalización"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Apariencia */}
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--text-muted)" }}>
            1. Tema de lectura
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "dark", label: "Oscuro", icon: Moon },
              { id: "light", label: "Papel Día", icon: Sun },
              { id: "sepia", label: "Sepia", icon: BookOpen },
            ].map(({ id, label, icon: Icon }) => {
              const active = prefs.theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTheme(id)}
                  aria-pressed={active}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-lg border font-mono text-xs font-bold cursor-pointer"
                  style={{
                    borderColor: active ? "#c8102e" : "var(--border-subtle)",
                    backgroundColor: active ? "rgba(200,16,46,0.14)" : "var(--bg-elevated)",
                    color: active ? "#c8102e" : "var(--text-primary)",
                  }}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Formato y Tipografía */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--text-muted)" }}>
              2. Vista de noticias
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "editorial", label: "Editorial" },
              { id: "magazine", label: "Revista" },
                { id: "compact", label: "Corredera rápida" },
              ].map((opt) => {
                const active = prefs.density === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDensity(opt.id)}
                    aria-pressed={active}
                    className="py-2.5 px-3 rounded-lg border font-mono text-xs font-bold cursor-pointer"
                    style={{
                      borderColor: active ? "#c8102e" : "var(--border-subtle)",
                      backgroundColor: active ? "rgba(200,16,46,0.14)" : "var(--bg-elevated)",
                      color: active ? "#c8102e" : "var(--text-primary)",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--text-muted)" }}>
              3. Tamaño de letra
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "sm", label: "A-" },
                { id: "md", label: "Normal" },
                { id: "lg", label: "A+" },
              ].map((opt) => {
                const active = prefs.fontSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFontSize(opt.id)}
                    aria-pressed={active}
                    className="py-2.5 px-3 rounded-lg border font-mono text-xs font-bold cursor-pointer"
                    style={{
                      borderColor: active ? "#c8102e" : "var(--border-subtle)",
                      backgroundColor: active ? "rgba(200,16,46,0.14)" : "var(--bg-elevated)",
                      color: active ? "#c8102e" : "var(--text-primary)",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Secciones Favoritas (Feed Para Ti) */}
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--text-muted)" }}>
            4. Tus secciones favoritas («Para ti» · {prefs.favoriteSections.length} elegidas)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {SECTIONS.filter((s) => s.slug !== "ultima-hora" && s.slug !== "mas-leidas").map((sec) => {
              const active = prefs.favoriteSections.includes(sec.slug);
              return (
                <button
                  key={sec.slug}
                  type="button"
                  onClick={() => toggleFavoriteSection(sec.slug)}
                  aria-pressed={active}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono text-[11px] cursor-pointer transition-all"
                  style={{
                    borderColor: active ? sec.accent : "var(--border-subtle)",
                    backgroundColor: active ? `${sec.accent}22` : "var(--bg-elevated)",
                    color: active ? sec.accent : "var(--text-secondary)",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {active && <Check className="w-3 h-3" aria-hidden="true" />}
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Medios silenciados */}
        {prefs.mutedSources.length > 0 && (
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: "var(--text-muted)" }}>
              Medios silenciados (pulsa para reactivar)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {prefs.mutedSources.map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => toggleMuteSource(src)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#c8102e]/40 text-xs font-mono text-[#c8102e] cursor-pointer"
                >
                  <VolumeX className="w-3 h-3" aria-hidden="true" /> {src} ✕
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 6. Auto-aviso de actualización */}
        <label
          className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <div>
            <p className="font-mono text-xs font-bold">Comprobación automática de nuevas noticias</p>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Te avisa discretamente cada 5 minutos cuando llegan titulares nuevos.
            </p>
          </div>
          <input
            type="checkbox"
            checked={prefs.autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
            className="w-5 h-5 accent-[#c8102e]"
          />
        </label>

        {/* Acciones finales */}
        <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: "var(--border-subtle)" }}>
          <button
            type="button"
            onClick={resetPrefs}
            className="inline-flex items-center gap-1.5 font-mono text-xs hover:underline cursor-pointer"
            style={{ color: "var(--text-muted)" }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Restablecer
          </button>
          <button
            type="button"
            onClick={() => setPersonalizeOpen(false)}
            className="px-6 py-2.5 rounded-md bg-[#c8102e] text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
