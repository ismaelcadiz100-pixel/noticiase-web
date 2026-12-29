// Descarte automático de feeds que dejan de aportar noticias.
// El historial por feed se publica en /data/feeds-stats.json y se recupera en cada compilación (que empieza de cero).
// Reglas:
//  - Una lectura "sin novedad" es una lectura correcta que no aportó ningún titular nuevo. Los fallos (429, 5xx) no cuentan ni reinician la racha.
//  - Con DISCARD_AFTER lecturas seguidas sin novedad (~3 días a una lectura cada 2 h) el feed pasa a descartado.
//  - Los descartados no se leen, salvo una prueba cada PROBE_EVERY ciclos (por si vuelven: loterías, horóscopo de año nuevo…). Si la prueba trae noticias nuevas, se reactivan.
//  - Cada categoría conserva siempre al menos MIN_ACTIVE_PER_CATEGORY feeds activos (los que más novedades dieron).
export const DISCARD_AFTER = 36;
export const PROBE_EVERY = 48;
export const DISCARD_FAIL_AFTER = 12; // fuentes directas que fallan 12 ciclos seguidos (~1 día); los fallos de Google (429) nunca descartan
export const MIN_ACTIVE_PER_CATEGORY = 8;
// Fuentes directas lentas: si la media de respuesta pasa de SLOW_MS y llevan SLOW_STREAK lecturas sin novedad, se descartan antes (gastan tiempo de compilación sin aportar).
export const MAX_GOOGLE_POR_CICLO = 1990; // lecturas de Google por ciclo (por encima, 429)
export const SLOW_MS = 6000;
export const SLOW_STREAK = 6;

export function emptyStats() {
  return { version: 1, updatedAt: null, cycle: 0, feeds: {} };
}

export async function loadPublishedFeedStats({ baseUrl, fetchImpl = globalThis.fetch, log = console, attempts = 3 } = {}) {
  const root = String(baseUrl || "").replace(/\/+$/, "");
  if (!root || typeof fetchImpl !== "function") return emptyStats();
  // Misma cabecera que el archivo: sin User-Agent propio la web publicada puede rechazar la petición y el historial se perdía en cada ciclo.
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetchImpl(`${root}/data/feeds-stats.json`, { signal: AbortSignal.timeout(15000), headers: { accept: "application/json", "user-agent": "NOTICIASE-archivo/1.0" } });
      if (res.status === 404) return emptyStats();
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data === "object" && data.feeds && typeof data.feeds === "object") return { ...emptyStats(), ...data };
      throw new Error("formato inesperado");
    } catch (err) {
      log.warn?.(`[descarte] historial de feeds no disponible (intento ${i + 1}/${attempts}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 500 * (i + 1)));
    }
  }
  return emptyStats();
}

// Decide qué feeds se leen en este ciclo. Devuelve { active: Set<fuente>, probes: Set<fuente> }.
export function planCycle(feeds, stats, { maxGoogle = MAX_GOOGLE_POR_CICLO } = {}) {
  const cycle = (stats.cycle || 0) + 1;
  const probes = new Set();
  const skipped = new Set();
  const porCategoria = new Map();
  for (const f of feeds) porCategoria.set(f.categoria, (porCategoria.get(f.categoria) || 0) + 1);
  const descartadosPorCategoria = new Map();
  for (const f of feeds) {
    const s = stats.feeds[f.fuente];
    if (!s?.discarded) continue;
    const quedan = (porCategoria.get(f.categoria) || 0) - (descartadosPorCategoria.get(f.categoria) || 0);
    // Protección: nunca dejar una sección con menos de MIN_ACTIVE_PER_CATEGORY feeds activos.
    if (quedan <= MIN_ACTIVE_PER_CATEGORY) continue;
    descartadosPorCategoria.set(f.categoria, (descartadosPorCategoria.get(f.categoria) || 0) + 1);
    const since = s.discardedCycle ?? 0;
    if ((cycle - since) % PROBE_EVERY === 0) probes.add(f.fuente);
    else skipped.add(f.fuente);
  }
  // Presupuesto de Google: por encima de ~2.000 lecturas seguidas Google responde 429. Si hay más feeds de Google activos que el tope,
  // se dejan sin leer en este ciclo los que menos noticias han aportado (los de menos historial primero no: un feed nuevo no tiene aún datos).
  const activosGoogle = feeds.filter((f) => f.google && !skipped.has(f.fuente));
  if (activosGoogle.length > maxGoogle) {
    activosGoogle
      .map((f) => ({ f, aporte: stats.feeds[f.fuente]?.totalNew ?? Infinity }))
      .sort((a, b) => a.aporte - b.aporte)
      .slice(0, activosGoogle.length - maxGoogle)
      .forEach(({ f }) => skipped.add(f.fuente));
  }
  return { cycle, skipped, probes };
}

// Actualiza el historial con el resultado de un ciclo. results: Map fuente -> { ok, nuevas }.
export function applyResults(stats, feeds, results, { cycle, nowIso }) {
  const next = { version: 1, updatedAt: nowIso, cycle, feeds: {} };
  const nombres = new Set(feeds.map((f) => f.fuente));
  for (const f of feeds) {
    const prev = stats.feeds[f.fuente] || { streak: 0, totalNew: 0, discarded: false };
    const r = results.get(f.fuente);
    const s = { ...prev };
    if (r) {
      if (r.ok && Number.isFinite(r.latencyMs) && r.latencyMs > 0) s.lat = Math.round(s.lat ? s.lat * 0.7 + r.latencyMs * 0.3 : r.latencyMs);
      if (r.ok) {
        if (r.nuevas > 0) {
          s.streak = 0;
          s.totalNew = (s.totalNew || 0) + r.nuevas;
          s.lastNewAt = nowIso;
          if (s.discarded) { s.discarded = false; delete s.discardedCycle; delete s.discardedAt; }
        } else {
          s.streak = (s.streak || 0) + 1;
          const lenta = !r.google && s.lat > SLOW_MS && s.streak >= SLOW_STREAK;
          if (!s.discarded && (s.streak >= DISCARD_AFTER || lenta)) { s.discarded = true; s.discardedCycle = cycle; s.discardedAt = nowIso; }
        }
      }
      else if (!r.google) {
        // Fuente directa caída (403/404/timeout) muchos ciclos seguidos: se descarta y se prueba de vez en cuando.
        s.failStreak = (s.failStreak || 0) + 1;
        if (!s.discarded && s.failStreak >= DISCARD_FAIL_AFTER) { s.discarded = true; s.discardedCycle = cycle; s.discardedAt = nowIso; }
      }
      // Fallo de Google (429, 5xx): ni suma ni reinicia la racha.
      if (r.ok) s.failStreak = 0;
    }
    if (s.streak || s.failStreak || s.totalNew || s.discarded) next.feeds[f.fuente] = s;
  }
  // Se olvidan los feeds que ya no están en la configuración.
  for (const k of Object.keys(next.feeds)) if (!nombres.has(k)) delete next.feeds[k];
  return next;
}
