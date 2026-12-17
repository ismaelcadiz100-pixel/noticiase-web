// Recuerda cuándo fue la visita anterior del lector (solo en su navegador, sin cookies ni servidor)
// para señalar «lo nuevo desde tu última visita». Una visita nueva empieza tras 30 minutos sin abrir la web.
const KEY = "noticiase-ultima-visita";
const SESSION_GAP_MS = 30 * 60 * 1000;

function readPreviousVisit() {
  if (typeof window === "undefined") return null;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    const now = Date.now();
    const lastSeen = Number(raw?.lastSeen) || 0;
    const sessionStart = Number(raw?.sessionStart) || 0;
    let previous = Number(raw?.previous) || null;
    let start = sessionStart;
    if (!lastSeen || now - lastSeen > SESSION_GAP_MS) {
      // Empieza una visita nueva: la anterior terminó en lastSeen.
      previous = lastSeen || null;
      start = now;
    }
    localStorage.setItem(KEY, JSON.stringify({ previous, sessionStart: start, lastSeen: now }));
    return previous;
  } catch {
    return null;
  }
}

export const PREVIOUS_VISIT_MS = readPreviousVisit();

export function isNewSinceLastVisit(isoDate) {
  if (!PREVIOUS_VISIT_MS) return false;
  const t = new Date(isoDate || "").getTime();
  return Number.isFinite(t) && t > PREVIOUS_VISIT_MS;
}

export function touchVisit() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null") || {};
    localStorage.setItem(KEY, JSON.stringify({ ...raw, lastSeen: Date.now() }));
  } catch {}
}

const TAB_KEY = "noticiase-pestana";
export function readLastTab() {
  try {
    return localStorage.getItem(TAB_KEY) === "parati" ? "parati" : "portada";
  } catch {
    return "portada";
  }
}
export function saveLastTab(tab) {
  try {
    if (tab === "parati" || tab === "portada") localStorage.setItem(TAB_KEY, tab);
  } catch {}
}
