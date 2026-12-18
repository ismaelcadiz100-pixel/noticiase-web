import { useEffect, useState, useMemo, useRef } from "react";
import {
  X, SlidersHorizontal, Moon, Sun, BookOpen, Cpu, Zap, RotateCcw,
  VolumeX, Check, Download, Search, ChevronLeft, ChevronRight, Trash2, Sparkles,
} from "lucide-react";
import { SECTIONS, SECTION_MAP } from "../config/sections.js";
import {
  useUserPrefs,
  ACCENT_PRESETS,
  RECOMMENDED_FAVORITES,
} from "../context/UserPrefsContext.jsx";
import { fetchMeta } from "../lib/newsApi.js";
import { foldAccents } from "../lib/textUtils.js";

const TABS = [
  { id: "apariencia", label: "Apariencia" },
  { id: "lectura", label: "Lectura" },
  { id: "secciones", label: "Secciones" },
  { id: "medios", label: "Medios y Copia" },
];

export function PersonalizeModal() {
  const {
    prefs,
    setTheme,
    setAccentColor,
    setFontFamily,
    setFontSize,
    setDensity,
    setWideLayout,
    setStickyHeader,
    setShowImages,
    setCalmMode,
    setHideRead,
    setDefaultLang,
    setReducedMotion,
    setOpenExternalNewTab,
    setAutoRefresh,
    toggleTickerPaused,
    setTickerHidden,
    toggleFavoriteSection,
    setFavoriteSectionsList,
    moveFavoriteSection,
    toggleMuteSource,
    unmuteAllSources,
    clearReadHistory,
    clearLearnedTopics,
    exportPrefsJson,
    importPrefsJson,
    resetPrefs,
    personalizeOpen,
    setPersonalizeOpen,
  } = useUserPrefs();

  const [activeTab, setActiveTab] = useState("apariencia");
  const [knownSources, setKnownSources] = useState([]);
  const [sourceQuery, setSourceQuery] = useState("");
  const fileInputRef = useRef(null);
  const learnedList = useMemo(
    () => Object.entries(prefs.sectionAffinity || {}).sort((a, b) => b[1] - a[1]).slice(0, 5),
    [prefs.sectionAffinity]
  );

  useEffect(() => {
    if (!personalizeOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setPersonalizeOpen(false);
    };
    window.addEventListener("keydown", onKey);
    fetchMeta()
      .then((m) => {
        if (Array.isArray(m?.topSources)) {
          setKnownSources(m.topSources.map((s) => s.fuente).filter(Boolean));
        }
      })
      .catch(() => {});
    return () => window.removeEventListener("keydown", onKey);
  }, [personalizeOpen, setPersonalizeOpen]);

  const allSelectableSlugs = useMemo(
    () => SECTIONS.filter((s) => s.slug !== "ultima-hora" && s.slug !== "mas-leidas"),
    []
  );

  const filteredSources = useMemo(() => {
    const merged = Array.from(new Set([...prefs.mutedSources, ...knownSources]));
    const q = foldAccents(sourceQuery.trim());
    if (!q) return merged.slice(0, 30);
    return merged.filter((s) => foldAccents(s).includes(q)).slice(0, 30);
  }, [prefs.mutedSources, knownSources, sourceQuery]);

  if (!personalizeOpen) return null;

  function handleFileImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        importPrefsJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personalizar Mi Corredera"
      className="fixed inset-0 z-[75] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => setPersonalizeOpen(false)}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-primary)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera fija */}
        <div
          className="px-4 sm:px-6 pt-4 pb-3 border-b shrink-0"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <SlidersHorizontal className="w-5 h-5 text-brand shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl tracking-wide leading-none flex items-center gap-1.5 flex-wrap">
                  <span className="whitespace-nowrap">NOTICIASE <span className="text-brand">24 H</span></span>
                  <span className="text-sm sm:text-lg opacity-80">· PERSONALIZAR</span>
                </h2>
                <p className="font-mono text-[10px] truncate" style={{ color: "var(--text-muted)" }}>
                  Adaptado a todos tus dispositivos · Guardado local sin cuentas
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPersonalizeOpen(false)}
              className="w-9 h-9 rounded-md border flex items-center justify-center hover:opacity-80 cursor-pointer shrink-0"
              style={{ borderColor: "var(--border-subtle)" }}
              aria-label="Cerrar personalización"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Categorías de personalización"
            className="mt-3 flex items-center gap-1.5 overflow-x-auto scrollbar-none"
          >
            {TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(t.id)}
                  className="shrink-0 px-3 py-1.5 min-h-[34px] rounded-md font-mono text-[11px] uppercase tracking-wider cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? "var(--brand-accent)" : "var(--bg-elevated)",
                    color: active ? "var(--on-brand)" : "var(--text-secondary)",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cuerpo desplazable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {activeTab === "apariencia" && (
            <>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--text-muted)" }}>
                  1. Tema de pantalla
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { id: "system", label: "Auto OS", icon: Cpu },
                    { id: "dark", label: "Oscuro", icon: Moon },
                    { id: "amoled", label: "OLED Puro", icon: Zap },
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
                        className="flex items-center justify-center gap-1.5 py-2.5 px-2.5 min-h-[42px] rounded-lg border font-mono text-xs font-bold cursor-pointer"
                        style={{
                          borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                          backgroundColor: active ? "color-mix(in srgb, var(--brand-accent) 15%, transparent)" : "var(--bg-elevated)",
                          color: active ? "var(--brand-accent)" : "var(--text-primary)",
                        }}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--text-muted)" }}>
                  2. Color de acento del portal
                </p>
                <div className="grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-5 gap-2">
                  {ACCENT_PRESETS.map((acc) => {
                    const active = prefs.accentColor === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setAccentColor(acc.id)}
                        aria-pressed={active}
                        className="flex items-center gap-2 py-2.5 px-3 min-h-[42px] rounded-lg border font-mono text-xs font-bold cursor-pointer"
                        style={{
                          borderColor: active ? acc.hex : "var(--border-subtle)",
                          backgroundColor: active ? `${acc.hex}18` : "var(--bg-elevated)",
                          color: active ? acc.hex : "var(--text-primary)",
                        }}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 flex items-center justify-center text-white"
                          style={{ backgroundColor: acc.hex }}
                        >
                          {active && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className="truncate">{acc.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--text-muted)" }}>
                    3. Tipografía de lectura
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "serif", label: "Periódico" },
                      { id: "sans", label: "Moderna" },
                      { id: "mono", label: "Teletipo" },
                    ].map((opt) => {
                      const active = prefs.fontFamily === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFontFamily(opt.id)}
                          aria-pressed={active}
                          className="py-2.5 px-2 min-h-[42px] rounded-lg border font-mono text-xs font-bold cursor-pointer truncate"
                          style={{
                            borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                            backgroundColor: active ? "color-mix(in srgb, var(--brand-accent) 15%, transparent)" : "var(--bg-elevated)",
                            color: active ? "var(--brand-accent)" : "var(--text-primary)",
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
                    4. Escala de letra
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { id: "sm", label: "A-" },
                      { id: "md", label: "A" },
                      { id: "lg", label: "A+" },
                      { id: "xl", label: "A++" },
                    ].map((opt) => {
                      const active = prefs.fontSize === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFontSize(opt.id)}
                          aria-pressed={active}
                          className="py-2.5 px-2 min-h-[42px] rounded-lg border font-mono text-xs font-bold cursor-pointer"
                          style={{
                            borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                            backgroundColor: active ? "color-mix(in srgb, var(--brand-accent) 15%, transparent)" : "var(--bg-elevated)",
                            color: active ? "var(--brand-accent)" : "var(--text-primary)",
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <label
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold">Modo Pantalla Ancha (Tablets horizontales y Escritorio XL)</p>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Expande el contenedor hasta 1.720 px y habilita 4 columnas en monitores grandes.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.wideLayout}
                    onChange={(e) => setWideLayout(e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                  />
                </label>

                <label
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold">Cabecera de navegación fija al hacer scroll</p>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Mantiene el buscador y las secciones accesibles en la parte superior.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.stickyHeader}
                    onChange={(e) => setStickyHeader(e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                  />
                </label>

                <label
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold">Reducir animaciones y transiciones</p>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Ideal para ahorro de batería, pantallas de tinta electrónica o confort visual.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.reducedMotion}
                    onChange={(e) => setReducedMotion(e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                  />
                </label>
              </div>
            </>
          )}

          {activeTab === "lectura" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-2.5" style={{ color: "var(--text-muted)" }}>
                    1. Diseño de tarjetas (Portada, Secciones y Guardados)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "editorial", label: "Editorial" },
                      { id: "magazine", label: "Revista" },
                      { id: "compact", label: "Corredera" },
                    ].map((opt) => {
                      const active = prefs.density === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDensity(opt.id)}
                          aria-pressed={active}
                          className="py-2.5 px-2 min-h-[42px] rounded-lg border font-mono text-xs font-bold cursor-pointer truncate"
                          style={{
                            borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                            backgroundColor: active ? "color-mix(in srgb, var(--brand-accent) 15%, transparent)" : "var(--bg-elevated)",
                            color: active ? "var(--brand-accent)" : "var(--text-primary)",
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
                    2. Idioma predeterminado
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "all", label: "ES + EN" },
                      { id: "es", label: "Español" },
                      { id: "en", label: "English" },
                    ].map((opt) => {
                      const active = prefs.defaultLang === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDefaultLang(opt.id)}
                          aria-pressed={active}
                          className="py-2.5 px-2 min-h-[42px] rounded-lg border font-mono text-xs font-bold cursor-pointer truncate"
                          style={{
                            borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                            backgroundColor: active ? "color-mix(in srgb, var(--brand-accent) 15%, transparent)" : "var(--bg-elevated)",
                            color: active ? "var(--brand-accent)" : "var(--text-primary)",
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <label
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--brand-accent)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-brand">Modo Lectura Calma (confort cognitivo)</p>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Pausa el teletipo, silencia distracciones y prioriza una lectura serena y enfocada.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs.calmMode)}
                    onChange={(e) => setCalmMode(e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                  />
                </label>

                <label
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold">Mostrar fotografías en las noticias</p>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Desactívalo para activar el Modo Ahorro de Datos y lectura 100 % tipográfica.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.showImages}
                    onChange={(e) => setShowImages(e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                  />
                </label>

                <div
                  className="p-3.5 rounded-lg border space-y-2"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <p className="font-mono text-xs font-bold">Ocultar automáticamente noticias ya leídas</p>
                      <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        Mantiene tu portada limpia mostrando solo titulares nuevos ({prefs.readIds.length} leídas).
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.hideRead}
                      onChange={(e) => setHideRead(e.target.checked)}
                      className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                    />
                  </label>
                  {prefs.readIds.length > 0 && (
                    <button
                      type="button"
                      onClick={clearReadHistory}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-brand hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Vaciar historial de leídas ({prefs.readIds.length})
                    </button>
                  )}
                </div>

                <div
                  className="p-3.5 rounded-lg border space-y-2"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <p className="font-mono text-xs font-bold">Qué recuerda NOTICIASE de ti</p>
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    Todo se guarda solo en este dispositivo. No hay cuenta ni se envía a ningún servidor.
                  </p>
                  <ul className="text-xs space-y-0.5" style={{ color: "var(--text-secondary)" }}>
                    <li>Noticias leídas: {prefs.readIds.length}</li>
                    <li>Noticias guardadas: {prefs.bookmarks.length}</li>
                    <li>Temas elegidos: {prefs.favoriteSections.length}</li>
                    <li>Medios silenciados: {prefs.mutedSources.length}</li>
                    <li>
                      Temas que lees a menudo:{" "}
                      {learnedList.length
                        ? learnedList.map(([slug, n]) => `${SECTION_MAP[slug]?.label || slug} (${n})`).join(", ")
                        : "aún ninguno"}
                    </li>
                  </ul>
                  {Object.keys(prefs.sectionAffinity || {}).length > 0 && (
                    <button
                      type="button"
                      onClick={clearLearnedTopics}
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-brand hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Olvidar lo que has aprendido de mis lecturas
                    </button>
                  )}
                </div>

                <label
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold">Mostrar barra superior de titulares recientes</p>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Teletipo con titulares recientes cuando hay datos editoriales verificados.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={!prefs.tickerHidden}
                    onChange={(e) => setTickerHidden(!e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                  />
                </label>

                {!prefs.tickerHidden && (
                  <label
                    className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                    style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                  >
                    <div>
                      <p className="font-mono text-xs font-bold">Pausar movimiento de la Corredera</p>
                      <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        Mantiene visible la barra superior pero sin desplazamiento automático.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs.tickerPaused}
                      onChange={toggleTickerPaused}
                      className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                    />
                  </label>
                )}

                <label
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold">Comprobación automática de nuevas noticias</p>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Muestra un aviso discreto cuando entran titulares nuevos sin mover tu lectura.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.autoRefresh}
                    onChange={(e) => setAutoRefresh(e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                  />
                </label>

                <label
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border cursor-pointer"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <div>
                    <p className="font-mono text-xs font-bold">Abrir periódicos externos en pestaña nueva</p>
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      Conserva NOTICIASE 24 H abierto al visitar la fuente original.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.openExternalNewTab}
                    onChange={(e) => setOpenExternalNewTab(e.target.checked)}
                    className="w-5 h-5 shrink-0 accent-[var(--brand-accent)]"
                  />
                </label>
              </div>
            </>
          )}

          {activeTab === "secciones" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
                  Tus secciones favoritas ({prefs.favoriteSections.length} activas · personalizan Portada y «Para ti»)
                </p>
                <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => setFavoriteSectionsList(RECOMMENDED_FAVORITES)}
                    className="px-2.5 py-1 rounded-md border cursor-pointer hover:opacity-85"
                    style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
                  >
                    Recomendadas
                  </button>
                  <button
                    type="button"
                    onClick={() => setFavoriteSectionsList(allSelectableSlugs.map((s) => s.slug))}
                    className="px-2.5 py-1 rounded-md border cursor-pointer hover:opacity-85"
                    style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
                  >
                    Todas (24)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFavoriteSectionsList([])}
                    className="px-2.5 py-1 rounded-md border cursor-pointer hover:opacity-85"
                    style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
                  >
                    Limpiar
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {allSelectableSlugs.map((sec) => {
                  const active = prefs.favoriteSections.includes(sec.slug);
                  return (
                    <button
                      key={sec.slug}
                      type="button"
                      onClick={() => toggleFavoriteSection(sec.slug)}
                      aria-pressed={active}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full border font-mono text-[11px] cursor-pointer transition-all"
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

              {prefs.favoriteSections.length > 1 && (
                <div
                  className="p-3.5 rounded-lg border space-y-2"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
                    <Sparkles className="w-3.5 h-3.5 text-brand" /> Orden en tus pestañas rápidas y bloques de Portada
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {prefs.favoriteSections.map((slug, idx) => {
                      const sec = SECTION_MAP[slug];
                      if (!sec) return null;
                      return (
                        <div
                          key={slug}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border font-mono text-[11px]"
                          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                        >
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveFavoriteSection(slug, -1)}
                            aria-label={`Mover ${sec.label} antes`}
                            className="p-0.5 disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                          <span className="font-bold" style={{ color: sec.accent }}>
                            {idx + 1}. {sec.label}
                          </span>
                          <button
                            type="button"
                            disabled={idx === prefs.favoriteSections.length - 1}
                            onClick={() => moveFavoriteSection(slug, 1)}
                            aria-label={`Mover ${sec.label} después`}
                            className="p-0.5 disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === "medios" && (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
                    1. Silenciar o reactivar periódicos ({prefs.mutedSources.length} silenciados)
                  </p>
                  {prefs.mutedSources.length > 0 && (
                    <button
                      type="button"
                      onClick={unmuteAllSources}
                      className="font-mono text-[11px] text-brand hover:underline cursor-pointer"
                    >
                      Reactivar todos
                    </button>
                  )}
                </div>

                <div className="relative mb-3">
                  <Search
                    className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    type="search"
                    value={sourceQuery}
                    onChange={(e) => setSourceQuery(e.target.value)}
                    placeholder="Buscar medio para silenciar o activar…"
                    aria-label="Buscar medio"
                    className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-md border font-mono text-xs outline-hidden"
                    style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                  />
                </div>

                {filteredSources.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
                    {filteredSources.map((src) => {
                      const muted = prefs.mutedSources.includes(src);
                      return (
                        <button
                          key={src}
                          type="button"
                          onClick={() => toggleMuteSource(src)}
                          aria-pressed={muted}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border font-mono text-[11px] cursor-pointer transition-colors"
                          style={{
                            borderColor: muted ? "var(--brand-accent)" : "var(--border-subtle)",
                            backgroundColor: muted ? "color-mix(in srgb, var(--brand-accent) 14%, transparent)" : "var(--bg-elevated)",
                            color: muted ? "var(--brand-accent)" : "var(--text-secondary)",
                          }}
                        >
                          {muted ? <VolumeX className="w-3 h-3" /> : <Check className="w-3 h-3 opacity-60" />}
                          <span>{src}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                    No se encontraron medios con ese nombre.
                  </p>
                )}
              </div>

              <div
                className="p-4 rounded-xl border space-y-3"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <div>
                  <p className="font-mono text-xs font-bold">2. Copia de seguridad sin crear cuentas</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                    Descarga un archivo JSON con tu tema, secciones, medios silenciados y noticias guardadas para restaurarlo en tu móvil, tablet u ordenador.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={exportPrefsJson}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase cursor-pointer hover:opacity-90"
                  >
                    <Download className="w-3.5 h-3.5" /> Exportar mis ajustes
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border font-mono text-xs font-bold uppercase cursor-pointer hover:opacity-85"
                    style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
                  >
                    Importar copia (.json)
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileImport}
                    className="hidden"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Pie fijo */}
        <div
          className="px-4 sm:px-6 py-3 border-t flex items-center justify-between gap-3 shrink-0 pb-safe"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
        >
          <button
            type="button"
            onClick={resetPrefs}
            className="inline-flex items-center gap-1.5 font-mono text-xs hover:underline cursor-pointer py-2"
            style={{ color: "var(--text-muted)" }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Restablecer ajustes
          </button>
          <button
            type="button"
            onClick={() => setPersonalizeOpen(false)}
            className="px-6 py-2.5 min-h-[42px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer hover:opacity-90"
          >
            Guardar y cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
