/**
 * Telemetria RUM sin cookies de Core Web Vitals (LCP, INP + atribucion LoAF, CLS, TTFB):
 * - Cero cookies, cero localStorage, cero huella digital (cumplimiento AEPD).
 * - Guarda lectura instantanea en memoria (window.__noticiaseVitals) para mostrarla en /estadisticas.
 * - Muestreo del 20% enviado por navigator.sendBeacon('/api/rum') hacia Cloudflare Workers Analytics Engine.
 */

const vitalsStore = {
  LCP: null,
  INP: null,
  CLS: 0,
  TTFB: null,
  loafScript: "",
};

function rateMetric(name, val) {
  if (name === "LCP") return val <= 2500 ? "good" : val <= 4000 ? "needs-improvement" : "poor";
  if (name === "INP") return val <= 200 ? "good" : val <= 500 ? "needs-improvement" : "poor";
  if (name === "CLS") return val <= 0.1 ? "good" : val <= 0.25 ? "needs-improvement" : "poor";
  if (name === "TTFB") return val <= 800 ? "good" : val <= 1800 ? "needs-improvement" : "poor";
  return "good";
}

function emitVital(name, value, attribution = "") {
  const rounded = name === "CLS" ? Number(value.toFixed(4)) : Math.round(value);
  const rating = rateMetric(name, rounded);
  vitalsStore[name] = { value: rounded, rating, attribution };
  if (typeof window !== "undefined") {
    window.__noticiaseVitals = { ...vitalsStore };
    window.dispatchEvent(new Event("noticiase-vitals-updated"));
  }
}

export function getLiveVitals() {
  return { ...vitalsStore };
}

export function initRumTelemetry() {
  if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") return;
  if (window.__noticiaseRumInitialized) return;
  window.__noticiaseRumInitialized = true;
  window.__noticiaseVitals = { ...vitalsStore };

  const sampled = Math.random() < 0.2;
  const sent = new Set();

  function beacon(name) {
    if (!sampled || sent.has(name) || !vitalsStore[name]) return;
    sent.add(name);
    try {
      const payload = JSON.stringify({
        name,
        value: vitalsStore[name].value,
        rating: vitalsStore[name].rating,
        attribution: vitalsStore[name].attribution || vitalsStore.loafScript || "",
        path: window.location.pathname,
      });
      navigator.sendBeacon?.("/api/rum", payload);
    } catch {}
  }

  // TTFB
  try {
    const nav = performance.getEntriesByType("navigation")?.[0];
    if (nav && nav.responseStart > 0) {
      emitVital("TTFB", nav.responseStart, nav.deliveryType || "navigation");
    }
  } catch {}

  // LCP
  try {
    const lcpObs = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) {
        const target = last.element?.tagName ? last.element.tagName.toLowerCase() : "element";
        emitVital("LCP", last.startTime, target);
      }
    });
    lcpObs.observe({ type: "largest-contentful-paint", buffered: true });
  } catch {}

  // CLS (session window)
  try {
    let clsValue = 0;
    const clsObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
          emitVital("CLS", clsValue);
        }
      }
    });
    clsObs.observe({ type: "layout-shift", buffered: true });
  } catch {}

  // Long Animation Frames (LoAF) attribution for INP
  try {
    if (PerformanceObserver.supportedEntryTypes?.includes("long-animation-frame")) {
      const loafObs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const s = entry.scripts?.[0];
          if (s?.sourceURL) {
            vitalsStore.loafScript = s.sourceURL.split("/").pop().slice(0, 80);
          }
        }
      });
      loafObs.observe({ type: "long-animation-frame", buffered: true });
    }
  } catch {}

  // INP (max interaction duration approximation)
  try {
    let maxInp = 0;
    const inpObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.interactionId && entry.duration > maxInp) {
          maxInp = entry.duration;
          const target = entry.target?.tagName ? entry.target.tagName.toLowerCase() : entry.name;
          emitVital("INP", maxInp, target);
        }
      }
    });
    inpObs.observe({ type: "event", durationThreshold: 40, buffered: true });
  } catch {}

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      ["LCP", "INP", "CLS", "TTFB"].forEach(beacon);
    }
  });
}
