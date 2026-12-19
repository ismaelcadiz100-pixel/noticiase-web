// Rangos de días que se pueden elegir en portada, secciones y archivo (Ismael, 19/12):
// 24 h, 48 h, 7 días, 14 días, 30 días, 60 días y 90 días (la ventana completa del archivo).
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const DATE_RANGES = [
  { id: "24h", label: "24 h", longLabel: "las últimas 24 horas", ms: 24 * HOUR, days: 1 },
  { id: "48h", label: "48 h", longLabel: "las últimas 48 horas", ms: 48 * HOUR, days: 2 },
  { id: "7d", label: "7 días", longLabel: "los últimos 7 días", ms: 7 * DAY, days: 7 },
  { id: "14d", label: "14 días", longLabel: "los últimos 14 días", ms: 14 * DAY, days: 14 },
  { id: "30d", label: "30 días", longLabel: "los últimos 30 días", ms: 30 * DAY, days: 30 },
  { id: "60d", label: "60 días", longLabel: "los últimos 60 días", ms: 60 * DAY, days: 60 },
  { id: "90d", label: "90 días", longLabel: "los últimos 90 días", ms: 90 * DAY, days: 90 },
];

export const DEFAULT_RANGE_ID = "90d";

export function findRange(id) {
  return DATE_RANGES.find((r) => r.id === id) || null;
}

/** Instante mínimo (ms) de un rango, o null si el id no es un rango de días. */
export function rangeCutoff(id, nowMs = Date.now()) {
  const r = findRange(id);
  return r ? nowMs - r.ms : null;
}

/** ¿La noticia entra en el rango? Sin fecha válida, no. */
export function inRange(item, cutoffMs) {
  if (cutoffMs == null) return true;
  const ts = Date.parse(item?.fecha_publicacion || "");
  return Number.isFinite(ts) && ts >= cutoffMs;
}

/** Lee ?dias= de la URL (24h, 48h, 7, 14, 30, 60, 90) y lo convierte en id de rango. */
export function rangeFromParam(value) {
  const v = String(value || "").trim().toLowerCase();
  if (!v) return null;
  if (findRange(v)) return v;
  if (/^\d+$/.test(v) && findRange(`${v}d`)) return `${v}d`;
  if (/^\d+h$/.test(v) && findRange(v)) return v;
  return null;
}

/** Valor corto para ?dias= (24h, 48h, 7, 14…). */
export function rangeToParam(id) {
  return id.endsWith("d") ? id.slice(0, -1) : id;
}
