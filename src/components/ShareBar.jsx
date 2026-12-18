import { useState } from "react";
import { Share2, Link2, Check } from "lucide-react";
import { shareLinks } from "../lib/ownArticles.js";

// Botones para compartir una crónica: menú nativo del móvil si existe, enlaces directos y copiar enlace.
// No carga scripts de terceros: son enlaces normales que se abren en otra pestaña.
export function ShareBar({ url, title }) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function handleNativeShare() {
    try {
      await navigator.share({ title, url });
    } catch {}
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const btn = "inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-xs font-bold hover:opacity-85 transition-opacity cursor-pointer";
  const btnStyle = { borderColor: "var(--border-subtle)", color: "var(--text-primary)" };

  return (
    <section aria-label="Compartir esta crónica" className="space-y-2">
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
        Compártela con quien le interese
      </p>
      <div className="flex flex-wrap gap-2">
        {canNativeShare && (
          <button type="button" onClick={handleNativeShare} className={`${btn} bg-brand text-white`} style={{ borderColor: "var(--brand-accent)" }}>
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" /> Compartir
          </button>
        )}
        {shareLinks(url, title).map((l) => (
          <a
            key={l.id}
            href={l.href}
            target={l.id === "email" ? undefined : "_blank"}
            rel="noopener noreferrer"
            className={btn}
            style={btnStyle}
            aria-label={`Compartir en ${l.label}`}
          >
            {l.label}
          </a>
        ))}
        <button type="button" onClick={handleCopy} className={btn} style={btnStyle} aria-live="polite">
          {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Link2 className="w-3.5 h-3.5" aria-hidden="true" />}
          {copied ? "Enlace copiado" : "Copiar enlace"}
        </button>
      </div>
    </section>
  );
}
