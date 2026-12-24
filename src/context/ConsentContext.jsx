import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { SITE_CONFIG } from "../config/site.js";
import { loadInfolinks } from "../lib/infolinks.js";
import { initRumTelemetry, stopRumTelemetry } from "../lib/rum.js";

const STORAGE_KEY = "noticiase-consent-v4";
const MAX_CONSENT_AGE_MS = 730 * 24 * 60 * 60 * 1000; // 24 meses maximo (Guia Cookies AEPD)

const ConsentContext = createContext({
  consent: null,
  acceptAll: () => {},
  rejectAll: () => {},
  saveCustom: () => {},
  openPreferences: () => {},
  showModal: false,
  setShowModal: () => {},
});

function loadGoogleAnalytics() {
  const measurementId = SITE_CONFIG.gaMeasurementId;
  if (!measurementId) return;
  window[`ga-disable-${measurementId}`] = false;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  if (document.getElementById("ga4-script")) {
    window.gtag("consent", "update", { analytics_storage: "granted" });
    return;
  }
  window.gtag("consent", "default", { analytics_storage: "granted" });
  window.gtag("js", new Date());
  window.gtag("config", measurementId, { anonymize_ip: true });
  const script = document.createElement("script");
  script.id = "ga4-script";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);
}

function revokeGoogleAnalytics() {
  const measurementId = SITE_CONFIG.gaMeasurementId;
  if (!measurementId) return;
  window[`ga-disable-${measurementId}`] = true;
  if (typeof window.gtag === "function") window.gtag("consent", "update", { analytics_storage: "denied" });
}

export function ConsentProvider({ children }) {
  const [consent, setConsent] = useState(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const updatedAt = new Date(parsed?.updatedAt || "").getTime();
        if (!Number.isFinite(updatedAt) || Date.now() - updatedAt > MAX_CONSENT_AGE_MS || updatedAt > Date.now() + 60_000) return null;
        return { analytics: parsed.analytics === true, ads: parsed.ads === true, updatedAt: parsed.updatedAt };
      }
    } catch {}
    return null;
  });
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (consent?.analytics === true) {
      loadGoogleAnalytics();
      return initRumTelemetry();
    }
    revokeGoogleAnalytics();
    stopRumTelemetry();
    return undefined;
  }, [consent]);

  // Publicidad (Infolinks): se carga siempre (decisión del titular, 24/12) para que Infolinks verifique la web.
  // Cuando la cuenta esté aprobada, conviene volver a cargarla solo con consent?.ads === true.
  useEffect(() => {
    loadInfolinks();
  }, []);

  const persist = useCallback((next) => {
    const payload = { ...next, updatedAt: new Date().toISOString() };
    setConsent(payload);
    setShowModal(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }, []);

  const acceptAll = useCallback(() => persist({ analytics: true, ads: true }), [persist]);
  const rejectAll = useCallback(() => persist({ analytics: false, ads: false }), [persist]);
  const saveCustom = useCallback(
    (analytics, ads = false) => persist({ analytics: Boolean(analytics), ads: Boolean(ads) }),
    [persist]
  );
  const openPreferences = useCallback(() => setShowModal(true), []);

  return (
    <ConsentContext.Provider
      value={{ consent, acceptAll, rejectAll, saveCustom, openPreferences, showModal, setShowModal }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export function useConsent() {
  return useContext(ConsentContext);
}
