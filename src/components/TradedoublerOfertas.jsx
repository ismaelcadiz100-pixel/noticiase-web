import { programasTradedoubler } from "../lib/tradedoubler.js";
import { TRADEDOUBLER_DISCLOSURE } from "../lib/tradedoubler.js";
import { AFFILIATE_REL } from "../lib/amazon.js";

// Ofertas de socios de Tradedoubler para un tema. No pinta nada si no hay programas aprobados y configurados.
export default function TradedoublerOfertas({ tema }) {
  const programas = programasTradedoubler(tema);
  if (programas.length === 0) return null;
  return (
    <aside aria-label="Ofertas de socios (enlaces de afiliado)" className="rounded-lg border p-4 space-y-2 font-mono text-xs" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
      <p className="font-bold uppercase tracking-wider">Ofertas de socios <span className="ml-1 text-[10px] tracking-widest" style={{ color: "var(--text-secondary)" }}>Enlace de afiliado</span></p>
      <ul className="space-y-1.5">
        {programas.map((p) => (
          <li key={p.url}>
            <a href={p.url} target="_blank" rel={AFFILIATE_REL} className="underline font-bold text-brand">{p.nombre}</a>
          </li>
        ))}
      </ul>
      <p style={{ color: "var(--text-secondary)" }}>{TRADEDOUBLER_DISCLOSURE}</p>
    </aside>
  );
}
