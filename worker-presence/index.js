/**
 * Usuarios activos en noticiase.xyz (contador real, sin cookies ni almacenamiento).
 * Ruta de zona: noticiase.xyz/api/presence (WebSocket). Cada pestaña visible abre UNA conexión
 * (1 petición, no un latido continuo) y el servidor cuenta personas distintas conectadas ahora.
 * La huella es un hash con sal diaria de IP+navegador, vive solo en memoria de la conexión
 * y no se guarda en disco. Los robots que no ejecutan JavaScript no abren WebSocket.
 */
const ORIGINS = new Set(["https://noticiase.xyz", "https://www.noticiase.xyz"]);
const MAX_SOCKETS = 3000;
const MAX_PER_PERSON = 4;

export class Presence {
  constructor(ctx) {
    this.ctx = ctx;
  }

  count() {
    const seen = new Set();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (a && a.h) seen.add(a.h);
    }
    return seen.size;
  }

  async fetch(request) {
    const h = request.headers.get("X-Person") || "";
    const all = this.ctx.getWebSockets();
    if (all.length >= MAX_SOCKETS) return new Response("lleno", { status: 503 });
    let mine = 0;
    for (const ws of all) if (ws.deserializeAttachment()?.h === h) mine++;
    if (mine >= MAX_PER_PERSON) return new Response("demasiadas", { status: 429 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ h });
    pair[1].send(JSON.stringify({ online: this.count() }));
    await this.schedule();
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async schedule() {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + 2000);
  }

  async alarm() {
    const msg = JSON.stringify({ online: this.count() });
    for (const ws of this.ctx.getWebSockets()) {
      try { ws.send(msg); } catch {}
    }
  }

  async webSocketMessage(ws, message) {
    if (message === "ping") ws.send("pong");
  }

  async webSocketClose(ws, code) {
    try { ws.close(code || 1000); } catch {}
    await this.schedule();
  }

  async webSocketError() {
    await this.schedule();
  }
}

async function person(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "";
  const ua = request.headers.get("User-Agent") || "";
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${day}|${ip}|${ua}`));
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
