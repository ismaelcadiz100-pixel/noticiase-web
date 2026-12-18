import { useEffect } from "react";
import { useConsent } from "../context/ConsentContext.jsx";
import { loadAdsConfig, resolvePopunderLink } from "../lib/adConfig.js";

const ADS_ENABLED = import.meta.env?.VITE_ADS_ENABLED === "true";
const STORAGE_KEY = "noticiase-popunder-last";

function lastShown() {
  try {
    return Number(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

/**
 * Popunder de HilltopAds por enlace directo. Solo con consentimiento de publicidad:
 * tras el primer clic del lector abre el anuncio en una pestaña nueva, sin impedir el clic
 * original, y no vuelve a hacerlo hasta que pase el intervalo configurado (24 h por defecto).
 */
export function PopunderLink() {
  const { consent } = useConsent();

  useEffect(() => {
    if (!ADS_ENABLED || consent?.ads !== true) return undefined;
    let cancelled = false;
    let detach = () => {};
    loadAdsConfig().then((config) => {
      if (cancelled) return;
      const popunder = resolvePopunderLink(config, { consentGranted: true });
      if (!popunder) return;
      const onClick = (event) => {
        if (!event.isTrusted || event.button !== 0) return;
        if (event.target?.closest?.("[data-no-popunder], .cookie-consent, [role='dialog']")) return;
        if (Date.now() - lastShown() < popunder.frequencyMs) return;
        try {
          localStorage.setItem(STORAGE_KEY, String(Date.now()));
        } catch {
          return;
        }
        window.open(popunder.url, "_blank", "noopener");
        detach();
      };
      document.addEventListener("click", onClick, true);
      detach = () => document.removeEventListener("click", onClick, true);
    });
    return () => {
      cancelled = true;
      detach();
    };
  }, [consent?.ads]);

  return null;
}
