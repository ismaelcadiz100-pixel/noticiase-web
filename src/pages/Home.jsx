import { useState, useEffect, useCallback, useMemo, useRef, Fragment } from "react";
import { Link, useSearchParams } from "react-router";
import {
  AlertTriangle, ArrowUp, TrendingUp, Sparkles, SlidersHorizontal,
  LayoutGrid, List, RefreshCw, Clock, ArrowRight, Bookmark, Newspaper, Eye,
} from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import AmazonBlock, { promoSeq, esSensible } from "../components/AmazonBlock.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { AudioBriefingBar } from "../components/AudioBriefingBar.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { SectionIcon } from "../components/Icons.jsx";
import { effectiveLang } from "../lib/scriptLang.js";
import DailyHub from "../components/DailyHub.jsx";
import { SECTIONS, SECTION_MAP } from "../config/sections.js";
import { useUserPrefs, RECOMMENDED_FAVORITES } from "../context/UserPrefsContext.jsx";
import { fetchHomeData, fetchAllNews, fetchManifest, fetchMeta } from "../lib/newsApi.js";
import { searchNewsFuzzy, indexNewsInWorker, searchNewsWorkerIds } from "../lib/searchEngine.js";
import { SpainUtilitiesStrip } from "../components/SpainUtilitiesStrip.jsx";
import { MultiSourceClusterFeed } from "../components/MultiSourceClusterFeed.jsx";
import { ACTUALIDAD_ARTICLES } from "../data/actualidad.js";
import { useAutomaticIndex } from "../lib/automaticPieces.js";
import { applyHomeSEO } from "../lib/seo.js";
import { PREVIOUS_VISIT_MS, isNewSinceLastVisit, touchVisit, readLastTab, saveLastTab } from "../lib/visitTracker.js";
import { evaluateNewsSnapshotFreshness, filterFreshNewsItems, MIN_FRESH_ARTICLES } from "../lib/newsFreshness.js";
import { shouldRenderTrailingDonate } from "../lib/homeLayout.js";
import { DATE_RANGES } from "../lib/dateRanges.js";
import { useArchiveRange } from "../hooks/useArchiveRange.js";
import {
  extractYouTubeId,
  foldAccents,
  isBreakingNews,
  readableAccent,
  readingTime,
  timeAgo,
} from "../lib/textUtils.js";

const PAGE_SIZE = 24;
// Espera antes de pedir news.json completo si el lector no lo necesita antes.
const FULL_NEWS_DELAY_MS = 2500;

function scheduleWhenIdle(fn, delayMs) {
  if (typeof window === "undefined") return () => {};
  let idleId = null;
  const run = () => {
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(fn, { timeout: 3000 });
    } else {
      fn();
    }
  };
  const timer = setTimeout(run, delayMs);
  return () => {
    clearTimeout(timer);
    if (idleId !== null && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
  };
}
// Ismael (19/12): rangos de 24 h a 90 días (más 1 h y 6 h de última hora).
// Hasta 7 días sale de news.json; 14, 30, 60 y 90 días se completan con el archivo bajo demanda.
const HOME_DEFAULT_WINDOW = "7d";
const RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const TIME_WINDOWS = [
  { id: "1h", label: "1 h", longLabel: "la última hora", ms: 60 * 60 * 1000 },
  { id: "6h", label: "6 h", longLabel: "las últimas 6 horas", ms: 6 * 60 * 60 * 1000 },
  ...DATE_RANGES,
];

// Bloques que la portada ya pone en su sitio fijo: la rotación del feed no los repite.
const HOME_FIJOS = ["audible", "prime"];

export default function Home() {
  const automaticIndex = useAutomaticIndex();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";

  const {
    prefs,
    setDensity,
    setHideRead,
    setPersonalizeOpen,
    setQuickViewArticle,
    isBookmarked,
    toggleBookmark,
  } = useUserPrefs();

  const [news, setNews] = useState([]);
  const [meta, setMeta] = useState(null);
  const [clusters, setClusters] = useState([]);
  const [dailyKpis, setDailyKpis] = useState(null);
  const [workerSearchIds, setWorkerSearchIds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [snapshotStale, setSnapshotStale] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasNewUpdate, setHasNewUpdate] = useState(false);
  const [tab, setTab] = useState(() => readLastTab());
  // Sin fotos de medios externos (art. 32.2 LPI): el filtro «Con foto» ya no aplica.
  const onlyWithPhoto = false;
  const [timeWindow, setTimeWindow] = useState(HOME_DEFAULT_WINDOW);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [langFilter, setLangFilter] = useState(prefs.defaultLang || "all");
  const [queryInput, setQueryInput] = useState(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const loadFullRef = useRef(() => {});
  const [showTop, setShowTop] = useState(false);
  const [heroImgBroken, setHeroImgBroken] = useState(false);

  const searchTimer = useRef(null);
  const knownUpdatedAt = useRef(null);

  useEffect(() => {
    // Mientras se cargan los datos no se marca noindex: los buscadores verían una portada vacía.
    if (loading) return;
    // La portada nunca se desindexa por datos caducados: Google renderiza el JS y vería noindex.
    applyHomeSEO({ noindex: false });
  }, [loading]);

  useEffect(() => {
    setLangFilter(prefs.defaultLang || "all");
  }, [prefs.defaultLang]);

  useEffect(() => {
    setQueryInput(urlQuery);
    setQuery(urlQuery);
    setVisibleCount(PAGE_SIZE);
  }, [urlQuery]);

  useEffect(() => {
    return () => clearTimeout(searchTimer.current);
  }, []);

  // Busqueda difusa asincrona en Web Worker (INP < 200 ms en moviles Android Go)
  useEffect(() => {
    let cancelled = false;
    const q = query.trim();
    if (!q) {
      setWorkerSearchIds(null);
      return;
    }
    searchNewsWorkerIds(news, q).then((ids) => {
      if (!cancelled) setWorkerSearchIds(ids);
    });
    return () => {
      cancelled = true;
    };
  }, [news, query]);

  const loadData = useCallback(async ({ force = false, signal } = {}) => {
    try {
      if (force) setRefreshing(true);
      const homeObj = await fetchHomeData({ force, signal });
      if (signal?.aborted) return;
      const freshness = evaluateNewsSnapshotFreshness(homeObj);
      if (!freshness.fresh) {
        setSnapshotStale(true);
        setNews([]);
        setClusters([]);
        setDailyKpis(null);
        setMeta({ ...(homeObj || {}), freshness: { ...(homeObj?.freshness || {}), stale: true } });
        knownUpdatedAt.current = homeObj?.updatedAt || null;
        setLoading(false);
        setHasNewUpdate(false);
        return;
      }
      setSnapshotStale(false);
      const fastItems = filterFreshNewsItems(homeObj?.items);
      if (fastItems.length < MIN_FRESH_ARTICLES) {
        setSnapshotStale(true);
        setNews([]);
        setClusters([]);
        setDailyKpis(null);
        setMeta({ ...(homeObj || {}), freshness: { ...(homeObj?.freshness || {}), stale: true } });
        knownUpdatedAt.current = homeObj?.updatedAt || null;
        setLoading(false);
        setHasNewUpdate(false);
        return;
      }
      setNews(fastItems);
      if (Array.isArray(homeObj?.topClusters)) setClusters(homeObj.topClusters);
      if (homeObj?.dailyKpis) setDailyKpis(homeObj.dailyKpis);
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

      // news.json pesa ~1 MB comprimido: se pide cuando el navegador queda libre (o antes si el
      // lector busca o pide más titulares), para no retrasar la primera pintura ni el INP en móvil.
      let started = false;
      const loadFull = () => {
        if (started || signal?.aborted) return;
        started = true;
        cancelIdle();
        fetchAllNews({ force, signal })
          .then((fullItems) => {
            const recentFullItems = filterFreshNewsItems(fullItems);
            if (!signal?.aborted && recentFullItems.length >= fastItems.length
              && recentFullItems.length >= MIN_FRESH_ARTICLES) {
              setNews(recentFullItems);
              indexNewsInWorker(recentFullItems);
            }
          })
          .catch(() => {});
      };
      const cancelIdle = scheduleWhenIdle(loadFull, force ? 0 : FULL_NEWS_DELAY_MS);
      loadFullRef.current = loadFull;
      signal?.addEventListener?.("abort", cancelIdle, { once: true });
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
    const check = async () => {
      if (document.hidden) return;
      try {
        const latestMeta = await fetchManifest({ force: true });
        if (latestMeta?.updatedAt && knownUpdatedAt.current && latestMeta.updatedAt !== knownUpdatedAt.current) {
          setHasNewUpdate(true);
        }
      } catch {}
    };
    // Al volver a la pestaña siempre se comprueba; el sondeo periódico respeta la preferencia.
    document.addEventListener("visibilitychange", check);
    const iv = prefs.autoRefresh ? setInterval(check, 3 * 60 * 1000) : null;
    return () => {
      document.removeEventListener("visibilitychange", check);
      if (iv) clearInterval(iv);
    };
  }, [prefs.autoRefresh]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 520);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSearchChange = useCallback(
    (val) => {
      loadFullRef.current();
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
      loadFullRef.current();
      clearTimeout(searchTimer.current);
      setQueryInput(term);
      setQuery(term);
      setVisibleCount(PAGE_SIZE);
      setSearchParams({ q: term }, { replace: true });
    },
    [setSearchParams]
  );

  // Temas que el lector abre a menudo (≥3 lecturas) aunque no los haya marcado: «Para ti» aprende solo.
  const learnedSlugs = useMemo(
    () =>
      Object.entries(prefs.sectionAffinity || {})
        .filter(([slug, n]) => Number(n) >= 3 && !prefs.favoriteSections.includes(slug))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([slug]) => slug),
    [prefs.sectionAffinity, prefs.favoriteSections]
  );

  const personalizedSlugs = useMemo(() => {
    const base = prefs.favoriteSections.length > 0 ? prefs.favoriteSections : RECOMMENDED_FAVORITES;
    return learnedSlugs.length ? [...base, ...learnedSlugs] : base;
  }, [prefs.favoriteSections, learnedSlugs]);

  const quickTabs = useMemo(() => {
    const dynamicTabs = personalizedSlugs
      .slice(0, 8)
      .map((slug) => SECTION_MAP[slug])
      .filter(Boolean)
      .map((sec) => ({ id: sec.slug, label: sec.label }));
    return [
      { id: "portada", label: "Portada" },
      { id: "parati", label: "Para ti", special: true },
      ...dynamicTabs,
    ];
  }, [personalizedSlugs]);

  const activeNews = useMemo(() => {
    const muted = new Set(prefs.mutedSources);
    return news.filter((item) => !muted.has(item.fuente) && effectiveLang(item) !== "xx");
  }, [news, prefs.mutedSources]);

  const activeWindow = TIME_WINDOWS.find((w) => w.id === timeWindow) || null;
  const extendedRange = Boolean(activeWindow && activeWindow.ms > RECENT_WINDOW_MS);
  const extendedCutoff = useMemo(
    () => (extendedRange ? Date.now() - activeWindow.ms : null),
    [extendedRange, timeWindow]
  );
  // Cualquier filtro, pestaña o «ver más» necesita el listado completo: se pide ya.
  useEffect(() => {
    if (loading) return;
    if (query.trim() || visibleCount > PAGE_SIZE || tab !== "portada" || timeWindow !== HOME_DEFAULT_WINDOW) {
      loadFullRef.current();
    }
  }, [loading, query, visibleCount, tab, timeWindow]);
  const [needMoreArchive, setNeedMoreArchive] = useState(false);
  const archiveRange = useArchiveRange({
    scope: tab !== "portada" && tab !== "parati" && SECTION_MAP[tab] ? tab : null,
    baseItems: activeNews,
    cutoffMs: extendedCutoff,
    needMore: needMoreArchive,
    enabled: extendedRange && !snapshotStale,
  });
  const rangeNews = useMemo(() => {
    if (!extendedRange) return activeNews;
    if (!prefs.mutedSources.length) return archiveRange.items;
    const muted = new Set(prefs.mutedSources);
    return archiveRange.items.filter((item) => !muted.has(item.fuente));
  }, [extendedRange, activeNews, archiveRange.items, prefs.mutedSources]);

  const newSinceVisitCount = useMemo(
    () => activeNews.filter((i) => isNewSinceLastVisit(i.fecha_publicacion)).length,
    [activeNews]
  );

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") touchVisit();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const availableSources = useMemo(() => {
    const counts = new Map();
    const spanish = new Set();
    for (const item of activeNews) {
      if (!item.fuente) continue;
      counts.set(item.fuente, (counts.get(item.fuente) || 0) + 1);
      if ((item.lang || "es") === "es") spanish.add(item.fuente);
    }
    // Medios en español primero; dentro de cada grupo, los que más publican.
    return [...counts.entries()]
      .sort((a, b) => (spanish.has(b[0]) ? 1 : 0) - (spanish.has(a[0]) ? 1 : 0) || b[1] - a[1])
      .slice(0, 35)
      .map(([name]) => name);
  }, [activeNews]);

  const breakingItems = useMemo(
    () => activeNews.filter(isBreakingNews).slice(0, 3),
    [activeNews]
  );

  const tickerItems = useMemo(() => activeNews.slice(0, 14), [activeNews]);

  const filtered = useMemo(() => {
    let list = rangeNews;
    if (tab === "parati") {
      const favs = new Set(personalizedSlugs);
      list = list.filter(
        (i) => favs.has(i.categoria) || (Array.isArray(i.categorias) && i.categorias.some((c) => favs.has(c)))
      );
    } else if (tab !== "portada") {
      list = list.filter(
        (i) => i.categoria === tab || (Array.isArray(i.categorias) && i.categorias.includes(tab))
      );
    }

    if (prefs.hideRead && prefs.readIds.length > 0) {
      const readSet = new Set(prefs.readIds);
      list = list.filter((i) => !readSet.has(i.id));
    }

    if (langFilter !== "all") {
      list = list.filter((i) => (i.lang || "es") === langFilter);
    }
    if (sourceFilter !== "all") {
      list = list.filter((i) => i.fuente === sourceFilter);
    }

    if (timeWindow === "nuevas") {
      list = list.filter((i) => isNewSinceLastVisit(i.fecha_publicacion));
    } else {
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
      if (Array.isArray(workerSearchIds) && !extendedRange) {
        const orderMap = new Map(workerSearchIds.map((id, idx) => [id, idx]));
        list = list.filter((i) => orderMap.has(i.id)).sort((a, b) => orderMap.get(a.id) - orderMap.get(b.id));
      } else {
        list = searchNewsFuzzy(list, query);
      }
    }
    return list;
  }, [
    rangeNews,
    extendedRange,
    tab,
    personalizedSlugs,
    prefs.hideRead,
    prefs.readIds,
    langFilter,
    sourceFilter,
    timeWindow,
    onlyWithPhoto,
    query,
    workerSearchIds,
  ]);

  const hasCustomFilter = Boolean(
    query.trim() ||
    onlyWithPhoto ||
    timeWindow !== HOME_DEFAULT_WINDOW ||
    sourceFilter !== "all" ||
    langFilter !== (prefs.defaultLang || "all")
  );
  const showHero = !loading && tab === "portada" && !hasCustomFilter && filtered.length >= 6;
  // Portada: primero una pieza con imagen propia; si no hay, la más reciente en español
  // (la edición es española; las piezas en inglés siguen en el listado).
  const heroLead = showHero
    ? (prefs.showImages && filtered.find((i) => i.imagen)) || filtered.find((i) => (i.lang || "es") === "es") || filtered[0]
    : null;

  useEffect(() => {
    setHeroImgBroken(false);
  }, [heroLead?.id]);

  const heroSide = useMemo(
    () => (showHero && heroLead ? filtered.filter((i) => i.id !== heroLead.id).slice(0, 5) : []),
    [showHero, heroLead, filtered]
  );

  // Sin foto, la pieza de portada queda corta frente al Top 5: se completa con tres titulares más.
  const heroNeedsExtras = showHero && heroLead && !(prefs.showImages && heroLead.imagen);
  const heroExtras = useMemo(() => {
    if (!heroNeedsExtras) return [];
    const skip = new Set([heroLead.id, ...heroSide.map((i) => i.id)]);
    return filtered.filter((i) => !skip.has(i.id)).slice(0, 3);
  }, [heroNeedsExtras, heroLead, heroSide, filtered]);

  const feedItems = useMemo(() => {
    if (showHero && heroLead) {
      const skip = new Set([heroLead.id, ...heroSide.map((i) => i.id), ...heroExtras.map((i) => i.id)]);
      return filtered.filter((i) => !skip.has(i.id)).slice(0, visibleCount);
    }
    return filtered.slice(0, visibleCount);
  }, [showHero, heroLead, heroSide, heroExtras, filtered, visibleCount]);

  const remainingCount = Math.max(0, filtered.length - (showHero ? 6 + heroExtras.length : 0) - feedItems.length);
  const wantMoreArchive = extendedRange && remainingCount === 0;
  useEffect(() => {
    setNeedMoreArchive(wantMoreArchive);
  }, [wantMoreArchive]);

  const spotlights = useMemo(() => {
    if (activeNews.length === 0) return [];
    const targetSlugs = personalizedSlugs.slice(0, 6);
    return targetSlugs
      .map((slug) => {
        const sec = SECTION_MAP[slug];
        const items = activeNews
          .filter((i) => i.categoria === slug || (Array.isArray(i.categorias) && i.categorias.includes(slug)))
          .slice(0, 4);
        return sec && items.length > 0 ? { section: sec, items } : null;
      })
      .filter(Boolean);
  }, [activeNews, personalizedSlugs]);

  const heroYt = heroLead ? extractYouTubeId(heroLead.enlace) : null;
  const heroThumb = heroLead ? heroLead.imagen || (heroYt ? `https://img.youtube.com/vi/${heroYt}/hqdefault.jpg` : "") : "";
  const showHeroVisual = Boolean(prefs.showImages && heroThumb && !heroImgBroken);
  const heroSection = heroLead ? SECTION_MAP[heroLead.categoria] : null;
  const gridColsClass = prefs.wideLayout
    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4"
    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4";

  // «Redacción propia»: en la portada va justo tras «Tu día»; en el resto de pestañas, al final como siempre.
  const ownSection = (
        <section className="mt-6 mb-8" aria-label="Redacción Propia de NOTICIASE">
          <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-1 h-6 bg-brand" aria-hidden="true" />
              <h2 className="font-display text-2xl tracking-wide">NOTICIASE 24 H · REDACCIÓN PROPIA</h2>
            </div>
            <Link to="/actualidad" className="font-mono text-xs font-bold text-brand hover:underline">
              Ver todas →
            </Link>
          </div>
          <Link
            to="/actualidad/guia-suscripciones-amazon-prime-audible-kindle-musica"
            className="mb-4 rounded-xl border p-3 flex items-center justify-between gap-3 text-sm hover:shadow-md transition-shadow"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <span><strong>Guía: suscripciones de Amazon</strong> (Prime, Audible, Kindle, Music). Con enlaces de afiliado.</span>
            <span className="font-mono text-xs font-bold text-brand whitespace-nowrap">Leer →</span>
          </Link>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...automaticIndex.slice(0, 3), ...ACTUALIDAD_ARTICLES].map((art) => (
              <Link
                key={art.slug}
                to={`/actualidad/${art.slug}`}
                className="rounded-xl border p-4 flex flex-col justify-between group hover:shadow-md transition-shadow"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  borderTop: "3px solid var(--brand-accent)",
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] mb-2">
                    <span className="px-2 py-0.5 rounded-xs bg-brand text-white font-bold uppercase">
                      {art.etiqueta}
                    </span>
                    <span style={{ color: "var(--text-muted)" }}>
                      {isNewSinceLastVisit(art.fechaPublicacion) && <strong className="text-brand">NUEVO · </strong>}
                      {art.tiempoLectura}
                    </span>
                  </div>
                  <h3 className="card-title-scale font-bold leading-snug group-hover-text-brand transition-colors mb-2">
                    {art.titulo}
                  </h3>
                  <p className="card-desc-scale line-clamp-3" style={{ color: "var(--text-secondary)" }}>
                    {art.resumen}
                  </p>
                </div>
                <span className="mt-3 pt-2 border-t font-mono text-[10px] font-bold text-brand flex items-center justify-between" style={{ borderColor: "var(--border-subtle)" }}>
                  <span>Por {art.autor}</span>
                  <span>Leer →</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        queryInput={queryInput}
        onSearchChange={handleSearchChange}
        onClearSearch={handleClearSearch}
        onRefresh={() => loadData({ force: true })}
        refreshing={refreshing}
        meta={meta}
        tickerItems={loading || tickerItems.length > 0 ? tickerItems : null}
      />

      {hasNewUpdate && (
        <div className="fixed left-1/2 -translate-x-1/2 top-3 z-[70]" role="status">
          <button
            type="button"
            onClick={() => {
              loadData({ force: true });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-brand text-white font-mono text-xs font-bold uppercase shadow-lg cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" /> Hay titulares nuevos · Ver
          </button>
        </div>
      )}

      {breakingItems.length > 0 && (
        <div
          role="region"
          aria-label="Alertas activas"
          className="border-b"
          style={{
            backgroundColor: "color-mix(in srgb, var(--brand-accent) 11%, var(--bg-surface))",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="layout-shell py-2 flex items-center gap-3 sm:gap-4">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-brand shrink-0">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> Alertas<span className="hidden sm:inline"> activas</span>
            </span>
            <div className="flex items-center gap-5 overflow-x-auto scrollbar-none snap-x">
              {breakingItems.map((item) => (
                <Link
                  key={item.id}
                  to={`/noticia/${item.id}`}
                  className="text-xs font-medium hover:underline truncate shrink-0 max-w-[78vw] sm:max-w-md snap-start py-1"
                >
                  • {item.titulo}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div
          className="border-b h-[41px]"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
          aria-hidden="true"
        />
      )}

      {meta?.trendingTopics?.length > 0 && (
        <div
          role="region"
          aria-label="Tendencias"
          className="border-b"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <div className="layout-shell py-2 flex items-center gap-2 overflow-x-auto scrollbar-none">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-widest text-brand shrink-0">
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
                    borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                    backgroundColor: active ? "var(--brand-accent)" : "var(--bg-surface)",
                    color: active ? "var(--on-brand)" : "var(--text-secondary)",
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
        role="region"
        aria-label="Pestañas y filtros de la portada"
        className="border-b"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="layout-shell py-2 space-y-2">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {quickTabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTab(t.id);
                      saveLastTab(t.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    aria-pressed={active}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[38px] rounded-md font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? "var(--brand-accent)" : "var(--bg-elevated)",
                      color: active ? "var(--on-brand)" : "var(--text-secondary)",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    {t.special && <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />}
                    {t.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setPersonalizeOpen(true)}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-2 min-h-[38px] rounded-md border font-mono text-[10px] uppercase cursor-pointer hover:opacity-85"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                title="Editar mis pestañas y secciones favoritas"
              >
                <SlidersHorizontal className="w-3 h-3 text-brand" /> +
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {[
                { id: "editorial", label: "Vista Editorial", icon: LayoutGrid },
                { id: "magazine", label: "Vista Revista", icon: Newspaper },
                { id: "compact", label: "Vista Corredera Rápida", icon: List },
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
                      borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                      color: active ? "var(--brand-accent)" : "var(--text-muted)",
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

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            {[...TIME_WINDOWS, ...(PREVIOUS_VISIT_MS ? [{ id: "nuevas", label: "Nuevas" }] : [])].map((tw) => {
              const active = timeWindow === tw.id;
              return (
                <button
                  key={tw.id}
                  type="button"
                  onClick={() => {
                    setTimeWindow(tw.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  aria-pressed={active}
                  title={tw.longLabel ? `Noticias de ${tw.longLabel}` : undefined}
                  className="shrink-0 px-2.5 py-1.5 min-h-[32px] rounded-md border font-mono text-[10px] uppercase cursor-pointer whitespace-nowrap"
                  style={{
                    borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                    backgroundColor: active ? "color-mix(in srgb, var(--brand-accent) 13%, transparent)" : "transparent",
                    color: active ? "var(--brand-accent)" : "var(--text-muted)",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {tw.label}
                </button>
              );
            })}
            <Link
              to="/archivo"
              className="shrink-0 px-2.5 py-1.5 rounded-md border font-mono text-[10px] uppercase"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
              title="Archivo de noticias de los últimos 90 días, día a día"
            >
              Archivo ›
            </Link>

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
                    borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                    backgroundColor: active ? "color-mix(in srgb, var(--brand-accent) 13%, transparent)" : "transparent",
                    color: active ? "var(--brand-accent)" : "var(--text-muted)",
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {lf.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setHideRead(!prefs.hideRead)}
              aria-pressed={prefs.hideRead}
              className="shrink-0 px-2.5 py-1.5 rounded-md border font-mono text-[10px] uppercase cursor-pointer"
              style={{
                borderColor: prefs.hideRead ? "var(--brand-accent)" : "var(--border-subtle)",
                backgroundColor: prefs.hideRead ? "color-mix(in srgb, var(--brand-accent) 13%, transparent)" : "transparent",
                color: prefs.hideRead ? "var(--brand-accent)" : "var(--text-muted)",
                fontWeight: prefs.hideRead ? 700 : 500,
              }}
            >
              No leídas
            </button>

            {availableSources.length > 0 && (
              <select
                aria-label="Filtrar por medio"
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="shrink-0 px-2.5 py-1.5 rounded-md border font-mono text-[10px] outline-hidden cursor-pointer max-w-[165px]"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: sourceFilter !== "all" ? "var(--brand-accent)" : "var(--border-subtle)",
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

      <main id="contenido-principal" className="flex-1 layout-shell py-5 sm:py-6">
        <h1 className="sr-only">NOTICIASE 24 H — La Corredera de Noticias y Fuentes Públicas de España</h1>
        {!query && !loading && (snapshotStale || meta?.freshness?.stale === true) && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-lg border p-3 text-xs"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)", color: "var(--text-secondary)" }}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              <strong>Actualidad pendiente de renovación.</strong> El conjunto de noticias no ha superado los controles de antigüedad y frescura. No se muestran artículos almacenados como si fueran actuales; el contenido volverá cuando se genere un snapshot reciente y validado.
            </p>
          </div>
        )}
        {!query && <SpainUtilitiesStrip dailyKpis={dailyKpis} />}
        {!loading && !query && PREVIOUS_VISIT_MS && newSinceVisitCount > 0 && timeWindow !== "nuevas" && (
          <div
            role="status"
            className="mb-4 p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderLeft: "4px solid var(--brand-accent)" }}
          >
            <p className="text-sm" style={{ color: "var(--text-primary)" }}>
              <strong>{newSinceVisitCount} {newSinceVisitCount === 1 ? "noticia nueva" : "noticias nuevas"}</strong> desde tu última visita.
            </p>
            <button
              type="button"
              onClick={() => {
                setTimeWindow("nuevas");
                setVisibleCount(PAGE_SIZE);
              }}
              className="shrink-0 px-3.5 py-2 min-h-[40px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase cursor-pointer"
            >
              Ver solo las nuevas
            </button>
          </div>
        )}

        {!loading && activeNews.length >= 5 && (
          <AudioBriefingBar items={activeNews.slice(0, 5)} />
        )}

        {/* Mientras cargan los titulares se reserva el sitio del audio y de la portada:
            al llegar los datos, el resto de la página no da saltos. */}
        {loading && !query && tab === "portada" && (
          <div aria-hidden="true">
            <div
              className="mb-5 h-[131px] lg:h-[57px] rounded-xl border animate-pulse"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            />
            <div className="mb-7 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div
                className="lg:col-span-8 h-[560px] lg:h-[522px] rounded-xl border animate-pulse"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              />
              <div
                className="hidden lg:block lg:col-span-4 h-[522px] rounded-xl border animate-pulse"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              />
            </div>
          </div>
        )}

        {tab === "parati" && (
          <div
            className="mb-5 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              borderLeft: "4px solid var(--brand-accent)",
            }}
          >
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-brand flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" aria-hidden="true" /> Tu Corredera Personalizada ({personalizedSlugs.length} secciones)
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                {learnedSlugs.length > 0
                  ? "Tus temas elegidos, más los que lees a menudo, sin tus medios silenciados."
                  : "Mostrando solo noticias de tus temas elegidos y sin tus medios silenciados."}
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

        {(hasCustomFilter || prefs.hideRead) && (
          <div className="mb-4 flex items-center justify-between gap-2 flex-wrap font-mono text-xs">
            <span>
              Mostrando <strong>{filtered.length}</strong> noticias
              {query ? <> para <strong>“{query}”</strong></> : null}
              {prefs.hideRead ? <> (ocultando leídas)</> : null}
            </span>
            <button
              type="button"
              onClick={() => {
                setTimeWindow(HOME_DEFAULT_WINDOW);
                setSourceFilter("all");
                setLangFilter(prefs.defaultLang || "all");
                if (prefs.hideRead) setHideRead(false);
                handleClearSearch();
              }}
              className="text-brand hover:underline cursor-pointer"
            >
              Restablecer filtros
            </button>
          </div>
        )}

        {showHero && heroLead && (
          <section className="mb-7 grid grid-cols-1 lg:grid-cols-12 gap-4" aria-label="Portada editorial">
            <article
              className="lg:col-span-8 rounded-xl overflow-hidden border flex flex-col justify-between group"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                borderBottom: "4px solid var(--brand-accent)",
              }}
            >
              {showHeroVisual && (
                <Link
                  to={`/noticia/${heroLead.id}`}
                  className="relative block aspect-video sm:aspect-auto sm:h-80 overflow-hidden"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                >
                  <img
                    src={heroThumb}
                    alt={heroLead.titulo}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
                    onError={() => setHeroImgBroken(true)}
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                    <span className="px-3 py-1 rounded-xs bg-brand text-white font-mono text-[10px] font-bold uppercase tracking-widest whitespace-nowrap">
                      PORTADA · NOTICIASE 24 H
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
              )}

              <div className={showHeroVisual ? "p-4 sm:p-6" : "p-4 sm:p-7 lg:p-8"}>
                <div className="flex items-center justify-between gap-2 mb-2.5 font-mono text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!showHeroVisual && (
                      <span className="px-2.5 py-0.5 rounded-xs bg-brand text-white font-bold uppercase text-[10px] whitespace-nowrap">
                        PORTADA · NOTICIASE 24 H
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-xs bg-brand-soft text-brand font-bold uppercase text-[10px]">
                      {heroLead.fuente}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
                      <Clock className="w-3 h-3" aria-hidden="true" /> {timeAgo(heroLead.fecha_publicacion)} · {readingTime(heroLead.descripcion)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuickViewArticle(heroLead)}
                      className="p-1.5 rounded-md border cursor-pointer hover:opacity-80"
                      style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                      aria-label="Vista rápida"
                      title="Vista rápida"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(heroLead)}
                      className="p-1.5 rounded-md border cursor-pointer"
                      style={{
                        borderColor: isBookmarked(heroLead.id) ? "var(--brand-accent)" : "var(--border-subtle)",
                        color: isBookmarked(heroLead.id) ? "var(--brand-accent)" : "var(--text-muted)",
                      }}
                      aria-label={isBookmarked(heroLead.id) ? "Quitar de guardados" : "Guardar portada"}
                    >
                      <Bookmark className={`w-4 h-4 ${isBookmarked(heroLead.id) ? "fill-current" : ""}`} />
                    </button>
                  </div>
                </div>
                <Link to={`/noticia/${heroLead.id}`}>
                  <h2 className="font-display text-3xl sm:text-5xl leading-[1.04] tracking-wide group-hover-text-brand transition-colors mb-3">
                    {heroLead.titulo}
                  </h2>
                </Link>
                {heroLead.descripcion && (
                  <p className="card-desc-scale sm:text-base leading-relaxed line-clamp-3 mb-4" style={{ color: "var(--text-secondary)" }}>
                    {heroLead.descripcion}
                  </p>
                )}
                <Link
                  to={`/noticia/${heroLead.id}`}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-brand hover:underline"
                >
                  Leer noticia completa <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
              {!showHeroVisual && heroExtras.length > 0 && (
                <ul
                  className="grid grid-cols-1 sm:grid-cols-3 border-t"
                  style={{ borderColor: "var(--border-subtle)" }}
                  aria-label="Más titulares de portada"
                >
                  {heroExtras.map((item, i) => (
                    <li
                      key={item.id}
                      className={`p-4 sm:p-5 ${i > 0 ? "border-t sm:border-t-0 sm:border-l" : ""}`}
                      style={{ borderColor: "var(--border-subtle)" }}
                    >
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-brand mb-1">
                        {item.fuente} <span style={{ color: "var(--text-muted)" }}>· {timeAgo(item.fecha_publicacion)}</span>
                      </p>
                      <Link to={`/noticia/${item.id}`} className="block font-semibold leading-snug hover-text-brand transition-colors">
                        {item.titulo}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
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
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-brand flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-brand animate-pulse" aria-hidden="true" /> TOP 5 ÚLTIMO MINUTO
                </span>
                <Link to="/ultima-hora" className="font-mono text-[10px] hover:underline" style={{ color: "var(--text-muted)" }}>
                  Ver todo →
                </Link>
              </div>
              <div
                className="flex-1 divide-y md:divide-y-0 md:grid md:grid-cols-2 md:gap-px lg:block lg:divide-y"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                {heroSide.map((item, idx) => {
                  const sec = SECTION_MAP[item.categoria];
                  return (
                    <Link
                      key={item.id}
                      to={`/noticia/${item.id}`}
                      className="flex items-start gap-3 p-3.5 hover:opacity-85 transition-opacity"
                      style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
                    >
                      <span
                        className="font-display text-2xl leading-none pt-0.5 shrink-0 w-6 text-center"
                        style={{ color: idx === 0 ? "var(--brand-accent)" : "var(--text-muted)" }}
                      >
                        0{idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 mb-1 font-mono text-[10px]">
                          <span className="font-bold uppercase truncate" style={{ color: readableAccent(sec?.accent) }}>
                            {item.fuente}
                          </span>
                          <span className="shrink-0" style={{ color: "var(--text-muted)" }}>{timeAgo(item.fecha_publicacion)}</span>
                        </div>
                        <h2 className="font-editorial text-sm font-bold leading-snug line-clamp-2">{item.titulo}</h2>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </aside>
          </section>
        )}

        {!query && !loading && tab === "portada" && clusters.length >= 3 && <DailyHub clusters={clusters} />}
        {!query && !prefs.calmMode && clusters.length > 0 && <MultiSourceClusterFeed clusters={clusters} />}
        {!query && tab === "portada" && !loading && <AmazonBlock promo="audible" />}
        {!query && tab === "portada" && ownSection}

        {loading ? (
          <div className={gridColsClass}>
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
              {snapshotStale
                ? "La portada está temporalmente sin titulares verificables. No mostramos noticias antiguas como si fueran actuales."
                : "No hay noticias que coincidan con este filtro."}
            </p>
            {snapshotStale ? (
              <button
                type="button"
                onClick={() => loadData({ force: true })}
                disabled={refreshing}
                className="px-5 py-2.5 min-h-[44px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase cursor-pointer disabled:opacity-60"
              >
                {refreshing ? "Comprobando…" : "Volver a comprobar actualidad"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTab("portada");
                  setTimeWindow(HOME_DEFAULT_WINDOW);
                  setSourceFilter("all");
                  setLangFilter(prefs.defaultLang || "all");
                  if (prefs.hideRead) setHideRead(false);
                  handleClearSearch();
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase cursor-pointer"
              >
                Ver toda la portada
              </button>
            )}
          </div>
        ) : prefs.density === "compact" ? (
          <div
            className="rounded-xl border overflow-hidden"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
          >
            {feedItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard item={item} compact />
                {!esSensible(tab) && idx % 8 === 7 && idx < feedItems.length - 1 && !query && <AmazonBlock promo={promoSeq(Math.floor(idx / 8) + (tab === "portada" || tab === "parati" ? 0 : 1), HOME_FIJOS, tab === "portada" || tab === "parati" ? "" : tab)} className="!my-0 !rounded-none" />}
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
                {!esSensible(tab) && idx % 8 === 7 && idx < feedItems.length - 1 && !query && <AmazonBlock promo={promoSeq(Math.floor(idx / 8) + (tab === "portada" || tab === "parati" ? 0 : 1), HOME_FIJOS, tab === "portada" || tab === "parati" ? "" : tab)} />}
                {idx === 11 && <CoffeeDonateInline />}
              </Fragment>
            ))}
          </div>
        ) : (
          <div className={gridColsClass}>
            {feedItems.map((item, idx) => (
              <Fragment key={item.id}>
                <NewsCard item={item} />
                {!esSensible(tab) && idx % 8 === 7 && idx < feedItems.length - 1 && !query && <AmazonBlock promo={promoSeq(Math.floor(idx / 8) + (tab === "portada" || tab === "parati" ? 0 : 1), HOME_FIJOS, tab === "portada" || tab === "parati" ? "" : tab)} className="col-span-full" />}
                {idx === 14 && (
                  <div className="col-span-full">
                    <CoffeeDonateInline />
                  </div>
                )}
              </Fragment>
            ))}
          </div>
        )}

        {extendedRange && !loading && (
          <p role="status" aria-live="polite" className="mt-6 text-center text-xs" style={{ color: "var(--text-secondary)" }}>
            {archiveRange.loading
              ? `Cargando noticias de ${activeWindow.longLabel}…`
              : archiveRange.hasMore
                ? `Noticias de ${activeWindow.longLabel}: se cargan más días al pulsar «Cargar más».`
                : `${filtered.length.toLocaleString("es-ES")} noticias de ${activeWindow.longLabel}.`}
          </p>
        )}

        {remainingCount === 0 && extendedRange && archiveRange.hasMore && !archiveRange.loading && (
          <div className="flex justify-center mt-4">
            <button
              type="button"
              onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
              className="px-7 py-3 min-h-[44px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
            >
              Cargar más noticias
            </button>
          </div>
        )}

        {remainingCount > 0 && (
          <div className="flex justify-center mt-8">
            <button
              type="button"
              onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
              className="px-7 py-3 min-h-[44px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
            >
              Cargar más noticias ({remainingCount} restantes)
            </button>
          </div>
        )}

        {remainingCount === 0 && !query && feedItems.length > 0 && !(extendedRange && archiveRange.hasMore) && (
          <p className="mt-6 text-center text-xs" style={{ color: "var(--text-secondary)" }}>
            ¿Buscas algo de días anteriores?{" "}
            {tab !== "portada" && tab !== "parati" && SECTIONS.some((sec) => sec.slug === tab) ? (
              <Link to={`/${tab}`} className="underline">Ver los 90 días de {SECTIONS.find((sec) => sec.slug === tab).label}</Link>
            ) : (
              <Link to="/archivo" className="underline">Consulta el archivo de los últimos 3 meses</Link>
            )}
            .
          </p>
        )}

        {shouldRenderTrailingDonate(prefs.density, feedItems.length) && <CoffeeDonateInline />}

        {!query && tab !== "portada" && ownSection}
        {!query && tab !== "portada" && !loading && !esSensible(tab) && <AmazonBlock promo={promoSeq(0, HOME_FIJOS, tab === "parati" ? "" : tab)} />}


        {!query && spotlights.length > 0 && (
          <section className="mt-12" aria-label="Resumen por secciones">
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
              <div className="flex items-center gap-2">
                <div className="w-1 h-6 bg-brand" aria-hidden="true" />
                <h2 className="font-display text-2xl tracking-wide">RESUMEN DE TUS SECCIONES</h2>
              </div>
              <button
                type="button"
                onClick={() => setPersonalizeOpen(true)}
                className="font-mono text-xs text-brand hover:underline cursor-pointer"
              >
                Personalizar bloques →
              </button>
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
                        style={{ color: readableAccent(section.accent) }}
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
                          <p className="font-editorial text-sm font-semibold leading-snug group-hover-text-brand line-clamp-2">
                            {it.titulo}
                          </p>
                          <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
                            {it.fuente} · {timeAgo(it.fecha_publicacion)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </Fragment>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10" aria-label="Directorio de secciones">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1 h-6 bg-brand" aria-hidden="true" />
            <h2 className="font-display text-2xl tracking-wide">TODAS LAS SECCIONES ({SECTIONS.length})</h2>
          </div>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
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

      <AmazonBlock promo="prime" />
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
