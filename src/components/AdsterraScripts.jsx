import { useEffect, useRef } from "react";
import { useConsent } from "../context/ConsentContext.jsx";
import { loadAdsConfig, resolveAdScripts } from "../lib/adConfig.js";

const ADS_ENABLED = import.meta.env?.VITE_ADS_ENABLED === "true";

/**
 * Carga Social Bar y Popunder de Adsterra una vez por visita, solo después de que el lector
 * acepte la categoría de publicidad. Si la retira, se recarga la página para quitarlos.
 */
export function AdsterraScripts() {
  const { consent } = useConsent();
  const injected = useRef(false);

  useEffect(() => {
    if (!ADS_ENABLED) return undefined;
    if (consent?.ads !== true) {
      if (injected.current) window.location.reload();
      return undefined;
    }
    let cancelled = false;
    loadAdsConfig().then((config) => {
      if (cancelled) return;
      for (const { name, src } of resolveAdScripts(config, { consentGranted: true })) {
        const id = `adsterra-${name}`;
        if (document.getElementById(id)) continue;
        const script = document.createElement("script");
        script.id = id;
        script.src = src;
        script.async = true;
        script.setAttribute("data-cfasync", "false");
        document.body.appendChild(script);
        injected.current = true;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [consent?.ads]);

  return null;
}
