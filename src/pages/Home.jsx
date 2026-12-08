import { useState, useEffect, useCallback, useMemo, useRef, Fragment } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertTriangle, ArrowUp, TrendingUp, Sparkles, SlidersHorizontal,
  LayoutGrid, List, RefreshCw, Clock, ArrowRight, Bookmark, Image as ImageIcon, Newspaper,
} from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { AudioBriefingBar } from "../components/AudioBriefingBar.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { AdSlot } from "../components/AdSlot.jsx";
import { SectionIcon } from "../components/Icons.jsx";
import { SECTIONS, SECTION_MAP } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchHomeData, fetchAllNews, fetchManifest, fetchMeta } from "../lib/newsApi.js";
import { searchNewsFuzzy } from "../lib/searchEngine.js";
import { ACTUALIDAD_ARTICLES } from "../data/actualidad.js";
import { applyHomeSEO } from "../lib/seo.js";
import {
  extractYouTubeId,
  foldAccents,
  includesNormalized,
  isBreakingNews,
  readingTime,
  timeAgo,
} from "../lib/textUtils.js";

const PAGE_SIZE = 24;
const SPOTLIGHT_SLUGS = ["politica", "economia", "tecnologia", "deportes", "ciencia", "ccn-cert"];
const TIME_WINDOWS = [
  { id: "all", label: "Todas" },
  { id: "1h", label: "1 h", ms: 60 * 60 * 1000 },
  { id: "6h", label: "6 h", ms: 6 * 60 * 60 * 1000 },
  { id: "24h", label: "24 h", ms: 24 * 60 * 60 * 1000 },
];

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";

  const { prefs, setDensity, setPersonalizeOpen, isBookmarked, toggleBookmark } = useUserPrefs();

  const [news, setNews] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasNewUpdate, setHasNewUpdate] = useState(false);
  const [tab, setTab] = useState("portada");
  const [onlyWithPhoto, setOnlyWithPhoto] = useState(false);
  const [timeWindow, setTimeWindow] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [langFilter, setLangFilter] = useState("all");
  const [queryInput, setQueryInput] = useState(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showTop, setShowTop] = useState(false);

  const searchTimer = useRef(null);
  const knownUpdatedAt = useRef(null);

  useEffect(() => {
    applyHomeSEO();
  }, []);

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
      // Fase 1: arranque instantáneo desde home.json (~38 KB frente a 1,26 MB)
      const homeObj = await fetchHomeData({ force, signal });
      if (signal?.aborted) return;
      const fastItems = Array.isArray(homeObj?.items) ? homeObj.items : [];
      setNews(fastItems);
      if (homeObj?.updatedAt) {
        setMeta((prev) => ({ ...(prev || {}), ...homeObj }));
        knownUpdatedAt.current = homeObj.updatedAt;
      }
      fetchMeta({ force, signal })
        .then((metaObj) => {
          if (!signal?.aborted && metaObj) {
            setMeta(metaObj);
            knownUpdatedAt.current = metaObj.updatedAt;
          }
        })
        .catch(() => {});
      setLoading(false);
      setHasNewUpdate(false);

      fetchAllNews({ force, signal })
        .then((fullItems) => {
          if (!signal?.aborted && Array.isArray(fullItems) && fullItems.length >= fastItems.length) {
            setNews(fullItems);
          }
        })
        .catch(() => {});
    } catch {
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

  useEffect(() => {
    if (!prefs.autoRefresh) return;
    const iv = setInterval(async () => {
      if (document.hidden) return;
      try {
        const latestMeta = await fetchManifest({ force: true });
        if (latestMeta?.updatedAt && knownUpdatedAt.current && latestMeta.updatedAt !== knownUpdatedAt.current) {
          setHasNewUpdate(true);
        }
      } catch {}
    }, 3 * 60 * 1000);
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
        const trimmed = val.trim();
        if (trimmed) setSearchParams({ q: trimmed }, { replace: true });
        else setSearchParams({}, { replace: true });
      }, 150);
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
      setVisibleCount(PAGE_SIZE);
      setSearchParams({ q: term }, { replace: true });
    },
    [setSearchParams]
  );

  const activeNews = useMemo(() => {
    if (!prefs.mutedSources.length) return news;
    const muted = new Set(prefs.mutedSources);
    return news.filter((item) => !muted.has(item.fuente));
  }, [news, prefs.mutedSources]);

  const availableSources = useMemo(() => {
    const counts = new Map();
    for (const item of activeNews) {
      if (item.fuente) counts.set(item.fuente, (counts.get(item.fuente) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 35)
      .map(([name]) => name);
  }, [activeNews]);

  const breakingItems = useMemo(
    () => activeNews.filter(isBreakingNews).slice(0, 3),
    [activeNews]
  );

  const tickerItems = useMemo(() => activeNews.slice(0, 14), [activeNews]);

  const filtered = useMemo(() => {
    let list = activeNews;
    if (tab === "parati") {
      const favs = new Set(prefs.favoriteSections);
      list = list.filter(
        (i) => favs.has(i.categoria) || (Array.isArray(i.categorias) && i.categorias.some((c) => favs.has(c)))
      );
    } else if (tab !== "portada") {
      list = list.filter(
        (i) => i.categoria === tab || (Array.isArray(i.categorias) && i.categorias.includes(tab))
      );
    }

    if (langFilter !== "all") {
      list = list.filter((i) => (i.lang || "es") === langFilter);
    }
    if (sourceFilter !== "all") {
      list = list.filter((i) => i.fuente === sourceFilter);
    }

    if (timeWindow !== "all") {
      const win = TIME_WINDOWS.find((w) => w.id === timeWindow);
      if (win?.ms) {
        const cutoff = Date.now() - win.ms;
        list = list.filter((i) => new Date(i.fecha_publicacion).getTime() >= cutoff);
      }
    }

    if (onlyWithPhoto) {
      list = list.filter((i) => Boolean(i.imagen || extractYouTubeId(i.enlace)));
    }

    if (query.trim()) {
      list = searchNewsFuzzy(list, query);
    }
    return list;
  }, [activeNews, tab, prefs.favoriteSections, langFilter, sourceFilter, timeWindow, onlyWithPhoto, query]);

  const hasCustomFilter = Boolean(query.trim() || onlyWithPhoto || timeWindow !== "all" || sourceFilter !== "all" || langFilter !== "all");
  const showHero = !loading && tab === "portada" && !hasCustomFilter && filtered.length >= 6;
  const heroLead = showHero ? filtered.find((i) => i.imagen) || filtered[0] : null;
  const heroSide = useMemo(
    () => (showHero && heroLead ? filtered.filter((i) => i.id !== heroLead.id).slice(0, 5) : []),
    [showHero, heroLead, filtered]
  );

  const feedItems = useMemo(() => {
    if (showHero && heroLead) {
      const skip = new Set([heroLead.id, ...heroSide.map((i) => i.id)]);
      return filtered.filter((i) => !skip.has(i.id)).slice(0, visibleCount);
    }
    return filtered.slice(0, visibleCount);
  }, [showHero, heroLead, heroSide, filtered, visibleCount]);

  const remainingCount = Math.max(0, filtered.length - (showHero ? 6 : 0) - feedItems.length);

  const spotlights = useMemo(() => {
    if (activeNews.length === 0) return [];
    return SPOTLIGHT_SLUGS.map((slug) => {
      const sec = SECTION_MAP[slug];
      const items = activeNews
        .filter((i) => i.categoria === slug || (Array.isArray(i.categorias) && i.categorias.includes(slug)))
        .slice(0, 4);
      return sec && items.length > 0 ? { section: sec, items } : null;
    }).filter(Boolean);
  }, [activeNews]);

  const heroYt = heroLead ? extractYouTubeId(heroLead.enlace) : null;
  const heroThumb = heroLead ? heroLead.imagen || (heroYt ? `https://img.youtube.com/vi/${heroYt}/hqdefault.jpg` : "") : "";
  const heroSection = heroLead ? SECTION_MAP[heroLead.categoria] : null;

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        queryInput={queryInput}
        onSearchChange={handleSearchChange}
        onClearSearch={handleClearSearch}
        onRefresh={() => loadData({ force: true })}
        refreshing={refreshing}
        meta={meta}
        tickerItems={tickerItems}
      />

      {hasNewUpdate && (
        <div className="bg-[#c8102e] text-white font-mono text-xs py-2 px-4 text-center flex items-center justify-center gap-3">
          <span>Hay nuevas noticias disponibles en la corredera</span>
          <button
            type="button"
            onClick={() => loadData({ force: true })}
            className="underline font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Actualizar ahora
          </button>
        </div>
      )}

      {breakingItems.length > 0 && (
        <div
          className="border-b"
          style={{
            backgroundColor: "color-mix(in srgb, #c8102e 11%, var(--bg-surface))",
            borderColor: "var(--border-subtle)",
          }}
        >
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

      <div
        className="border-b"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="max-w-[1400px] mx-auto px-4 py-2 space-y-2">
          <div className="flex items-center justify-between gap-3">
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

            <div className="flex items-center gap-1 shrink-0">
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
                onClick={() => setDensity("magazine")}
                aria-pressed={prefs.density === "magazine"}
                className="p-2 rounded-md border cursor-pointer"
                style={{
                  borderColor: prefs.density === "magazine" ? "#c8102e" : "var(--border-subtle)",
                  color: prefs.density === "magazine" ? "#c8102e" : "var(--text-muted)",
                }}
                aria-label="Vista Revista"
                title="Vista Revista"
              >
                <Newspaper className="w-4 h-4" />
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

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {TIME_WINDOWS.map((tw) => {
              const active = timeWindow === tw.id;
              return (
                <button
                  key={tw.id}
                  type="button"
                  onClick={() => {
                    setTimeWindow(tw.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className="shrink-0 px-2.5 py-1.5 rounded-md border font-mono text-[10px] uppercase cursor-pointer"
                  style={{
                    borderColor: active ? "#c8102e" : "var(--border-subtle)",
                    backgroundColor: active ? "rgba(200,16,46,0.12)" : "transparent",
                    color: active ? "#c8102e" : "var(--text-muted)",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {tw.label}
                </button>
              );
            })}

            {[
              { id: "all", label: "ES+EN" },
              { id: "es", label: "Español" },
              { id: "en", label: "English" },
            ].map((lf) => {
              const active = langFilter === lf.id;
              return (
                <button
                  key={lf.id}
                  type="button"
                  onClick={() => {
                    setLangFilter(lf.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className="shrink-0 px-2.5 py-1.5 rounded-md border font-mono text-[10px] uppercase cursor-pointer"
                  style={{
                    borderColor: active ? "#c8102e" : "var(--border-subtle)",
                    backgroundColor: active ? "rgba(200,16,46,0.12)" : "transparent",
                    color: active ? "#c8102e" : "var(--text-muted)",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {lf.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setOnlyWithPhoto((v) => !v);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-pressed={onlyWithPhoto}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border font-mono text-[10px] uppercase cursor-pointer"
              style={{
                borderColor: onlyWithPhoto ? "#c8102e" : "var(--border-subtle)",
                backgroundColor: onlyWithPhoto ? "rgba(200,16,46,0.12)" : "transparent",
                color: onlyWithPhoto ? "#c8102e" : "var(--text-muted)",
                fontWeight: onlyWithPhoto ? 700 : 500,
              }}
            >
              <ImageIcon className="w-3 h-3" aria-hidden="true" /> Con foto
            </button>

            {availableSources.length > 0 && (
              <select
                aria-label="Filtrar por medio"
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="shrink-0 px-2.5 py-1.5 rounded-md border font-mono text-[10px] outline-hidden cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: sourceFilter !== "all" ? "#c8102e" : "var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
              >
                <option value="all">Todos los medios</option>
                {availableSources.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      <main id="contenido-principal" className="flex-1 max-w-[1400px] w-full mx-auto px-4 py-6">
        {!loading && activeNews.length >= 5 && (
          <AudioBriefingBar items={activeNews.slice(0, 5)} />
        )}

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

        {hasCustomFilter && (
          <div className="mb-4 flex items-center justify-between gap-2 flex-wrap font-mono text-xs">
            <span>
              Mostrando <strong>{filtered.length}</strong> noticias filtradas
              {query ? <> para <strong>“{query}”</strong></> : null}
            </span>
            <button
              type="button"
              onClick={() => {
                setOnlyWithPhoto(false);
                setTimeWindow("all");
                setSourceFilter("all");
                setLangFilter("all");
                handleClearSearch();
              }}
              className="text-[#c8102e] hover:underline cursor-pointer"
            >
              Restablecer filtros
            </button>
          </div>
        )}

        <AdSlot variant="horizontal" placementId="home-top" />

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
                <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-3 py-1 rounded-xs bg-[#c8102e] text-white font-mono text-[10px] font-bold uppercase tracking-widest">
                    PORTADA
                  </span>
                  {heroSection && (
                    <span
                      className="px-2.5 py-1 rounded-xs text-white font-mono text-[10px] font-bold uppercase tracking-wider"
                      style={{ backgroundColor: heroSection.accent }}
                    >
                      {heroSection.label}
                    </span>
                  )}
                </div>
              </Link>
              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-2.5 font-mono text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2 py-0.5 rounded-xs bg-[#c8102e]/15 text-[#c8102e] font-bold uppercase text-[10px]">
                      {heroLead.fuente}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                      <Clock className="w-3 h-3" aria-hidden="true" /> {timeAgo(heroLead.fecha_publicacion)} · {readingTime(heroLead.descripcion)}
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

            <aside
              className="lg:col-span-4 rounded-xl border flex flex-col overflow-hidden"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              aria-label="Top 5 Último minuto"
            >
              <div
                className="px-4 py-3 border-b flex items-center justify-between"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#c8102e] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#c8102e] animate-pulse" aria-hidden="true" /> TOP 5 ÚLTIMO MINUTO
                </span>
                <Link to="/ultima-hora" className="font-mono text-[10px] hover:underline" style={{ color: "var(--text-muted)" }}>
                  Ver todo →
                </Link>
              </div>
              <div className="flex-1 divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                {heroSide.map((item, idx) => {
                  const sec = SECTION_MAP[item.categoria];
                  return (
                    <Link
                      key={item.id}
                      to={`/noticia/${item.id}`}
                      className="flex items-start gap-3 p-3.5 hover:opacity-85 transition-opacity"
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <span
                        className="font-display text-2xl leading-none pt-0.5 shrink-0 w-6 text-center"
                        style={{ color: idx === 0 ? "#c8102e" : "var(--text-muted)" }}
                      >
                        0{idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 mb-1 font-mono text-[10px]">
                          <span className="font-bold uppercase truncate" style={{ color: sec?.accent || "#c8102e" }}>
                            {item.fuente}
                          </span>
                          <span className="shrink-0" style={{ color: "var(--text-muted)" }}>{timeAgo(item.fecha_publicacion)}</span>
                        </div>
                        <h2 className="font-serif text-sm font-bold leading-snug line-clamp-2">{item.titulo}</h2>
                      </div>
                    </Link>
                  );
                })}
              </div>
              <AdSlot variant="sidebar" placementId="home-sidebar-300x250" />
            </aside>
          </section>
        )}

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
                setTimeWindow("all");
                setSourceFilter("all");
                setLangFilter("all");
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
        ) : prefs.density === "magazine" ? (
          <div className="space-y-4">
            {feedItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard item={item} magazine />
                {(idx + 1) % 6 === 0 && (
                  <AdSlot variant="horizontal" placementId={`home-mag-${idx + 1}`} />
                )}
                {idx === 11 && <CoffeeDonateInline />}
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

                {/* Capa B: Redacción Propia (E-E-A-T & Google Discover) */}
        {!query && (
          <section className="mt-10" aria-label="Redacción Propia de NOTICIASE">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-1 h-6 bg-[#c8102e]" aria-hidden="true" />
                <h2 className="font-display text-2xl tracking-wide">REDACCIÓN PROPIA · CRÓNICAS Y GUÍAS</h2>
              </div>
              <Link to="/actualidad" className="font-mono text-xs font-bold text-[#c8102e] hover:underline">
                Ver todas →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {ACTUALIDAD_ARTICLES.map((art) => (
                <Link
                  key={art.slug}
                  to={`/actualidad/${art.slug}`}
                  className="rounded-xl border p-4 flex flex-col justify-between group hover:shadow-md transition-shadow"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-subtle)",
                    borderTop: "3px solid #c8102e",
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] mb-2">
                      <span className="px-2 py-0.5 rounded-xs bg-[#c8102e] text-white font-bold uppercase">
                        {art.etiqueta}
                      </span>
                      <span style={{ color: "var(--text-muted)" }}>{art.tiempoLectura}</span>
                    </div>
                    <h3 className="font-serif text-base font-bold leading-snug group-hover:text-[#c8102e] transition-colors mb-2">
                      {art.titulo}
                    </h3>
                    <p className="text-xs leading-relaxed line-clamp-3" style={{ color: "var(--text-secondary)" }}>
                      {art.resumen}
                    </p>
                  </div>
                  <span className="mt-3 pt-2 border-t font-mono text-[10px] font-bold text-[#c8102e] flex items-center justify-between" style={{ borderColor: "var(--border-subtle)" }}>
                    <span>Por {art.autor}</span>
                    <span>Leer →</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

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
