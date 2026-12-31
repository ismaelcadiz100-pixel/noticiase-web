/**
 * Usuarios activos en noticiase.xyz (contador real, sin cookies ni almacenamiento).
 * Ruta de zona: noticiase.xyz/api/presence (WebSocket). Cada página VISIBLE abre UNA conexión;
 * el contador es el número de conexiones abiertas ahora (una persona = una pestaña visible,
 * aunque compartan wifi o modelo de móvil). Los robots sin JavaScript no abren WebSocket.
 * La IP solo se usa, como huella con sal diaria en memoria, para limitar abusos (tope por IP).
 * Las conexiones muertas (móvil sin red, pestaña congelada) se descartan solas: el cliente manda
 * «ping» cada 25 s (respuesta automática, sin despertar el objeto) y se purga lo que lleva 75 s mudo.
 */
const ORIGINS = new Set(["https://noticiase.xyz", "https://www.noticiase.xyz"]);
const MAX_SOCKETS = 3000;
const MAX_PER_IP = 10;
const STALE_MS = 75_000;
const SWEEP_MS = 20_000;
const BROADCAST_MS = 500;

export class Presence {
  constructor(ctx) {
    this.ctx = ctx;
    this.lastSent = -1;
    // «ping» → «pong» sin despertar el objeto; deja marca de tiempo para detectar conexiones muertas.
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  alive() {
    const now = Date.now();
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== 1) continue;
      const a = ws.deserializeAttachment() || {};
      const last = Math.max(a.t || 0, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0);
      if (now - last > STALE_MS) {
        try { ws.close(1001, "inactiva"); } catch {}
      } else out.push(ws);
    }
    return out;
  }

  async fetch(request) {
    const h = request.headers.get("X-Person") || "";
    const id = (new URL(request.url).searchParams.get("id") || "").replace(/[^a-f0-9]/gi, "").slice(0, 32) || crypto.randomUUID();
    // Una recarga o reconexión de la misma pestaña (mismo id) sustituye a la conexión anterior: no suma.
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.deserializeAttachment()?.id === id) { try { ws.close(1000, "sustituida"); } catch {} }
    }
    const all = this.alive().filter((ws) => ws.deserializeAttachment()?.id !== id);
    if (all.length >= MAX_SOCKETS) return new Response("lleno", { status: 503 });
    let mine = 0;
    for (const ws of all) if (ws.deserializeAttachment()?.h === h) mine++;
    if (mine >= MAX_PER_IP) return new Response("demasiadas", { status: 429 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ h, id, t: Date.now() });
    pair[1].send(JSON.stringify({ online: all.length + 1 }));
    await this.schedule(BROADCAST_MS);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async schedule(ms) {
    const at = Date.now() + ms;
    const cur = await this.ctx.storage.getAlarm();
    if (cur === null || cur > at) await this.ctx.storage.setAlarm(at);
  }

  async alarm() {
    const live = this.alive();
    if (live.length !== this.lastSent) {
      this.lastSent = live.length;
      const msg = JSON.stringify({ online: live.length });
      for (const ws of live) {
        try { ws.send(msg); } catch {}
      }
    }
    if (live.length > 0) await this.schedule(SWEEP_MS);
    else this.lastSent = -1;
  }

  async webSocketMessage(ws) {
    const a = ws.deserializeAttachment() || {};
    ws.serializeAttachment({ ...a, t: Date.now() });
  }

  async webSocketClose(ws, code) {
    try { ws.close(code && code !== 1005 && code !== 1006 ? code : 1000); } catch {}
    await this.schedule(BROADCAST_MS);
  }

  async webSocketError() {
    await this.schedule(BROADCAST_MS);
  }
}

async function person(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${day}|${ip}`));
  return [...new Uint8Array(buf).slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(request, env) {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Se necesita WebSocket", { status: 426 });
    if (!ORIGINS.has(request.headers.get("Origin") || "")) return new Response("origen no permitido", { status: 403 });
    const stub = env.PRESENCE.get(env.PRESENCE.idFromName("global"));
    const req = new Request(request);
    req.headers.set("X-Person", await person(request));
    return stub.fetch(req);
  },
};
