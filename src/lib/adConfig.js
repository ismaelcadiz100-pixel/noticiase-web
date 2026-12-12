const AD_KEY_PATTERN = /^[a-f0-9]{32}$/i;
const MIN_WIDTH = 120;
const MAX_WIDTH = 1200;
const MIN_HEIGHT = 40;
const MAX_HEIGHT = 600;

/**
 * Resolves one allow-listed Adsterra banner slot.
 * Fails closed unless the provider, the build switch, and explicit ad consent agree.
 */
export function resolveAdSlot(config, options = {}) {
  const {
    consentGranted = false,
    isDesktop = true,
    isRectangle = false,
  } = options;

  if (consentGranted !== true) return null;
  if (config?.provider !== "Adsterra") return null;
  if (config?.enabled !== true || config?.requireAepdConsent !== true) return null;

  const slotName = isRectangle
    ? "sidebarCard"
    : isDesktop
      ? "midFeedDesktop"
      : "midFeedMobile";
  const slot = config.slots?.[slotName];
  if (!slot || typeof slot !== "object") return null;

  const key = String(slot.adsterraKey || "").trim();
  const width = Number(slot.width);
  const height = Number(slot.height);
  if (!AD_KEY_PATTERN.test(key)) return null;
  if (!Number.isInteger(width) || width < MIN_WIDTH || width > MAX_WIDTH) return null;
  if (!Number.isInteger(height) || height < MIN_HEIGHT || height > MAX_HEIGHT) return null;

  return { slotName, key, width, height };
}
