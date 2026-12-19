/**
 * Huecos de banner que se repiten cuando el lector pulsa «Cargar más»: los primeros
 * 24 elementos ya tienen sus huecos fijos; a partir de ahí, un 300x250 cada 8 noticias.
 * Así la publicidad acompaña al lector sin amontonarse.
 */
export const REPEAT_FROM = 24;
export const REPEAT_EVERY = 8;

export function repeatingSlotAfter(idx, { from = REPEAT_FROM, every = REPEAT_EVERY } = {}) {
  if (!Number.isInteger(idx) || idx < from) return null;
  return (idx - from) % every === 0 ? "banner300x250" : null;
}
