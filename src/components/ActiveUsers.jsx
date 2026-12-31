import { useEffect, useState } from "react";

const URL_WS = "/api/presence";

/**
 * Usuarios activos ahora mismo en TODA la web (un solo total, no por página).
 * Abre una única conexión WebSocket mientras la pestaña está visible; no usa cookies ni
 * almacenamiento del navegador. El servidor cuenta personas distintas conectadas y no guarda nada.
 */
export default function ActiveUsers() {
  const [online, setOnline] = useState(null);

  useEffect(() => {
    if (typeof WebSocket === "undefined") return undefined;
    let ws = null;
    let retry = null;
    let tries = 0;
    let stopped = false;

    const close = () => {
      clearTimeout(retry);
      if (ws) {
        ws.onclose = null;
        try { ws.close(); } catch {}
        ws = null;
      }
    };
    const open = () => {
      if (stopped || ws || document.visibilityState !== "visible") return;
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      try {
        ws = new WebSocket(`${proto}//${window.location.host}${URL_WS}`);
      } catch {
        return;
      }
      ws.onmessage = (e) => {
        try {
          const n = JSON.parse(e.data)?.online;
          if (Number.isFinite(n) && n >= 0) { setOnline(n); tries = 0; }
        } catch {}
      };
      ws.onclose = () => {
        ws = null;
        if (stopped || document.visibilityState !== "visible") return;
        tries += 1;
        if (tries > 6) return;
        retry = setTimeout(open, Math.min(60000, 2000 * 2 ** tries));
      };
    };
    const onVis = () => {
      if (document.visibilityState === "visible") { tries = 0; open(); }
      else { close(); }
    };
    open();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVis);
      close();
    };
  }, []);

  if (online === null) return null;
  return (
    <div
      className="pointer-events-none fixed left-3 bottom-20 md:bottom-3 z-[60] inline-flex items-center gap-2 px-3 py-1.5 rounded-full border shadow font-mono text-[11px] font-bold uppercase print:hidden"
      style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
      role="status"
      aria-live="polite"
      title="Personas conectadas ahora mismo a toda la web"
    >
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-60 animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-green-600" />
      </span>
      {online.toLocaleString("es-ES")} {online === 1 ? "usuario activo" : "usuarios activos"}
    </div>
  );
}
