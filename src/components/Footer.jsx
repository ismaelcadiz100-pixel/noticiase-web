import { Link } from "react-router";
import { Shield, Cookie, SlidersHorizontal, Bookmark, Star, Newspaper } from "lucide-react";
import { SECTIONS } from "../config/sections.js";
import { SITE_CONFIG } from "../config/site.js";
import { useConsent } from "../context/ConsentContext.jsx";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";

export function Footer() {
  const { openPreferences } = useConsent();
  const { setPersonalizeOpen } = useUserPrefs();
  const brandLabel = SITE_CONFIG.displayName || "NOTICIASE 24 H";

  return (
    <footer
      className="ink-zone border-t-4 pb-24 lg:pb-8 mt-10"
      style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-secondary)", borderTopColor: "var(--accent-on-ink)" }}
    >
      {/* Cabecera de marca del pie de página con espacio amplio */}
      <div
        className="layout-shell py-6 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <Link to="/" className="inline-flex items-center gap-3 shrink-0">
          <div className="brand-mark w-10 h-10 text-2xl shrink-0" aria-hidden="true">N</div>
          <div>
            <div className="brand-word text-3xl sm:text-4xl leading-none whitespace-nowrap" style={{ color: "var(--text-primary)" }}>
              NOTICIASE <span className="text-brand">24 H</span>
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] mt-0.5" style={{ color: "var(--text-muted)" }}>
              La Corredera de Noticias · Acceso abierto
            </p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <a
            href={SITE_CONFIG.googleFavoritesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border font-bold text-brand hover:opacity-85"
            style={{ borderColor: "var(--brand-accent)" }}
          >
            <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" /> Favorito en Google
          </a>
          <button
            type="button"
            onClick={() => setPersonalizeOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border font-bold cursor-pointer hover:opacity-85"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-brand" aria-hidden="true" /> Personalizar
          </button>
        </div>
      </div>

      <div
        className="layout-shell py-8 grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 border-b"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand mb-3">
            Actualidad
          </p>
          <div className="flex flex-col gap-1.5 text-xs font-mono">
            <Link to="/resumen-expres" className="font-bold text-brand hover:underline">
              ⚡ Resumen Diario (3 min)
            </Link>
            <Link to="/actualidad" className="inline-flex items-center gap-1.5 font-bold text-brand hover:underline">
              <Newspaper className="w-3.5 h-3.5" aria-hidden="true" /> Redacción Propia
            </Link>
            <Link to="/luz-hoy" className="hover:underline">Panel PVPC</Link>
            <Link to="/carburantes" className="hover:underline">Panel de carburantes</Link>
            <Link to="/euribor-hoy" className="hover:underline">Euríbor y Simulador</Link>
            <Link to="/boe-hoy" className="hover:underline">Panel BOE</Link>
            {SECTIONS.slice(0, 3).map((s) => (
              <Link key={s.slug} to={`/${s.slug}`} className="hover:underline">
                {s.label}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "var(--text-primary)" }}>
            Ciencia y Tech
          </p>
          <div className="flex flex-col gap-1.5 text-xs font-mono">
            {SECTIONS.slice(6, 13).map((s) => (
              <Link key={s.slug} to={`/${s.slug}`} className="hover:underline">
                {s.label}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "var(--text-primary)" }}>
            Sociedad
          </p>
          <div className="flex flex-col gap-1.5 text-xs font-mono">
            {SECTIONS.slice(13, 20).map((s) => (
              <Link key={s.slug} to={`/${s.slug}`} className="hover:underline">
                {s.label}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "var(--text-primary)" }}>
            Mercados y Campo
          </p>
          <div className="flex flex-col gap-1.5 text-xs font-mono">
            {SECTIONS.slice(20).map((s) => (
              <Link key={s.slug} to={`/${s.slug}`} className="hover:underline">
                {s.label}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "var(--text-primary)" }}>
            Transparencia y Legal
          </p>
          <div className="flex flex-col gap-2 text-xs font-mono">
            <Link to="/quienes-somos" className="hover:underline">
              Quiénes somos
            </Link>
            <Link to="/contacto" className="hover:underline">
              Contacto
            </Link>
            <Link to="/politica-editorial" className="hover:underline">
              Política Editorial y Correcciones
            </Link>
            <Link to="/aviso-legal" className="hover:underline">
              Aviso Legal (LSSI-CE)
            </Link>
            <Link to="/privacidad" className="hover:underline">
              Política de Privacidad (RGPD)
            </Link>
            <Link to="/cookies" className="hover:underline">
              Política de Cookies (AEPD)
            </Link>
            <Link to="/boletin" className="hover:underline">
              Boletín por correo: privacidad y baja
            </Link>
            <Link to="/archivo" className="hover:underline">
              Archivo de noticias (3 meses)
            </Link>
            <Link to="/estadisticas" className="hover:underline">
              Estadísticas y Salud RSS
            </Link>
            <button
              type="button"
              onClick={() => setPersonalizeOpen(true)}
              className="text-left inline-flex items-center gap-1.5 hover:underline cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" /> Personalizar portada
            </button>
            <Link to="/guardados" className="inline-flex items-center gap-1.5 hover:underline">
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" /> Noticias guardadas
            </Link>
            <a href={SITE_CONFIG.googleFavoritesUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-brand hover:underline">
              <Star className="w-3.5 h-3.5" aria-hidden="true" /> Favorito en Google
            </a>
            {[
              [SITE_CONFIG.liberapayUrl, "Apoyar en Liberapay"],
              [SITE_CONFIG.kofiUrl, "Apoyar en Ko-fi"],
            ]
              .filter(([url]) => /^https:\/\/(liberapay\.com|ko-fi\.com)\//.test(url || ""))
              .map(([url, label]) => (
                <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  {label}
                </a>
              ))}
            <Link to="/suscribirse" className="hover:underline text-[#f97316]">
              Suscribirse por RSS
            </Link>
            <button
              type="button"
              onClick={openPreferences}
              className="text-left inline-flex items-center gap-1.5 hover:underline cursor-pointer"
            >
              <Cookie className="w-3.5 h-3.5" aria-hidden="true" /> Configurar cookies
            </button>
          </div>
        </div>
      </div>

      <div className="layout-shell pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
        <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
          <Shield className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
          <span>
            © {new Date().getFullYear()} <strong className="whitespace-nowrap">{brandLabel}</strong> · Dirección editorial: {SITE_CONFIG.owner}
          </span>
        </div>
        <span>
          Contacto:{" "}
          <a href={`mailto:${SITE_CONFIG.email}`} className="underline">
            {SITE_CONFIG.email}
          </a>
        </span>
      </div>
    </footer>
  );
}
