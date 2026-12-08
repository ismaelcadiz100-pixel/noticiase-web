import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { SITE_CONFIG } from "../config/site.js";

const STORAGE_KEY = "noticiase-consent-v3";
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
  if (!SITE_CONFIG.gaMeasurementId || document.getElementById("ga4-script")) return;
  const s = document.createElement("script");
  s.id = "ga4-script";
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${SITE_CONFIG.gaMeasurementId}`;
  document.head.appendChild(s);

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", SITE_CONFIG.gaMeasurementId, { anonymize_ip: true });
}

export function ConsentProvider({ children }) {
  const [consent, setConsent] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("noticiase-consent-v2");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.updatedAt) {
          const age = Date.now() - new Date(parsed.updatedAt).getTime();
          if (age > MAX_CONSENT_AGE_MS) return null;
        }
        return parsed;
      }
    } catch {}
    return null;
  });
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (consent?.analytics) {
      loadGoogleAnalytics();
    }
  }, [consent]);

  const persist = useCallback((next) => {
    const payload = { ...next, updatedAt: new Date().toISOString() };
    setConsent(payload);
    setShowModal(false);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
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
