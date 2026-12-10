import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ChevronLeft, Calendar, Clock, ExternalLink, Volume2, Pause, Play, Square, Newspaper, CheckCircle2, ArrowRight,
} from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { AdSlot } from "../components/AdSlot.jsx";
import { ACTUALIDAD_ARTICLES, getActualidadBySlug } from "../data/actualidad.js";
import { SITE_CONFIG } from "../config/site.js";
import { applySectionSEO } from "../lib/seo.js";
import { formatDateLong } from "../lib/textUtils.js";
import { createChunkedSpeaker, isTtsSupported } from "../lib/tts.js";

export default function Actualidad() {
  const { slug } = useParams();
  const article = slug ? getActualidadBySlug(slug) : null;
  const [ttsState, setTtsState] = useState("idle");
  const speakerRef = useRef(null);

  useEffect(() => {
    speakerRef.current = createChunkedSpeaker({ onStateChange: ({ state }) => setTtsState(state) });
    return () => speakerRef.current?.stop();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    speakerRef.current?.stop();

    if (article) {
      const url = `${SITE_CONFIG.baseUrl}/actualidad/${article.slug}`;
      applySectionSEO({
        title: `${article.titulo} | NOTICIASE 24 H`,
        description: article.resumen,
        path: `/actualidad/${article.slug}`,
        section: "Redacción Propia",
        ogImage: article.imagen || "/og/discover-16x9.png",
      });
      const ldId = "seo-actualidad-ld";
      let el = document.getElementById(ldId);
      if (!el) {
        el = document.createElement("script");
        el.id = ldId;
        el.type = "application/ld+json";
        document.head.appendChild(el);
      }
      el.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": article.esNoticia === true ? "NewsArticle" : "Article",
        headline: article.titulo,
        description: article.resumen,
        url,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        datePublished: article.fechaPublicacion,
        dateModified: article.fechaActualizacion,
        inLanguage: "es-ES",
        isAccessibleForFree: true,
        image: [`${SITE_CONFIG.baseUrl}${article.imagen}`],
        author: {
          "@type": "Person",
          name: article.autor,
          jobTitle: article.cargoAutor,
          url: `${SITE_CONFIG.baseUrl}/quienes-somos`,
        },
        publisher: {
          "@type": "NewsMediaOrganization",
          name: SITE_CONFIG.name,
          url: SITE_CONFIG.baseUrl,
          logo: { "@type": "ImageObject", url: `${SITE_CONFIG.baseUrl}/icons/logo-rrm-1000.png` },
        },
      });
      return () => {
        const node = document.getElementById(ldId);
        if (node) node.remove();
      };
    }

    applySectionSEO({
      title: "Redacción Propia — Crónicas, Análisis y Guías | NOTICIASE 24 H",
      description: "Artículos originales, guías prácticas y resúmenes verificados elaborados por la redacción de NOTICIASE en España.",
      path: "/actualidad",
      section: "Redacción Propia",
      count: ACTUALIDAD_ARTICLES.length,
    });
  }, [article]);

  function handleSpeak() {
    if (!article || !isTtsSupported()) return;
    if (ttsState === "playing") speakerRef.current?.pause();
    else if (ttsState === "paused") speakerRef.current?.resume();
    else {
      const body = `${article.titulo}. ${article.resumen}. ${article.parrafos.join(" ")}`;
      speakerRef.current?.start(body, { lang: "es" });
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main id="contenido-principal" className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
        {slug && !article ? (
          <div className="text-center py-16 rounded-xl border" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="font-display text-5xl text-brand">404</p>
            <p className="font-mono text-sm mt-2" style={{ color: "var(--text-secondary)" }}>
              No hemos encontrado esa crónica de Redacción Propia.
            </p>
            <Link to="/actualidad" className="inline-block mt-5 px-5 py-2.5 rounded-md bg-brand text-white font-mono text-xs font-bold uppercase">
              Ver todas las crónicas
            </Link>
          </div>
        ) : article ? (
          <article className="space-y-6">
            <nav aria-label="Migas de pan" className="flex items-center gap-2 font-mono text-xs" style={{ color: "var(--text-muted)" }}>
              <Link to="/" className="font-bold text-brand hover:underline whitespace-nowrap">NOTICIASE 24 H</Link>
              <span>/</span>
              <Link to="/actualidad" className="hover:underline text-brand">Redacción Propia</Link>
            </nav>

            <div className="rounded-xl border p-6 sm:p-8 space-y-5" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderTop: "4px solid var(--brand-accent)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="px-2.5 py-0.5 rounded-xs bg-brand text-white font-bold uppercase">
                  {article.etiqueta}
                </span>
                <div className="flex items-center gap-2 flex-wrap" style={{ color: "var(--text-muted)" }}>
                  <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDateLong(article.fechaPublicacion)}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {article.tiempoLectura}</span>
                </div>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl leading-[1.06] tracking-wide">
                {article.titulo}
              </h1>

              <p className="text-base sm:text-lg leading-relaxed font-medium" style={{ color: "var(--text-secondary)" }}>
                {article.resumen}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y font-mono text-xs" style={{ borderColor: "var(--border-subtle)" }}>
                <div>
                  Por <Link to="/quienes-somos" className="font-bold underline text-brand">{article.autor}</Link> ·{" "}
                  <span style={{ color: "var(--text-muted)" }}>{article.cargoAutor}</span>
                </div>
                {isTtsSupported() && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSpeak}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-bold cursor-pointer"
                      style={{ borderColor: ttsState !== "idle" ? "var(--brand-accent)" : "var(--border-subtle)", color: ttsState !== "idle" ? "var(--brand-accent)" : "var(--text-primary)" }}
                    >
                      {ttsState === "playing" ? <Pause className="w-3.5 h-3.5" /> : ttsState === "paused" ? <Play className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      <span>{ttsState === "playing" ? "Pausar" : ttsState === "paused" ? "Reanudar" : "Escuchar crónica"}</span>
                    </button>
                    {ttsState !== "idle" && (
                      <button type="button" onClick={() => speakerRef.current?.stop()} aria-label="Detener" className="p-1.5 rounded-md border cursor-pointer" style={{ borderColor: "var(--border-subtle)" }}>
                        <Square className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-lg border p-4 space-y-2" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-brand">
                  Claves en 30 segundos
                </p>
                <ul className="space-y-1.5 text-sm">
                  {article.claves.map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4 font-serif reader-prose">
                {article.parrafos.map((p, idx) => (
                  <p key={idx} style={{ color: "var(--text-primary)" }}>{p}</p>
                ))}
              </div>

              {article.tabla && (
                <div className="overflow-x-auto rounded-lg border p-3.5" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                  {article.tabla.caption && (
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand mb-2.5">
                      {article.tabla.caption}
                    </p>
                  )}
                  <table className="w-full text-left font-mono text-xs border-collapse">
                    <thead>
                      <tr className="border-b" style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}>
                        {article.tabla.headers.map((h, i) => (
                          <th key={i} className="py-2 px-2.5">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                      {article.tabla.rows.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="py-2 px-2.5">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {article.fuentes?.length > 0 && (
                <div className="pt-4 border-t space-y-2" style={{ borderColor: "var(--border-subtle)" }}>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
                    Fuentes oficiales y documentación consultada
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {article.fuentes.map((f) => (
                      <a
                        key={f.url}
                        href={f.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs hover:underline"
                        style={{ borderColor: "var(--border-subtle)" }}
                      >
                        <span>{f.nombre}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <AdSlot variant="horizontal" placementId={`actualidad-mid-${article.slug}`} />
            <CoffeeDonateInline />

            <Link to="/actualidad" className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-brand hover:underline">
              <ChevronLeft className="w-4 h-4" /> Volver a Redacción Propia
            </Link>
          </article>
        ) : (
          <div className="space-y-6">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-brand flex items-center gap-1.5">
                <Newspaper className="w-4 h-4" /> NOTICIASE 24 H · Capa Editorial Propia
              </p>
              <h1 className="font-display text-4xl sm:text-5xl tracking-wide mt-1">
                REDACCIÓN PROPIA — CRÓNICAS Y GUÍAS
              </h1>
              <p className="text-sm mt-2" style={{ color: "var(--text-secondary)" }}>
                Síntesis documentadas, guías prácticas y análisis originales firmados y verificados con fuentes primarias oficiales.
              </p>
            </div>

            <div className="space-y-4">
              {ACTUALIDAD_ARTICLES.map((art) => (
                <article
                  key={art.slug}
                  className="rounded-xl border p-5 sm:p-6 transition-shadow hover:shadow-md"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderLeft: "4px solid var(--brand-accent)" }}
                >
                  <div className="flex items-center gap-2 flex-wrap font-mono text-[11px] mb-2">
                    <span className="px-2 py-0.5 rounded-xs bg-brand-soft text-brand font-bold uppercase">{art.etiqueta}</span>
                    <span style={{ color: "var(--text-muted)" }}>{art.autor} · {art.tiempoLectura}</span>
                  </div>
                  <Link to={`/actualidad/${art.slug}`}>
                    <h2 className="font-display text-2xl sm:text-3xl leading-tight tracking-wide hover:text-brand transition-colors mb-2">
                      {art.titulo}
                    </h2>
                  </Link>
                  <p className="text-sm leading-relaxed mb-4" style={{ color: "var(--text-secondary)" }}>
                    {art.resumen}
                  </p>
                  <Link
                    to={`/actualidad/${art.slug}`}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-brand hover:underline"
                  >
                    Leer crónica completa <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </article>
              ))}
            </div>

            <CoffeeDonateInline />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
