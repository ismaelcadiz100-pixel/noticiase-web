import { redOpositorCodigo, RED_OPOSITOR_DISCLOSURE, RED_OPOSITOR_URL } from "../lib/redOpositor.js";
import { AFFILIATE_REL } from "../lib/amazon.js";

// Aviso de afiliado para páginas sobre oposiciones. No pinta nada si no hay código aprobado y configurado.
export default function RedOpositorAviso() {
  const codigo = redOpositorCodigo();
  if (!codigo) return null;
  return (
    <aside aria-label="Material de oposiciones (enlace de afiliado)" className="my-4 rounded-lg border p-4 space-y-2 text-sm" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>Enlace de afiliado</p>
      <p>
        <a href={RED_OPOSITOR_URL} target="_blank" rel={AFFILIATE_REL} className="underline font-bold text-brand">Temarios y simulacros de Red Opositor</a>
        . Código de descuento al pagar: <strong className="font-mono select-all break-all">{codigo}</strong> (no vale para suscripciones).
      </p>
      <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{RED_OPOSITOR_DISCLOSURE} No hemos probado estos materiales. Comprueba siempre las bases en el boletín oficial.</p>
    </aside>
  );
}
