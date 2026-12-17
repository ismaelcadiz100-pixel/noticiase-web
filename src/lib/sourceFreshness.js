const DEFAULT_MAX_AGE_HOURS = 6;
const MAX_FUTURE_SKEW_MS = 5 * 60 * 1000;

/**
 * A source is displayable as current only when the latest automated check
 * explicitly succeeded and its timestamp is recent. Cached values remain in
 * the data file for history, but must not be presented as "today" data.
 */
export function isOfficialSourceFresh(status, nowMs = Date.now(), maxAgeHours = DEFAULT_MAX_AGE_HOURS) {
  if (!status || status.automated !== true || status.ok !== true) return false;

  const checkedAtMs = Date.parse(status.checkedAt || "");
  if (!Number.isFinite(checkedAtMs)) return false;

  const ageMs = nowMs - checkedAtMs;
  if (ageMs < -MAX_FUTURE_SKEW_MS) return false;
  return ageMs <= maxAgeHours * 60 * 60 * 1000;
}

export function getSpainUtilityFreshness(sourceStatus, nowMs = Date.now()) {
  const status = sourceStatus || {};
  const fxBce = isOfficialSourceFresh(status.fxBce, nowMs);
  const euriborBde = isOfficialSourceFresh(status.euriborBde, nowMs);

  return {
    pvpc: isOfficialSourceFresh(status.pvpc, nowMs),
    carburantes: isOfficialSourceFresh(status.carburantes, nowMs),
    aemet: isOfficialSourceFresh(status.aemet, nowMs),
    dgt: isOfficialSourceFresh(status.dgt, nowMs),
    euribor: fxBce && euriborBde,
    fxBce,
    euriborBde,
    boe: isOfficialSourceFresh(status.boe, nowMs),
  };
}
