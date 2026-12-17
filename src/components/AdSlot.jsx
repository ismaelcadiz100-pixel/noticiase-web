import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useConsent } from "../context/ConsentContext.jsx";
import { resolveAdSlot } from "../lib/adConfig.js";

const ADS_ENABLED = import.meta.env?.VITE_ADS_ENABLED === "true";

export function AdSlot({ variant = "horizontal", slotKey = "", placementId = "ad" }) {
  const { consent, openPreferences } = useConsent();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );
  const [inView, setInView] = useState(false);
  const [blockedFallback, setBlockedFallback] = useState(false);
  const [adsConfig, setAdsConfig] = useState(null);
  const [configStatus, setConfigStatus] = useState("idle");
  const containerRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // No se consulta la configuración ni se contacta con terceros antes del opt-in publicitario.
  useEffect(() => {
    if (!ADS_ENABLED || consent?.ads !== true) {
      setAdsConfig(null);
      setConfigStatus("idle");
      setBlockedFallback(false);
      return undefined;
    }

    const controller = new AbortController();
    setConfigStatus("loading");
    setAdsConfig(null);
    setBlockedFallback(false);

    fetch("/ads.config.json", {
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("No se pudo leer la configuración publicitaria.");
        return response.json();
      })
      .then((config) => {
        if (controller.signal.aborted) return;
        setAdsConfig(config);
        setConfigStatus("ready");
      })
      .catch((error) => {
        if (controller.signal.aborted || error?.name === "AbortError") return;
        setAdsConfig(null);
        setConfigStatus("error");
      });

    return () => controller.abort();
  }, [consent?.ads]);

  // El marco publicitario está aislado (origen opaco) y pide aquí el consentimiento. Solo recibe un sí/no.
  useEffect(() => {
    if (!ADS_ENABLED) return undefined;
    const onMessage = (event) => {
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow) return;
      if (event.data?.type !== "noticiase-ad-ready") return;
      frame.contentWindow.postMessage({ type: "noticiase-ad-consent", ads: consent?.ads === true }, "*");
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [consent?.ads]);

  useEffect(() => {
    const target = containerRef.current;
    if (!target) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [placementId, slotKey]);

  const isRectangle = useMemo(
    () => variant === "rectangle" || variant === "infeedCard" || variant === "sidebar" || slotKey === "sidebarCard",
    [variant, slotKey]
  );
  // Móviles grandes y tabletas pequeñas (500–767 px): banner 468x60 en lugar del 320x50.
  const useTabletBanner =
    !isDesktop && !isRectangle && !slotKey && typeof window !== "undefined" && window.innerWidth >= 500;
  const unit = resolveAdSlot(adsConfig, {
    consentGranted: consent?.ads === true,
    isDesktop,
    isRectangle,
    named: useTabletBanner ? "tablet468x60" : slotKey,
  });

  // Fail closed: no call to the ad provider while disabled or without explicit consent.
  if (!ADS_ENABLED) return null;
  if (slotKey === "midFeedDesktop" && !isDesktop) return null;
  if (slotKey === "midFeedMobile" && isDesktop) return null;
  if (consent !== null && consent?.ads !== true) return null;

  const wrapperClass =
    variant === "infeedCard"
      ? "rounded-xl border p-3 flex flex-col items-center justify-center overflow-hidden min-h-[296px]"
      : variant === "sidebar"
        ? "border-t p-3 flex flex-col items-center justify-center overflow-hidden"
        : variant === "compactRow"
          ? "border-b py-2.5 px-3 flex flex-col items-center justify-center overflow-hidden"
          : "my-5 rounded-xl border py-2.5 px-3 flex flex-col items-center justify-center overflow-hidden";

  const showFallback = blockedFallback || configStatus === "error" || (configStatus === "ready" && !unit);
  const frameUrl = unit
    ? `/ad-frame/?key=${unit.key}&w=${unit.width}&h=${unit.height}&id=${encodeURIComponent(placementId || slotKey || "slot")}`
    : "";

  return (
    <aside
      ref={containerRef}
      aria-label="Espacio publicitario"
      className={wrapperClass}
      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
    >
      <span
        className="font-mono text-[9px] uppercase tracking-widest mb-1 select-none"
        style={{ color: "var(--text-muted)" }}
      >
        Publicidad
      </span>

      {consent === null ? (
        <button
          type="button"
          onClick={openPreferences}
          className="font-mono text-[11px] underline py-2 cursor-pointer text-center"
          style={{ color: "var(--text-secondary)" }}
        >
          Configurar cookies para ver publicidad
        </button>
      ) : showFallback ? (
        <Link
          to="/actualidad"
          className="flex items-center justify-center text-center px-3 font-mono text-[11px] hover:underline"
          style={{
            width: "300px",
            maxWidth: "100%",
            minHeight: "90px",
            color: "var(--text-secondary)",
          }}
        >
          NOTICIASE 24 H · Sigue leyendo nuestras noticias y guías de acceso abierto →
        </Link>
      ) : !unit ? (
        <span className="font-mono text-[11px] py-2" style={{ color: "var(--text-muted)" }} role="status">
          Preparando espacio publicitario…
        </span>
      ) : (
        <div
          style={{
            width: `${unit.width}px`,
            maxWidth: "100%",
            height: `${unit.height}px`,
            minHeight: `${unit.height}px`,
            overflow: "hidden",
          }}
        >
          {inView && (
            <iframe
              ref={frameRef}
              key={`${placementId}-${unit.key}`}
              title={`Publicidad ${placementId}`}
              src={frameUrl}
              width={unit.width}
              height={unit.height}
              scrolling="no"
              loading="lazy"
              sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
              referrerPolicy="strict-origin-when-cross-origin"
              onError={() => setBlockedFallback(true)}
              style={{ border: 0, width: "100%", height: `${unit.height}px`, display: "block", overflow: "hidden" }}
            />
          )}
        </div>
      )}
    </aside>
  );
}
