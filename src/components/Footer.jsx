import { Link } from "react-router";
import { Shield, Cookie, SlidersHorizontal, Bookmark, Star } from "lucide-react";
import { SECTIONS } from "../config/sections.js";
import { SITE_CONFIG, getGoogleFavoritesUrl } from "../config/site.js";
import { useConsent } from "../context/ConsentContext.jsx";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";

export function Footer() {
  const { openPreferences } = useConsent();
  const { setPersonalizeOpen } = useUserPrefs();

  return (
    <footer
      className="border-t-4 border-[#c8102e] pb-24 lg:pb-8 mt-10"
      style={{ backgroundColor: "var(--bg-surface)", color: "var(--text-secondary)" }}
    >
      <div
        className="max-w-[1400px] mx-auto px-4 py-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 border-b"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#c8102e] mb-3">
            Actualidad
          </p>
          <div className="flex flex-col gap-1.5 text-xs font-mono">
            {SECTIONS.slice(0, 6).map((s) => (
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
            Portal y Legal
          </p>
          <div className="flex flex-col gap-2 text-xs font-mono">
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
            <Link to="/estadisticas" className="hover:underline">
              Estadísticas y salud RSS
            </Link>
            <Link to="/aviso-legal" className="hover:underline">
              Política Editorial y Aviso Legal
            </Link>
            <a
              href={getGoogleFavoritesUrl()}
              data-label="source"
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1.5 hover:underline text-[#c8102e]"
            >
              <Star className="w-3.5 h-3.5 fill-[#c8102e]" aria-hidden="true" /> Seguir en Google
            </a>
            <a href="/feed.xml" target="_blank" rel="noopener noreferrer" className="hover:underline text-[#f97316]">
              Feed RSS
            </a>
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

      <div className="max-w-[1400px] mx-auto px-4 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#c8102e]" aria-hidden="true" />
          <span className="font-display text-xl tracking-wider" style={{ color: "var(--text-primary)" }}>
            NOTICIASE<span className="text-[#c8102e]">·24H</span>
          </span>
        </div>
        <p className="font-mono text-[10px]">
          La Corredera de Noticias · Portal independiente no afiliado al CCN-CERT, CNI ni a ningún medio citado. ©{" "}
          {new Date().getFullYear()} {SITE_CONFIG.owner} · {SITE_CONFIG.email}
        </p>
      </div>
    </footer>
  );
}
