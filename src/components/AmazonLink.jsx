import { amazonProductUrl, AFFILIATE_REL } from "../lib/amazon.js";

// Enlace de afiliado a Amazon. No pinta nada si el programa está apagado o el ASIN no es válido.
// Siempre muestra el rótulo «Enlace de afiliado» junto al enlace.
export default function AmazonLink({ asin, children }) {
  const href = amazonProductUrl(asin);
  if (!href) return null;
  return (
    <span>
      <a href={href} target="_blank" rel={AFFILIATE_REL} className="underline">{children}</a>
      <span className="ml-1 font-mono text-[10px] uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>Enlace de afiliado</span>
    </span>
  );
}
