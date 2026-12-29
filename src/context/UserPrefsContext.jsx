import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import {
  idbGetAllBookmarks,
  idbPutBookmark,
  idbDeleteBookmark,
  idbClearBookmarks,
} from "../lib/offlineDb.js";

const STORAGE_KEY = "noticiase-prefs-v5";
const LEGACY_KEYS = ["noticiase-prefs-v4", "noticiase-prefs-v3"];

export const ACCENT_PRESETS = [
  { id: "teja", label: "Bosque", hex: "#0a6b52" },
  { id: "indigo", label: "Índigo", hex: "#4f46e5" },
  { id: "crimson", label: "Carmesí", hex: "#c8102e" },
  { id: "blue", label: "Azul", hex: "#0284c7" },
  { id: "emerald", label: "Esmeralda", hex: "#059669" },
  { id: "amber", label: "Ámbar", hex: "#d97706" },
  { id: "violet", label: "Violeta", hex: "#7c3aed" },
];

export const RECOMMENDED_FAVORITES = ["politica", "economia", "tecnologia", "deportes", "ccn-cert", "ciencia"];

const DEFAULT_PREFS = {
  theme: "system",
  accentColor: "teja",
  designVersion: 2,
  fontFamily: "serif",
  fontSize: "md",
  density: "editorial",
  wideLayout: false,
  stickyHeader: true,
  showImages: true,
  calmMode: false,
  provinceSlug: "cadiz",
  hideRead: false,
  defaultLang: "all",
  reducedMotion: false,
  openExternalNewTab: true,
  autoRefresh: true,
  tickerPaused: false,
  tickerHidden: false,
  favoriteSections: RECOMMENDED_FAVORITES,
  mutedSources: [],
  bookmarks: [],
  readIds: [],
  sectionAffinity: {},
};

function sanitizePrefs(rawObj) {
  if (!rawObj || typeof rawObj !== "object") return DEFAULT_PREFS;
  const p = { ...DEFAULT_PREFS, ...rawObj };
  if (!["system", "dark", "amoled", "light", "sepia"].includes(p.theme)) p.theme = "dark";
  // Rediseño «Faro» (v2): quien conservaba el acento índigo por defecto pasa al nuevo teja.
  if (rawObj.designVersion !== 2) {
    if (!rawObj.accentColor || rawObj.accentColor === "indigo") p.accentColor = "teja";
    p.designVersion = 2;
  }
  if (!["teja", "indigo", "crimson", "blue", "emerald", "amber", "violet"].includes(p.accentColor)) p.accentColor = "teja";
  if (!["serif", "sans", "mono"].includes(p.fontFamily)) p.fontFamily = "serif";
  if (!["sm", "md", "lg", "xl"].includes(p.fontSize)) p.fontSize = "md";
  if (!["editorial", "magazine", "compact"].includes(p.density)) p.density = "editorial";
  if (!["all", "es", "en"].includes(p.defaultLang)) p.defaultLang = "all";
  if (!Array.isArray(p.favoriteSections)) p.favoriteSections = RECOMMENDED_FAVORITES;
  if (!Array.isArray(p.mutedSources)) p.mutedSources = [];
  if (!Array.isArray(p.bookmarks)) p.bookmarks = [];
  if (!Array.isArray(p.readIds)) p.readIds = [];
  if (!p.sectionAffinity || typeof p.sectionAffinity !== "object" || Array.isArray(p.sectionAffinity)) {
    p.sectionAffinity = {};
  }
  return p;
}

const UserPrefsContext = createContext(null);

export function UserPrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(() => {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const k of LEGACY_KEYS) {
          raw = localStorage.getItem(k);
          if (raw) break;
        }
      }
      if (raw) return sanitizePrefs(JSON.parse(raw));
      if (typeof navigator !== "undefined" && navigator.connection?.saveData) {
        return { ...DEFAULT_PREFS, showImages: false };
      }
    } catch {}
    return DEFAULT_PREFS;
  });

  const [systemPrefersLight, setSystemPrefersLight] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: light)").matches
      : false
  );
  const [personalizeOpen, setPersonalizeOpen] = useState(false);
  const [sectionsDrawerOpen, setSectionsDrawerOpen] = useState(false);
  const [quickViewArticle, setQuickViewArticle] = useState(null);
  const [toasts, setToasts] = useState([]);
  const toastCounter = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = (e) => setSystemPrefersLight(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const anyModal = Boolean(personalizeOpen || sectionsDrawerOpen || quickViewArticle);
    if (!anyModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [personalizeOpen, sectionsDrawerOpen, quickViewArticle]);

  useEffect(() => {
    let active = true;
    idbGetAllBookmarks().then((idbList) => {
      if (!active || !Array.isArray(idbList)) return;
      setPrefs((prev) => {
        if (idbList.length === 0 && prev.bookmarks.length > 0) {
          prev.bookmarks.forEach((b) => idbPutBookmark(b));
          return prev;
        }
        if (idbList.length > 0) {
          const map = new Map();
          for (const b of [...idbList, ...prev.bookmarks]) {
            if (b?.id && !map.has(b.id)) map.set(b.id, b);
          }
          return { ...prev, bookmarks: [...map.values()].slice(0, 200) };
        }
        return prev;
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message, tone = "info") => {
    const id = ++toastCounter.current;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const resolvedTheme =
    prefs.theme === "system" ? (systemPrefersLight ? "light" : "dark") : prefs.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.themePref = prefs.theme;
    root.dataset.font = prefs.fontSize;
    root.dataset.fontFamily = prefs.fontFamily;
    root.dataset.accent = prefs.accentColor;
    root.dataset.wide = prefs.wideLayout ? "true" : "false";
    root.dataset.motion = prefs.reducedMotion || prefs.calmMode ? "reduce" : "auto";
    root.dataset.calm = prefs.calmMode ? "true" : "false";

    if (resolvedTheme === "dark" || resolvedTheme === "amoled") root.classList.add("dark");
    else root.classList.remove("dark");

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      const metaHex =
        resolvedTheme === "amoled"
          ? "#000000"
          : resolvedTheme === "dark"
            ? "#07130e"
            : resolvedTheme === "sepia"
              ? "#2a2015"
              : "#0e2a22";
      themeMeta.setAttribute("content", metaHex);
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs, resolvedTheme]);

  const setTheme = useCallback((theme) => setPrefs((p) => ({ ...p, theme })), []);
  const cycleTheme = useCallback(() => {
    const order = ["dark", "amoled", "light", "sepia", "system"];
    setPrefs((p) => ({ ...p, theme: order[(order.indexOf(p.theme) + 1) % order.length] }));
  }, []);
  const setAccentColor = useCallback((accentColor) => setPrefs((p) => ({ ...p, accentColor })), []);
  const setFontFamily = useCallback((fontFamily) => setPrefs((p) => ({ ...p, fontFamily })), []);
  const setFontSize = useCallback((fontSize) => setPrefs((p) => ({ ...p, fontSize })), []);
  const setDensity = useCallback((density) => setPrefs((p) => ({ ...p, density })), []);
  const setWideLayout = useCallback((wideLayout) => setPrefs((p) => ({ ...p, wideLayout: Boolean(wideLayout) })), []);
  const setStickyHeader = useCallback((stickyHeader) => setPrefs((p) => ({ ...p, stickyHeader: Boolean(stickyHeader) })), []);
  const setShowImages = useCallback((showImages) => setPrefs((p) => ({ ...p, showImages: Boolean(showImages) })), []);
  const setCalmMode = useCallback((calmMode) => setPrefs((p) => ({ ...p, calmMode: Boolean(calmMode) })), []);
  const toggleCalmMode = useCallback(() => {
    setPrefs((p) => {
      const next = !p.calmMode;
      notify(next ? "Modo Lectura Calma activado" : "Modo Lectura Calma desactivado", "ok");
      return { ...p, calmMode: next, tickerPaused: next ? true : p.tickerPaused };
    });
  }, [notify]);
  const setProvinceSlug = useCallback((provinceSlug) => {
    setPrefs((p) => ({ ...p, provinceSlug: String(provinceSlug || "cadiz") }));
  }, []);
  const setHideRead = useCallback((hideRead) => setPrefs((p) => ({ ...p, hideRead: Boolean(hideRead) })), []);
  const setDefaultLang = useCallback((defaultLang) => setPrefs((p) => ({ ...p, defaultLang })), []);
  const setReducedMotion = useCallback((reducedMotion) => setPrefs((p) => ({ ...p, reducedMotion: Boolean(reducedMotion) })), []);
  const setOpenExternalNewTab = useCallback((openExternalNewTab) => setPrefs((p) => ({ ...p, openExternalNewTab: Boolean(openExternalNewTab) })), []);
  const setAutoRefresh = useCallback((autoRefresh) => setPrefs((p) => ({ ...p, autoRefresh: Boolean(autoRefresh) })), []);

  const toggleTickerPaused = useCallback(
    () => setPrefs((p) => ({ ...p, tickerPaused: !p.tickerPaused })),
    []
  );
  const toggleTickerHidden = useCallback(
    () => setPrefs((p) => ({ ...p, tickerHidden: !p.tickerHidden })),
    []
  );
  const setTickerHidden = useCallback(
    (hidden) => setPrefs((p) => ({ ...p, tickerHidden: Boolean(hidden) })),
    []
  );

  const toggleFavoriteSection = useCallback((slug) => {
    setPrefs((p) => {
      const exists = p.favoriteSections.includes(slug);
      const next = exists ? p.favoriteSections.filter((s) => s !== slug) : [...p.favoriteSections, slug];
      return { ...p, favoriteSections: next };
    });
  }, []);

  const setFavoriteSectionsList = useCallback((slugs) => {
    setPrefs((p) => ({ ...p, favoriteSections: Array.isArray(slugs) ? slugs : RECOMMENDED_FAVORITES }));
  }, []);

  const moveFavoriteSection = useCallback((slug, dir) => {
    setPrefs((p) => {
      const idx = p.favoriteSections.indexOf(slug);
      if (idx === -1) return p;
      const target = idx + dir;
      if (target < 0 || target >= p.favoriteSections.length) return p;
      const copy = [...p.favoriteSections];
      const [picked] = copy.splice(idx, 1);
      copy.splice(target, 0, picked);
      return { ...p, favoriteSections: copy };
    });
  }, []);

  const toggleMuteSource = useCallback((fuente) => {
    if (!fuente) return;
    setPrefs((p) => {
      const exists = p.mutedSources.includes(fuente);
      const next = exists ? p.mutedSources.filter((s) => s !== fuente) : [...p.mutedSources, fuente];
      notify(exists ? `Medio reactivado: ${fuente}` : `Medio silenciado: ${fuente}`);
      return { ...p, mutedSources: next };
    });
  }, [notify]);

  const unmuteAllSources = useCallback(() => {
    setPrefs((p) => ({ ...p, mutedSources: [] }));
    notify("Todos los medios reactivados", "ok");
  }, [notify]);

  const toggleBookmark = useCallback((article) => {
    if (!article?.id) return;
    setPrefs((p) => {
      const exists = p.bookmarks.some((b) => b.id === article.id);
      if (exists) {
        idbDeleteBookmark(article.id);
        notify("Quitada de noticias guardadas", "info");
        return { ...p, bookmarks: p.bookmarks.filter((b) => b.id !== article.id) };
      }
      const snapshot = { ...article, savedAt: new Date().toISOString() };
      idbPutBookmark(snapshot);
      notify("Guardada para lectura offline", "ok");
      return { ...p, bookmarks: [snapshot, ...p.bookmarks].slice(0, 200) };
    });
  }, [notify]);

  const clearBookmarks = useCallback(() => {
    idbClearBookmarks();
    setPrefs((p) => ({ ...p, bookmarks: [] }));
    notify("Lista de guardados vaciada");
  }, [notify]);

  const isBookmarked = useCallback((id) => prefs.bookmarks.some((b) => b.id === id), [prefs.bookmarks]);

  const markRead = useCallback((id, categoria) => {
    if (!id) return;
    setPrefs((p) => {
      if (p.readIds.includes(id)) return p;
      const next = { ...p, readIds: [id, ...p.readIds].slice(0, 400) };
      if (typeof categoria === "string" && categoria) {
        const aff = { ...p.sectionAffinity };
        aff[categoria] = (Number(aff[categoria]) || 0) + 1;
        next.sectionAffinity = aff;
      }
      return next;
    });
  }, []);

  const clearReadHistory = useCallback(() => {
    setPrefs((p) => ({ ...p, readIds: [], sectionAffinity: {} }));
    try { localStorage.removeItem("noticiase-racha-v1"); } catch {}
    try { localStorage.removeItem("noticiase-votos-v1"); } catch {}
    notify("Historial de noticias leídas vaciado", "ok");
  }, [notify]);

  const clearLearnedTopics = useCallback(() => {
    setPrefs((p) => ({ ...p, sectionAffinity: {} }));
    notify("Temas aprendidos olvidados", "ok");
  }, [notify]);

  const isRead = useCallback((id) => prefs.readIds.includes(id), [prefs.readIds]);

  const exportPrefsJson = useCallback(() => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        app: "NOTICIASE",
        version: 5,
        prefs,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `noticiase-personalizacion-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      notify("Copia de personalización descargada", "ok");
    } catch {
      notify("No se pudo exportar la copia", "info");
    }
  }, [prefs, notify]);

  const importPrefsJson = useCallback((rawText) => {
    try {
      const parsed = JSON.parse(rawText);
      if (Array.isArray(parsed)) {
        const validBookmarks = parsed.filter((b) => b && typeof b.id === "string" && typeof b.titulo === "string");
        validBookmarks.forEach((b) => idbPutBookmark(b));
        setPrefs((prev) => {
          const map = new Map();
          for (const b of [...validBookmarks, ...prev.bookmarks]) {
            if (!map.has(b.id)) map.set(b.id, b);
          }
          return { ...prev, bookmarks: [...map.values()].slice(0, 200) };
        });
        notify(`${validBookmarks.length} noticias guardadas importadas`, "ok");
        return true;
      }
      const sourceObj = parsed?.prefs && typeof parsed.prefs === "object" ? parsed.prefs : parsed;
      const clean = sanitizePrefs(sourceObj);
      if (Array.isArray(clean.bookmarks)) {
        clean.bookmarks.forEach((b) => idbPutBookmark(b));
      }
      setPrefs(clean);
      notify("Personalización y guardados restaurados", "ok");
      return true;
    } catch {
      notify("El archivo seleccionado no es válido", "info");
      return false;
    }
  }, [notify]);

  const resetPrefs = useCallback(() => {
    setPrefs((prev) => ({ ...DEFAULT_PREFS, bookmarks: prev.bookmarks }));
    notify("Ajustes visuales restablecidos (tus guardados se mantienen)");
  }, [notify]);

  return (
    <UserPrefsContext.Provider
      value={{
        prefs,
        resolvedTheme,
        setTheme,
        cycleTheme,
        setAccentColor,
        setFontFamily,
        setFontSize,
        setDensity,
        setWideLayout,
        setStickyHeader,
        setShowImages,
        setCalmMode,
        toggleCalmMode,
        setProvinceSlug,
        setHideRead,
        setDefaultLang,
        setReducedMotion,
        setOpenExternalNewTab,
        setAutoRefresh,
        toggleTickerPaused,
        toggleTickerHidden,
        setTickerHidden,
        toggleFavoriteSection,
        setFavoriteSectionsList,
        moveFavoriteSection,
        toggleMuteSource,
        unmuteAllSources,
        toggleBookmark,
        clearBookmarks,
        isBookmarked,
        markRead,
        clearReadHistory,
        clearLearnedTopics,
        isRead,
        exportPrefsJson,
        importPrefsJson,
        resetPrefs,
        personalizeOpen,
        setPersonalizeOpen,
        sectionsDrawerOpen,
        setSectionsDrawerOpen,
        quickViewArticle,
        setQuickViewArticle,
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </UserPrefsContext.Provider>
  );
}

export function useUserPrefs() {
  return useContext(UserPrefsContext);
}
