import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";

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
 * Usuarios activos ahora mismo en TODA la web (un solo total, no por página) y, al pulsar la pastilla,
 * lo que pasa en conjunto: páginas que se están viendo y entradas, salidas y pico de hoy.
 * Abre una única conexión WebSocket mientras la pestaña está visible. Todo es agregado y anónimo.
 */
export default function ActiveUsers() {
  const { pathname } = useLocation();
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const wsRef = useRef(null);
  const pillRef = useRef(null);
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  // El panel se cierra al pulsar en cualquier otro sitio de la pantalla (o con Escape).
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (pillRef.current && pillRef.current.contains(e.target)) return; // la pastilla ya alterna sola
      setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === 1) {
      try { ws.send(JSON.stringify({ p: pathname })); } catch {}
    }
  }, [pathname]);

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
        wsRef.current = null;
      }
    };
    const connect = () => {
      if (stopped || ws || document.visibilityState !== "visible") return;
      const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
      const p = encodeURIComponent(pathRef.current);
      let sock;
      try {
        sock = new WebSocket(`${proto}//${window.location.host}${URL_WS}?id=${FALLBACK_ID}&p=${p}`);
      } catch {
        return;
      }
      ws = sock;
      wsRef.current = sock;
      lastHeard = Date.now();
      sock.onmessage = (e) => {
        lastHeard = Date.now();
        if (e.data === "pong") return;
        try {
          const d = JSON.parse(e.data);
          if (Number.isFinite(d?.online) && d.online >= 0) { setData(d); tries = 0; }
        } catch {}
      };
      sock.onclose = () => {
        if (ws !== sock) return;
        ws = null;
        wsRef.current = null;
        clearInterval(beat);
        if (stopped || document.visibilityState !== "visible") return;
        tries += 1;
        retry = setTimeout(connect, Math.min(60000, 1000 * 2 ** Math.min(tries, 6)));
      };
      clearInterval(beat);
      beat = setInterval(() => {
        if (!ws) return;
        if (Date.now() - lastHeard > 65000) { // sin respuesta: la conexión murió en silencio
          const dead = ws;
          close();
          try { dead.close(); } catch {}
          connect();
          return;
        }
        try { ws.send("ping"); } catch {}
      }, 25000);
    };
    const hide = () => { setData(null); close(); };
    const show = () => { tries = 0; if (!ws) connect(); };
    const onVis = () => (document.visibilityState === "visible" ? show() : close());
    connect();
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

  if (data === null) return null;
  const n = (v) => Number(v || 0).toLocaleString("es-ES");
  const online = data.online;
  return (
    <div className="fixed left-3 bottom-20 md:bottom-3 z-[60] print:hidden pointer-events-none">
      {open && (
        <div
          className="pointer-events-auto mb-2 w-72 max-w-[85vw] rounded-xl border p-3 shadow-lg text-xs"
          style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
          role="region"
          aria-label="Actividad en vivo de la web"
        >
          <p className="font-mono font-bold uppercase mb-2">En vivo · toda la web</p>
          <ul className="space-y-1 mb-3">
            {(data.pages || []).map(([path, count]) => (
              <li key={path} className="flex justify-between gap-3">
                <span className="truncate">{path === "/" ? "Portada" : path}</span>
                <strong>{n(count)}</strong>
              </li>
            ))}
          </ul>
          <p className="font-mono font-bold uppercase mb-1">Hoy</p>
          <p>
            {n(data.hoy?.entradas)} entradas · {n(data.hoy?.salidas)} salidas · pico de {n(data.hoy?.pico)}
          </p>
          <p className="mt-2 opacity-70">Datos reales y anónimos, en conjunto.</p>
        </div>
      )}
      <button
        ref={pillRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-full border shadow font-mono text-[11px] font-bold uppercase cursor-pointer"
        style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
        title="Personas conectadas ahora mismo a toda la web. Pulsa para ver más."
      >
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-60 animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-green-600" />
        </span>
        {n(online)} {online === 1 ? "usuario activo" : "usuarios activos"}
      </button>
    </div>
  );
}
