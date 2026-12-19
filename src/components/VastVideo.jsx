import { useEffect, useRef, useState } from "react";
import { useConsent } from "../context/ConsentContext.jsx";
import { loadAdsConfig, resolveVastVideo } from "../lib/adConfig.js";

const ADS_ENABLED = import.meta.env?.VITE_ADS_ENABLED === "true";

/**
 * Vídeo publicitario VAST (HilltopAds) dentro de un marco aislado (/ad-frame/). Solo se monta con
 * consentimiento de publicidad; el marco vuelve a pedir el sí/no y se oculta si falla o termina.
 */
export function VastVideo({ className = "" }) {
  const { consent } = useConsent();
  const frameRef = useRef(null);
  const [allowed, setAllowed] = useState(false);
  const [hidden, setHidden] = useState(false);
  const consented = ADS_ENABLED && consent?.ads === true;

  useEffect(() => {
    if (!consented) {
      setAllowed(false);
      return undefined;
    }
    let cancelled = false;
    loadAdsConfig().then((config) => {
      if (!cancelled) setAllowed(resolveVastVideo(config, { consentGranted: true }) !== null);
    });
    return () => {
      cancelled = true;
    };
  }, [consented]);

  useEffect(() => {
    if (!consented || !allowed) return undefined;
    const onMessage = (event) => {
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow) return;
      if (event.data?.type === "noticiase-ad-ready") {
        frame.contentWindow.postMessage({ type: "noticiase-ad-consent", ads: consent?.ads === true }, "*");
      } else if (event.data?.type === "noticiase-vast-failed") {
        setHidden(true);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [consented, allowed, consent?.ads]);

  if (!consented || !allowed || hidden) return null;
  return (
    <aside aria-label="Publicidad" className={`my-6 flex flex-col items-center ${className}`}>
      <span className="font-mono text-[10px] uppercase tracking-widest mb-1" style={{ color: "var(--text-muted)" }}>
        Publicidad
      </span>
      <div className="w-full max-w-[480px] aspect-video overflow-hidden rounded-lg" data-no-popunder>
        <iframe
          ref={frameRef}
          title="Vídeo publicitario"
          src="/ad-frame/"
          loading="lazy"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          allow="autoplay"
          style={{ border: 0, width: "100%", height: "100%", display: "block" }}
        />
      </div>
    </aside>
  );
}
