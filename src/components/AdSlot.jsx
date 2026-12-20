import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { adsenseClient, adsenseSlot } from "../lib/adsense.js";

// Bloque manual de AdSense. No pinta nada hasta que existan el ID de editor y el del bloque.
// Se vuelve a crear en cada cambio de página (key = ruta) para que Google sirva un anuncio nuevo.
function AdUnit({ client, slot }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || ref.current.dataset.adsbygoogleStatus) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {}
  }, []);
  return (
    <ins
      ref={ref}
      className="adsbygoogle"
      style={{ display: "block" }}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}

export default function AdSlot({ name, className = "" }) {
  const { pathname } = useLocation();
  const client = adsenseClient();
  const slot = adsenseSlot(name);
  if (!client || !slot) return null;
  return (
    <div className={`my-6 ${className}`}>
      <p className="font-mono text-[10px] uppercase tracking-wider mb-1" style={{ color: "var(--text-secondary)" }}>Publicidad</p>
      <AdUnit key={pathname} client={client} slot={slot} />
    </div>
  );
}
