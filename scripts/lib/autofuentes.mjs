// Entrada automática de fuentes nuevas, sin intervención de Claude ni de nadie:
//  1. Cada titular de Google News trae el dominio de su medio. Los medios que aparecen a menudo y aún no se leen directamente son candidatos.
//  2. El sistema busca el RSS de cada candidato (etiqueta <link rel="alternate"> o rutas habituales), lo valida y lo pone «a prueba».
//  3. Tras PRUEBA_CICLOS lecturas (~2 días) se queda si aportó al menos MIN_NUEVAS noticias nuevas; si no, se descarta y se reintenta mucho más tarde.
//  4. Los temas del momento (los más repetidos en los titulares) se convierten en búsquedas de Google News temporales con caducidad.
//  Topes para no pasar del límite de Google ni alargar la compilación: MAX_AUTO_ACTIVAS fuentes directas y MAX_TEMAS búsquedas a la vez, MAX_SONDEOS comprobaciones por ciclo.
//  Todo lo que entra por aquí pasa por el control de fiabilidad como medio «C» (fuera de portada hasta que otro medio coincida), salvo los de referencia ya conocidos.
export const LIMITES = {
  MAX_SONDEOS: 20,
  MAX_AUTO_ACTIVAS: 150,
  MAX_TEMAS: 30,
  PRUEBA_CICLOS: 24,
  MIN_NUEVAS: 8,
  MIN_VISTAS: 3,
  REINTENTO_CICLOS: 168,
  TEMA_VIDA: 24,
  TEMA_PRUEBA: 6,
  TEMA_MIN_NUEVAS: 3,
  MAX_DOMINIOS: 2000,
  FALLOS_MAX: 12,
  SIN_NOVEDAD_MAX: 36,
};

const PLATAFORMAS = /(^|\.)(google|youtube|youtu|facebook|twitter|x|instagram|tiktok|linkedin|reddit|msn|yahoo|bing|apple|flipboard|pinterest|wikipedia|medium|substack|blogspot|wordpress)\.[a-z.]+$/;

export function emptyAuto() {
  return { version: 1, updatedAt: null, cycle: 0, dominios: {}, temas: {} };
}

export async function loadPublishedAuto({ baseUrl, fetchImpl = globalThis.fetch, log = console, attempts = 3 } = {}) {
  const root = String(baseUrl || "").replace(/\/+$/, "");
  if (!root || typeof fetchImpl !== "function") return emptyAuto();
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetchImpl(`${root}/data/fuentes-auto.json`, { signal: AbortSignal.timeout(15000), headers: { accept: "application/json", "user-agent": "NOTICIASE-archivo/1.0" } });
      if (res.status === 404) return emptyAuto();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data.dominios === "object" && typeof data.temas === "object") return { ...emptyAuto(), ...data };
      throw new Error("formato inesperado");
    } catch (err) {
      log.warn?.(`[auto] historial de fuentes automáticas no disponible (intento ${i + 1}/${attempts}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 500 * (i + 1)));
    }
  }
  return emptyAuto();
}

// Solo dominios públicos con nombre: nada de IP, localhost ni redes internas (la lista sale de datos externos).
export function dominioSeguro(valor) {
  try {
    const u = new URL(/^https?:\/\//i.test(valor) ? valor : `https://${valor}`);
    const h = u.hostname.toLowerCase();
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) return "";
    if (/^\d+(\.\d+)*$/.test(h) || /(^|\.)(local|localhost|internal|lan|home|corp|test|invalid|example)$/.test(h)) return "";
    if (PLATAFORMAS.test(h)) return "";
    return h.replace(/^www\./, "");
  } catch { return ""; }
}

export function anotarMedios(store, vistos, dominiosPorMedio) {
  for (const [nombre, cuenta] of vistos) {
    const dom = dominioSeguro(dominiosPorMedio.get(nombre) || "");
    if (!dom) continue;
    const d = store.dominios[dom] || (store.dominios[dom] = { medio: nombre, vistas: 0, estado: "nuevo" });
    d.vistas += cuenta;
    d.medio = nombre;
  }
}

export function descubrirRss(html, base) {
  const out = [];
  const re = /<link\b[^>]*>/gi;
  for (const tag of String(html || "").match(re) || []) {
    if (!/rel=["']?alternate/i.test(tag) || !/type=["']?application\/(rss|atom)\+xml/i.test(tag)) continue;
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    try { out.push(new URL(href.replace(/&amp;/g, "&"), base).toString()); } catch {}
  }
  for (const p of ["/feed", "/feed/", "/rss", "/rss.xml", "/feed.xml", "/index.xml", "/atom.xml"]) {
    try { out.push(new URL(p, base).toString()); } catch {}
  }
  return [...new Set(out)].filter((u) => !/comments|comentarios/i.test(u)).slice(0, 5);
}

export const pareceFeedValido = (xml) => (String(xml || "").match(/<(item|entry)[\s>]/gi) || []).length >= 3;

async function pedir(fetchImpl, url, ms = 9000, max = 400000) {
  const res = await fetchImpl(url, { redirect: "follow", signal: AbortSignal.timeout(ms), headers: { "user-agent": "NoticiaseBot/5.0 (+https://noticiase.xyz/aviso-legal)", accept: "text/html,application/rss+xml,application/atom+xml,application/xml;q=0.9,*/*;q=0.1" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.text()).slice(0, max);
}

// Busca un RSS válido en un dominio. Devuelve la URL del feed o "".
export async function sondearDominio(dominio, { fetchImpl = globalThis.fetch } = {}) {
  const base = `https://${dominio}/`;
  let html = "";
  try { html = await pedir(fetchImpl, base); } catch { /* sin portada accesible: se prueban solo las rutas habituales */ }
  for (const candidato of descubrirRss(html, base)) {
    try {
      const xml = await pedir(fetchImpl, candidato, 9000, 600000);
      if (pareceFeedValido(xml)) return candidato;
    } catch {}
  }
  return "";
}

export function planificar(store, ciclo, { yaLeidos = new Set() } = {}) {
  const l = LIMITES;
  for (const [dom, d] of Object.entries(store.dominios)) {
    if (d.estado === "descartado" && ciclo - (d.descartadoEn || 0) >= l.REINTENTO_CICLOS) { d.estado = "nuevo"; d.fallos = 0; d.sinNovedad = 0; }
  }
  const vivos = Object.entries(store.dominios).filter(([, d]) => d.estado === "prueba" || d.estado === "activa");
  vivos.sort((a, b) => (b[1].estado === "activa") - (a[1].estado === "activa") || (b[1].nuevas || 0) - (a[1].nuevas || 0));
  const aceptados = vivos.slice(0, l.MAX_AUTO_ACTIVAS);
  const libres = l.MAX_AUTO_ACTIVAS - aceptados.length;
  const porSondear = Object.entries(store.dominios)
    .filter(([dom, d]) => d.estado === "nuevo" && d.vistas >= l.MIN_VISTAS && !yaLeidos.has(dom))
    .sort((a, b) => b[1].vistas - a[1].vistas)
    .slice(0, Math.min(l.MAX_SONDEOS, Math.max(0, libres + 5)))
    .map(([dom]) => dom);
  return { aceptados: aceptados.map(([dom]) => dom), porSondear };
}

export function registrarSondeo(store, dominio, feedUrl, ciclo) {
  const d = store.dominios[dominio];
  if (!d) return;
  if (feedUrl) Object.assign(d, { estado: "prueba", feedUrl, desde: ciclo, ciclos: 0, nuevas: 0, fallos: 0, sinNovedad: 0 });
  else Object.assign(d, { estado: "descartado", descartadoEn: ciclo, motivo: "sin RSS útil" });
}

export function feedsDeAuto(store, dominios) {
  const out = [];
  for (const dom of dominios) {
    const d = store.dominios[dom];
    if (!d?.feedUrl) continue;
    out.push({ url: d.feedUrl, fuente: d.medio, clave: `Auto · ${d.medio}`, categoria: "politica", max: 30, auto: true, dominio: dom });
  }
  return out;
}

export function anotarTemas(store, terminos, ciclo, { excluir = new Set() } = {}) {
  const l = LIMITES;
  for (const t of terminos) {
    const term = String(t || "").trim();
    if (term.length < 4 || term.length > 40 || /^\d+$/.test(term) || excluir.has(term.toLowerCase())) continue;
    if (store.temas[term]) continue;
    if (Object.keys(store.temas).length >= l.MAX_TEMAS) break;
    store.temas[term] = { desde: ciclo, ciclos: 0, nuevas: 0 };
  }
}

export function feedsDeTemas(store) {
  return Object.keys(store.temas).map((term) => {
    const q = encodeURIComponent(`${term} when:1d`).replace(/%20/g, "+");
    return { url: `https://news.google.com/rss/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Auto · tema · ${term}`, clave: `Auto · tema · ${term}`, categoria: "politica", google: true, max: 20, auto: true, tema: term };
  });
}

// resultados: Map fuente -> { ok, nuevas } de las fuentes automáticas de este ciclo.
export function aplicarResultados(store, resultados, ciclo, nowIso) {
  const l = LIMITES;
  for (const [dom, d] of Object.entries(store.dominios)) {
    const r = resultados.get(`Auto · ${d.medio}`);
    if (!r || (d.estado !== "prueba" && d.estado !== "activa")) continue;
    if (!r.ok) {
      d.fallos = (d.fallos || 0) + 1;
      if (d.fallos >= l.FALLOS_MAX) Object.assign(d, { estado: "descartado", descartadoEn: ciclo, motivo: "RSS caído" });
      continue;
    }
    d.fallos = 0; d.ciclos = (d.ciclos || 0) + 1; d.nuevas = (d.nuevas || 0) + r.nuevas;
    d.sinNovedad = r.nuevas > 0 ? 0 : (d.sinNovedad || 0) + 1;
    if (d.estado === "prueba" && d.ciclos >= l.PRUEBA_CICLOS) {
      if (d.nuevas >= l.MIN_NUEVAS) d.estado = "activa";
      else Object.assign(d, { estado: "descartado", descartadoEn: ciclo, motivo: "aporta pocas noticias" });
    } else if (d.estado === "activa" && d.sinNovedad >= l.SIN_NOVEDAD_MAX) {
      Object.assign(d, { estado: "descartado", descartadoEn: ciclo, motivo: "sin noticias nuevas" });
    }
  }
  for (const [term, t] of Object.entries(store.temas)) {
    const r = resultados.get(`Auto · tema · ${term}`);
    if (r?.ok) { t.ciclos++; t.nuevas += r.nuevas; }
    else if (r) t.ciclos++;
    if (t.ciclos >= l.TEMA_VIDA || (t.ciclos >= l.TEMA_PRUEBA && t.nuevas < l.TEMA_MIN_NUEVAS)) delete store.temas[term];
  }
  // Poda de memoria: se olvidan primero los dominios sin interés.
  const todos = Object.entries(store.dominios);
  if (todos.length > l.MAX_DOMINIOS) {
    const peso = ([, d]) => (d.estado === "activa" ? 3 : d.estado === "prueba" ? 2 : 0) * 1e6 + (d.vistas || 0);
    todos.sort((a, b) => peso(b) - peso(a));
    store.dominios = Object.fromEntries(todos.slice(0, l.MAX_DOMINIOS));
  }
  store.cycle = ciclo;
  store.updatedAt = nowIso;
  return store;
}

export function resumenAuto(store) {
  const c = { nuevo: 0, prueba: 0, activa: 0, descartado: 0 };
  for (const d of Object.values(store.dominios)) c[d.estado] = (c[d.estado] || 0) + 1;
  return { ciclo: store.cycle, dominios: Object.keys(store.dominios).length, ...c, temas: Object.keys(store.temas).length };
}
