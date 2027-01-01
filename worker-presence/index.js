/**
 * Usuarios activos en noticiase.xyz (contador real, sin cookies ni almacenamiento).
 * Ruta de zona: noticiase.xyz/api/presence (WebSocket). Cada página VISIBLE abre UNA conexión;
 * el contador es el número de conexiones abiertas ahora (una persona = una pestaña visible,
 * aunque compartan wifi o modelo de móvil). Los robots sin JavaScript no abren WebSocket.
 * La IP solo se usa, como huella con sal diaria en memoria, para limitar abusos (tope por IP).
 * Las conexiones muertas (móvil sin red, pestaña congelada) se descartan solas: el cliente manda
 * «ping» cada 25 s (respuesta automática, sin despertar el objeto) y se purga lo que lleva 75 s mudo.
 * Además del total, cuenta en conjunto y de forma anónima: qué páginas se están viendo ahora y, por día
 * (hora de Madrid), entradas, salidas y pico de usuarios. Una «entrada» es una pestaña nueva y una «salida»
 * es una que no vuelve en 60 s (cambiar de pestaña o recargar no cuenta). No se sigue a personas.
 */
const ORIGINS = new Set(["https://noticiase.xyz", "https://www.noticiase.xyz"]);
const MAX_SOCKETS = 3000;
const MAX_PER_IP = 10;
const STALE_MS = 75_000;
const SWEEP_MS = 20_000;
const BROADCAST_MS = 500;
const EXIT_GRACE_MS = 60_000;
const MAX_PAGES = 6;

function cleanPath(p) {
  if (typeof p !== "string") return "/";
  const q = p.split(/[?#]/)[0].slice(0, 120);
  return q.startsWith("/") ? q.replace(/[^\w\-./%~áéíóúñÁÉÍÓÚÑ]/g, "") || "/" : "/";
}

function madridDay() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Madrid" }).format(new Date());
}

export class Presence {
  constructor(ctx) {
    this.ctx = ctx;
    this.lastSent = "";
    this.stats = { d: madridDay(), ent: 0, sal: 0, pico: 0 };
    this.dirty = false;
    this.ctx.blockConcurrencyWhile(async () => {
      const saved = await this.ctx.storage.get("stats");
      if (saved && saved.d === this.stats.d) this.stats = saved;
    });
    // «ping» → «pong» sin despertar el objeto; deja marca de tiempo para detectar conexiones muertas.
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  roll() {
    const d = madridDay();
    if (this.stats.d !== d) {
      this.stats = { d, ent: 0, sal: 0, pico: 0 };
      this.dirty = true;
    }
  }

  snapshot(live) {
    this.roll();
    if (live.length > this.stats.pico) { this.stats.pico = live.length; this.dirty = true; }
    const pages = new Map();
    for (const ws of live) {
      const p = ws.deserializeAttachment()?.p || "/";
      pages.set(p, (pages.get(p) || 0) + 1);
    }
    const top = [...pages.entries()].sort((a, b) => b[1] - a[1]).slice(0, MAX_PAGES);
    return { online: live.length, pages: top, hoy: { entradas: this.stats.ent, salidas: this.stats.sal, pico: this.stats.pico } };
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
    let sustituye = false;
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.deserializeAttachment()?.id === id) { sustituye = true; try { ws.close(1000, "sustituida"); } catch {} }
    }
    const all = this.alive().filter((ws) => ws.deserializeAttachment()?.id !== id);
    if (all.length >= MAX_SOCKETS) return new Response("lleno", { status: 503 });
    let mine = 0;
    for (const ws of all) if (ws.deserializeAttachment()?.h === h) mine++;
    if (mine >= MAX_PER_IP) return new Response("demasiadas", { status: 429 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ h, id, t: Date.now(), p: cleanPath(new URL(request.url).searchParams.get("p")) });
    this.roll();
    if (await this.ctx.storage.get("dep:" + id)) await this.ctx.storage.delete("dep:" + id);
    else if (!sustituye) { this.stats.ent++; this.dirty = true; }
    pair[1].send(JSON.stringify(this.snapshot(this.alive())));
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
    const liveIds = new Set(live.map((ws) => ws.deserializeAttachment()?.id));
    const deps = await this.ctx.storage.list({ prefix: "dep:" });
    const now = Date.now();
    for (const [k, ts] of deps) {
      if (liveIds.has(k.slice(4))) await this.ctx.storage.delete(k);
      else if (now - ts > EXIT_GRACE_MS) {
        this.roll();
        this.stats.sal++;
        this.dirty = true;
        await this.ctx.storage.delete(k);
        deps.delete(k);
      }
    }
    const snap = this.snapshot(live);
    const msg = JSON.stringify(snap);
    if (msg !== this.lastSent) {
      this.lastSent = msg;
      for (const ws of live) {
        try { ws.send(msg); } catch {}
      }
    }
    if (this.dirty) { this.dirty = false; await this.ctx.storage.put("stats", this.stats); }
    const pending = [...deps.keys()].some((k) => !liveIds.has(k.slice(4)));
    if (live.length > 0 || pending) await this.schedule(SWEEP_MS);
    else this.lastSent = "";
  }

  async webSocketMessage(ws, message) {
    const a = ws.deserializeAttachment() || {};
    let p = a.p;
    if (typeof message === "string" && message.length < 300 && message[0] === "{") {
      try { p = cleanPath(JSON.parse(message).p); } catch {}
    }
    ws.serializeAttachment({ ...a, t: Date.now(), p });
    if (p !== a.p) await this.schedule(BROADCAST_MS);
  }

  async webSocketClose(ws, code) {
    const id = ws.deserializeAttachment()?.id;
    if (id) await this.ctx.storage.put("dep:" + id, Date.now());
    try { ws.close(code && code !== 1005 && code !== 1006 ? code : 1000); } catch {}
    await this.schedule(BROADCAST_MS);
  }

  async webSocketError(ws) {
    const id = ws?.deserializeAttachment?.()?.id;
    if (id) await this.ctx.storage.put("dep:" + id, Date.now());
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
