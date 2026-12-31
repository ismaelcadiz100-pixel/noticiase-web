import { useEffect, useState } from "react";

const URL_WS = "/api/presence";

// Id aleatorio por pestaña (sessionStorage: desaparece al cerrarla). Solo sirve para que recargar
// la página no cuente como otra persona. No identifica a nadie ni se usa fuera del contador.
function tabId() {
  try {
    let id = sessionStorage.getItem("nse-tab");
    if (!/^[a-f0-9]{16}$/.test(id || "")) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
      sessionStorage.setItem("nse-tab", id);
    }
    return id;
  } catch {
    return Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
  }
}
const FALLBACK_ID = tabId();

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
    let beat = null;
    let tries = 0;
    let lastHeard = 0;
    let stopped = false;

    const close = () => {
      clearTimeout(retry);
      clearInterval(beat);
      if (ws) {
        ws.onclose = null;
        ws.onmessage = null;
        try { ws.close(1000); } catch {}
        ws = null;
      }
    };
    const open = () => {
      if (stopped || ws || document.visibilityState !== "visible") return;
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      let sock;
      try {
        sock = new WebSocket(`${proto}//${window.location.host}${URL_WS}?id=${FALLBACK_ID}`);
      } catch {
        return;
      }
      ws = sock;
      lastHeard = Date.now();
      sock.onmessage = (e) => {
        lastHeard = Date.now();
        if (e.data === "pong") return;
        try {
          const n = JSON.parse(e.data)?.online;
          if (Number.isFinite(n) && n >= 0) { setOnline(n); tries = 0; }
        } catch {}
      };
      sock.onclose = () => {
        if (ws !== sock) return;
        ws = null;
        clearInterval(beat);
        if (stopped || document.visibilityState !== "visible") return;
        tries += 1;
        retry = setTimeout(open, Math.min(60000, 1000 * 2 ** Math.min(tries, 6)));
      };
      // Latido ligero («ping» → «pong» automático): detecta redes caídas y mantiene viva la conexión.
      clearInterval(beat);
      beat = setInterval(() => {
        if (!ws) return;
        if (Date.now() - lastHeard > 65000) { // sin respuesta: la conexión murió en silencio
          const dead = ws;
          close();
          try { dead.close(); } catch {}
          open();
          return;
        }
        try { ws.send("ping"); } catch {}
      }, 25000);
    };
    const hide = () => { setOnline(null); close(); };
    const show = () => { tries = 0; if (!ws) open(); };
    const onVis = () => (document.visibilityState === "visible" ? show() : close());
    open();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    window.addEventListener("online", show);
    window.addEventListener("focus", show);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      window.removeEventListener("online", show);
      window.removeEventListener("focus", show);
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
