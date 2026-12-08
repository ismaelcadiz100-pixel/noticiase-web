import { memo } from "react";
import { Link } from "react-router";
import { AlertTriangle, Clock, ArrowRight, Bookmark, CheckCircle2, Eye } from "lucide-react";
import { SECTION_MAP } from "../config/sections.js";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { extractYouTubeId, formatTimeShort, isBreakingNews, readingTime, timeAgo } from "../lib/textUtils.js";

export const NewsCard = memo(function NewsCard({
  item,
  lead = false,
  compact = false,
  magazine = false,
  accentOverride,
}) {
  const { isBookmarked, toggleBookmark, isRead, setQuickViewArticle } = useUserPrefs();
  const section = SECTION_MAP[item.categoria];
  const accent = accentOverride || section?.accent || "#c8102e";
  const breaking = isBreakingNews(item);
  const saved = isBookmarked(item.id);
  const visited = isRead(item.id);
  const ytId = extractYouTubeId(item.enlace);
  const thumb = item.imagen || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : "");
  const ago = timeAgo(item.fecha_publicacion);
  const rt = readingTime(item.descripcion);

  if (lead) {
    return (
      <article
        className="col-span-full rounded-xl overflow-hidden border grid grid-cols-1 md:grid-cols-12 shadow-xs group"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          borderBottom: `4px solid ${breaking ? "#c8102e" : accent}`,
        }}
      >
        <Link
          to={`/noticia/${item.id}`}
          className="md:col-span-7 relative min-h-[220px] md:min-h-[320px] overflow-hidden block"
          style={{ backgroundColor: "var(--bg-elevated)" }}
        >
          {thumb ? (
            <img
              src={thumb}
              alt={item.titulo}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8">
              <span className="font-display text-6xl opacity-15 text-center" style={{ color: accent }}>
                {item.fuente}
              </span>
            </div>
          )}
          <span
            className="absolute top-3 left-3 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white rounded-xs"
            style={{ backgroundColor: breaking ? "#c8102e" : accent }}
          >
            {breaking ? "URGENTE" : "DESTACADO"}
          </span>
        </Link>

        <div className="md:col-span-5 p-5 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3 font-mono text-[10px]">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="px-2 py-0.5 font-bold uppercase tracking-wider rounded-xs"
                  style={{ backgroundColor: `${accent}20`, color: accent }}
                >
                  {item.fuente}
                </span>
                {ago && (
                  <span className="inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                    <Clock className="w-3 h-3" aria-hidden="true" /> {ago}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuickViewArticle(item)}
                  aria-label="Vista rápida"
                  title="Vista rápida"
                  className="p-1.5 rounded-md border cursor-pointer hover:opacity-80"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleBookmark(item)}
                  aria-label={saved ? "Quitar de guardados" : "Guardar noticia"}
                  className="p-1.5 rounded-md border cursor-pointer"
                  style={{
                    borderColor: saved ? "#c8102e" : "var(--border-subtle)",
                    color: saved ? "#c8102e" : "var(--text-muted)",
                  }}
                >
                  <Bookmark className={`w-4 h-4 ${saved ? "fill-[#c8102e]" : ""}`} />
                </button>
              </div>
            </div>

            <Link to={`/noticia/${item.id}`}>
              <h2 className="font-display text-3xl sm:text-4xl leading-[1.06] tracking-wide group-hover:text-[#c8102e] transition-colors mb-3">
                {item.titulo}
              </h2>
            </Link>
            {item.descripcion && (
              <p className="text-sm leading-relaxed line-clamp-4" style={{ color: "var(--text-secondary)" }}>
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
              style={{ color: accent }}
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
        className="rounded-xl overflow-hidden border flex flex-col sm:flex-row group transition-shadow hover:shadow-md"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          borderLeft: `4px solid ${breaking ? "#c8102e" : accent}`,
        }}
      >
        {thumb && (
          <Link
            to={`/noticia/${item.id}`}
            className="sm:w-56 md:w-64 aspect-video sm:aspect-auto shrink-0 overflow-hidden relative block"
            style={{ backgroundColor: "var(--bg-elevated)" }}
          >
            <img
              src={thumb}
              alt={item.titulo}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
              onError={(e) => {
                e.currentTarget.parentElement.style.display = "none";
              }}
            />
            {section && (
              <span
                className="absolute bottom-2 left-2 px-2 py-0.5 rounded-xs font-mono text-[9px] font-bold uppercase text-white"
                style={{ backgroundColor: accent }}
              >
                {section.label}
              </span>
            )}
          </Link>
        )}
        <div className="p-4 flex-1 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5 font-mono text-[10px]">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="px-2 py-0.5 font-bold uppercase rounded-xs"
                  style={{ backgroundColor: `${accent}20`, color: accent }}
                >
                  {item.fuente}
                </span>
                {breaking && (
                  <span className="px-1.5 py-0.5 rounded-xs bg-[#c8102e] text-white font-bold uppercase text-[9px]">
                    URGENTE
                  </span>
                )}
                <span style={{ color: "var(--text-muted)" }}>{ago}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setQuickViewArticle(item)}
                  aria-label="Vista rápida"
                  title="Vista rápida"
                  className="p-1.5 rounded-md border cursor-pointer hover:opacity-80"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleBookmark(item)}
                  aria-label={saved ? "Quitar de guardados" : "Guardar noticia"}
                  className="p-1.5 rounded-md border cursor-pointer"
                  style={{
                    borderColor: saved ? "#c8102e" : "var(--border-subtle)",
                    color: saved ? "#c8102e" : "var(--text-muted)",
                  }}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-[#c8102e]" : ""}`} />
                </button>
              </div>
            </div>
            <Link to={`/noticia/${item.id}`}>
              <h3
                className={`font-serif text-base sm:text-lg font-bold leading-snug group-hover:text-[#c8102e] transition-colors mb-1.5 ${visited ? "opacity-75" : ""}`}
              >
                {item.titulo}
              </h3>
              {item.descripcion && (
                <p className="text-xs sm:text-sm leading-relaxed line-clamp-2" style={{ color: "var(--text-secondary)" }}>
                  {item.descripcion}
                </p>
              )}
            </Link>
          </div>
          <div className="mt-3 pt-2 border-t flex items-center justify-between font-mono text-[11px]" style={{ borderColor: "var(--border-subtle)" }}>
            <Link to={`/noticia/${item.id}`} className="inline-flex items-center gap-1 font-bold hover:underline" style={{ color: accent }}>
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
        className="flex items-start justify-between gap-3 px-4 py-3 border-b transition-colors hover:opacity-95"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          borderLeft: `3px solid ${breaking ? "#c8102e" : accent}`,
        }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1 font-mono text-[10px]">
            <span className="font-bold" style={{ color: "var(--text-muted)" }}>
              {formatTimeShort(item.fecha_publicacion)}
            </span>
            <span
              className="px-1.5 py-0.5 rounded-xs font-bold uppercase"
              style={{ backgroundColor: `${accent}20`, color: accent }}
            >
              {item.fuente}
            </span>
            {breaking && (
              <span className="px-1.5 py-0.5 rounded-xs bg-[#c8102e] text-white font-bold uppercase text-[9px]">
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
              className={`font-serif card-title-scale font-semibold leading-snug hover:text-[#c8102e] transition-colors ${visited ? "opacity-75" : ""}`}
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
            className="p-2 rounded-md border cursor-pointer hover:opacity-80"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleBookmark(item)}
            aria-label={saved ? "Quitar de guardados" : "Guardar noticia"}
            className="p-2 rounded-md border cursor-pointer"
            style={{
              borderColor: saved ? "#c8102e" : "var(--border-subtle)",
              color: saved ? "#c8102e" : "var(--text-muted)",
            }}
          >
            <Bookmark className={`w-4 h-4 ${saved ? "fill-[#c8102e]" : ""}`} />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      className="rounded-lg overflow-hidden border flex flex-col group transition-shadow hover:shadow-md"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        borderLeft: `3px solid ${breaking ? "#c8102e" : accent}`,
      }}
    >
      {breaking && (
        <div className="px-3 py-1 bg-[#c8102e]/15 text-[#c8102e] font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5">
          <AlertTriangle className="w-3 h-3" aria-hidden="true" /> Alerta destacada
        </div>
      )}

      {thumb && (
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
            onError={(e) => {
              e.currentTarget.parentElement.style.display = "none";
            }}
          />
          {section && (
            <span
              className="absolute bottom-2 left-2 px-2 py-0.5 rounded-xs font-mono text-[9px] font-bold uppercase text-white"
              style={{ backgroundColor: accent }}
            >
              {section.label}
            </span>
          )}
        </Link>
      )}

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-2 font-mono text-[10px]">
          <span
            className="px-2 py-0.5 font-bold uppercase tracking-wider rounded-xs truncate max-w-[65%]"
            style={{ backgroundColor: `${accent}20`, color: accent }}
          >
            {item.fuente}
          </span>
          <div className="flex items-center gap-1.5 shrink-0" style={{ color: "var(--text-muted)" }}>
            <Clock className="w-3 h-3" aria-hidden="true" />
            <span>{ago}</span>
          </div>
        </div>

        <Link to={`/noticia/${item.id}`} className="flex-1">
          <h3
            className={`font-serif card-title-scale font-bold leading-snug group-hover:text-[#c8102e] transition-colors mb-2 line-clamp-3 ${visited ? "opacity-75" : ""}`}
          >
            {item.titulo}
          </h3>
          {item.descripcion && (
            <p className="text-xs leading-relaxed line-clamp-3" style={{ color: "var(--text-secondary)" }}>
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
            style={{ color: accent }}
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
              className="p-1 rounded-sm cursor-pointer hover:opacity-80"
              style={{ color: "var(--text-muted)" }}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleBookmark(item)}
              aria-label={saved ? "Quitar de guardados" : "Guardar para leer luego"}
              className="p-1 rounded-sm cursor-pointer hover:opacity-80"
              style={{ color: saved ? "#c8102e" : "var(--text-muted)" }}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-[#c8102e]" : ""}`} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
});
