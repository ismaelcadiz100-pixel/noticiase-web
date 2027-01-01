import { effectiveLang } from "../lib/scriptLang.js";
import { useState, useEffect, useCallback, useMemo, Fragment } from "react";
import { Link, useSearchParams } from "react-router";
import { Info, LayoutGrid, List, Newspaper, Star, ArrowUp, Rss } from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import AmazonBlock, { AmazonRotator, promoSeq, esSensible } from "../components/AmazonBlock.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { SectionIcon } from "../components/Icons.jsx";
import { SECTION_MAP, SECTIONS } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchSectionNews, fetchMeta } from "../lib/newsApi.js";
import { DATE_RANGES, DEFAULT_RANGE_ID, findRange, inRange, rangeCutoff, rangeFromParam, rangeToParam } from "../lib/dateRanges.js";
import { useArchiveRange } from "../hooks/useArchiveRange.js";
import { searchNewsFuzzy } from "../lib/searchEngine.js";
import { applySectionSEO } from "../lib/seo.js";
import { evaluateNewsSnapshotFreshness, filterFreshNewsItems } from "../lib/newsFreshness.js";
import { matchesKeyword, readableAccent, badgeBg } from "../lib/textUtils.js";
import { sectionFeedPath } from "../lib/feedLinks.js";
import { SITE_CONFIG } from "../config/site.js";

const PAGE_SIZE = 24;
// Ismael (19/12): en cada sección se elige el rango: 24 h, 48 h, 7, 14, 30, 60 o 90 días.
// La sección trae primero sus titulares más recientes y, si el rango pide más, el archivo
// de esa sección se va bajando día a día según se pulsa «Cargar más» (rendimiento).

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
  const [searchParams, setSearchParams] = useSearchParams();
  const dateFilter = rangeFromParam(searchParams.get("dias")) || DEFAULT_RANGE_ID;
  const setDateFilter = useCallback(
    (id) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (id === DEFAULT_RANGE_ID) next.delete("dias");
          else next.set("dias", rangeToParam(id));
          return next;
        },
        { replace: true, preventScrollReset: true }
      );
    },
    [setSearchParams]
  );
  const [langFilter, setLangFilter] = useState(prefs.defaultLang || "all");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    setSubcat("all");
    setSourceFilter("all");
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

  const sectionIsLoaded = loadedSlug === slug;
  const baseItems = sectionIsLoaded ? items : [];
  const currentSectionFresh = sectionIsLoaded && dataFresh;
  const cutoffMs = useMemo(() => rangeCutoff(dateFilter), [dateFilter]);
  const [needMore, setNeedMore] = useState(false);
  const archiveRange = useArchiveRange({
    scope: slug === "ultima-hora" ? null : slug,
    baseItems,
    cutoffMs,
    needMore,
    enabled: currentSectionFresh && slug !== "mas-leidas",
  });
  const currentItems = archiveRange.items;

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
      // Solo noindex si no hay nada que mostrar: un dato «caducado» no debe quitar del índice una página que el HTML prerenderizado ya trae con contenido.
      noindex: !currentSectionFresh && currentItems.length === 0,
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

  // Chips de medios: respetan el filtro de idioma y, con «ES+EN», ponen primero los medios en español.
  const availableSources = useMemo(() => {
    const counts = new Map();
    const spanish = new Map();
    for (const item of currentItems) {
      if (!item.fuente || prefs.mutedSources.includes(item.fuente)) continue;
      const lang = effectiveLang(item);
      if (lang === "xx") continue;
      if (langFilter !== "all" && lang !== langFilter) continue;
      counts.set(item.fuente, (counts.get(item.fuente) || 0) + 1);
      if (lang === "es") spanish.set(item.fuente, true);
    }
    return [...counts.entries()]
      .sort((a, b) => (spanish.has(b[0]) ? 1 : 0) - (spanish.has(a[0]) ? 1 : 0) || b[1] - a[1])
      .slice(0, 12);
  }, [currentItems, prefs.mutedSources, langFilter]);

  const filtered = useMemo(() => {
    const readSet = prefs.hideRead && prefs.readIds.length ? new Set(prefs.readIds) : null;

    let list = currentItems.filter((item) => {
      if (prefs.mutedSources.includes(item.fuente)) return false;
      if (effectiveLang(item) === "xx") return false;
      if (readSet && readSet.has(item.id)) return false;
      if (langFilter !== "all" && (item.lang || "es") !== langFilter) return false;
      if (sourceFilter !== "all" && item.fuente !== sourceFilter) return false;
      if (!inRange(item, cutoffMs)) return false;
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
    cutoffMs,
    subcat,
    query,
    config,
  ]);

  // Se bajan más días del archivo solo si faltan titulares para llenar lo que se ve.
  const wantMore = filtered.length <= visibleCount;
  useEffect(() => {
    setNeedMore(wantMore);
  }, [wantMore]);

  if (!config) return null;

  const isFav = prefs.favoriteSections.includes(slug);
  const visibleItems = filtered.slice(0, visibleCount);
  const hasActiveFilter =
    subcat !== "all" ||
    sourceFilter !== "all" ||
    dateFilter !== DEFAULT_RANGE_ID ||
    langFilter !== (prefs.defaultLang || "all") ||
    Boolean(query.trim());

  const hasActiveFilterExceptRange =
    subcat !== "all" ||
    sourceFilter !== "all" ||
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

            </div>
          </div>

          <div role="group" aria-label="Rango de días" className="mt-4 flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 scroll-fade">
            <span className="shrink-0 font-mono text-[11px] uppercase mr-1" style={{ color: "var(--text-secondary)" }}>
              Días:
            </span>
            {DATE_RANGES.map((df) => (
              <button
                key={df.id}
                type="button"
                onClick={() => {
                  setDateFilter(df.id);
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-pressed={dateFilter === df.id}
                title={`Noticias de ${df.longLabel}`}
                className="shrink-0 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-md border font-mono text-[11px] uppercase cursor-pointer whitespace-nowrap"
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

          <div className="mt-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2.5 gap-y-2">
            <div className="order-2 sm:order-1 basis-full sm:basis-auto min-w-0 flex items-center gap-1.5 overflow-x-auto scrollbar-none scroll-fade">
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

            <div className="order-1 sm:order-2 w-full sm:w-auto flex items-center justify-between sm:justify-end gap-1 shrink-0">
              <span className="font-mono text-[11px] sm:mr-1.5" style={{ color: "var(--text-muted)" }} aria-live="polite">
                {filtered.length.toLocaleString("es-ES")} noticias{dateFilter !== DEFAULT_RANGE_ID ? ` · ${findRange(dateFilter)?.label || ""}` : ""}
              </span>
              <div className="flex items-center gap-1">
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
          </div>

          {availableSources.length > 1 && (
            <div className="mt-3 pt-3 border-t flex items-center gap-1.5 overflow-x-auto scrollbar-none scroll-fade" style={{ borderColor: "var(--border-subtle)" }}>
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
        ) : visibleItems.length === 0 && archiveRange.loading ? (
          <p role="status" className="font-mono text-sm py-16 text-center" style={{ color: "var(--text-secondary)" }}>
            Buscando noticias de {findRange(dateFilter)?.longLabel}…
          </p>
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
                    setDateFilter(DEFAULT_RANGE_ID);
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
                {!esSensible(slug) && idx % 8 === 7 && idx < visibleItems.length - 1 && <AmazonRotator slot={Math.floor(idx / 8)} exclude={["kindle"]} tema={slug} className="!my-0 !rounded-none" />}
              </Fragment>
            ))}
          </div>
        ) : prefs.density === "magazine" ? (
          <div className="space-y-4">
            {visibleItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard item={item} magazine accentOverride={config.accent} />
                {!esSensible(slug) && idx % 8 === 7 && idx < visibleItems.length - 1 && <AmazonRotator slot={Math.floor(idx / 8)} exclude={["kindle"]} tema={slug} />}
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
                {!esSensible(slug) && idx % 8 === 7 && idx < visibleItems.length - 1 && <AmazonRotator slot={Math.floor(idx / 8)} exclude={["kindle"]} tema={slug} className="col-span-full" />}
              </Fragment>
            ))}
          </div>
        )}

        {!loading && currentSectionFresh && (filtered.length > visibleCount || archiveRange.hasMore) && (
          <div className="flex justify-center mt-8">
            <button
              type="button"
              onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
              disabled={archiveRange.loading}
              aria-busy={archiveRange.loading}
              className="px-7 py-3 min-h-[44px] rounded-md font-mono text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-70 disabled:cursor-wait"
              style={{ backgroundColor: badgeBg(config.accent), color: "#ffffff" }}
            >
              {archiveRange.loading
                ? "Cargando días anteriores…"
                : archiveRange.hasMore
                  ? "Cargar más"
                  : `Cargar más (${filtered.length - visibleCount} restantes)`}
            </button>
          </div>
        )}

        {!loading && currentSectionFresh && (
          <div className="flex flex-col items-center gap-2 mt-6 text-center">
            <p role="status" aria-live="polite" className="text-xs min-h-[1rem]" style={{ color: "var(--text-secondary)" }}>
              {archiveRange.loading
                ? "Cargando noticias de días anteriores…"
                : `Mostrando ${Math.min(visibleCount, filtered.length).toLocaleString("es-ES")} de ${
                    archiveRange.hasMore && archiveRange.rangeTotal && !hasActiveFilterExceptRange
                      ? `unas ${Math.max(archiveRange.rangeTotal, filtered.length).toLocaleString("es-ES")}`
                      : filtered.length.toLocaleString("es-ES")
                  } noticias de ${findRange(dateFilter)?.longLabel || "los últimos 90 días"}.`}
            </p>
            {slug !== "mas-leidas" && (
              <Link to="/archivo" className="text-xs underline" style={{ color: "var(--text-secondary)" }}>
                Ver el archivo completo día a día
              </Link>
            )}
          </div>
        )}

        <nav aria-label="Otras secciones" className="mt-10">
          <h2 className="font-mono text-[11px] font-bold uppercase tracking-widest mb-3" style={{ color: "var(--text-secondary)" }}>
            Explora otras secciones
          </h2>
          <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {SECTIONS.filter((s) => s.slug !== slug).map((s) => (
              <li key={s.slug}>
                <Link
                  to={`/${s.slug}`}
                  className="flex items-center gap-2 px-3 py-2.5 min-h-[44px] rounded-lg border text-sm font-semibold hover:shadow-sm transition-shadow"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderLeft: `3px solid ${s.accent}`, color: "var(--text-primary)" }}
                >
                  <SectionIcon name={s.icon} className="w-4 h-4 shrink-0" style={{ color: readableAccent(s.accent) }} />
                  <span className="truncate">{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <CoffeeDonateInline />
      <AmazonBlock promo="kindle" />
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
