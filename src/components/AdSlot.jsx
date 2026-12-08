import { useEffect, useState, useRef } from "react";
import { Link } from "react-router";
import { useConsent } from "../context/ConsentContext.jsx";

const ADSTERRA_UNITS = {
  desktopHorizontal: {
    width: 728,
    height: 90,
    key: "a5d9d86f73d3843ddf14e2eb337175f6",
    scriptSrc: "https://bauval.org/22/a5d9d86f73d3843ddf14e2eb337175f6",
  },
  mobileHorizontal: {
    width: 320,
    height: 50,
    key: "b5a67d69e7b0a28f8b306f5ff93ae7eb",
    scriptSrc: "https://bauval.org/22/b5a67d69e7b0a28f8b306f5ff93ae7eb",
  },
  rectangle: {
    width: 300,
    height: 250,
    key: "41bc725c1d40dbcdb00d834ca6919d56",
    scriptSrc: "https://bauval.org/22/41bc725c1d40dbcdb00d834ca6919d56",
  },
};

export function AdSlot({ variant = "horizontal", slotKey = "", placementId = "ad" }) {
  const { consent, acceptAll } = useConsent();
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );
  const [inView, setInView] = useState(false);
  const [blockedFallback, setBlockedFallback] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          obs.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [placementId, slotKey]);

  if (slotKey === "midFeedDesktop" && !isDesktop) return null;
  if (slotKey === "midFeedMobile" && isDesktop) return null;

  // Respeto estricto AEPD: cero peticiones antes o en caso de rechazo
  if (consent?.ads === false) return null;

  const isRect =
    variant === "rectangle" ||
    variant === "infeedCard" ||
    variant === "sidebar" ||
    slotKey === "sidebarCard";

  const unit = isRect
    ? ADSTERRA_UNITS.rectangle
    : isDesktop
      ? ADSTERRA_UNITS.desktopHorizontal
      : ADSTERRA_UNITS.mobileHorizontal;

  const frameUrl = `/ad-frame/?key=${unit.key}&w=${unit.width}&h=${unit.height}&src=${encodeURIComponent(unit.scriptSrc)}&id=${encodeURIComponent(placementId || slotKey || "slot")}`;

  const wrapperClass =
    variant === "infeedCard"
      ? "rounded-xl border p-3 flex flex-col items-center justify-center overflow-hidden min-h-[296px]"
      : variant === "sidebar"
        ? "border-t p-3 flex flex-col items-center justify-center overflow-hidden"
        : variant === "compactRow"
          ? "border-b py-2.5 px-3 flex flex-col items-center justify-center overflow-hidden"
          : "my-5 rounded-xl border py-2.5 px-3 flex flex-col items-center justify-center overflow-hidden";

  return (
    <aside
      ref={containerRef}
      aria-label="Espacio publicitario"
      className={wrapperClass}
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
      }}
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
          onClick={acceptAll}
          className="font-mono text-[11px] underline py-2 cursor-pointer text-center"
          style={{ color: "var(--text-secondary)" }}
        >
          Aceptar cookies para activar espacios patrocinados
        </button>
      ) : blockedFallback ? (
        <Link
          to="/actualidad"
          className="flex items-center justify-center text-center px-3 font-mono text-[11px] hover:underline"
          style={{
            width: `${unit.width}px`,
            maxWidth: "100%",
            height: `${unit.height}px`,
            color: "var(--text-secondary)",
          }}
        >
          NOTICIASE 24 H · Lee nuestras crónicas y guías de Redacción Propia sin muros de pago →
        </Link>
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
              key={`${placementId}-${unit.key}`}
              title={`Publicidad ${placementId}`}
              src={frameUrl}
              width={unit.width}
              height={unit.height}
              scrolling="no"
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
              referrerPolicy="origin-when-cross-origin"
              onError={() => setBlockedFallback(true)}
              style={{
                border: 0,
                width: "100%",
                height: `${unit.height}px`,
                display: "block",
                overflow: "hidden",
              }}
            />
          )}
        </div>
      )}
    </aside>
  );
}
