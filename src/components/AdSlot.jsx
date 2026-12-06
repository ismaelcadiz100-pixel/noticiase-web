import { useEffect, useState, useRef } from "react";
import { useConsent } from "../context/ConsentContext.jsx";

let cachedAdsConfig = null;
let pendingConfigPromise = null;

function fetchAdsConfig() {
  if (cachedAdsConfig) return Promise.resolve(cachedAdsConfig);
  if (!pendingConfigPromise) {
    pendingConfigPromise = fetch("/ads.config.json")
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((cfg) => {
        cachedAdsConfig = cfg || { enabled: false };
        return cachedAdsConfig;
      })
      .catch(() => ({ enabled: false }));
  }
  return pendingConfigPromise;
}

export function AdSlot({ slotKey = "midFeedDesktop" }) {
  const { consent } = useConsent();
  const [slot, setSlot] = useState(null);
  const [inView, setInView] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchAdsConfig().then((cfg) => {
      if (!active || !cfg?.enabled) return;
      if (cfg.requireAepdConsent && !consent?.ads) return;
      const def = cfg.slots?.[slotKey];
      if (!def?.adsterraKey || def.adsterraKey === "PENDIENTE_DE_PUBLICACION") return;
      if (def.minViewportWidth && window.innerWidth < def.minViewportWidth) return;
      if (def.maxViewportWidth && window.innerWidth > def.maxViewportWidth) return;
      setSlot({ ...def, rootMargin: cfg.lazyRootMargin || "300px" });
    });
    return () => {
      active = false;
    };
  }, [slotKey, consent?.ads]);

  useEffect(() => {
    if (!slot || !containerRef.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: slot.rootMargin || "300px" }
    );
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [slot]);

  if (!slot) return null;

  return (
    <aside
      ref={containerRef}
      aria-label="Espacio publicitario"
      className="my-6 rounded-lg border p-3 flex flex-col items-center justify-center"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        minHeight: `${(slot.minHeightPx || 90) + 32}px`,
      }}
    >
      <span className="font-mono text-[9px] uppercase tracking-widest mb-1.5" style={{ color: "var(--text-muted)" }}>
        {slot.label || "Publicidad"}
      </span>
      <div
        style={{
          width: slot.width ? `${slot.width}px` : "100%",
          maxWidth: "100%",
          minHeight: `${slot.minHeightPx || 90}px`,
        }}
        data-ad-slot={inView ? slot.adsterraKey : undefined}
      />
    </aside>
  );
}
