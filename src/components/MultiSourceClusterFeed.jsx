import { memo, useState } from "react";
import { Link } from "react-router";
import { Sparkles, ExternalLink, ArrowRight } from "lucide-react";
import { SECTION_MAP } from "../config/sections.js";
import { readableAccent, safeUrl, timeAgo, badgeBg } from "../lib/textUtils.js";

export const MultiSourceClusterFeed = memo(function MultiSourceClusterFeed({ clusters = [] }) {
  const [expandedId, setExpandedId] = useState(null);
  if (!Array.isArray(clusters) || clusters.length === 0) return null;

  return (
    <section className="mb-7" aria-label="Cobertura contrastada en múltiples medios">
      <div className="flex items-center justify-between gap-2 mb-3.5 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-1 h-6 bg-brand" aria-hidden="true" />
          <h2 className="font-display text-xl sm:text-2xl tracking-wide flex items-center gap-2">
            <span>RADAR DE CONSENSO<span className="hidden sm:inline"> · COBERTURA MULTI-FUENTE</span></span>
          </h2>
        </div>
        <Link
          to="/resumen-expres"
          className="inline-flex items-center gap-1 font-mono text-xs font-bold text-brand hover:underline"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> Abrir Resumen Diario en 3 min →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {clusters.slice(0, 6).map((cl, idx) => {
          const sec = SECTION_MAP[cl.categoria];
          const accent = sec?.accent || "var(--brand-accent)";
          const isOpen = expandedId === cl.clusterId;

          return (
            <article
              key={cl.clusterId}
              className={`rounded-xl border p-4 flex-col justify-between transition-shadow hover:shadow-md ${idx >= 3 ? "hidden md:flex" : "flex"}`}
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                borderLeft: `4px solid ${accent}`,
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 font-mono text-[10px]">
                  <span
                    className="px-2 py-0.5 rounded-xs font-bold uppercase"
                    style={{ backgroundColor: badgeBg(accent), color: "#ffffff" }}
                  >
                    Cobertura en {cl.sourceCount} medios
                  </span>
                  <span style={{ color: "var(--text-muted)" }}>{timeAgo(cl.fecha_publicacion)}</span>
                </div>

                <Link to={`/noticia/${cl.leadId}`}>
                  <h3 className="card-title-scale font-bold leading-snug hover-text-brand transition-colors mb-2">
                    {cl.titulo}
                  </h3>
                </Link>

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(cl.sources || []).slice(0, 4).map((s) => (
                    <a
                      key={s.id}
                      href={safeUrl(s.enlace)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono text-[10px] hover:opacity-85"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-secondary)",
                      }}
                      title={s.titulo}
                    >
                      <span>{s.fuente}</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-70" aria-hidden="true" />
                    </a>
                  ))}
                </div>

                {isOpen && (
                  <div
                    className="mt-2 pt-2.5 border-t space-y-2 text-xs"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {(cl.sources || []).map((s) => (
                      <div key={s.id} className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-bold uppercase block" style={{ color: readableAccent(accent) }}>
                            {s.fuente}
                          </span>
                          <a
                            href={safeUrl(s.enlace)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline line-clamp-2"
                          >
                            {s.titulo}
                          </a>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1 opacity-60" aria-hidden="true" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div
                className="pt-2.5 mt-2 border-t flex items-center justify-between font-mono text-[11px]"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : cl.clusterId)}
                  className="font-bold text-brand hover:underline cursor-pointer"
                >
                  {isOpen ? "Ocultar comparativa" : `Comparar ${cl.sourceCount} titulares`}
                </button>
                <Link
                  to={`/noticia/${cl.leadId}`}
                  className="inline-flex items-center gap-1 hover:underline"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Ficha <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
});
