import { useEffect, useState, useRef } from "react";
import { Link } from "react-router";
import {
  X, Clock, Bookmark, Copy, Check, Share2, ArrowRight, ExternalLink,
  Volume2, VolumeX, Pause, Play, Square,
} from "lucide-react";
import { SECTION_MAP } from "../config/sections.js";
import { SITE_CONFIG } from "../config/site.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { extractYouTubeId, readableAccent, readingTime, safeImageUrl, safeUrl, timeAgo, badgeBg } from "../lib/textUtils.js";
import { createChunkedSpeaker, isTtsSupported } from "../lib/tts.js";
import { VoiceControls } from "./VoiceControls.jsx";

export function QuickViewModal() {
  const {
    prefs,
    quickViewArticle,
    setQuickViewArticle,
    isBookmarked,
    toggleBookmark,
    toggleMuteSource,
    markRead,
    notify,
  } = useUserPrefs();
  const [copied, setCopied] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const [ttsState, setTtsState] = useState("idle");
  const speakerRef = useRef(null);

  useEffect(() => {
    speakerRef.current = createChunkedSpeaker({
      onStateChange: ({ state }) => setTtsState(state),
    });
    return () => speakerRef.current?.stop();
  }, []);

  useEffect(() => {
    setCopied(false);
    setImgBroken(false);
    speakerRef.current?.stop();
    if (!quickViewArticle) return;
    markRead(quickViewArticle.id);
    const onKey = (e) => {
      if (e.key === "Escape") setQuickViewArticle(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      speakerRef.current?.stop();
    };
  }, [quickViewArticle, markRead, setQuickViewArticle]);

  if (!quickViewArticle) return null;

  const item = quickViewArticle;
  const sec = SECTION_MAP[item.categoria];
  const accent = sec?.accent || "var(--brand-accent)";
  const ytId = extractYouTubeId(item.enlace) || (/^[\w-]{11}$/.test(item.video || "") ? item.video : null);
  const thumb = safeImageUrl(item.imagen) || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : "");
  const showVisual = Boolean(prefs.showImages && thumb && !imgBroken);
  const saved = isBookmarked(item.id);
  const isMuted = prefs.mutedSources.includes(item.fuente);
  const articleUrl = `${SITE_CONFIG.baseUrl}/noticia/${item.id}`;
  const extTarget = prefs.openExternalNewTab ? "_blank" : "_self";

  function handleSpeakToggle() {
    if (!isTtsSupported()) return;
    if (ttsState === "playing") speakerRef.current?.pause();
    else if (ttsState === "paused") speakerRef.current?.resume();
    else speakerRef.current?.start(`# ${item.titulo}.\n${item.descripcion || ""}`, { lang: item.lang });
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(articleUrl);
      setCopied(true);
      notify("Enlace copiado al portapapeles", "ok");
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  async function handleShare() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: item.titulo,
          text: item.descripcion || item.titulo,
          url: articleUrl,
        });
        return;
      }
      await handleCopy();
    } catch {}
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vista rápida de noticia"
      className="fixed inset-0 z-[82] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => setQuickViewArticle(null)}
    >
      <article
        className="w-full sm:max-w-2xl max-h-[90dvh] flex flex-col rounded-t-2xl sm:rounded-xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-primary)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-1 overflow-y-auto">
          {showVisual && (
            <div className="relative aspect-video w-full overflow-hidden bg-black">
              <img
                src={thumb}
                alt={item.titulo}
                className="w-full h-full object-cover"
                onError={() => setImgBroken(true)}
              />
              <button
                type="button"
                onClick={() => setQuickViewArticle(null)}
                aria-label="Cerrar vista rápida"
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap font-mono text-[11px]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-xs bg-brand text-white font-bold uppercase whitespace-nowrap">
                  NOTICIASE 24 H
                </span>
                {sec && (
                  <Link
                    to={`/${sec.slug}`}
                    onClick={() => setQuickViewArticle(null)}
                    className="px-2 py-0.5 rounded-xs font-bold uppercase"
                    style={{ backgroundColor: badgeBg(accent), color: "#ffffff" }}
                  >
                    {sec.label}
                  </Link>
                )}
                <span
                  className="px-2 py-0.5 rounded-xs font-bold uppercase"
                  style={{ backgroundColor: "color-mix(in srgb, currentColor 14%, transparent)", color: readableAccent(accent) }}
                >
                  {item.fuente}
                </span>
                {item.lang === "en" && (
                  <span className="px-1.5 py-0.5 rounded-xs border text-[9px] uppercase" style={{ borderColor: "var(--border-subtle)" }}>
                    EN
                  </span>
                )}
                <span className="inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                  <Clock className="w-3 h-3" aria-hidden="true" /> {timeAgo(item.fecha_publicacion)} · {readingTime(item.descripcion)}
                </span>
              </div>

              {!showVisual && (
                <button
                  type="button"
                  onClick={() => setQuickViewArticle(null)}
                  aria-label="Cerrar vista rápida"
                  className="p-2 rounded-md border cursor-pointer"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <h2 className="font-display text-2xl sm:text-4xl leading-[1.08] tracking-wide">
              {item.titulo}
            </h2>

            {item.descripcion && (
              <p className="reader-prose leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {item.descripcion}
              </p>
            )}
          </div>
        </div>

        <div
          className="px-4 sm:px-6 py-3 border-t flex flex-wrap items-center justify-between gap-2 shrink-0 pb-safe"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {isTtsSupported() && (
              <>
                <button
                  type="button"
                  onClick={handleSpeakToggle}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border font-mono text-xs font-bold cursor-pointer"
                  style={{
                    borderColor: ttsState !== "idle" ? "var(--brand-accent)" : "var(--border-subtle)",
                    color: ttsState !== "idle" ? "var(--brand-accent)" : "var(--text-primary)",
                  }}
                >
                  {ttsState === "playing" ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : ttsState === "paused" ? (
                    <Play className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{ttsState === "playing" ? "Pausar" : ttsState === "paused" ? "Reanudar" : "Escuchar"}</span>
                </button>
                {ttsState !== "idle" && <VoiceControls onChange={() => speakerRef.current?.refresh()} />}
                {ttsState !== "idle" && (
                  <button
                    type="button"
                    onClick={() => speakerRef.current?.stop()}
                    aria-label="Detener voz"
                    className="p-2 rounded-md border cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => toggleBookmark(item)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md border font-mono text-xs font-bold cursor-pointer"
              style={{
                borderColor: saved ? "var(--brand-accent)" : "var(--border-subtle)",
                color: saved ? "var(--brand-accent)" : "var(--text-primary)",
              }}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-current" : ""}`} />
              <span>{saved ? "Guardada" : "Guardar"}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="p-2 rounded-md border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
              aria-label="Copiar enlace"
              title="Copiar enlace"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="p-2 rounded-md border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
              aria-label="Compartir noticia"
              title="Compartir noticia"
            >
              <Share2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => toggleMuteSource(item.fuente)}
              className="p-2 rounded-md border cursor-pointer"
              style={{
                borderColor: isMuted ? "var(--brand-accent)" : "var(--border-subtle)",
                color: isMuted ? "var(--brand-accent)" : "var(--text-muted)",
              }}
              aria-label={isMuted ? `Reactivar ${item.fuente}` : `Silenciar ${item.fuente}`}
              title={isMuted ? `Reactivar ${item.fuente}` : `Silenciar ${item.fuente}`}
            >
              <VolumeX className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/noticia/${item.id}`}
              onClick={() => setQuickViewArticle(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase tracking-wider hover:opacity-90"
            >
              <span>Abrir ficha</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <a
              href={safeUrl(item.enlace)}
              target={extTarget}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-md border font-mono text-xs font-bold hover:opacity-85"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <span>Original</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </article>
    </div>
  );
}
