// Utilidades del archivo de 90 días en el navegador (ver scripts/lib/archive.mjs).

export const ARCHIVE_WINDOW_DAYS = 90;

const madridFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
});

/** Día de publicación en hora de Madrid (AAAA-MM-DD) o null. */
export function madridDay(value) {
  const ts = typeof value === "number" ? value : Date.parse(value || "");
  if (!Number.isFinite(ts)) return null;
  return madridFormatter.format(new Date(ts));
}

/** ¿El titular pertenece a la sección? «ultima-hora» las admite todas. */
export function belongsToSection(item, slug) {
  if (!item || !slug) return false;
  if (slug === "ultima-hora") return true;
  if (item.categoria === slug) return true;
  return Array.isArray(item.categorias) && item.categorias.includes(slug);
}

/** Une listas sin repetir id y deja lo más reciente primero. */
export function mergeNewsById(...lists) {
  const map = new Map();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) if (item?.id && !map.has(item.id)) map.set(item.id, item);
  }
  return [...map.values()].sort((a, b) => Date.parse(b.fecha_publicacion || 0) - Date.parse(a.fecha_publicacion || 0));
}

/**
 * Siguientes días del archivo que aún no se han cargado: los del índice que son iguales o
 * anteriores al titular más antiguo que ya se muestra, sin repetir los ya cargados.
 */
export function nextArchiveDays(indexDays, { oldestShown, loadedDays = new Set(), batch = 3 } = {}) {
  if (!Array.isArray(indexDays)) return [];
  const oldestDay = oldestShown ? madridDay(oldestShown) : null;
  return indexDays
    .map((d) => (typeof d === "string" ? d : d?.day))
    .filter((day) => typeof day === "string" && !loadedDays.has(day) && (!oldestDay || day <= oldestDay))
    .sort((a, b) => (a < b ? 1 : -1))
    .slice(0, batch);
}

/** «19 de diciembre de 2026» a partir de AAAA-MM-DD (sin desfase de zona horaria). */
export function formatArchiveDay(day, { weekday = false } = {}) {
  const [y, m, d] = String(day || "").split("-").map(Number);
  if (!y || !m || !d) return String(day || "");
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("es-ES", {
    timeZone: "UTC", day: "numeric", month: "long", year: "numeric", ...(weekday ? { weekday: "long" } : {}),
  });
}
