import { useState, useEffect, useCallback, useMemo, Fragment } from "react";
import { Link } from "react-router";
import { Info, LayoutGrid, List, Newspaper, Star, ArrowUp, Rss } from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { HilltopSlot } from "../components/HilltopAds.jsx";
import { repeatingSlotAfter } from "../lib/adPlacement.js";
import { SponsoredLink } from "../components/SponsoredLink.jsx";
import { SectionIcon } from "../components/Icons.jsx";
import { SECTION_MAP } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchSectionNews, fetchMeta, fetchArchiveIndex, fetchArchiveDay } from "../lib/newsApi.js";
import { belongsToSection, mergeNewsById, nextArchiveDays, formatArchiveDay } from "../lib/archive.js";
import { searchNewsFuzzy } from "../lib/searchEngine.js";
import { applySectionSEO } from "../lib/seo.js";
import { evaluateNewsSnapshotFreshness, filterFreshNewsItems } from "../lib/newsFreshness.js";
import { matchesKeyword, readableAccent, badgeBg } from "../lib/textUtils.js";
import { sectionFeedPath } from "../lib/feedLinks.js";
import { SITE_CONFIG } from "../config/site.js";

const PAGE_SIZE = 24;
// Ismael (19/12): noticias desde 3 meses atrás. La sección trae primero las más recientes
// y «Cargar días anteriores» suma el archivo día a día hasta 90 días.
const DATE_FILTERS = [
  { id: "all", label: "3 meses" },
  { id: "7d", label: "7 días", ms: 7 * 24 * 60 * 60 * 1000 },
  { id: "48h", label: "48 h", ms: 48 * 60 * 60 * 1000 },
  { id: "24h", label: "24 h", ms: 24 * 60 * 60 * 1000 },
];
// Días de archivo que se revisan como máximo en cada pulsación (para secciones con pocos titulares).
const ARCHIVE_DAYS_PER_CLICK = 12;

export default function SectionPage({ slug }) {
  const config = SECTION_MAP[slug];
  const { prefs, setDensity, setHideRead, toggleFavoriteSection } = useUserPrefs();

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [dataFresh, setDataFresh] = useState(false);
  const [loadedSlug, setLoadedSlug] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subcat, setSubcat] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [langFilter, setLangFilter] = useState(prefs.defaultLang || "all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showTop, setShowTop] = useState(false);
  const [archiveLoadedDays, setArchiveLoadedDays] = useState(() => new Set());
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveDone, setArchiveDone] = useState(false);
  const [archiveStatus, setArchiveStatus] = useState("");

  useEffect(() => {
    setSubcat("all");
    setSourceFilter("all");
    setDateFilter("all");
    setLangFilter(prefs.defaultLang || "all");
    setQuery("");
    setVisibleCount(PAGE_SIZE);
    window.scrollTo(0, 0);
  }, [slug, prefs.defaultLang]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 520);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const load = useCallback(
    async ({ force = false, signal } = {}) => {
      try {
        setItems([]);
        setDataFresh(false);
        setLoadedSlug(null);
        setArchiveLoadedDays(new Set());
        setArchiveDone(false);
        setArchiveStatus("");
        setMeta((current) => ({ ...(current || {}), freshness: { ...(current?.freshness || {}), stale: true } }));
        if (force) setRefreshing(true);
        setLoading(true);
        const [sectionData, metaObj] = await Promise.all([
          fetchSectionNews(slug, { force, signal }),
          fetchMeta({ force, signal }).catch(() => null),
        ]);
        if (signal?.aborted) return;
        const freshness = evaluateNewsSnapshotFreshness(metaObj);
        setDataFresh(freshness.fresh);
        setLoadedSlug(slug);
        setItems(freshness.fresh ? filterFreshNewsItems(sectionData) : []);
        if (metaObj) setMeta({ ...metaObj, freshness: { ...(metaObj.freshness || {}), stale: !freshness.fresh } });
        else setMeta({ freshness: { stale: true } });
      } catch {
        if (!signal?.aborted) {
          setItems([]);
          setDataFresh(false);
          setLoadedSlug(slug);
          setMeta((current) => ({ ...(current || {}), freshness: { ...(current?.freshness || {}), stale: true } }));
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [slug]
  );

  useEffect(() => {
    const ctrl = new AbortController();
    load({ signal: ctrl.signal });
    return () => ctrl.abort();
  }, [load]);

  const loadOlderDays = useCallback(async () => {
    if (archiveLoading) return;
    setArchiveLoading(true);
    setArchiveStatus("Cargando días anteriores…");
    try {
      const index = await fetchArchiveIndex();
      const loaded = new Set(archiveLoadedDays);
      let oldestShown = items.length ? items[items.length - 1].fecha_publicacion : null;
      let added = [];
      let scanned = 0;
      let lastDay = null;
      while (scanned < ARCHIVE_DAYS_PER_CLICK) {
        const days = nextArchiveDays(index?.days, { oldestShown, loadedDays: loaded, batch: 3 });
        if (days.length === 0) break;
        const lists = await Promise.all(days.map((day) => fetchArchiveDay(day)));
        days.forEach((day) => loaded.add(day));
        scanned += days.length;
        lastDay = days[days.length - 1];
        const known = new Set(items.map((it) => it.id));
        const fresh = filterFreshNewsItems(lists.flat()).filter((it) => belongsToSection(it, slug) && !known.has(it.id));
        added = added.concat(fresh);
        if (added.length >= 6) break;
        // Si este lote no trajo nada de la sección, se sigue por el día siguiente más antiguo.
        oldestShown = `${lastDay}T12:00:00Z`;
      }
      setArchiveLoadedDays(loaded);
      const remaining = nextArchiveDays(index?.days, { oldestShown: lastDay ? `${lastDay}T12:00:00Z` : oldestShown, loadedDays: loaded, batch: 1 });
      if (!index || remaining.length === 0) setArchiveDone(true);
      if (added.length) {
        setItems((current) => mergeNewsById(current, added));
        setVisibleCount((v) => v + Math.max(PAGE_SIZE, added.length > 200 ? 200 : added.length));
        setArchiveStatus(`Se han añadido ${added.length} noticias${lastDay ? ` hasta el ${formatArchiveDay(lastDay)}` : ""}.`);
      } else {
        setArchiveStatus(index ? "No hay más noticias de esta sección en el archivo de 3 meses." : "El archivo no está disponible ahora mismo. Inténtalo más tarde.");
      }
    } catch {
      setArchiveStatus("No se pudo cargar el archivo. Inténtalo de nuevo.");
    } finally {
      setArchiveLoading(false);
    }
  }, [archiveLoading, archiveLoadedDays, items, slug]);

  const sectionIsLoaded = loadedSlug === slug;
  const currentItems = sectionIsLoaded ? items : [];
  const currentSectionFresh = sectionIsLoaded && dataFresh;

  useEffect(() => {
    if (!config) return;
    // No se marca noindex mientras la sección aún está cargando.
    if (loading) return;
    applySectionSEO({
      title: config.seoTitle,
      description: config.seoDesc,
      path: `/${config.slug}`,
      section: config.label,
      count: currentItems.length,
      noindex: !currentSectionFresh || currentItems.length === 0,
    });
  }, [config, currentItems.length, currentSectionFresh, loading]);

  // RSS de la sección en <head> para que los lectores y navegadores lo detecten.
  useEffect(() => {
    if (!config) return undefined;
    const link = document.createElement("link");
    link.rel = "alternate";
    link.type = "application/rss+xml";
    link.title = `NOTICIASE — ${config.label}`;
    link.href = `${SITE_CONFIG.baseUrl}${sectionFeedPath(config.slug)}`;
    link.dataset.sectionFeed = "true";
    document.querySelectorAll('link[data-section-feed="true"]').forEach((el) => el.remove());
    document.head.appendChild(link);
    return () => link.remove();
  }, [config]);

  const availableSources = useMemo(() => {
    const counts = new Map();
    for (const item of currentItems) {
      if (!item.fuente || prefs.mutedSources.includes(item.fuente)) continue;
      counts.set(item.fuente, (counts.get(item.fuente) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [currentItems, prefs.mutedSources]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const readSet = prefs.hideRead && prefs.readIds.length ? new Set(prefs.readIds) : null;

    let list = currentItems.filter((item) => {
      if (prefs.mutedSources.includes(item.fuente)) return false;
      if (readSet && readSet.has(item.id)) return false;
      if (langFilter !== "all" && (item.lang || "es") !== langFilter) return false;
      if (sourceFilter !== "all" && item.fuente !== sourceFilter) return false;
      if (dateFilter !== "all") {
        const ts = new Date(item.fecha_publicacion).getTime();
        const maxAge = DATE_FILTERS.find((df) => df.id === dateFilter)?.ms ?? 48 * 60 * 60 * 1000;
        if (Number.isNaN(ts) || now - ts > maxAge) return false;
      }
      if (subcat !== "all") {
        const sc = config?.subcats?.find((s) => s.id === subcat);
        if (sc?.keys?.length) {
          const text = `${item.titulo || ""} ${item.descripcion || ""}`;
          if (!sc.keys.some((kw) => matchesKeyword(text, kw))) return false;
        }
      }
      return true;
    });

    if (query.trim()) {
      list = searchNewsFuzzy(list, query);
    }
    return list;
  }, [
    currentItems,
    prefs.mutedSources,
    prefs.hideRead,
    prefs.readIds,
    langFilter,
    sourceFilter,
    dateFilter,
    subcat,
    query,
    config,
  ]);

  if (!config) return null;

  const isFav = prefs.favoriteSections.includes(slug);
  const visibleItems = filtered.slice(0, visibleCount);
  const hasActiveFilter =
    subcat !== "all" ||
    sourceFilter !== "all" ||
    dateFilter !== "all" ||
    langFilter !== (prefs.defaultLang || "all") ||
    Boolean(query.trim());

  const gridColsClass = prefs.wideLayout
    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4"
    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4";

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        queryInput={query}
        onSearchChange={(v) => {
          setQuery(v);
          setVisibleCount(PAGE_SIZE);
        }}
        onClearSearch={() => setQuery("")}
        onRefresh={() => load({ force: true })}
        refreshing={refreshing}
        meta={meta}
        tickerItems={loading || currentItems.length > 0 ? currentItems.slice(0, 10) : null}
      />

      <section
        aria-label={`Cabecera de la sección ${config.label}`}
        className="border-b"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          borderTop: `4px solid ${config.accent}`,
        }}
      >
        <div className="layout-shell py-5 sm:py-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg flex items-center justify-center shrink-0 border-2"
                style={{ borderColor: config.accent, backgroundColor: `${config.accent}18` }}
              >
                <SectionIcon name={config.icon} className="w-6 h-6 sm:w-7 sm:h-7" style={{ color: config.accent }} />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-1 whitespace-nowrap" style={{ color: readableAccent(config.accent) }}>
                  {currentSectionFresh ? "NOTICIASE 24 H · ACTUALIDAD VERIFICADA" : "NOTICIASE 24 H · CONTENIDO EN PAUSA"}
                </p>
                <h1 className="font-display text-3xl sm:text-5xl leading-none tracking-wide break-words">
                  {config.label.toUpperCase()}
                </h1>
                <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
                  {config.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <a
                href={sectionFeedPath(slug)}
                target="_blank"
                rel="noopener noreferrer"
                title={`RSS de ${config.label}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border font-mono text-[11px] font-bold uppercase"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
              >
                <Rss className="w-3.5 h-3.5 text-[#f97316]" aria-hidden="true" /> RSS
              </a>
              {slug !== "ultima-hora" && slug !== "mas-leidas" && (
                <button
                  type="button"
                  onClick={() => toggleFavoriteSection(slug)}
                  aria-pressed={isFav}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md border font-mono text-[11px] font-bold uppercase cursor-pointer"
                  style={{
                    borderColor: isFav ? config.accent : "var(--border-subtle)",
                    backgroundColor: isFav ? `${config.accent}20` : "transparent",
                    color: isFav ? "var(--text-primary)" : "var(--text-secondary)",
                  }}
                >
                  <Star className={`w-3.5 h-3.5 ${isFav ? "fill-current" : ""}`} aria-hidden="true" />
                  {isFav ? "Siguiendo" : "Seguir"}
                </button>
              )}

              {DATE_FILTERS.map((df) => (
                <button
                  key={df.id}
                  type="button"
                  onClick={() => {
                    setDateFilter(df.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  aria-pressed={dateFilter === df.id}
                  className="px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-md border font-mono text-[11px] uppercase cursor-pointer"
                  style={{
                    borderColor: dateFilter === df.id ? config.accent : "var(--border-subtle)",
                    backgroundColor: dateFilter === df.id ? `${config.accent}20` : "transparent",
                    color: dateFilter === df.id ? "var(--text-primary)" : "var(--text-secondary)",
                    fontWeight: dateFilter === df.id ? 700 : 500,
                  }}
                >
                  {df.label}
                </button>
              ))}
            </div>
          </div>

          {config.disclaimer && (
            <div
              className="mt-4 px-3.5 py-2.5 rounded-md border text-xs flex items-start gap-2"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: `${config.accent}55`,
                color: "var(--text-secondary)",
              }}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: config.accent }} aria-hidden="true" />
              <span>{config.disclaimer}</span>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {config.subcats?.map((sc) => {
                const active = subcat === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setSubcat(sc.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    aria-pressed={active}
                    className="shrink-0 px-3 py-2 min-h-[36px] rounded-md font-mono text-[11px] uppercase tracking-wider cursor-pointer"
                    style={{
                      backgroundColor: active ? `${config.accent}26` : "var(--bg-elevated)",
                      boxShadow: active ? `inset 0 0 0 1.5px ${config.accent}` : "none",
                      color: active ? "var(--text-primary)" : "var(--text-secondary)",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    {sc.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <span className="hidden md:inline font-mono text-[11px] mr-1.5" style={{ color: "var(--text-muted)" }}>
                {filtered.length} noticias
              </span>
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
                      borderColor: active ? config.accent : "var(--border-subtle)",
                      color: active ? config.accent : "var(--text-muted)",
                    }}
                    aria-label={label}
                    title={label}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          {availableSources.length > 1 && (
            <div className="mt-3 pt-3 border-t flex items-center gap-1.5 overflow-x-auto scrollbar-none" style={{ borderColor: "var(--border-subtle)" }}>
              <span className="font-mono text-[10px] uppercase tracking-widest shrink-0 mr-1" style={{ color: "var(--text-muted)" }}>
                Medios:
              </span>
              <button
                type="button"
                onClick={() => {
                  setSourceFilter("all");
                  setVisibleCount(PAGE_SIZE);
                }}
                className="shrink-0 px-2.5 py-1 rounded-full border font-mono text-[10px] cursor-pointer"
                style={{
                  borderColor: sourceFilter === "all" ? config.accent : "var(--border-subtle)",
                  backgroundColor: sourceFilter === "all" ? `${config.accent}20` : "transparent",
                  color: sourceFilter === "all" ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                Todos
              </button>
              {availableSources.map(([src, count]) => {
                const active = sourceFilter === src;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => {
                      setSourceFilter(active ? "all" : src);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className="shrink-0 px-2.5 py-1 rounded-full border font-mono text-[10px] cursor-pointer"
                    style={{
                      borderColor: active ? config.accent : "var(--border-subtle)",
                      backgroundColor: active ? `${config.accent}20` : "transparent",
                      color: active ? "var(--text-primary)" : "var(--text-secondary)",
                    }}
                  >
                    {src} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <main id="contenido-principal" className="flex-1 layout-shell py-6">
        {!loading && !currentSectionFresh && (
          <div role="status" className="mb-4 rounded-lg border p-4 text-sm" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)", color: "var(--text-secondary)" }}>
            <strong>Actualidad de esta sección temporalmente en pausa.</strong>
            <p className="mt-1">El último conjunto de titulares no ha superado los controles de antigüedad y verificación. Por transparencia, no mostramos artículos almacenados como si fueran actuales. Puedes consultar los medios originales o volver cuando se complete una actualización validada.</p>
            <a className="inline-block mt-2 text-brand underline" href="https://news.google.com/" target="_blank" rel="noopener noreferrer">Consultar otras fuentes de actualidad</a>
          </div>
        )}
        {loading ? (
          <div className={gridColsClass}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-lg animate-pulse border"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div
            className="text-center py-16 px-4 rounded-xl border"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <p className="font-mono text-sm mb-3" style={{ color: "var(--text-secondary)" }}>
              {currentSectionFresh ? `No hay noticias en ${config.label} para los filtros seleccionados.` : `Los titulares de ${config.label} están temporalmente ocultos mientras se verifican y renuevan las fuentes.`}
            </p>
            <div className="flex justify-center gap-2 flex-wrap">
              {(hasActiveFilter || prefs.hideRead) && (
                <button
                  type="button"
                  onClick={() => {
                    setSubcat("all");
                    setSourceFilter("all");
                    setDateFilter("all");
                    setLangFilter(prefs.defaultLang || "all");
                    if (prefs.hideRead) setHideRead(false);
                    setQuery("");
                  }}
                  className="px-4 py-2 rounded-md font-mono text-xs font-bold uppercase cursor-pointer"
                  style={{ backgroundColor: badgeBg(config.accent), color: "#ffffff" }}
                >
                  Quitar filtros
                </button>
              )}
              <Link
                to="/"
                className="px-4 py-2 rounded-md border font-mono text-xs uppercase"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                Volver a Portada
              </Link>
            </div>
          </div>
        ) : prefs.density === "compact" ? (
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}>
            {visibleItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard item={item} compact accentOverride={config.accent} />
                {idx === 3 && <HilltopSlot name="banner300x100Mobile" />}
                {idx === 6 && <HilltopSlot name="banner300x250" />}
                {idx === 13 && <HilltopSlot name="banner300x100Mobile" />}
                {idx === 19 && <HilltopSlot name="banner300x250" />}
                {repeatingSlotAfter(idx) && <HilltopSlot name={repeatingSlotAfter(idx)} />}
              </Fragment>
            ))}
          </div>
        ) : prefs.density === "magazine" ? (
          <div className="space-y-4">
            {visibleItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard item={item} magazine accentOverride={config.accent} />
                {idx === 3 && <HilltopSlot name="banner300x100Mobile" />}
                {idx === 6 && <HilltopSlot name="banner300x250" />}
                {idx === 13 && <HilltopSlot name="banner300x100Mobile" />}
                {idx === 19 && <HilltopSlot name="banner300x250" />}
                {repeatingSlotAfter(idx) && <HilltopSlot name={repeatingSlotAfter(idx)} />}
              </Fragment>
            ))}
          </div>
        ) : (
          <div className={gridColsClass}>
            {visibleItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard
                  item={item}
                  lead={idx === 0 && !hasActiveFilter}
                  accentOverride={config.accent}
                />
                {idx === 3 && <HilltopSlot name="banner300x100Mobile" />}
                {idx === 6 && <HilltopSlot name="banner300x250" />}
                {idx === 13 && <HilltopSlot name="banner300x100Mobile" />}
                {idx === 19 && <HilltopSlot name="banner300x250" />}
                {repeatingSlotAfter(idx) && <HilltopSlot name={repeatingSlotAfter(idx)} />}
              </Fragment>
            ))}
          </div>
        )}

        {filtered.length > visibleCount && (
          <div className="flex justify-center mt-8">
            <button
              type="button"
              onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
              className="px-7 py-3 min-h-[44px] rounded-md font-mono text-xs font-bold uppercase tracking-wider cursor-pointer"
              style={{ backgroundColor: badgeBg(config.accent), color: "#ffffff" }}
            >
              Cargar más ({filtered.length - visibleCount} restantes)
            </button>
          </div>
        )}

        {!loading && currentSectionFresh && slug !== "mas-leidas" && dateFilter === "all" && filtered.length <= visibleCount && (
          <div className="flex flex-col items-center gap-2 mt-8 text-center">
            {!archiveDone && (
              <button
                type="button"
                onClick={loadOlderDays}
                disabled={archiveLoading}
                aria-busy={archiveLoading}
                className="px-7 py-3 min-h-[44px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                style={{ borderColor: config.accent, color: "var(--text-primary)" }}
              >
                {archiveLoading ? "Cargando…" : "Cargar días anteriores (hasta 3 meses)"}
              </button>
            )}
            <p role="status" aria-live="polite" className="text-xs min-h-[1rem]" style={{ color: "var(--text-secondary)" }}>
              {archiveStatus}
            </p>
            <Link to="/archivo" className="text-xs underline" style={{ color: "var(--text-secondary)" }}>
              Ver el archivo completo día a día
            </Link>
          </div>
        )}

        <SponsoredLink />
        <CoffeeDonateInline />
      </main>

      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Volver arriba"
          className="fixed bottom-20 lg:bottom-6 right-4 z-30 w-11 h-11 rounded-full bg-brand text-white shadow-lg flex items-center justify-center hover:opacity-90 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
      <Footer />
    </div>
  );
}
