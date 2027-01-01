import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ChevronLeft, Calendar, Clock, ExternalLink, Volume2, Pause, Play, Square, Newspaper, CheckCircle2, ArrowRight, Rss, Star, RefreshCw,
} from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import AmazonBlock from "../components/AmazonBlock.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { ACTUALIDAD_ARTICLES, esIndexable, getActualidadBySlug, mergeArticles } from "../data/actualidad.js";
import { useAutomaticIndexState, useAutomaticPiece } from "../lib/automaticPieces.js";
import { loadSwgBasic } from "../lib/swg.js";
import { SITE_CONFIG } from "../config/site.js";
import AmazonLink from "../components/AmazonLink.jsx";
import TradedoublerOfertas from "../components/TradedoublerOfertas.jsx";
import { amazonEnabled, AMAZON_DISCLOSURE, AMAZON_PROMOS } from "../lib/amazon.js";
import { applySectionSEO } from "../lib/seo.js";
import { formatDateLong, safeImageUrl, safeUrl } from "../lib/textUtils.js";
import { createChunkedSpeaker, isTtsSupported } from "../lib/tts.js";
import { VoiceControls } from "../components/VoiceControls.jsx";
import { TextSizeControl } from "../components/TextSizeControl.jsx";
import { ShareBar } from "../components/ShareBar.jsx";
import { SECTIONS } from "../config/sections.js";
import { articleImage, buildArticleJsonLd, getRelatedArticles, wasUpdated } from "../lib/ownArticles.js";
import { isNewSinceLastVisit } from "../lib/visitTracker.js";

// Piezas automáticas que enlazan a la calculadora que usa sus mismos datos oficiales.
const CALCULADORAS_PIEZA = [
  { prefijo: "precio-luz-", to: "/luz-hoy#calculadora-luz", color: "#059669", titulo: "¿Cuándo pongo la lavadora, el horno o el coche?", texto: "Calcula cuánto cuesta cada aparato en la hora más barata y en la más cara de hoy." },
  { prefijo: "euribor-", to: "/euribor-hoy#calculadora-hipoteca", color: "#0284c7", titulo: "Calcula tu cuota de hipoteca", texto: "Con el euríbor oficial: cuota actual, cuánto cambió en un año y qué pasaría si sube o baja." },
];

// Colores de la columna «Nivel» de las tablas de la luz (clases con variante clara/oscura en index.css).
const NIVEL_CLASE = { Barata: "font-bold text-[#059669]", Media: "font-bold text-[#d97706]", Cara: "font-bold text-[#c8102e]" };

export default function Actualidad() {
  const { slug } = useParams();
  const staticArticle = slug ? getActualidadBySlug(slug) : null;
  const { piece: automaticPiece, loading: pieceLoading } = useAutomaticPiece(slug, Boolean(slug && !staticArticle));
  const article = staticArticle || automaticPiece;
  const { list: automaticIndex, loaded: automaticLoaded } = useAutomaticIndexState();
  const allArticles = mergeArticles(automaticIndex);
  const section = article ? SECTIONS.find((s) => s.slug === article.categoria) : null;
  const related = article ? getRelatedArticles(article, allArticles, 3) : [];
  const articleUrl = article ? `${SITE_CONFIG.baseUrl}/actualidad/${article.slug}` : "";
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
      // Pieza diaria automática: hasta conocer el índice se deja el robots del HTML prerenderizado.
      if (article.automatica && !automaticLoaded) return undefined;
      applySectionSEO({
        title: `${article.titulo} | NOTICIASE 24 H`,
        description: article.resumen,
        path: `/actualidad/${article.slug}`,
        section: "Redacción Propia",
        ogImage: articleImage(article),
        noindex: !esIndexable(article, allArticles),
      });
      const ldId = "seo-actualidad-ld";
      let el = document.getElementById(ldId);
      if (!el) {
        el = document.createElement("script");
        el.id = ldId;
        el.type = "application/ld+json";
        document.head.appendChild(el);
      }
      el.textContent = JSON.stringify(buildArticleJsonLd(article, { baseUrl: SITE_CONFIG.baseUrl, sectionLabel: section?.label }));
      loadSwgBasic();
      return () => {
        const node = document.getElementById(ldId);
        if (node) node.remove();
      };
    }

    if (slug && !pieceLoading) {
      applySectionSEO({
        title: "Crónica no encontrada (404) | NOTICIASE 24 H",
        description: "Esa crónica de Redacción Propia no existe o ya no está disponible. Consulta todas las crónicas, guías y análisis de NOTICIASE.",
        path: "/actualidad",
        section: "Redacción Propia",
        noindex: true,
      });
      return undefined;
    }

    applySectionSEO({
      title: "Redacción Propia — Crónicas, Análisis y Guías | NOTICIASE 24 H",
      description: "Artículos originales, guías prácticas y resúmenes verificados elaborados por la redacción de NOTICIASE en España.",
      path: "/actualidad",
      section: "Redacción Propia",
      count: ACTUALIDAD_ARTICLES.length,
    });
  }, [article, slug, pieceLoading, automaticLoaded]);

  function handleSpeak() {
    if (!article || !isTtsSupported()) return;
    if (ttsState === "playing") speakerRef.current?.pause();
    else if (ttsState === "paused") speakerRef.current?.resume();
    else {
      const body = `# ${article.titulo}.\n${article.resumen}.\n${article.parrafos.join("\n")}`;
      speakerRef.current?.start(body, { lang: "es" });
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main id="contenido-principal" className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
        {slug && !article && pieceLoading ? (
          <p className="text-center py-16 font-mono text-sm" role="status" style={{ color: "var(--text-muted)" }}>
            Cargando…
          </p>
        ) : slug && !article ? (
          <div className="text-center py-16 rounded-xl border" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <p className="font-display text-5xl text-brand" aria-hidden="true">404</p>
            <h1 className="font-mono text-sm mt-2 font-normal" style={{ color: "var(--text-secondary)" }}>
              No hemos encontrado esa crónica de Redacción Propia.
            </h1>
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
                {section ? (
                  <Link to={`/${section.slug}`} className="px-2.5 py-0.5 rounded-xs bg-brand text-white font-bold uppercase hover:opacity-90">
                    {article.etiqueta}
                  </Link>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-xs bg-brand text-white font-bold uppercase">
                    {article.etiqueta}
                  </span>
                )}
                <div className="flex items-center gap-2 flex-wrap" style={{ color: "var(--text-muted)" }}>
                  <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" aria-hidden="true" /> <time dateTime={article.fechaPublicacion}>{formatDateLong(article.fechaPublicacion)}</time></span>
                  {wasUpdated(article) && (
                    <span className="inline-flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Actualizada <time dateTime={article.fechaActualizacion}>{formatDateLong(article.fechaActualizacion)}</time></span>
                  )}
                  {article.fechaRevision && (
                    <span className="inline-flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Fuentes comprobadas <time dateTime={article.fechaRevision}>{formatDateLong(article.fechaRevision)}</time></span>
                  )}
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {article.tiempoLectura}</span>
                </div>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl leading-[1.06] tracking-wide">
                {article.titulo}
              </h1>

              <p className="text-base sm:text-lg leading-relaxed font-medium" style={{ color: "var(--text-secondary)" }}>
                {article.resumen}
              </p>

              {article.foto?.url && (
                <figure className="space-y-1.5">
                  <img
                    src={safeImageUrl(article.foto.url)}
                    alt={article.foto.pie || article.titulo}
                    width="1200"
                    height="675"
                    fetchPriority="high"
                    decoding="async"
                    className="w-full h-auto rounded-lg border object-cover"
                    style={{ borderColor: "var(--border-subtle)", aspectRatio: "16 / 9" }}
                  />
                  {article.foto.pie && (
                    <figcaption className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>{article.foto.pie}</figcaption>
                  )}
                  {article.foto.licencia && (
                    <p className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                      Licencia: {article.foto.licencia}
                      {article.foto.origen && (<> · <a href={article.foto.origen} target="_blank" rel="noopener noreferrer" className="underline">Origen de la foto</a></>)}
                    </p>
                  )}
                </figure>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y font-mono text-xs" style={{ borderColor: "var(--border-subtle)" }}>
                <div>
                  {(article.automatica || article.sinPersona) ? (
                    <>
                      <span className="px-1.5 py-0.5 rounded-xs bg-brand-soft text-brand font-bold uppercase">{article.automatica ? "Automática" : "Con afiliado"}</span>{" "}
                      <Link to="/politica-editorial#piezas-automaticas" className="font-bold underline text-brand">{article.cargoAutor}</Link>
                    </>
                  ) : (
                    <>
                      Por <Link to="/quienes-somos#autor" className="font-bold underline text-brand">{article.autor}</Link> ·{" "}
                      <span style={{ color: "var(--text-muted)" }}>{article.cargoAutor}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                <TextSizeControl />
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
                    {ttsState !== "idle" && <VoiceControls onChange={() => speakerRef.current?.refresh()} />}
                    {ttsState !== "idle" && (
                      <button type="button" onClick={() => speakerRef.current?.stop()} aria-label="Detener" className="p-1.5 rounded-md border cursor-pointer" style={{ borderColor: "var(--border-subtle)" }}>
                        <Square className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
                </div>
              </div>

              {article.claves?.length > 0 && (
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
              )}

              {(article.afiliado || article.promos) && amazonEnabled() && (
                <div className="rounded-lg border-l-4 border p-4 space-y-1.5 text-sm" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", borderLeftColor: "var(--brand-accent)" }}>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-brand">Enlace de afiliado y cómo se hizo esta guía</p>
                  <p>
                    {article.afiliado && <>Ver en Amazon.es: <AmazonLink asin={article.afiliado.asin}>{article.afiliado.nombre}</AmazonLink>. </>}
                    {article.promos && (
                      <>
                        Enlaces a Amazon:{" "}
                        {article.promos.map((k, i) => (
                          <Fragment key={k}>{i > 0 && " · "}<AmazonLink promo={k}>{AMAZON_PROMOS[k]?.nombre}</AmazonLink></Fragment>
                        ))}
                        .{" "}
                      </>
                    )}
                    {AMAZON_DISCLOSURE}{" "}
                    {article.afiliado ? "No hemos probado este producto ni recibimos nada del fabricante." : "No hemos probado estos servicios ni recibimos nada de ellos más allá de la comisión de afiliado."} La guía la ha redactado la redacción de NOTICIASE con ayuda de IA a partir de la ficha pública del producto; el enlace no condiciona su contenido.
                    Precio y disponibilidad: consúltalos en Amazon.{" "}
                    <Link to="/politica-editorial#piezas-automaticas" className="underline font-bold text-brand">Más sobre el método</Link>
                    {" · "}
                    <Link to="/contacto" className="underline font-bold text-brand">Avisar de un error</Link>.
                  </p>
                </div>
              )}

              {article.automatica && (
                <div className="rounded-lg border-l-4 border p-4 space-y-1.5 text-sm" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", borderLeftColor: "var(--brand-accent)" }}>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-brand">Cómo se hizo esta pieza</p>
                  <p>
                    Esta pieza se genera de forma automática a partir de datos publicados por organismos oficiales
                    {article.fuentes?.length > 0 ? " (enlazados al final de la pieza)" : ""}.
                    Los datos y las cifras se leen tal como se publican; los textos explicativos son plantillas redactadas por la redacción de NOTICIASE.
                    No es una noticia firmada por una persona.{" "}
                    <Link to="/politica-editorial#piezas-automaticas" className="underline font-bold text-brand">Más sobre el método</Link>
                    {" · "}
                    <Link to="/contacto" className="underline font-bold text-brand">Avisar de un error</Link>.
                  </p>
                </div>
              )}

              {article.slug === "guia-ciberseguridad-espana-2026" && <TradedoublerOfertas tema="ciberseguridad" />}

              {CALCULADORAS_PIEZA.filter((c) => article.automatica && article.slug.startsWith(c.prefijo)).map((c) => (
                <Link key={c.to} to={c.to} className="flex items-center justify-between gap-3 rounded-lg border p-3 font-mono text-xs hover:opacity-90" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", borderLeft: `4px solid ${c.color}` }}>
                  <span><strong className="block text-sm">{c.titulo}</strong>{c.texto}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              ))}

              <div className="space-y-4 font-serif reader-prose">
                {article.parrafos.map((p, idx) => (
                  <Fragment key={idx}>
                    <p style={{ color: "var(--text-primary)" }}>{p}</p>
                    {article.parrafos.length >= 6 && idx === Math.floor(article.parrafos.length / 2) - 1 && <AmazonBlock promo="kindle" className="not-prose" />}
                  </Fragment>
                ))}
              </div>


              {article.tabla && (
                <div className="overflow-x-auto rounded-lg border p-3.5" tabIndex={0} role="region" aria-label="Tabla desplazable" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                  {article.tabla.caption && (
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand mb-2.5">
                      {article.tabla.caption}
                    </p>
                  )}
                  <table className="tabla-pieza w-full text-left font-mono text-xs border-collapse">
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
                            <td key={cIdx} className={`py-2 px-2.5 ${NIVEL_CLASE[String(cell).trim()] || ""}`}>{cell}</td>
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
                        href={safeUrl(f.url)}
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

              {article.correccion && (
                <div className="rounded-lg border p-4 text-sm" role="note" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--brand-accent)" }}>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-brand mb-1">
                    Corregido{wasUpdated(article) ? <> el <time dateTime={article.fechaActualizacion}>{formatDateLong(article.fechaActualizacion)}</time></> : null}
                  </p>
                  <p>{article.correccion}</p>
                </div>
              )}

              <p className="pt-3 border-t font-mono text-xs" style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}>
                ¿Has visto un error o te afecta esta información?{" "}
                <a
                  href={`mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent(`Rectificación: ${article.titulo}`)}&body=${encodeURIComponent(`Noticia: ${articleUrl}\n\nQué es incorrecto y cuál es el dato correcto:\n`)}`}
                  className="font-bold underline text-brand"
                >
                  Solicitar rectificación
                </a>
                {" "}· Se revisa en 48 horas hábiles según la <Link to="/politica-editorial" className="underline">política de correcciones</Link>.
              </p>
            </div>

            <ShareBar url={articleUrl} title={article.titulo} />

            {SITE_CONFIG.swgProductId && SITE_CONFIG.swgNewsletterCtaId && (
              <div key={`rrm-${article.slug}`} rrm-inline-cta={SITE_CONFIG.swgNewsletterCtaId} />
            )}

            {related.length > 0 && (
              <section aria-label="Sigue leyendo" className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-1 h-5 bg-brand" aria-hidden="true" />
                  <h2 className="font-display text-2xl tracking-wide">Sigue leyendo</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {related.map((r) => (
                    <Link
                      key={r.slug}
                      to={`/actualidad/${r.slug}`}
                      className="rounded-xl border p-4 flex flex-col gap-2 group hover:shadow-md transition-shadow"
                      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderTop: "3px solid var(--brand-accent)" }}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase text-brand">{r.etiqueta}{(r.afiliado || r.promos) ? " · Con enlace de afiliado" : ""}</span>
                      <span className="font-bold leading-snug group-hover-text-brand transition-colors">{r.titulo}</span>
                      <span className="font-mono text-[10px] mt-auto" style={{ color: "var(--text-muted)" }}>
                        <time dateTime={r.fechaPublicacion}>{formatDateLong(r.fechaPublicacion)}</time> · {r.tiempoLectura}
                      </span>
                    </Link>
                  ))}
                </div>
                {section && (
                  <Link to={`/${section.slug}`} className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-brand hover:underline">
                    Más actualidad de {section.label} <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </section>
            )}

            <FollowOwnNews />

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

            {!automaticLoaded && <div aria-hidden="true" className="mb-4" style={{ minHeight: 620 }} />}
            {automaticIndex.length > 0 && (
              <section className="rounded-xl border p-5 sm:p-6 mb-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }} aria-labelledby="datos-del-dia">
                <h2 id="datos-del-dia" className="font-mono text-xs font-bold uppercase tracking-widest text-brand mb-1">Datos del día · piezas automáticas</h2>
                <p className="font-mono text-[11px] mb-3" style={{ color: "var(--text-muted)" }}>
                  Precio y generación de la luz (Red Eléctrica), euríbor (Banco Central Europeo) y BOE por secciones, generados solos con datos oficiales.{" "}
                  <Link to="/politica-editorial#piezas-automaticas" className="underline">Cómo se hacen</Link>
                </p>
                <ul>
                  {automaticIndex.slice(0, 12).map((art) => (
                    <li key={art.slug} className="py-2.5 border-b last:border-b-0" style={{ borderColor: "var(--border-subtle)" }}>
                      <Link to={`/actualidad/${art.slug}`} className="font-bold leading-snug hover:underline">{art.titulo}</Link>
                      <div className="font-mono text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {art.etiqueta} · <time dateTime={art.fechaPublicacion}>{formatDateLong(art.fechaPublicacion)}</time>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="space-y-4">
              {ACTUALIDAD_ARTICLES.map((art) => (
                <article
                  key={art.slug}
                  className="rounded-xl border p-5 sm:p-6 transition-shadow hover:shadow-md"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderLeft: "4px solid var(--brand-accent)" }}
                >
                  <div className="flex items-center gap-2 flex-wrap font-mono text-[11px] mb-2">
                    <span className="px-2 py-0.5 rounded-xs bg-brand-soft text-brand font-bold uppercase">{art.etiqueta}</span>
                    {isNewSinceLastVisit(art.fechaPublicacion) && (
                      <span className="px-2 py-0.5 rounded-xs bg-brand text-white font-bold uppercase">Nuevo</span>
                    )}
                    <span style={{ color: "var(--text-muted)" }}>
                      {art.autor} · <time dateTime={art.fechaPublicacion}>{formatDateLong(art.fechaPublicacion)}</time>
                      {art.fechaRevision && <> · Fuentes comprobadas <time dateTime={art.fechaRevision}>{formatDateLong(art.fechaRevision)}</time></>} · {art.tiempoLectura}
                    </span>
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

            <FollowOwnNews />
            <CoffeeDonateInline />
          </div>
        )}
      <AmazonBlock promo="estudiantes" />
      </main>

      <Footer />
    </div>
  );
}

// Formas de enterarse de cada crónica nueva sin depender de volver por casualidad.
function FollowOwnNews() {
  const link = "inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-xs font-bold hover:opacity-85 transition-opacity";
  return (
    <section
      aria-label="Recibe las nuevas crónicas"
      className="rounded-xl border p-4 sm:p-5 space-y-2.5"
      style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
    >
      <p className="font-display text-xl tracking-wide">No te pierdas la próxima crónica</p>
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
        Añade NOTICIASE a tus favoritos en Google para ver antes sus crónicas en «Noticias principales» y en el Modo IA, o suscríbete al RSS de Redacción Propia.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={SITE_CONFIG.googleFavoritesUrl} target="_blank" rel="noopener noreferrer" className={link} style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)" }}>
          <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" /> Añadir a favoritos en Google
        </a>
        <a href="/feed-redaccion.xml" target="_blank" rel="noopener noreferrer" className={link} style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}>
          <Rss className="w-3.5 h-3.5 text-[#f97316]" aria-hidden="true" /> RSS de Redacción Propia
        </a>
      </div>
    </section>
  );
}
