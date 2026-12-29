import { isNewSinceLastVisit } from "../lib/visitTracker.js";
import { memo, useState, useEffect } from "react";
import { Link } from "react-router";
import { AlertTriangle, Clock, ArrowRight, Bookmark, CheckCircle2, Eye, Play } from "lucide-react";
import { SECTION_MAP } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { extractYouTubeId, formatTimeShort, isBreakingNews, readableAccent, readingTime, safeImageUrl, timeAgo, badgeBg } from "../lib/textUtils.js";

export const NewsCard = memo(function NewsCard({
  item,
  lead = false,
  compact = false,
  magazine = false,
  accentOverride,
}) {
  const { prefs, isBookmarked, toggleBookmark, isRead, setQuickViewArticle } = useUserPrefs();
  const section = SECTION_MAP[item.categoria];
  const accent = accentOverride || section?.accent || "var(--brand-accent)";
  const breaking = isBreakingNews(item);
  const saved = isBookmarked(item.id);
  const visited = isRead(item.id);
  const ytId = extractYouTubeId(item.enlace) || (/^[\w-]{11}$/.test(item.video || "") ? item.video : null);
  const thumb = safeImageUrl(item.imagen) || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : "");
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    setImgBroken(false);
  }, [thumb]);

  const hasVisual = Boolean(prefs.showImages && thumb && !imgBroken);
  const ago = timeAgo(item.fecha_publicacion);
  const isNew = !visited && isNewSinceLastVisit(item.fecha_publicacion);
  const newBadge = isNew ? (
    <span
      className="ml-1.5 px-1.5 py-0.5 rounded-xs font-mono text-[9px] font-bold uppercase text-white"
      style={{ backgroundColor: "var(--brand-accent)" }}
      title="Publicada desde tu última visita"
    >
      Nuevo
    </span>
  ) : null;
  const rt = readingTime(item.descripcion);

  if (lead) {
    return (
      <article
        className="col-span-full rounded-xl overflow-hidden border grid grid-cols-1 md:grid-cols-12 shadow-xs group"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          borderBottom: `4px solid ${breaking ? "var(--brand-accent)" : accent}`,
        }}
      >
        {hasVisual && (
          <Link
            to={`/noticia/${item.id}`}
            className="md:col-span-7 relative aspect-video md:aspect-auto md:min-h-[300px] overflow-hidden block"
            style={{ backgroundColor: "var(--bg-elevated)" }}
          >
            <img
              src={thumb}
              alt={item.titulo}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              onError={() => setImgBroken(true)}
            />
            <span
              className="absolute top-3 left-3 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white rounded-xs"
              style={{ backgroundColor: breaking ? "var(--brand-accent)" : accent }}
            >
              {breaking ? "URGENTE" : "DESTACADO"}
            </span>
          </Link>
        )}

        <div className={`${hasVisual ? "md:col-span-5" : "md:col-span-12"} p-4 sm:p-6 md:p-7 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between gap-2 mb-3 font-mono text-[10px]">
              <div className="flex items-center gap-2 flex-wrap">
                {!hasVisual && (
                  <span
                    className="px-2 py-0.5 font-bold uppercase tracking-widest rounded-xs"
                    style={{ backgroundColor: badgeBg(breaking ? "var(--brand-accent)" : accent), color: "#ffffff" }}
                  >
                    {breaking ? "URGENTE" : "DESTACADO"}
                  </span>
                )}
                <span
                  className="px-2 py-0.5 font-bold uppercase tracking-wider rounded-xs"
                  style={{ backgroundColor: `color-mix(in srgb, ${accent} 16%, transparent)`, color: "var(--text-primary)" }}
                >
                  {item.fuente}
                </span>
                {ago && (
                  <span className="inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                    <Clock className="w-3 h-3" aria-hidden="true" /> {ago}{newBadge}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuickViewArticle(item)}
                  aria-label="Vista rápida"
                  title="Vista rápida"
                  className="p-2 min-w-[44px] min-h-[44px] rounded-md border cursor-pointer hover:opacity-80"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleBookmark(item)}
                  aria-label={saved ? "Quitar de guardados" : "Guardar noticia"}
                  aria-pressed={saved}
                  className="p-2 min-w-[44px] min-h-[44px] rounded-md border cursor-pointer"
                  style={{
                    borderColor: saved ? "var(--brand-accent)" : "var(--border-subtle)",
                    color: saved ? "var(--brand-accent)" : "var(--text-muted)",
                  }}
                >
                  <Bookmark className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
                </button>
              </div>
            </div>

            <Link to={`/noticia/${item.id}`}>
              <h2 className="font-display text-2xl sm:text-4xl leading-[1.06] tracking-wide group-hover-text-brand transition-colors mb-3">
                {item.titulo}
              </h2>
            </Link>
            {item.descripcion && (
              <p className="card-desc-scale line-clamp-4" style={{ color: "var(--text-secondary)" }}>
                {item.descripcion}
              </p>
            )}
          </div>

          <div
            className="mt-5 pt-3 border-t flex items-center justify-between font-mono text-xs"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <Link
              to={`/noticia/${item.id}`}
              className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider hover:underline"
              style={{ color: readableAccent(accent) }}
            >
              Leer ficha completa <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <span style={{ color: "var(--text-muted)" }}>{rt}</span>
          </div>
        </div>
      </article>
    );
  }

  if (magazine) {
    return (
      <article
        className="cv-auto rounded-xl overflow-hidden border flex flex-col sm:flex-row group transition-shadow hover:shadow-md"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          borderLeft: `4px solid ${breaking ? "var(--brand-accent)" : accent}`,
        }}
      >
        {hasVisual && (
          <Link
            to={`/noticia/${item.id}`}
            className="sm:w-48 md:w-60 lg:w-72 aspect-video sm:aspect-auto shrink-0 overflow-hidden relative block"
            style={{ backgroundColor: "var(--bg-elevated)" }}
          >
            <img
              src={thumb}
              alt={item.titulo}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
              onError={() => setImgBroken(true)}
            />
            {ytId && (
              <span
                className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-xs font-mono text-[9px] font-bold uppercase"
                style={{ backgroundColor: "#0b1220", color: "#ffffff" }}
              >
                <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" /> Vídeo
              </span>
            )}
            {section && (
              <span
                className="absolute bottom-2 left-2 px-2 py-0.5 rounded-xs font-mono text-[9px] font-bold uppercase"
                style={{ backgroundColor: badgeBg(accent), color: "#ffffff" }}
              >
                {section.label}
              </span>
            )}
          </Link>
        )}
        <div className="p-4 flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5 font-mono text-[10px]">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span
                  className="px-2 py-0.5 font-bold uppercase rounded-xs truncate"
                  style={{ backgroundColor: `color-mix(in srgb, ${accent} 16%, transparent)`, color: "var(--text-primary)" }}
                >
                  {item.fuente}
                </span>
                {breaking && (
                  <span className="px-1.5 py-0.5 rounded-xs bg-brand text-white font-bold uppercase text-[9px]">
                    URGENTE
                  </span>
                )}
                {item.lang === "en" && (
                  <span className="px-1.5 py-0.5 rounded-xs border text-[9px]" style={{ borderColor: "var(--border-subtle)" }}>
                    EN
                  </span>
                )}
                <span style={{ color: "var(--text-muted)" }}>{ago}</span>{newBadge}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuickViewArticle(item)}
                  aria-label="Vista rápida"
                  title="Vista rápida"
                  className="p-2 min-w-[44px] min-h-[44px] rounded-md border cursor-pointer hover:opacity-80"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleBookmark(item)}
                  aria-label={saved ? "Quitar de guardados" : "Guardar noticia"}
                  aria-pressed={saved}
                  className="p-2 min-w-[44px] min-h-[44px] rounded-md border cursor-pointer"
                  style={{
                    borderColor: saved ? "var(--brand-accent)" : "var(--border-subtle)",
                    color: saved ? "var(--brand-accent)" : "var(--text-muted)",
                  }}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-current" : ""}`} />
                </button>
              </div>
            </div>
            <Link to={`/noticia/${item.id}`}>
              <h3
                className={`card-title-scale font-bold leading-snug group-hover-text-brand transition-colors mb-1.5 ${visited ? "opacity-75" : ""}`}
              >
                {item.titulo}
              </h3>
              {item.descripcion && (
                <p className="card-desc-scale line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                  {item.descripcion}
                </p>
              )}
            </Link>
          </div>
          <div className="mt-3 pt-2 border-t flex items-center justify-between font-mono text-[11px]" style={{ borderColor: "var(--border-subtle)" }}>
            <Link to={`/noticia/${item.id}`} className="inline-flex items-center gap-1 font-bold hover:underline" style={{ color: readableAccent(accent) }}>
              Leer ficha <ArrowRight className="w-3 h-3" />
            </Link>
            <span style={{ color: "var(--text-muted)" }}>{rt}</span>
          </div>
        </div>
      </article>
    );
  }

  if (compact) {
    return (
      <article
        className="cv-auto flex items-start justify-between gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 border-b transition-colors hover:opacity-95"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          borderLeft: `3px solid ${breaking ? "var(--brand-accent)" : accent}`,
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap mb-1 font-mono text-[10px]">
            <span className="font-bold" style={{ color: "var(--text-muted)" }}>
              {formatTimeShort(item.fecha_publicacion)}
            </span>
            <span
              className="px-1.5 py-0.5 rounded-xs font-bold uppercase truncate max-w-[160px] sm:max-w-none"
              style={{ backgroundColor: `color-mix(in srgb, ${accent} 16%, transparent)`, color: "var(--text-primary)" }}
            >
              {item.fuente}
            </span>
            {breaking && (
              <span className="px-1.5 py-0.5 rounded-xs bg-brand text-white font-bold uppercase text-[9px]">
                URGENTE
              </span>
            )}
            {visited && (
              <span className="inline-flex items-center gap-1 text-[10px]" style={{ color: "var(--text-muted)" }}>
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> Leída
              </span>
            )}
          </div>
          <Link to={`/noticia/${item.id}`}>
            <h3
              className={`card-title-scale font-semibold leading-snug hover-text-brand transition-colors ${visited ? "opacity-75" : ""}`}
            >
              {item.titulo}
            </h3>
          </Link>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setQuickViewArticle(item)}
            aria-label="Vista rápida"
            title="Vista rápida"
            className="p-2 min-w-[44px] min-h-[44px] rounded-md border cursor-pointer hover:opacity-80"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleBookmark(item)}
            aria-label={saved ? "Quitar de guardados" : "Guardar noticia"}
                  aria-pressed={saved}
            className="p-2 min-w-[44px] min-h-[44px] rounded-md border cursor-pointer"
            style={{
              borderColor: saved ? "var(--brand-accent)" : "var(--border-subtle)",
              color: saved ? "var(--brand-accent)" : "var(--text-muted)",
            }}
          >
            <Bookmark className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      className="cv-auto rounded-lg overflow-hidden border flex flex-col group transition-shadow hover:shadow-md"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        borderLeft: `3px solid ${breaking ? "var(--brand-accent)" : accent}`,
      }}
    >
      {breaking && (
        <div className="px-3 py-1 bg-brand-soft text-brand font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
          <AlertTriangle className="w-3 h-3" aria-hidden="true" /> Alerta destacada
        </div>
      )}

      {hasVisual && (
        <Link
          to={`/noticia/${item.id}`}
          className="relative aspect-video overflow-hidden block shrink-0"
          style={{ backgroundColor: "var(--bg-elevated)" }}
        >
          <img
            src={thumb}
            alt={item.titulo}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
            onError={() => setImgBroken(true)}
          />
          {section && (
            <span
              className="absolute bottom-2 left-2 px-2 py-0.5 rounded-xs font-mono text-[9px] font-bold uppercase"
              style={{ backgroundColor: badgeBg(accent), color: "#ffffff" }}
            >
              {section.label}
            </span>
          )}
        </Link>
      )}

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-2 font-mono text-[10px]">
          <div className="flex items-center gap-1.5 min-w-0 max-w-[68%]">
            <span
              className="px-2 py-0.5 font-bold uppercase tracking-wider rounded-xs truncate"
              style={{ backgroundColor: `color-mix(in srgb, ${accent} 16%, transparent)`, color: "var(--text-primary)" }}
            >
              {item.fuente}
            </span>
            {item.clusterCount >= 2 && (
              <span
                className="shrink-0 px-1.5 py-0.5 rounded-xs border font-bold text-[9px] uppercase"
                style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)" }}
                title={`Noticia contrastada en ${item.clusterCount} medios`}
              >
                {item.clusterCount} medios
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0" style={{ color: "var(--text-muted)" }}>
            <Clock className="w-3 h-3" aria-hidden="true" />
            <span>{ago}</span>{newBadge}
          </div>
        </div>

        <Link to={`/noticia/${item.id}`} className="flex-1">
          <h3
            className={`card-title-scale font-bold leading-snug group-hover-text-brand transition-colors mb-2 line-clamp-3 ${visited ? "opacity-75" : ""}`}
          >
            {item.titulo}
          </h3>
          {item.descripcion && (
            <p className="card-desc-scale line-clamp-3" style={{ color: "var(--text-secondary)" }}>
              {item.descripcion}
            </p>
          )}
        </Link>

        <div
          className="mt-3 pt-2.5 border-t flex items-center justify-between gap-2 font-mono text-[11px]"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <Link
            to={`/noticia/${item.id}`}
            className="inline-flex items-center gap-1 font-bold hover:underline"
            style={{ color: readableAccent(accent) }}
          >
            Leer ficha <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </Link>
          <div className="flex items-center gap-1.5">
            {visited && (
              <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                Leída
              </span>
            )}
            <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
              {rt}
            </span>
            <button
              type="button"
              onClick={() => setQuickViewArticle(item)}
              aria-label="Vista rápida"
              title="Vista rápida"
              className="p-2 min-w-[44px] min-h-[44px] rounded-sm cursor-pointer hover:opacity-80"
              style={{ color: "var(--text-muted)" }}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleBookmark(item)}
              aria-label={saved ? "Quitar de guardados" : "Guardar para leer luego"}
              aria-pressed={saved}
              className="p-2 min-w-[44px] min-h-[44px] rounded-sm cursor-pointer hover:opacity-80"
              style={{ color: saved ? "var(--brand-accent)" : "var(--text-muted)" }}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-current" : ""}`} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});
