import { Coffee, Heart, Star } from "lucide-react";
import { SITE_CONFIG, getPayPalDonateUrl } from "../config/site.js";

export function CoffeeDonateInline({ compact = false }) {
  if (compact) {
    return (
      <a
        href={getPayPalDonateUrl(1)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md font-mono text-[11px] font-bold uppercase tracking-wider bg-[#ffc439] text-[#003087] hover:brightness-95 transition-all shadow-xs"
        aria-label="Invítame a un café desde 1 euro con PayPal"
      >
        <Coffee className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Café 1 €</span>
      </a>
    );
  }

  return (
    <section
      aria-label="Seguimiento en Google Favorites y apoyo voluntario"
      className="rounded-xl border p-5 sm:p-6 my-6"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        borderLeft: "4px solid #ffc439",
      }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#ffc439]/20 text-[#d97706] flex items-center justify-center shrink-0">
            <Coffee className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest font-bold text-[#d97706] flex items-center gap-1">
              <Heart className="w-3 h-3" aria-hidden="true" /> Lectura abierta · Google Favorites y Café Voluntario
            </p>
            <h3 className="font-display text-2xl tracking-wide leading-tight mt-0.5">
              ¿Te resulta útil NOTICIASE? Síguenos en Google o invítanos a un café
            </h3>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              El portal es 100 % gratuito, sin registro ni ventanas emergentes. Añade NOTICIASE a tus fuentes favoritas
              de Google o apoya el proyecto desde 1 €.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={SITE_CONFIG.googleFavoritesUrl}
            data-label="source"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold hover:opacity-90 transition-all"
            style={{
              borderColor: "#c8102e",
              color: "#c8102e",
              backgroundColor: "rgba(200,16,46,0.08)",
            }}
            aria-label="Añadir NOTICIASE a Google Favorites"
          >
            <Star className="w-3.5 h-3.5 fill-[#c8102e]" aria-hidden="true" />
            <span>Google Favorites</span>
          </a>

          {SITE_CONFIG.donationAmounts.map((eur) => (
            <a
              key={eur}
              href={getPayPalDonateUrl(eur)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-md font-mono text-xs font-bold bg-[#ffc439] text-[#003087] hover:brightness-95 active:scale-95 transition-all shadow-xs"
              aria-label={`Donar ${eur} euros vía PayPal`}
            >
              <Coffee className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Café {eur} €</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
