import { useEffect, useState, useMemo } from "react";
import AmazonBlock from "../components/AmazonBlock.jsx";
import { Link } from "react-router";
import { CheckCircle2, XCircle, TrendingUp, ExternalLink, Search } from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { SECTIONS } from "../config/sections.js";
import { fetchMeta } from "../lib/newsApi.js";
import { getLiveVitals } from "../lib/rum.js";
import { applySectionSEO } from "../lib/seo.js";
import { useConsent } from "../context/ConsentContext.jsx";
import { foldAccents, formatDateLong, includesNormalized } from "../lib/textUtils.js";

export default function Estadisticas() {
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [healthFilter, setHealthFilter] = useState("all"); // "all" | "ok" | "err"
  const [feedQuery, setFeedQuery] = useState("");
  const [feedLimit, setFeedLimit] = useState(120); // con ~2.000 fuentes, pintarlas todas a la vez pesa en el móvil
  const [vitals, setVitals] = useState(() => getLiveVitals());
  const { consent, openPreferences } = useConsent();
  const rumAllowed = consent?.analytics === true;

  useEffect(() => {
    const sync = () => setVitals(getLiveVitals());
    window.addEventListener("noticiase-vitals-updated", sync);
    const iv = setInterval(sync, 1500);
    return () => {
      window.removeEventListener("noticiase-vitals-updated", sync);
      clearInterval(iv);
    };
  }, []);

  useEffect(() => {
    applySectionSEO({
      title: "Estadísticas y Salud del Motor Autónomo | NOTICIASE 24 H",
      description: "Transparencia editorial, estado registrado de fuentes RSS y métricas de rendimiento disponibles.",
      path: "/estadisticas",
      section: "Estadísticas",
    });
    const ctrl = new AbortController();
    fetchMeta({ signal: ctrl.signal })
      .then((m) => setMeta(m))
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, []);

  const maxSource = meta?.topSources?.[0]?.count || 1;
  const healthPct =
    meta?.feedsTotal > 0 && meta?.feedsOk > 0
      ? Math.round((meta.feedsOk / meta.feedsTotal) * 100)
      : null;

  const filteredFeeds = useMemo(() => {
    const list = meta?.feedHealth || [];
    const fq = foldAccents(feedQuery.trim());
    return list.filter((f) => {
      if (healthFilter === "ok" && !f.ok) return false;
      if (healthFilter === "err" && f.ok) return false;
      if (fq && !includesNormalized(f.fuente, fq) && !includesNormalized(f.categoria, fq)) return false;
      return true;
    });
  }, [meta, healthFilter, feedQuery]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header meta={meta} />

      <main id="contenido-principal" className="flex-1 layout-shell py-8">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand mb-1 whitespace-nowrap">
          NOTICIASE 24 H · ESTADO DEL SISTEMA
        </p>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide mb-2">
          PANEL DE TRANSPARENCIA Y SALUD AUTÓNOMA
        </h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-secondary)" }}>
          Métricas reales generadas de forma autónoma por el motor de NOTICIASE 24 H en cada ciclo de actualización.
        </p>

        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 mb-6">
          {[
            ["Artículos activos", loading ? "…" : (meta?.totalArticles ?? 0).toLocaleString("es-ES")],
            ["Secciones", String(SECTIONS.length)],
            [
              "Fuentes operativas",
              loading
                ? "…"
                : `${meta?.feedsOk ?? 0} / ${meta?.feedsTotal ?? 0}${healthPct !== null ? ` (${healthPct}%)` : ""}`,
            ],
            ["Última actualización", loading ? "…" : formatDateLong(meta?.updatedAt) || "Pendiente"],
          ].map(([label, val]) => (
            <div
              key={label}
              className="rounded-xl border p-5"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <p className="font-mono text-[10px] uppercase tracking-widest mb-1" style={{ color: "var(--text-muted)" }}>
                {label}
              </p>
              <p className="font-mono text-sm sm:text-base font-bold break-words">{val}</p>
            </div>
          ))}
        </div>

        {/* Medición RUM opcional: solo se inicia tras aceptar analítica. */}
        <div
          className="rounded-xl border p-5 mb-6"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
            <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
              Rendimiento de este dispositivo (RUM opcional)
            </h2>
            <span className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>
              {rumAllowed ? "Muestreo RUM del 20 %; envío solo mientras aceptas analítica." : "Medición desactivada hasta aceptar analítica."}
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
            {[
              ["LCP (Pintado Mayor)", rumAllowed ? (vitals.LCP ? `${vitals.LCP.value} ms` : "Midiendo…") : "Desactivado", vitals.LCP?.rating],
              ["INP (Interacción)", rumAllowed ? (vitals.INP ? `${vitals.INP.value} ms` : "Interactúa…") : "Desactivado", vitals.INP?.rating],
              ["CLS (Estabilidad)", rumAllowed ? (vitals.CLS && typeof vitals.CLS === "object" ? String(vitals.CLS.value) : "0.0000") : "Desactivado", rumAllowed ? (vitals.CLS?.rating || "good") : undefined],
              ["TTFB (Respuesta Edge)", rumAllowed ? (vitals.TTFB ? `${vitals.TTFB.value} ms` : "Midiendo…") : "Desactivado", vitals.TTFB?.rating],
            ].map(([lbl, val, rating]) => (
              <div key={lbl} className="p-3 rounded-lg border" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>{lbl}</span>
                <strong
                  className={`text-base ${!rumAllowed ? "" : rating === "poor" ? "text-[#c8102e]" : rating === "needs-improvement" ? "text-[#d97706]" : "text-[#059669]"}`}
                  style={!rumAllowed ? { color: "var(--text-muted)" } : undefined}
                >
                  {val}
                </strong>
              </div>
            ))}
          </div>
          {!rumAllowed && (
            <button
              type="button"
              onClick={openPreferences}
              className="mt-3 text-xs underline font-mono"
              style={{ color: "var(--text-secondary)" }}
            >
              Revisar preferencias de analítica
            </button>
          )}
        </div>

        {/* Enlaces directos de verificación técnica SEO y Sindicación */}
        <div
          className="rounded-xl border p-5 mb-8 flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <span className="font-mono text-xs font-bold uppercase tracking-wider">
            Archivos técnicos para buscadores:
          </span>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {[
              ["Sitemap Índice Principal", "/sitemap-index.xml"],
              ["Google News Sitemap", "/news-sitemap.xml"],
              ["Sitemap Artículos", "/sitemap-articles.xml"],
              ["Sitemap Secciones", "/sitemap-pages.xml"],
              ["Feed RSS 2.0", "/feed.xml"],
              ["RSS Boletín Exprés", "/feed-express.xml"],
              ["GEO llms.txt", "/llms.txt"],
              ["Robots.txt", "/robots.txt"],
            ].map(([label, href]) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border hover:opacity-85"
                style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
              >
                <span>{label}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* Tendencias detectadas */}
        {meta?.trendingTopics?.length > 0 && (
          <div
            className="rounded-xl border p-6 mb-8"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand mb-4 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4" aria-hidden="true" /> Tendencias detectadas automáticamente (24 h)
            </h2>
            <div className="flex flex-wrap gap-2">
              {meta.trendingTopics.map((t) => (
                <Link
                  key={t.query}
                  to={`/?q=${encodeURIComponent(t.term)}`}
                  className="px-3 py-1.5 rounded-full border font-mono text-xs hover:opacity-85"
                  style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-elevated)" }}
                >
                  #{t.term} <span style={{ color: "var(--text-muted)" }}>({t.count})</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Fuentes principales */}
        <div
          className="rounded-xl border p-6 mb-8"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand mb-4">
            Principales medios indexados
          </h2>
          {loading ? (
            <p className="font-mono text-xs">Cargando…</p>
          ) : !meta?.topSources?.length ? (
            <p className="font-mono text-xs">Aún no se ha ejecutado el primer ciclo automático.</p>
          ) : (
            <div className="space-y-2.5">
              {meta.topSources.map((s) => (
                <div key={s.fuente} className="flex items-center gap-3 font-mono text-xs">
                  <span className="w-28 sm:w-44 shrink-0 truncate">{s.fuente}</span>
                  <div className="flex-1 h-4 rounded-xs overflow-hidden" style={{ backgroundColor: "var(--bg-elevated)" }}>
                    <div
                      className="h-full bg-brand"
                      style={{ width: `${Math.max(4, Math.round((s.count / maxSource) * 100))}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-bold">{s.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Artículos por sección */}
        <div
          className="rounded-xl border p-6 mb-8"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand mb-4">
            Distribución por sección
          </h2>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {SECTIONS.map((sec) => (
              <Link
                key={sec.slug}
                to={`/${sec.slug}`}
                className="flex items-center justify-between px-3 py-2.5 rounded-md border font-mono text-xs hover:opacity-85"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border-subtle)",
                  borderLeft: `3px solid ${sec.accent}`,
                }}
              >
                <span className="truncate">{sec.label}</span>
                <span className="font-bold" style={{ color: "var(--text-primary)", borderBottom: `2px solid ${sec.accent}` }}>
                  {meta?.categoryCounts?.[sec.slug] ?? "—"}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Salud de feeds RSS filtrable */}
        {meta?.feedHealth?.length > 0 && (
          <div
            className="rounded-xl border p-6"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
                Monitorización de fuentes RSS/Atom ({filteredFeeds.length} / {meta.feedHealth.length})
              </h2>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
                  <input
                    type="search"
                    value={feedQuery}
                    onChange={(e) => setFeedQuery(e.target.value)}
                    placeholder="Filtrar fuente…"
                    aria-label="Filtrar fuentes RSS"
                    className="pl-8 pr-3 py-1.5 rounded-md border font-mono text-xs outline-hidden"
                    style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                  />
                </div>
                {[
                  ["all", "Todas"],
                  ["ok", "OK"],
                  ["err", "Con aviso"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setHealthFilter(id)}
                    className="px-2.5 py-1.5 rounded-md border font-mono text-[11px] cursor-pointer"
                    style={{
                      borderColor: healthFilter === id ? "var(--brand-accent)" : "var(--border-subtle)",
                      color: healthFilter === id ? "var(--brand-accent)" : "var(--text-secondary)",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-96 overflow-y-auto pr-1" tabIndex={0} role="region" aria-label="Estado de cada fuente RSS">
              {filteredFeeds.slice(0, feedLimit).map((f, i) => (
                <div
                  key={`${f.fuente}-${i}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border font-mono text-[11px]"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    {f.ok ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{f.fuente}</span>
                  </span>
                  <span className="shrink-0" style={{ color: "var(--text-muted)" }}>
                    {f.ok ? `${f.items} art · ${f.latencyMs}ms` : f.error || "Error"}
                  </span>
                </div>
              ))}
            </div>
            {filteredFeeds.length > feedLimit && (
              <button
                type="button"
                onClick={() => setFeedLimit((n) => n + 240)}
                className="mt-3 px-3 py-2 rounded-md border font-mono text-[11px] cursor-pointer"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
              >
                Mostrar más fuentes ({filteredFeeds.length - feedLimit} restantes)
              </button>
            )}
          </div>
        )}
        <CoffeeDonateInline />
        <AmazonBlock promo="video" />
      </main>

      <Footer />
    </div>
  );
}
