import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import {
  idbGetAllBookmarks,
  idbPutBookmark,
  idbDeleteBookmark,
  idbClearBookmarks,
} from "../lib/offlineDb.js";

const STORAGE_KEY = "noticiase-prefs-v4";
const LEGACY_KEY = "noticiase-prefs-v3";

const DEFAULT_PREFS = {
  theme: "dark",
  fontSize: "md",
  density: "editorial",
  autoRefresh: true,
  tickerPaused: false,
  tickerHidden: false,
  favoriteSections: ["politica", "economia", "tecnologia", "deportes", "ccn-cert", "ciencia"],
  mutedSources: [],
  bookmarks: [],
  readIds: [],
};

const UserPrefsContext = createContext(null);

export function UserPrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_PREFS, ...parsed };
      }
    } catch {}
    return DEFAULT_PREFS;
  });

  const [personalizeOpen, setPersonalizeOpen] = useState(false);
  const [sectionsDrawerOpen, setSectionsDrawerOpen] = useState(false);
  const [quickViewArticle, setQuickViewArticle] = useState(null);
  const [toasts, setToasts] = useState([]);
  const toastCounter = useRef(0);

  // Sincronización y migración silenciosa hacia IndexedDB para lectura offline persistente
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
          const merged = [...map.values()].slice(0, 200);
          return { ...prev, bookmarks: merged };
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

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = prefs.theme;
    root.dataset.font = prefs.fontSize;
    if (prefs.theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        "content",
        prefs.theme === "dark" ? "#0a1220" : prefs.theme === "sepia" ? "#f4ecd8" : "#f4f6f9"
      );
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {}
  }, [prefs]);

  const setTheme = useCallback((theme) => setPrefs((p) => ({ ...p, theme })), []);
  const cycleTheme = useCallback(() => {
    const order = ["dark", "light", "sepia"];
    setPrefs((p) => ({ ...p, theme: order[(order.indexOf(p.theme) + 1) % order.length] }));
  }, []);
  const setFontSize = useCallback((fontSize) => setPrefs((p) => ({ ...p, fontSize })), []);
  const setDensity = useCallback((density) => setPrefs((p) => ({ ...p, density })), []);
  const setAutoRefresh = useCallback((autoRefresh) => setPrefs((p) => ({ ...p, autoRefresh })), []);
  const toggleTickerPaused = useCallback(
    () => setPrefs((p) => ({ ...p, tickerPaused: !p.tickerPaused })),
    []
  );
  const toggleTickerHidden = useCallback(
    () => setPrefs((p) => ({ ...p, tickerHidden: !p.tickerHidden })),
    []
  );

  const toggleFavoriteSection = useCallback((slug) => {
    setPrefs((p) => {
      const exists = p.favoriteSections.includes(slug);
      const next = exists ? p.favoriteSections.filter((s) => s !== slug) : [...p.favoriteSections, slug];
      return { ...p, favoriteSections: next };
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

  const markRead = useCallback((id) => {
    if (!id) return;
    setPrefs((p) => {
      if (p.readIds.includes(id)) return p;
      return { ...p, readIds: [id, ...p.readIds].slice(0, 300) };
    });
  }, []);

  const isRead = useCallback((id) => prefs.readIds.includes(id), [prefs.readIds]);
  const resetPrefs = useCallback(() => {
    setPrefs(DEFAULT_PREFS);
    notify("Preferencias restablecidas");
  }, [notify]);

  return (
    <UserPrefsContext.Provider
      value={{
        prefs,
        setTheme,
        cycleTheme,
        setFontSize,
        setDensity,
        setAutoRefresh,
        toggleTickerPaused,
        toggleTickerHidden,
        toggleFavoriteSection,
        toggleMuteSource,
        toggleBookmark,
        clearBookmarks,
        isBookmarked,
        markRead,
        isRead,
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
