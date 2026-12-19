import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { RefreshCw } from "lucide-react";
import { fetchMeta } from "../lib/newsApi.js";

const CHECK_EVERY_MS = 10 * 60 * 1000;

/**
 * Aviso «Hay titulares nuevos»: si el lector deja la web abierta (o vuelve a la pestaña)
 * y mientras tanto se ha publicado una actualización, se le ofrece recargar con un toque.
 * Solo consulta /data/meta.json de la propia web; no usa cookies ni servicios externos.
 */
export default function LiveUpdatesPill() {
  const { pathname } = useLocation();
  const baseline = useRef(null);
  const [fresh, setFresh] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    const check = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      try {
        const meta = await fetchMeta({ force: baseline.current !== null });
        const t = Date.parse(meta?.updatedAt || "");
        if (!Number.isFinite(t)) return;
        if (baseline.current === null) baseline.current = t;
        else if (t > baseline.current && !cancelled) setFresh(true);
      } catch {}
    };
    check();
    timer = setInterval(check, CHECK_EVERY_MS);
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // La portada tiene su propio aviso, que además recarga los titulares sin recargar la página.
  if (!fresh || pathname === "/") return null;
  return (
    <div className="fixed left-1/2 -translate-x-1/2 top-3 z-[70]" role="status">
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-full bg-brand text-white font-mono text-xs font-bold uppercase shadow-lg cursor-pointer"
      >
        <RefreshCw className="w-4 h-4" aria-hidden="true" /> Hay titulares nuevos · Ver
      </button>
    </div>
  );
}
