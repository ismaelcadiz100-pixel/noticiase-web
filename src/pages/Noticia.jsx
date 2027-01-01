import { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { Link, useParams } from "react-router";
import {
  ChevronLeft, ChevronRight, ExternalLink, Calendar, Clock, Copy, Check,
  Share2, Play, Bookmark, Volume2, Pause, Square, VolumeX, Type, Globe, SlidersHorizontal,
} from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import AmazonBlock, { promoSeq, esSensible } from "../components/AmazonBlock.jsx";
import { NewsCard } from "../components/NewsCard.jsx";
import { NewsInsights } from "../components/NewsInsights.jsx";
import { describeTarget } from "../lib/insights.js";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { SECTION_MAP } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchArticleById, fetchMeta } from "../lib/newsApi.js";
import { applyArticleSEO } from "../lib/seo.js";
import { evaluateNewsSnapshotFreshness } from "../lib/newsFreshness.js";
import { createChunkedSpeaker, isTtsSupported } from "../lib/tts.js";
import { VoiceControls } from "../components/VoiceControls.jsx";
import {
  extractHostname,
  extractYouTubeId,
  formatDateLong,
  readingTime,
  safeUrl,
  safeImageUrl,
  readableAccent,
} from "../lib/textUtils.js";

/**
 * Ficha de cada titular de la corredera: qué es, de quién, cuándo, en qué sección, para qué le
 * sirve al lector y dónde leerlo entero. De los medios externos solo se muestran titular, medio,
 * hora y enlace (art. 32.2 LPI); el resto lo deduce NOTICIASE y se marca como orientativo.
 */
function NewsFicha({ article, section, outlets, originalUrl, newTab }) {
  const target = describeTarget(article);
  const fecha = new Date(article.fecha_publicacion);
  const hora = Number.isNaN(fecha.getTime())
    ? ""
    : fecha.toLocaleString("es-ES", { timeZone: "Europe/Madrid", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const row = "grid grid-cols-[7.5rem_1fr] gap-2 py-1.5 border-b last:border-b-0";
  return (
    <section
      className="mb-6 p-4 rounded-lg border text-sm"
      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      aria-label="Ficha de la noticia"
      data-testid="news-ficha"
    >
      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand mb-2">Ficha de la noticia · corredera</p>
      <dl style={{ color: "var(--text-secondary)" }}>
        <div className={row} style={{ borderColor: "var(--border-subtle)" }}>
          <dt className="font-bold" style={{ color: "var(--text-primary)" }}>Qué es</dt>
          <dd>Un titular de <strong>{article.fuente}</strong> que NOTICIASE recoge y enlaza. La noticia completa está en su web.</dd>
        </div>
        {hora && (
          <div className={row} style={{ borderColor: "var(--border-subtle)" }}>
            <dt className="font-bold" style={{ color: "var(--text-primary)" }}>Publicada</dt>
            <dd>{hora} (hora peninsular)</dd>
          </div>
        )}
        <div className={row} style={{ borderColor: "var(--border-subtle)" }}>
          <dt className="font-bold" style={{ color: "var(--text-primary)" }}>Sección</dt>
          <dd>{section ? <Link to={`/${section.slug}`} className="underline">{section.label}</Link> : "Actualidad"}</dd>
        </div>
        <div className={row} style={{ borderColor: "var(--border-subtle)" }}>
          <dt className="font-bold" style={{ color: "var(--text-primary)" }}>Tipo</dt>
          <dd>{target.kind} <span style={{ color: "var(--text-muted)" }}>(orientativo)</span></dd>
        </div>
        <div className={row} style={{ borderColor: "var(--border-subtle)" }}>
          <dt className="font-bold" style={{ color: "var(--text-primary)" }}>Para qué te sirve</dt>
          <dd>{target.purpose}</dd>
        </div>
        <div className={row} style={{ borderColor: "var(--border-subtle)" }}>
          <dt className="font-bold" style={{ color: "var(--text-primary)" }}>La cuentan</dt>
          <dd>{outlets > 1 ? `${outlets} medios (los tienes más abajo para comparar)` : "De momento, solo este medio"}</dd>
        </div>
      </dl>
      <a
        href={originalUrl}
        target={newTab ? "_blank" : "_self"}
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase"
      >
        Leer la noticia completa en {article.fuente} <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
      </a>
    </section>
  );
}

function YouTubeEmbed({ videoId, title }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div
      className="relative w-full aspect-video rounded-lg overflow-hidden mb-6 bg-black border"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="w-full h-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="w-full h-full relative group cursor-pointer"
          aria-label={`Reproducir vídeo: ${title}`}
        >
          <img
            src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
            alt={title}
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-16 h-16 rounded-full bg-brand text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
              <Play className="w-8 h-8 ml-1 fill-white" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

export default function Noticia() {
  const { id } = useParams();
  const { prefs, isBookmarked, toggleBookmark, toggleMuteSource, markRead, setFontSize, setPersonalizeOpen } = useUserPrefs();
  const bookmarksRef = useRef(prefs.bookmarks);
  bookmarksRef.current = prefs.bookmarks;

  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [prevArticle, setPrevArticle] = useState(null);
  const [nextArticle, setNextArticle] = useState(null);
  const [cluster, setCluster] = useState(null);
  const [clusterMembers, setClusterMembers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [snapshotUnavailable, setSnapshotUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const [ttsState, setTtsState] = useState("idle");
  const speakerRef = useRef(null);
  useEffect(() => {
    speakerRef.current = createChunkedSpeaker({ onStateChange: ({ state }) => setTtsState(state) });
    return () => speakerRef.current?.stop();
  }, []);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    setImgBroken(false);
    speakerRef.current?.stop();
    const ctrl = new AbortController();

    async function load() {
      setLoading(true);
      setArticle(null);
      setRelated([]);
      setPrevArticle(null);
      setNextArticle(null);
      setCluster(null);
      setSnapshotUnavailable(false);
      applyArticleSEO(null);
      try {
        const [res, m] = await Promise.all([
          fetchArticleById(id, { signal: ctrl.signal }),
          fetchMeta({ signal: ctrl.signal }),
        ]);
        if (ctrl.signal.aborted) return;

        const freshness = evaluateNewsSnapshotFreshness(m);
        setMeta({ ...m, freshness: { ...(m.freshness || {}), stale: !freshness.fresh } });
        if (!freshness.fresh) {
          setSnapshotUnavailable(true);
          setArticle(null);
          setRelated([]);
          setPrevArticle(null);
          setNextArticle(null);
          setCluster(null);
          applyArticleSEO(null);
          return;
        }

        const resolved = res.article || null;
        setArticle(resolved);
        setRelated(res.related || []);
        setPrevArticle(res.prevArticle || null);
        setNextArticle(res.nextArticle || null);
        setCluster(res.cluster || null);
        setClusterMembers(res.clusterMembers || []);
        applyArticleSEO(resolved);
        if (resolved) markRead(resolved.id, resolved.categoria);
      } catch {
        if (!ctrl.signal.aborted) {
          setSnapshotUnavailable(true);
          setArticle(null);
          setRelated([]);
          setPrevArticle(null);
          setNextArticle(null);
          setCluster(null);
          applyArticleSEO(null);
        }
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => {
      ctrl.abort();
      speakerRef.current?.stop();
    };
  }, [id, markRead]);


  const toggleSpeech = useCallback(() => {
    if (!isTtsSupported() || !article) return;
    if (ttsState === "playing") speakerRef.current?.pause();
    else if (ttsState === "paused") speakerRef.current?.resume();
    else speakerRef.current?.start(`# ${article.titulo}.\n${article.descripcion || ""}`, { lang: article.lang });
  }, [article, ttsState]);

  const cycleFont = useCallback(() => {
    const order = ["sm", "md", "lg", "xl"];
    setFontSize(order[(order.indexOf(prefs.fontSize) + 1) % order.length]);
  }, [prefs.fontSize, setFontSize]);

  const pageUrl = typeof window !== "undefined" ? window.location.href : `https://noticiase.xyz/noticia/${id}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  }

  async function handleNativeShare() {
    if (navigator.share && article) {
      try {
        await navigator.share({ title: article.titulo, url: pageUrl });
      } catch {}
    } else {
      handleCopy();
    }
  }

  const section = article ? SECTION_MAP[article.categoria] : null;
  const accent = section?.accent || "var(--brand-accent)";
  const ytId = article ? extractYouTubeId(article.enlace) || (/^[\w-]{11}$/.test(article.video || "") ? article.video : null) : null;
  const originalUrl = article ? safeUrl(article.enlace) : "#";
  const sourceDomain = extractHostname(originalUrl);
  const saved = article ? isBookmarked(article.id) : false;
  const isMuted = article ? prefs.mutedSources.includes(article.fuente) : false;
  const canSpeak = isTtsSupported();
  // Anuncios adaptados a la sección de la noticia; ninguno en sucesos ni en titulares de tragedias.
  const seccionAnuncio = article?.categoria || "";
  const sensible = !article || esSensible(seccionAnuncio, `${article.titulo || ""} ${article.resumen || ""}`);

  return (
    <div className="min-h-screen flex flex-col">
      <Header meta={meta} />

      <main id="contenido-principal" className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-10">
        {loading ? (
          <div className="min-h-[75vh]" aria-busy="true" aria-label="Cargando noticia">
            <div
              className="h-80 rounded-xl animate-pulse border"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            />
          </div>
        ) : !article ? (
          <div
            className="text-center py-16 px-6 rounded-xl border"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <p className="font-display text-6xl text-brand">404</p>
            <p className="mt-2 font-mono text-sm" style={{ color: "var(--text-secondary)" }}>
              {snapshotUnavailable
                ? "La lectura de noticias agregadas está temporalmente en pausa porque no se ha podido verificar que el conjunto de datos sea reciente. Vuelve a intentarlo más tarde."
                : "Esta noticia ya no se encuentra en el archivo reciente o la dirección es incorrecta."}
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-md bg-brand text-white font-mono text-xs font-bold uppercase"
            >
              <ChevronLeft className="w-4 h-4" /> Volver a NOTICIASE 24 H
            </Link>
          </div>
        ) : (
          <article>
            {/* Migas de pan */}
            <nav aria-label="Migas de pan" className="flex items-center gap-2 font-mono text-xs mb-4 flex-wrap" style={{ color: "var(--text-muted)" }}>
              <Link to="/" className="font-bold text-brand hover:underline whitespace-nowrap">NOTICIASE 24 H</Link>
              <span>/</span>
              {section && (
                <>
                  <Link to={`/${section.slug}`} className="hover:underline" style={{ color: readableAccent(accent) }}>
                    {section.label}
                  </Link>
                  <span>/</span>
                </>
              )}
              <span>{article.fuente}</span>
            </nav>

            <div
              className="rounded-xl border p-5 sm:p-8 mb-6"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                borderLeft: `6px solid ${accent}`,
              }}
            >
              {/* Meta + Herramientas de lectura */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5 flex-wrap font-mono text-xs">
                  <span
                    className="px-2.5 py-0.5 rounded-xs font-bold uppercase"
                    style={{ backgroundColor: `${accent}20`, color: readableAccent(accent) }}
                  >
                    {article.fuente}
                  </span>
                  <span className="inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" /> {formatDateLong(article.fecha_publicacion)}
                  </span>
                  {article.descripcion && (
                    <span className="inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" /> {readingTime(article.descripcion)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {canSpeak && (
                    <>
                      <button
                        type="button"
                        onClick={toggleSpeech}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-[11px] font-bold cursor-pointer"
                        style={{
                          borderColor: ttsState !== "idle" ? "var(--brand-accent)" : "var(--border-subtle)",
                          color: ttsState !== "idle" ? "var(--brand-accent)" : "var(--text-primary)",
                        }}
                      >
                        {ttsState === "playing" ? (
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : ttsState === "paused" ? (
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{ttsState === "playing" ? "Pausar" : ttsState === "paused" ? "Reanudar" : "Escuchar"}</span>
                      </button>
                      {ttsState !== "idle" && <VoiceControls onChange={() => speakerRef.current?.refresh()} />}
                      {ttsState !== "idle" && (
                        <button
                          type="button"
                          onClick={() => speakerRef.current?.stop()}
                          aria-label="Detener locución"
                          className="p-1.5 rounded-md border cursor-pointer"
                          style={{ borderColor: "var(--border-subtle)" }}
                        >
                          <Square className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setPersonalizeOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border font-mono text-[11px] cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                    title="Personalizar tipografía y tema"
                    aria-label="Personalizar tipografía y tema"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={cycleFont}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border font-mono text-[11px] cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                    title="Cambiar tamaño de letra"
                    aria-label="Cambiar tamaño de letra"
                  >
                    <Type className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{prefs.fontSize === "sm" ? "A-" : prefs.fontSize === "lg" ? "A+" : prefs.fontSize === "xl" ? "A++" : "A"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(article)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-[11px] font-bold cursor-pointer"
                    style={{
                      borderColor: saved ? "var(--brand-accent)" : "var(--border-subtle)",
                      color: saved ? "var(--brand-accent)" : "var(--text-primary)",
                    }}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-current" : ""}`} aria-hidden="true" />
                    <span>{saved ? "Guardada" : "Guardar"}</span>
                  </button>
                </div>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl leading-[1.06] tracking-wide mb-5">
                {article.titulo}
              </h1>

              {ytId ? (
                <YouTubeEmbed videoId={ytId} title={article.titulo} />
              ) : prefs.showImages && article.imagen && !imgBroken ? (
                <div className="rounded-lg overflow-hidden mb-6 border" style={{ borderColor: "var(--border-subtle)" }}>
                  <img
                    src={safeImageUrl(article.imagen)}
                    alt={article.titulo}
                    className="w-full max-h-[460px] object-cover"
                    onError={() => setImgBroken(true)}
                  />
                </div>
              ) : null}

              {article.descripcion ? (
                <p className="font-serif reader-prose mb-6" style={{ color: "var(--text-secondary)" }}>{article.descripcion}</p>
              ) : (
                <NewsFicha
                  article={article}
                  section={section}
                  outlets={new Set((clusterMembers.length ? clusterMembers : [article]).map((m) => m.fuente)).size}
                  originalUrl={originalUrl}
                  newTab={prefs.openExternalNewTab}
                />
              )}

              {Array.isArray(article.tags) && article.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-6">
                  {article.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/?q=${encodeURIComponent(tag)}`}
                      className="px-2.5 py-1 rounded-full border font-mono text-[11px] hover:underline"
                      style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}

              {/* Comparativa Multi-Fuente cuando el suceso es cubierto por varios medios */}
              {cluster && cluster.sources?.length >= 2 && (
                <div
                  className="mb-5 p-4 rounded-lg border space-y-2.5"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--brand-accent)" }}
                >
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand">
                    Cobertura contrastada en {cluster.sourceCount} medios independientes:
                  </p>
                  <div className="space-y-2 text-xs">
                    {cluster.sources.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2">
                        <a
                          href={safeUrl(s.enlace)}
                          target={prefs.openExternalNewTab ? "_blank" : "_self"}
                          rel="noopener noreferrer"
                          className="hover:underline truncate"
                        >
                          <strong className="font-mono uppercase mr-1.5">{s.fuente}:</strong>
                          <span>{s.titulo}</span>
                        </a>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" aria-hidden="true" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <NewsInsights article={article} members={clusterMembers} />

              {!sensible && <AmazonBlock promo={promoSeq(1, [], seccionAnuncio)} className="my-0" />}

              {/* CTA principal con dominio verificado */}
              <div
                className="p-4 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <div className="text-xs sm:text-sm space-y-1" style={{ color: "var(--text-secondary)" }}>
                  <p>
                    Titular procedente de <strong style={{ color: "var(--text-primary)" }}>{article.fuente}</strong>. Accede a la fuente original para leer la noticia íntegra.
                  </p>
                  {sourceDomain && (
                    <p className="font-mono text-[11px] inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                      <Globe className="w-3 h-3" aria-hidden="true" /> Dominio de origen: {sourceDomain}
                    </p>
                  )}
                </div>
                <a
                  href={originalUrl}
                  target={prefs.openExternalNewTab ? "_blank" : "_self"}
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90"
                >
                  Leer en {article.fuente} <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>


              {/* Compartir + silenciar medio */}
              <div
                className="mt-5 pt-4 border-t flex flex-wrap items-center justify-between gap-3"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-widest mr-1" style={{ color: "var(--text-muted)" }}>
                    Compartir:
                  </span>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${article.titulo} ${pageUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-md border font-mono text-xs border-[#25D366]/40 hover:bg-[#25D366]/10"
                    style={{ color: readableAccent("#25D366") }}
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.titulo)}&url=${encodeURIComponent(pageUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-md border font-mono text-xs hover:opacity-80"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    X / Twitter
                  </a>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(article.titulo)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-md border font-mono text-xs border-[#229ED9]/40 hover:bg-[#229ED9]/10"
                    style={{ color: readableAccent("#229ED9") }}
                  >
                    Telegram
                  </a>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-green-500" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                    {copied ? "Copiado" : "Copiar"}
                  </button>
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-mono text-xs cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> Más
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleMuteSource(article.fuente)}
                  className="inline-flex items-center gap-1 font-mono text-[11px] hover:underline cursor-pointer"
                  style={{ color: isMuted ? "var(--brand-accent)" : "var(--text-muted)" }}
                >
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  {isMuted ? `Reactivar ${article.fuente}` : `Silenciar ${article.fuente}`}
                </button>
              </div>
            </div>

            {/* Navegación Anterior / Siguiente en la corredera */}
            {(prevArticle || nextArticle) && (
              <nav
                aria-label="Navegación entre noticias"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6"
              >
                {prevArticle ? (
                  <Link
                    to={`/noticia/${prevArticle.id}`}
                    className="p-4 rounded-xl border flex flex-col justify-between hover:opacity-85 transition-colors"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  >
                    <span className="font-mono text-[10px] uppercase tracking-widest inline-flex items-center gap-1 mb-1" style={{ color: "var(--text-muted)" }}>
                      <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" /> Más reciente
                    </span>
                    <span className="font-serif text-sm font-bold line-clamp-2">{prevArticle.titulo}</span>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}
                {nextArticle && (
                  <Link
                    to={`/noticia/${nextArticle.id}`}
                    className="p-4 rounded-xl border flex flex-col justify-between text-left sm:text-right hover:opacity-85 transition-colors"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  >
                    <span className="font-mono text-[10px] uppercase tracking-widest inline-flex items-center sm:justify-end gap-1 mb-1" style={{ color: "var(--text-muted)" }}>
                      Anterior <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span className="font-serif text-sm font-bold line-clamp-2">{nextArticle.titulo}</span>
                  </Link>
                )}
              </nav>
            )}



            {!sensible && <AmazonBlock promo={promoSeq(0, [], seccionAnuncio)} />}

            <CoffeeDonateInline />

            {related.length > 0 && (
              <section className="mt-8" aria-label="Noticias relacionadas">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-1 h-6 bg-brand" aria-hidden="true" />
                  <h2 className="font-display text-2xl tracking-wide">NOTICIAS RELACIONADAS</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {related.map((rel) => (
                    <NewsCard key={rel.id} item={rel} />
                  ))}
                </div>
              </section>
            )}

          </article>
        )}
      {!sensible && <AmazonBlock promo={promoSeq(2, [], seccionAnuncio)} />}
      </main>
      <Footer />
    </div>
  );
}
