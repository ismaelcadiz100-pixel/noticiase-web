import { useEffect, useMemo, useState, Fragment } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { HilltopSlot } from "../components/HilltopAds.jsx";
import { repeatingSlotAfter } from "../lib/adPlacement.js";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { SECTIONS } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchArchiveIndex, fetchArchiveDay, isArchiveDay } from "../lib/newsApi.js";
import { filterFreshNewsItems } from "../lib/newsFreshness.js";
import { searchNewsFuzzy } from "../lib/searchEngine.js";
import { applySectionSEO } from "../lib/seo.js";
import { belongsToSection, formatArchiveDay, madridDay, ARCHIVE_WINDOW_DAYS } from "../lib/archive.js";
import { DATE_RANGES, DEFAULT_RANGE_ID, findRange, rangeFromParam, rangeToParam } from "../lib/dateRanges.js";

const PAGE_SIZE = 40;
const SECTION_OPTIONS = SECTIONS.filter((s) => s.slug !== "ultima-hora" && s.slug !== "mas-leidas");

function monthLabel(day) {
  const [y, m] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("es-ES", { timeZone: "UTC", month: "long", year: "numeric" });
}

export default function Archivo() {
  const { dia } = useParams();
  const day = isArchiveDay(dia) ? dia : null;
  const invalidDay = Boolean(dia) && !day;
  const { prefs } = useUserPrefs();

  const [index, setIndex] = useState(null);
  const [indexLoaded, setIndexLoaded] = useState(false);
  const [items, setItems] = useState([]);
  const [loadingDay, setLoadingDay] = useState(false);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("all");
  const [source, setSource] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [searchParams, setSearchParams] = useSearchParams();
  const rangeId = rangeFromParam(searchParams.get("dias")) || DEFAULT_RANGE_ID;
  const range = findRange(rangeId);
  const [rangeSection, setRangeSection] = useState("ultima-hora");
  const setRange = (id) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (id === DEFAULT_RANGE_ID) next.delete("dias");
        else next.set("dias", rangeToParam(id));
        return next;
      },
      { replace: true, preventScrollReset: true }
    );

  useEffect(() => {
    const ctrl = new AbortController();
    fetchArchiveIndex({ signal: ctrl.signal }).then((data) => {
      if (ctrl.signal.aborted) return;
      setIndex(data);
      setIndexLoaded(true);
    });
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    setSection("all");
    setSource("all");
    setQuery("");
    setVisibleCount(PAGE_SIZE);
    setItems([]);
    if (!day) return undefined;
    const ctrl = new AbortController();
    setLoadingDay(true);
    fetchArchiveDay(day, { signal: ctrl.signal })
      .then((list) => {
        if (!ctrl.signal.aborted) setItems(filterFreshNewsItems(list));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingDay(false);
      });
    window.scrollTo(0, 0);
    return () => ctrl.abort();
  }, [day]);

  const days = useMemo(() => (Array.isArray(index?.days) ? index.days.filter((d) => isArchiveDay(d?.day)) : []), [index]);

  useEffect(() => {
    if (day) {
      applySectionSEO({
        title: `Noticias del ${formatArchiveDay(day)} — Archivo | NOTICIASE 24 H`,
        description: `Titulares publicados el ${formatArchiveDay(day)} por los medios que sigue NOTICIASE, con enlace a cada fuente original.`,
        path: `/archivo/${day}`,
        section: "Archivo",
        count: items.length,
        // Listas de titulares ajenos: no se indexan (como /noticia/:id), pero se siguen los enlaces.
        noindex: true,
      });
    } else {
      applySectionSEO({
        title: "Archivo de noticias de los últimos 3 meses, día a día | NOTICIASE 24 H",
        description: "Todas las noticias que ha recogido NOTICIASE en los últimos 90 días, ordenadas por día y por sección, con enlace a cada medio original.",
        path: "/archivo",
        section: "Archivo",
        count: days.length,
        noindex: invalidDay || (indexLoaded && days.length === 0),
      });
    }
  }, [day, items.length, days.length, indexLoaded, invalidDay]);

  const dayPos = day ? days.findIndex((d) => d.day === day) : -1;
  const newerDay = dayPos > 0 ? days[dayPos - 1].day : null;
  const olderDay = dayPos >= 0 && dayPos < days.length - 1 ? days[dayPos + 1].day : null;

  const sources = useMemo(() => {
    const counts = new Map();
    for (const it of items) if (it.fuente) counts.set(it.fuente, (counts.get(it.fuente) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40);
  }, [items]);

  const filtered = useMemo(() => {
    let list = items.filter((it) => {
      if (prefs.mutedSources.includes(it.fuente)) return false;
      if (section !== "all" && !belongsToSection(it, section)) return false;
      if (source !== "all" && it.fuente !== source) return false;
      return true;
    });
    if (query.trim()) list = searchNewsFuzzy(list, query);
    return list;
  }, [items, section, source, query, prefs.mutedSources]);

  // Rango elegido (24 h … 90 días): días naturales de Madrid desde el inicio del rango.
  const rangeDays = useMemo(() => {
    const cutoffDay = madridDay(new Date(Date.now() - range.ms).toISOString());
    return days.filter((d) => d.day >= cutoffDay);
  }, [days, range]);
  const rangeCount = useMemo(() => rangeDays.reduce((sum, d) => sum + (Number(d.count) || 0), 0), [rangeDays]);

  const byMonth = useMemo(() => {
    const groups = new Map();
    for (const d of rangeDays) {
      const key = d.day.slice(0, 7);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(d);
    }
    return [...groups.entries()];
  }, [rangeDays]);

  const visible = filtered.slice(0, visibleCount);
  const selectStyle = { borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" };

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        queryInput={query}
        onSearchChange={(v) => {
          setQuery(v);
          setVisibleCount(PAGE_SIZE);
        }}
        onClearSearch={() => setQuery("")}
      />

      <main id="contenido-principal" className="flex-1 layout-shell py-8">
        <nav aria-label="Migas de pan" className="font-mono text-[11px] mb-3" style={{ color: "var(--text-secondary)" }}>
          <Link to="/" className="underline">Portada</Link> ›{" "}
          {day ? <><Link to="/archivo" className="underline">Archivo</Link> › <span aria-current="page">{formatArchiveDay(day)}</span></> : <span aria-current="page">Archivo</span>}
        </nav>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <CalendarDays className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand mb-1">
              NOTICIASE 24 H · Archivo de {ARCHIVE_WINDOW_DAYS} días
            </p>
            <h1 className="font-display text-3xl sm:text-4xl leading-tight break-words">
              {day ? `Noticias del ${formatArchiveDay(day, { weekday: true })}` : "Archivo de noticias: últimos 3 meses"}
            </h1>
          </div>
        </div>

        {invalidDay && (
          <p role="alert" className="mb-6 text-sm">
            La fecha «{dia}» no es válida. <Link to="/archivo" className="underline">Ver todos los días</Link>.
          </p>
        )}

        {!day && !invalidDay && (
          <>
            <p className="text-sm mb-6 max-w-3xl" style={{ color: "var(--text-secondary)" }}>
              Aquí están todas las noticias recogidas en los últimos 3 meses, día a día (hora de España).
              Cada titular enlaza a su medio original. El archivo se va completando con cada actualización:
              los días anteriores a que empezara a guardarse solo tienen lo que los medios aún ofrecían en sus RSS.
            </p>
            {!indexLoaded ? (
              <p role="status" className="font-mono text-sm">Cargando archivo…</p>
            ) : days.length === 0 ? (
              <p role="status" className="text-sm">El archivo aún no está disponible. Vuelve en unos minutos.</p>
            ) : (
              <div className="space-y-6">
                <div role="group" aria-label="Rango de días" className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                  <span className="shrink-0 font-mono text-[11px] uppercase mr-1" style={{ color: "var(--text-secondary)" }}>Días:</span>
                  {DATE_RANGES.map((r) => {
                    const active = r.id === rangeId;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setRange(r.id)}
                        aria-pressed={active}
                        title={`Noticias de ${r.longLabel}`}
                        className="shrink-0 px-2.5 sm:px-3 py-1.5 min-h-[36px] rounded-md border font-mono text-[11px] uppercase cursor-pointer whitespace-nowrap"
                        style={{
                          borderColor: active ? "var(--brand-accent)" : "var(--border-subtle)",
                          backgroundColor: active ? "color-mix(in srgb, var(--brand-accent) 13%, transparent)" : "transparent",
                          color: active ? "var(--text-primary)" : "var(--text-secondary)",
                          fontWeight: active ? 700 : 500,
                        }}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>
                <p role="status" aria-live="polite" className="font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
                  {rangeCount.toLocaleString("es-ES")} noticias en {rangeDays.length} {rangeDays.length === 1 ? "día" : "días"} ({range.longLabel})
                  {index.oldestDay && rangeId === "90d" ? ` · desde el ${formatArchiveDay(index.oldestDay)}` : ""}
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  <label className="flex items-center gap-1.5 font-mono text-xs">
                    Ver una sección
                    <select value={rangeSection} onChange={(e) => setRangeSection(e.target.value)} className="px-2 py-2 min-h-[40px] rounded-md border" style={selectStyle}>
                      <option value="ultima-hora">Todas (Última hora)</option>
                      {SECTION_OPTIONS.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
                    </select>
                  </label>
                  <Link
                    to={`/${rangeSection}${rangeId === DEFAULT_RANGE_ID ? "" : `?dias=${rangeToParam(rangeId)}`}`}
                    className="inline-flex items-center px-3 py-2 min-h-[40px] rounded-md border font-mono text-xs font-bold"
                    style={{ borderColor: "var(--brand-accent)" }}
                  >
                    Ver sus noticias de {range.longLabel} ›
                  </Link>
                </div>
                {byMonth.map(([month, list]) => (
                  <section key={month} aria-labelledby={`mes-${month}`}>
                    <h2 id={`mes-${month}`} className="font-display text-xl mb-2 capitalize">{monthLabel(list[0].day)}</h2>
                    <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                      {list.map((d) => (
                        <li key={d.day}>
                          <Link
                            to={`/archivo/${d.day}`}
                            className="block rounded-md border px-3 py-2 min-h-[44px] hover:border-current"
                            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
                          >
                            <span className="block text-sm font-bold">{formatArchiveDay(d.day).replace(/ de \d{4}$/, "")}</span>
                            <span className="block font-mono text-[11px]" style={{ color: "var(--text-secondary)" }}>{d.count} noticias</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </>
        )}

        {day && (
          <>
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
              <div className="flex gap-2">
                {olderDay && (
                  <Link to={`/archivo/${olderDay}`} className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-md border font-mono text-xs" style={{ borderColor: "var(--border-subtle)" }}>
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Día anterior
                  </Link>
                )}
                {newerDay && (
                  <Link to={`/archivo/${newerDay}`} className="inline-flex items-center gap-1 px-3 py-2 min-h-[44px] rounded-md border font-mono text-xs" style={{ borderColor: "var(--border-subtle)" }}>
                    Día siguiente <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
              <div className="flex gap-2 flex-wrap">
                <label className="flex items-center gap-1.5 font-mono text-xs">
                  Sección
                  <select value={section} onChange={(e) => { setSection(e.target.value); setVisibleCount(PAGE_SIZE); }} className="px-2 py-2 min-h-[40px] rounded-md border" style={selectStyle}>
                    <option value="all">Todas</option>
                    {SECTION_OPTIONS.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-1.5 font-mono text-xs">
                  Medio
                  <select value={source} onChange={(e) => { setSource(e.target.value); setVisibleCount(PAGE_SIZE); }} className="px-2 py-2 min-h-[40px] rounded-md border" style={selectStyle}>
                    <option value="all">Todos</option>
                    {sources.map(([src, n]) => <option key={src} value={src}>{src} ({n})</option>)}
                  </select>
                </label>
              </div>
            </div>

            <p role="status" aria-live="polite" className="font-mono text-xs mb-3" style={{ color: "var(--text-secondary)" }}>
              {loadingDay ? "Cargando noticias del día…" : `${filtered.length} noticias${query ? ` para «${query}»` : ""}`}
            </p>

            <h2 className="sr-only">Titulares del {formatArchiveDay(day)}</h2>
            {!loadingDay && filtered.length === 0 ? (
              <p className="text-sm py-10 text-center">No hay noticias de este día con esos filtros.</p>
            ) : (
              <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}>
                {visible.map((item, idx) => (
                  <Fragment key={item.id}>
                    <NewsCard item={item} compact />
                    {idx === 5 && <HilltopSlot name="banner300x100Mobile" />}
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
                  className="px-7 py-3 min-h-[44px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
                >
                  Cargar más ({filtered.length - visibleCount} restantes)
                </button>
              </div>
            )}
          </>
        )}

        <CoffeeDonateInline />
      </main>
      <Footer />
    </div>
  );
}
