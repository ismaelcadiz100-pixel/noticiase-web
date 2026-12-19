import { useEffect, useRef, useState } from "react";
import { useConsent } from "../context/ConsentContext.jsx";
import { HILLTOP_SLOTS, loadAdsConfig, resolveHilltopScripts, resolveHilltopSlot } from "../lib/adConfig.js";

const ADS_ENABLED = import.meta.env?.VITE_ADS_ENABLED === "true";
const MOBILE_QUERY = "(max-width: 767px)";

/** Crea el script multitag igual que el código de HilltopAds, pero sin script en línea (CSP). */
function createMultitagScript(id, src) {
  const script = document.createElement("script");
  script.id = id;
  script.settings = {};
  script.src = src;
  script.async = true;
  script.referrerPolicy = "no-referrer-when-downgrade";
  return script;
}

/**
 * Los marcos que insertan los anuncios llegan sin «title» (fallo de accesibilidad WCAG 4.1.2):
 * se les pone «Publicidad» en cuanto aparecen. No cambia el anuncio.
 */
function labelAdFrames(root) {
  const frames = root.tagName === "IFRAME" ? [root] : root.querySelectorAll?.("iframe") || [];
  for (const f of frames) if (!f.getAttribute("title")) f.setAttribute("title", "Publicidad");
}

function watchAdFrames() {
  labelAdFrames(document.body);
  const obs = new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 1) labelAdFrames(n);
  });
  obs.observe(document.body, { childList: true, subtree: true });
  return obs;
}

/**
 * In-page push y video slider de HilltopAds. Se cargan una vez por visita y solo
 * después de aceptar la publicidad; si se retira el consentimiento, se recarga la página.
 */
export function HilltopGlobalScripts() {
  const { consent } = useConsent();
  const injected = useRef(false);

  useEffect(() => {
    if (!ADS_ENABLED) return undefined;
    if (consent?.ads !== true) {
      if (injected.current) window.location.reload();
      return undefined;
    }
    let cancelled = false;
    const frameObserver = watchAdFrames();
    loadAdsConfig().then((config) => {
      if (cancelled) return;
      for (const { name, src } of resolveHilltopScripts(config, { consentGranted: true })) {
        const id = `hilltop-${name}`;
        if (document.getElementById(id)) continue;
        document.body.appendChild(createMultitagScript(id, src));
        injected.current = true;
      }
    });
    return () => {
      cancelled = true;
      frameObserver.disconnect();
    };
  }, [consent?.ads]);

  return null;
}

/**
 * Hueco de banner de HilltopAds con tamaño reservado desde el primer pintado (sin saltos),
 * rotulado «Publicidad». Los formatos solo móvil no se montan en pantallas grandes.
 */
export function HilltopSlot({ name, className = "" }) {
  const { consent } = useConsent();
  const spec = HILLTOP_SLOTS[name];
  const [isMobile] = useState(() => typeof window !== "undefined" && window.matchMedia?.(MOBILE_QUERY).matches === true);
  const [failed, setFailed] = useState(false);
  const [near, setNear] = useState(false);
  const box = useRef(null);
  const show = ADS_ENABLED && consent?.ads === true && !!spec && (!spec.mobileOnly || isMobile) && !failed;

  // El hueco ocupa su sitio desde el principio, pero el anuncio se pide cuando el lector
  // se acerca (unas dos pantallas antes): la página carga antes y el anuncio se ve de verdad.
  useEffect(() => {
    if (!show || near) return undefined;
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "1200px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [show, near]);

  useEffect(() => {
    if (!show || !near) return undefined;
    let cancelled = false;
    loadAdsConfig().then((config) => {
      if (cancelled || !box.current) return;
      const slot = resolveHilltopSlot(config, name, { consentGranted: true });
      if (!slot) {
        setFailed(true);
        return;
      }
      box.current.replaceChildren(createMultitagScript(`hilltop-slot-${name}-${Date.now()}`, slot.src));
    });
    return () => {
      cancelled = true;
      box.current?.replaceChildren();
    };
  }, [show, near, name]);

  if (!show) return null;
  return (
    <div data-ad-label="Publicidad" className={`my-6 flex flex-col items-center ${className}`}>
      <span className="font-mono text-[10px] uppercase tracking-widest mb-1" style={{ color: "var(--text-muted)" }}>
        Publicidad
      </span>
      <div
        ref={box}
        data-no-popunder
        className="ad-slot-box"
        style={{ width: spec.width, height: spec.height, maxWidth: "100%", overflow: "hidden" }}
      />
    </div>
  );
}
