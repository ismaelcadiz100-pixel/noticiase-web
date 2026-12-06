import { useEffect, useState, useRef, useMemo } from "react";
import { useConsent } from "../context/ConsentContext.jsx";

let cachedAdsConfig = null;
let pendingConfigPromise = null;

function fetchAdsConfig() {
  if (cachedAdsConfig) return Promise.resolve(cachedAdsConfig);
  if (!pendingConfigPromise) {
    pendingConfigPromise = fetch("/ads.config.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { enabled: false }))
      .then((cfg) => {
        cachedAdsConfig = cfg || { enabled: false };
        return cachedAdsConfig;
      })
      .catch(() => ({ enabled: false }));
  }
  return pendingConfigPromise;
}

function isValidAdsterraUrl(url) {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && parsed.hostname.endsWith("bauval.org");
  } catch {
    return false;
  }
}

export function AdSlot({ slotKey = "midFeedDesktop" }) {
  const { consent } = useConsent();
  const [slot, setSlot] = useState(null);
  const [inView, setInView] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchAdsConfig().then((cfg) => {
      if (!active || !cfg?.enabled) {
        setSlot(null);
        return;
      }
      if (cfg.requireAepdConsent && !consent?.ads) {
        setSlot(null);
        return;
      }
      const def = cfg.slots?.[slotKey];
      if (!def?.adsterraKey || !isValidAdsterraUrl(def.scriptSrc)) {
        setSlot(null);
        return;
      }
      if (def.minViewportWidth && window.innerWidth < def.minViewportWidth) {
        setSlot(null);
        return;
      }
      if (def.maxViewportWidth && window.innerWidth > def.maxViewportWidth) {
        setSlot(null);
        return;
      }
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

  const srcDoc = useMemo(() => {
    if (!slot || !inView) return "";
    const w = Number(slot.width) || 300;
    const h = Number(slot.height) || 250;
    const key = String(slot.adsterraKey).replace(/[^a-zA-Z0-9_-]/g, "");
    const src = String(slot.scriptSrc).replace(/"/g, "&quot;");
    return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center;width:${w}px;height:${h}px;}</style></head><body><script>var atOptions={'key':'${key}','format':'iframe','height':${h},'width':${w},'params':{}};</script><script data-cfasync="false" src="${src}"></script></body></html>`;
  }, [slot, inView]);

  if (!slot) return null;

  const boxWidth = Number(slot.width) || 300;
  const boxHeight = Number(slot.height) || slot.minHeightPx || 90;

  return (
    <aside
      ref={containerRef}
      aria-label="Espacio publicitario"
      className="my-6 rounded-lg border p-3 flex flex-col items-center justify-center overflow-hidden"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        minHeight: `${boxHeight + 34}px`,
      }}
    >
      <span className="font-mono text-[9px] uppercase tracking-widest mb-1.5" style={{ color: "var(--text-muted)" }}>
        {slot.label || "Publicidad"}
      </span>
      <div
        style={{
          width: `${boxWidth}px`,
          maxWidth: "100%",
          height: `${boxHeight}px`,
          minHeight: `${boxHeight}px`,
          overflow: "hidden",
        }}
      >
        {inView && (
          <iframe
            title={slot.label || "Publicidad"}
            srcDoc={srcDoc}
            width={boxWidth}
            height={boxHeight}
            scrolling="no"
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            style={{
              border: 0,
              width: "100%",
              height: `${boxHeight}px`,
              display: "block",
              overflow: "hidden",
            }}
          />
        )}
      </div>
    </aside>
  );
}
