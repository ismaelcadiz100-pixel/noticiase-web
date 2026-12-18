import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { loadAdsConfig, resolveSmartlink } from "../lib/adConfig.js";

const ADS_ENABLED = import.meta.env?.VITE_ADS_ENABLED === "true";

/**
 * Enlace patrocinado (Booster Link de HilltopAds), rotulado como «Publicidad» y separado del contenido.
 * Es un enlace normal: no se contacta con la red hasta que el lector lo pulsa.
 */
export function SponsoredLink({ variant = "card", format = "smartlink" }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!ADS_ENABLED) return undefined;
    let cancelled = false;
    loadAdsConfig().then((config) => {
      if (!cancelled) setUrl(resolveSmartlink(config, format));
    });
    return () => {
      cancelled = true;
    };
  }, [format]);

  if (!ADS_ENABLED || !url) return null;

  if (variant === "inline") {
    return (
      <a href={url} target="_blank" rel="sponsored nofollow noopener noreferrer" className="hover:underline" data-no-popunder>
        Enlace patrocinado
      </a>
    );
  }

  return (
    <aside
      aria-label="Publicidad"
      className={variant === "sidebar" ? "border-t px-3 py-3" : "my-5 rounded-xl border px-4 py-3"}
      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
    >
      <span className="block font-mono text-[9px] uppercase tracking-widest mb-1 select-none" style={{ color: "var(--text-muted)" }}>
        Publicidad
      </span>
      <a
        href={url}
        target="_blank"
        rel="sponsored nofollow noopener noreferrer"
        data-no-popunder
        className="inline-flex items-center gap-1.5 font-mono text-xs font-bold hover:underline"
        style={{ color: "var(--text-secondary)" }}
      >
        Contenido patrocinado por terceros
        <ExternalLink size={12} aria-hidden="true" />
      </a>
    </aside>
  );
}
