/**
 * RUM de Core Web Vitals con consentimiento explícito de analítica.
 * No observa métricas ni emite beacons antes de que la persona acepte analítica.
 * Si retira el consentimiento, desconecta observadores y elimina el estado en memoria.
 */

const vitalsStore = {
  LCP: null,
  INP: null,
  CLS: 0,
  TTFB: null,
  loafScript: "",
};

let activeCleanup = null;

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

/**
 * Detiene completamente RUM. Esta función también se usa al retirar el
 * consentimiento de analítica para que no queden observers ni sendBeacon activos.
 */
export function stopRumTelemetry() {
  if (activeCleanup) {
    const cleanup = activeCleanup;
    activeCleanup = null;
    cleanup();
  }
  if (typeof window !== "undefined") {
    window.__noticiaseRumInitialized = false;
    delete window.__noticiaseVitals;
  }
  vitalsStore.LCP = null;
  vitalsStore.INP = null;
  vitalsStore.CLS = 0;
  vitalsStore.TTFB = null;
  vitalsStore.loafScript = "";
}

/** Inicializa telemetría solo desde la rama de consentimiento analítico aceptado. */
export function initRumTelemetry() {
  if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") return undefined;
  if (window.__noticiaseRumInitialized) return () => stopRumTelemetry();

  window.__noticiaseRumInitialized = true;
  window.__noticiaseVitals = { ...vitalsStore };
  const sampled = Math.random() < 0.2;
  const sent = new Set();
  const observers = [];
  let active = true;

  function beacon(name) {
    if (!active || !sampled || sent.has(name) || !vitalsStore[name]) return;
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

  function observe(type, options, callback) {
    try {
      const observer = new PerformanceObserver(callback);
      observer.observe({ type, ...options });
      observers.push(observer);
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
  observe("largest-contentful-paint", { buffered: true }, (list) => {
    const entries = list.getEntries();
    const last = entries[entries.length - 1];
    if (last) {
      const target = last.element?.tagName ? last.element.tagName.toLowerCase() : "element";
      emitVital("LCP", last.startTime, target);
    }
  });

  // CLS (session window)
  let clsValue = 0;
  observe("layout-shift", { buffered: true }, (list) => {
    for (const entry of list.getEntries()) {
      if (!entry.hadRecentInput) {
        clsValue += entry.value;
        emitVital("CLS", clsValue);
      }
    }
  });

  // Long Animation Frames (LoAF) attribution for INP
  if (PerformanceObserver.supportedEntryTypes?.includes("long-animation-frame")) {
    observe("long-animation-frame", { buffered: true }, (list) => {
      for (const entry of list.getEntries()) {
        const script = entry.scripts?.[0];
        if (script?.sourceURL) {
          vitalsStore.loafScript = script.sourceURL.split("/").pop().slice(0, 80);
        }
      }
    });
  }

  // INP (máxima duración de interacción observada)
  let maxInp = 0;
  observe("event", { durationThreshold: 40, buffered: true }, (list) => {
    for (const entry of list.getEntries()) {
      if (entry.interactionId && entry.duration > maxInp) {
        maxInp = entry.duration;
        const target = entry.target?.tagName ? entry.target.tagName.toLowerCase() : entry.name;
        emitVital("INP", maxInp, target);
      }
    }
  });

  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      ["LCP", "INP", "CLS", "TTFB"].forEach(beacon);
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  const cleanup = () => {
    if (!active) return;
    active = false;
    for (const observer of observers) observer.disconnect();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (window.__noticiaseRumInitialized) window.__noticiaseRumInitialized = false;
    delete window.__noticiaseVitals;
  };
  activeCleanup = cleanup;
  return cleanup;
}
