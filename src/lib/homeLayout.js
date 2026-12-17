/**
 * Decide whether the home feed needs a trailing support card.
 * In magazine density it is already inserted after item index 11 (12th item);
 * in compact/grid it is inserted after item index 14 (15th item).
 */
export function shouldRenderTrailingDonate(density, itemCount) {
  const count = Number.isFinite(Number(itemCount)) ? Math.max(0, Math.floor(Number(itemCount))) : 0;
  return density === "magazine" ? count <= 11 : count <= 14;
}
