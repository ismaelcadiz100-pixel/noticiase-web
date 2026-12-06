import { useState, useEffect, useCallback, useMemo, useRef, Fragment } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertTriangle, ArrowUp, TrendingUp, Sparkles, SlidersHorizontal,
  LayoutGrid, List, RefreshCw, Clock, ArrowRight, Bookmark, Image as ImageIcon,
} from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { AdSlot } from "../components/AdSlot.jsx";
import { SectionIcon } from "../components/Icons.jsx";
import { SECTIONS, SECTION_MAP } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchAllNews, fetchMeta } from "../lib/newsApi.js";
import { applyHomeSEO } from "../lib/seo.js";
import {
  extractYouTubeId,
  foldAccents,
  includesNormalized,
  isBreakingNews,
  timeAgo,
} from "../lib/textUtils.js";

const PAGE_SIZE = 24;
const SPOTLIGHT_SLUGS = ["politica", "economia", "tecnologia", "deportes", "ciencia", "ccn-cert"];

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";

  const { prefs, setDensity, setPersonalizeOpen, isBookmarked, toggleBookmark } = useUserPrefs();

  const [news, setNews] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasNewUpdate, setHasNewUpdate] = useState(false);
  const [tab, setTab] = useState("portada"); // "portada" | "parati" | slug
  const [onlyWithPhoto, setOnlyWithPhoto] = useState(false);
  const [queryInput, setQueryInput] = useState(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showTop, setShowTop] = useState(false);

  const searchTimer = useRef(null);
  const knownUpdatedAt = useRef(null);

  useEffect(() => {
    applyHomeSEO();
  }, []);

  // Sincronizar cuando se navega desde otra página con /?q=...
  useEffect(() => {
    setQueryInput(urlQuery);
    setQuery(urlQuery);
    setVisibleCount(PAGE_SIZE);
  }, [urlQuery]);

  useEffect(() => {
    return () => clearTimeout(searchTimer.current);
  }, []);

  const loadData = useCallback(async ({ force = false, signal } = {}) => {
    try {
      if (force) setRefreshing(true);
      const [items, metaObj] = await Promise.all([
        fetchAllNews({ force, signal }),
        fetchMeta({ force, signal }).catch(() => null),
      ]);
      if (signal?.aborted) return;
      setNews(items);
      if (metaObj) {
        setMeta(metaObj);
        knownUpdatedAt.current = metaObj.updatedAt;
      }
      setHasNewUpdate(false);
    } catch {
      // silencioso en abort
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    loadData({ signal: ctrl.signal });
    return () => ctrl.abort();
  }, [loadData]);

  // Comprobación ligera cada 5 minutos solo de meta.json
  useEffect(() => {
    if (!prefs.autoRefresh) return;
    const iv = setInterval(async () => {
      if (document.hidden) return;
      try {
        const latestMeta = await fetchMeta({ force: true });
        if (latestMeta?.updatedAt && knownUpdatedAt.current && latestMeta.updatedAt !== knownUpdatedAt.current) {
          setHasNewUpdate(true);
        }
      } catch {}
    }, 5 * 60 * 1000);
    return () => clearInterval(iv);
  }, [prefs.autoRefresh]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 520);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSearchChange = useCallback(
    (val) => {
      setQueryInput(val);
      clearTimeout(searchTimer.current);
      searchTimer.current = setTimeout(() => {
        setQuery(val);
        setVisibleCount(PAGE_SIZE);
        if (val.trim()) setSearchParams({ q: val.trim() }, { replace: true });
        else setSearchParams({}, { replace: true });
      }, 220);
    },
    [setSearchParams]
  );

  const handleClearSearch = useCallback(() => {
    clearTimeout(searchTimer.current);
    setQueryInput("");
    setQuery("");
    setVisibleCount(PAGE_SIZE);
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const applyTrending = useCallback(
    (term) => {
      clearTimeout(searchTimer.current);
      setQueryInput(term);
      setQuery(term);
      setTab("portada");
      setVisibleCount(PAGE_SIZE);
      setSearchParams({ q: term }, { replace: true });
    },
    [setSearchParams]
  );

  const unmutedNews = useMemo(() => {
    if (!prefs.mutedSources.length) return news;
    return news.filter((n) => !prefs.mutedSources.includes(n.fuente));
  }, [news, prefs.mutedSources]);

  const breakingItems = useMemo(() => unmutedNews.filter(isBreakingNews).slice(0, 3), [unmutedNews]);

  const filtered = useMemo(() => {
    let list = unmutedNews;
    if (tab === "parati" && prefs.favoriteSections.length > 0) {
      const favSet = new Set(prefs.favoriteSections);
      list = list.filter(
        (n) =>
          favSet.has(n.categoria) ||
          (Array.isArray(n.categorias) && n.categorias.some((c) => favSet.has(c)))
      );
    } else if (tab !== "portada" && tab !== "parati") {
      list = list.filter(
        (n) =>
          n.categoria === tab ||
          (Array.isArray(n.categorias) && n.categorias.includes(tab))
      );
    }

    if (onlyWithPhoto) {
      list = list.filter((n) => Boolean(n.imagen || extractYouTubeId(n.enlace)));
    }

    if (query.trim()) {
      const foldedQ = foldAccents(query.trim());
      list = list.filter(
        (n) =>
          includesNormalized(n.titulo, foldedQ) ||
          includesNormalized(n.descripcion, foldedQ) ||
          includesNormalized(n.fuente, foldedQ) ||
          (Array.isArray(n.tags) && n.tags.some((t) => includesNormalized(t, foldedQ)))
      );
    }
    return list;
  }, [unmutedNews, tab, prefs.favoriteSections, onlyWithPhoto, query]);

  const showHero = !loading && !query && !onlyWithPhoto && tab === "portada" && filtered.length >= 5;
  const heroLead = showHero ? filtered[0] : null;
  const heroSide = showHero ? filtered.slice(1, 5) : [];
  const feedItems = showHero ? filtered.slice(5, 5 + visibleCount) : filtered.slice(0, visibleCount);
  const remainingCount = showHero
    ? Math.max(0, filtered.length - (5 + visibleCount))
    : Math.max(0, filtered.length - visibleCount);

  const heroThumb = heroLead
    ? heroLead.imagen ||
      (extractYouTubeId(heroLead.enlace)
        ? `https://img.youtube.com/vi/${extractYouTubeId(heroLead.enlace)}/hqdefault.jpg`
        : "")
    : "";

  const spotlights = useMemo(() => {
    return SPOTLIGHT_SLUGS.map((slug) => ({
      section: SECTION_MAP[slug],
      items: unmutedNews
        .filter((n) => n.categoria === slug || (Array.isArray(n.categorias) && n.categorias.includes(slug)))
        .slice(0, 3),
    })).filter((g) => g.section && g.items.length > 0);
  }, [unmutedNews]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        queryInput={queryInput}
        onSearchChange={handleSearchChange}
        onClearSearch={handleClearSearch}
        onRefresh={() => loadData({ force: true })}
        refreshing={refreshing}
        meta={meta}
        tickerItems={unmutedNews.slice(0, 14)}
      />

      {hasNewUpdate && (
        <div className="bg-[#c8102e] text-white py-2 px-4 text-center">
          <button
            type="button"
            onClick={() => loadData({ force: true })}
            className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider cursor-pointer hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Nuevas noticias disponibles — Pulsa para actualizar
          </button>
        </div>
      )}

      {/* Banda de alertas reales */}
      {breakingItems.length > 0 && !query && (
        <div className="bg-[#c8102e]/12 border-b border-[#c8102e]/35">
          <div className="max-w-[1400px] mx-auto px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#c8102e] shrink-0">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> Alertas activas
            </span>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 overflow-x-auto scrollbar-none">
              {breakingItems.map((item) => (
                <Link
                  key={item.id}
                  to={`/noticia/${item.id}`}
                  className="text-xs font-medium hover:underline truncate max-w-md"
                >
                  • {item.titulo}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Barra de Tendencias Automáticas (24 h) */}
      {meta?.trendingTopics?.length > 0 && (
        <div
          className="border-b"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <div className="max-w-[1400px] mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#c8102e] shrink-0">
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" /> Tendencias:
            </span>
            {meta.trendingTopics.map((t) => {
              const active = foldAccents(query) === foldAccents(t.term);
              return (
                <button
                  key={t.query}
                  type="button"
                  onClick={() => (active ? handleClearSearch() : applyTrending(t.term))}
                  className="shrink-0 px-2.5 py-1 rounded-full border font-mono text-[11px] cursor-pointer transition-colors"
                  style={{
                    borderColor: active ? "#c8102e" : "var(--border-subtle)",
                    backgroundColor: active ? "#c8102e" : "var(--bg-surface)",
                    color: active ? "#ffffff" : "var(--text-secondary)",
                  }}
                >
                  #{t.term}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Barra de pestañas rápidas + filtros de visualización */}
      <div
        className="border-b"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="max-w-[1400px] mx-auto px-4 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {[
              { id: "portada", label: "Portada" },
              { id: "parati", label: "Para ti", special: true },
              { id: "politica", label: "Política" },
              { id: "internacional", label: "Internacional" },
              { id: "economia", label: "Economía" },
              { id: "tecnologia", label: "Tecnología" },
              { id: "deportes", label: "Deportes" },
              { id: "ccn-cert", label: "Ciberseguridad" },
              { id: "ciencia", label: "Ciencia" },
            ].map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  aria-pressed={active}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? "#c8102e" : "var(--bg-elevated)",
                    color: active ? "#ffffff" : "var(--text-secondary)",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {t.special && <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOnlyWithPhoto((v) => !v);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-pressed={onlyWithPhoto}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-md border font-mono text-[10px] uppercase cursor-pointer"
              style={{
                borderColor: onlyWithPhoto ? "#c8102e" : "var(--border-subtle)",
                color: onlyWithPhoto ? "#c8102e" : "var(--text-muted)",
              }}
              title="Mostrar solo noticias con imagen"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" /> Con foto
            </button>
            <button
              type="button"
              onClick={() => setDensity("editorial")}
              aria-pressed={prefs.density === "editorial"}
              className="p-2 rounded-md border cursor-pointer"
              style={{
                borderColor: prefs.density === "editorial" ? "#c8102e" : "var(--border-subtle)",
                color: prefs.density === "editorial" ? "#c8102e" : "var(--text-muted)",
              }}
              aria-label="Vista Editorial"
              title="Vista Editorial"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDensity("compact")}
              aria-pressed={prefs.density === "compact"}
              className="p-2 rounded-md border cursor-pointer"
              style={{
                borderColor: prefs.density === "compact" ? "#c8102e" : "var(--border-subtle)",
                color: prefs.density === "compact" ? "#c8102e" : "var(--text-muted)",
              }}
              aria-label="Vista Corredera Rápida"
              title="Vista Corredera Rápida"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Contenido principal */}
      <main id="contenido-principal" className="flex-1 max-w-[1400px] w-full mx-auto px-4 py-6">
        {tab === "parati" && (
          <div
            className="mb-5 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              borderLeft: "4px solid #c8102e",
            }}
          >
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#c8102e] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" aria-hidden="true" /> Tu Corredera Personalizada ({prefs.favoriteSections.length} secciones)
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                Mostrando solo noticias de tus temas elegidos y sin tus medios silenciados.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPersonalizeOpen(true)}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border font-mono text-xs font-bold cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" /> Editar gustos
            </button>
          </div>
        )}

        {(query || onlyWithPhoto) && (
          <div className="mb-4 flex items-center justify-between gap-2 flex-wrap font-mono text-xs">
            <span>
              {query ? (
                <>
                  Resultados para <strong>“{query}”</strong> ({filtered.length})
                </>
              ) : (
                <>Noticias con fotografía ({filtered.length})</>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                setOnlyWithPhoto(false);
                handleClearSearch();
              }}
              className="text-[#c8102e] hover:underline cursor-pointer"
            >
              Restablecer filtros
            </button>
          </div>
        )}

        <AdSlot variant="horizontal" placementId="home-top" />

        {/* Portada Editorial Asimétrica 1 + 4 */}
        {showHero && heroLead && (
          <section className="mb-7 grid grid-cols-1 lg:grid-cols-12 gap-4" aria-label="Portada editorial">
            <article
              className="lg:col-span-8 rounded-xl overflow-hidden border flex flex-col justify-between group"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                borderBottom: "4px solid #c8102e",
              }}
            >
              <Link
                to={`/noticia/${heroLead.id}`}
                className="relative block h-64 sm:h-80 overflow-hidden"
                style={{ backgroundColor: "var(--bg-elevated)" }}
              >
                {heroThumb ? (
                  <img
                    src={heroThumb}
                    alt={heroLead.titulo}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6">
                    <span className="font-display text-6xl sm:text-7xl opacity-15 text-center">{heroLead.fuente}</span>
                  </div>
                )}
                <span className="absolute top-3 left-3 px-3 py-1 rounded-xs bg-[#c8102e] text-white font-mono text-[10px] font-bold uppercase tracking-widest">
                  PORTADA
                </span>
              </Link>
              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-2.5 font-mono text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-xs bg-[#c8102e]/15 text-[#c8102e] font-bold uppercase text-[10px]">
                      {heroLead.fuente}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                      <Clock className="w-3 h-3" aria-hidden="true" /> {timeAgo(heroLead.fecha_publicacion)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(heroLead)}
                    className="p-1.5 rounded-md border cursor-pointer"
                    style={{
                      borderColor: isBookmarked(heroLead.id) ? "#c8102e" : "var(--border-subtle)",
                      color: isBookmarked(heroLead.id) ? "#c8102e" : "var(--text-muted)",
                    }}
                    aria-label={isBookmarked(heroLead.id) ? "Quitar de guardados" : "Guardar portada"}
                  >
                    <Bookmark className={`w-4 h-4 ${isBookmarked(heroLead.id) ? "fill-[#c8102e]" : ""}`} />
                  </button>
                </div>
                <Link to={`/noticia/${heroLead.id}`}>
                  <h1 className="font-display text-3xl sm:text-5xl leading-[1.04] tracking-wide group-hover:text-[#c8102e] transition-colors mb-3">
                    {heroLead.titulo}
                  </h1>
                </Link>
                {heroLead.descripcion && (
                  <p className="text-sm sm:text-base leading-relaxed line-clamp-3 mb-4" style={{ color: "var(--text-secondary)" }}>
                    {heroLead.descripcion}
                  </p>
                )}
                <Link
                  to={`/noticia/${heroLead.id}`}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#c8102e] hover:underline"
                >
                  Leer noticia completa <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* Columna lateral: Último Minuto */}
            <aside
              className="lg:col-span-4 rounded-xl border flex flex-col overflow-hidden"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              aria-label="Último minuto"
            >
              <div
                className="px-4 py-3 border-b flex items-center justify-between"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#c8102e] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#c8102e] animate-pulse" aria-hidden="true" /> ÚLTIMO MINUTO
                </span>
                <Link to="/ultima-hora" className="font-mono text-[10px] hover:underline" style={{ color: "var(--text-muted)" }}>
                  Ver todo →
                </Link>
              </div>
              <div className="flex-1 divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                {heroSide.map((item) => {
                  const sec = SECTION_MAP[item.categoria];
                  return (
                    <Link
                      key={item.id}
                      to={`/noticia/${item.id}`}
                      className="block p-4 hover:opacity-85 transition-opacity"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1 font-mono text-[10px]">
                        <span className="font-bold uppercase" style={{ color: sec?.accent || "#c8102e" }}>
                          {item.fuente}
                        </span>
                        <span style={{ color: "var(--text-muted)" }}>{timeAgo(item.fecha_publicacion)}</span>
                      </div>
                      <h2 className="font-serif text-sm font-bold leading-snug line-clamp-2">{item.titulo}</h2>
                    </Link>
                  );
                })}
              </div>
              <AdSlot variant="sidebar" placementId="home-sidebar-300x250" />
            </aside>
          </section>
        )}

        {/* Feed principal */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-lg animate-pulse border"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              />
            ))}
          </div>
        ) : feedItems.length === 0 ? (
          <div
            className="text-center py-16 px-4 rounded-xl border"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <p className="font-mono text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
              No hay noticias que coincidan con este filtro.
            </p>
            <button
              type="button"
              onClick={() => {
                setTab("portada");
                setOnlyWithPhoto(false);
                handleClearSearch();
              }}
              className="px-5 py-2.5 rounded-md bg-[#c8102e] text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Ver toda la portada
            </button>
          </div>
        ) : prefs.density === "compact" ? (
          <div
            className="rounded-xl border overflow-hidden"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
          >
            {feedItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard item={item} compact />
                {(idx + 1) % 7 === 0 && (
                  <AdSlot variant="compactRow" placementId={`home-compact-${idx + 1}`} />
                )}
                {idx === 14 && (
                  <div className="px-4">
                    <CoffeeDonateInline />
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {feedItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard item={item} />
                {(idx + 1) % 6 === 0 && (
                  <AdSlot variant="infeedCard" placementId={`home-grid-${idx + 1}`} />
                )}
                {idx === 14 && (
                  <div className="col-span-full">
                    <CoffeeDonateInline />
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        )}

        {remainingCount > 0 && (
          <div className="flex justify-center mt-8">
            <button
              type="button"
              onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
              className="px-7 py-3 min-h-[44px] rounded-md bg-[#c8102e] text-white font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
            >
              Cargar más noticias ({remainingCount} restantes)
            </button>
          </div>
        )}

        {feedItems.length <= 14 && <CoffeeDonateInline />}
        <AdSlot variant="horizontal" placementId="home-mid-sections" />

        {/* Bloques Editoriales por Sección */}
        {!query && spotlights.length > 0 && (
          <section className="mt-12" aria-label="Resumen por secciones">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-6 bg-[#c8102e]" aria-hidden="true" />
              <h2 className="font-display text-2xl tracking-wide">RESUMEN POR SECCIONES</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {spotlights.map(({ section, items }, sIdx) => (
                <Fragment key={section.slug}>
                <div
                  className="rounded-xl border p-4 flex flex-col"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    borderTop: `3px solid ${section.accent}`,
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <Link
                      to={`/${section.slug}`}
                      className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider hover:underline"
                      style={{ color: section.accent }}
                    >
                      <SectionIcon name={section.icon} className="w-4 h-4" style={{ color: section.accent }} />
                      {section.label}
                    </Link>
                    <Link to={`/${section.slug}`} className="font-mono text-[10px] hover:underline" style={{ color: "var(--text-muted)" }}>
                      Más →
                    </Link>
                  </div>
                  <div className="space-y-3 flex-1">
                    {items.map((it) => (
                      <Link key={it.id} to={`/noticia/${it.id}`} className="block group">
                        <p className="font-serif text-sm font-semibold leading-snug group-hover:text-[#c8102e] line-clamp-2">
                          {it.titulo}
                        </p>
                        <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                          {it.fuente} · {timeAgo(it.fecha_publicacion)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
                {(sIdx + 1) % 6 === 0 && (
                  <AdSlot variant="infeedCard" placementId={`home-spotlight-${sIdx + 1}`} />
                )}
                </Fragment>
              ))}
            </div>
          </section>
        )}

        {/* Directorio de las 26 secciones con contador real */}
        <section className="mt-10" aria-label="Directorio de secciones">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1 h-6 bg-[#c8102e]" aria-hidden="true" />
            <h2 className="font-display text-2xl tracking-wide">TODAS LAS SECCIONES ({SECTIONS.length})</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {SECTIONS.map((sec) => {
              const cnt = meta?.categoryCounts?.[sec.slug];
              return (
                <Link
                  key={sec.slug}
                  to={`/${sec.slug}`}
                  className="flex items-center justify-between gap-2 px-3 py-3 rounded-lg border transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    borderLeft: `3px solid ${sec.accent}`,
                  }}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <SectionIcon name={sec.icon} className="w-4 h-4 shrink-0" style={{ color: sec.accent }} />
                    <span className="font-mono text-xs font-bold truncate">{sec.label}</span>
                  </span>
                  {cnt !== undefined && (
                    <span className="font-mono text-[10px] shrink-0" style={{ color: "var(--text-muted)" }}>
                      {cnt}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>

        <AdSlot variant="horizontal" placementId="home-bottom" />
      </main>

      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Volver arriba"
          className="fixed bottom-20 lg:bottom-6 right-4 z-30 w-11 h-11 rounded-full bg-[#c8102e] text-white shadow-lg flex items-center justify-center hover:opacity-90 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
      <Footer />
    </div>
  );
}
