const AD_KEY_PATTERN = /^[a-f0-9]{32}$/i;
const MIN_WIDTH = 120;
const MAX_WIDTH = 1200;
const MIN_HEIGHT = 40;
const MAX_HEIGHT = 600;
// Formatos banner extra autorizados para usar por nombre (no se activan solos).
const NAMED_SLOTS = ["skyscraper160x600", "tower160x300", "tablet468x60"];

/**
 * Resolves one allow-listed Adsterra banner slot.
 * Fails closed unless the provider, the build switch, and explicit ad consent agree.
 */
export function resolveAdSlot(config, options = {}) {
  const {
    consentGranted = false,
    isDesktop = true,
    isRectangle = false,
    named = "",
  } = options;

  if (consentGranted !== true) return null;
  if (config?.provider !== "Adsterra") return null;
  if (config?.enabled !== true || config?.requireAepdConsent !== true) return null;

  const slotName = NAMED_SLOTS.includes(named)
    ? named
    : isRectangle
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

const AD_PATH_PATTERN = /^\/\d{1,3}\/[a-f0-9]{32}$/i;

function readAllowedUrl(raw, allowedHosts) {
  try {
    const url = new URL(String(raw || ""));
    if (url.protocol !== "https:" || url.search || url.hash || url.username || url.password || url.port) return null;
    if (!Array.isArray(allowedHosts) || !allowedHosts.includes(url.hostname)) return null;
    if (!AD_PATH_PATTERN.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

function adsActive(config) {
  const provider = String(config?.provider || "").trim();
  return provider !== "" && provider !== "none" && config?.enabled === true && config?.requireAepdConsent === true;
}

/**
 * Scripts de página completa (Social Bar y Popunder). Solo con consentimiento publicitario
 * y solo si la URL pertenece a un host permitido con la forma /n/<clave de 32 hex>.
 */
export function resolveAdScripts(config, options = {}) {
  if (options.consentGranted !== true || !adsActive(config)) return [];
  const result = [];
  for (const name of ["socialBar", "popunder"]) {
    const src = readAllowedUrl(config.formats?.[name]?.src, config.allowedScriptHosts);
    if (src) result.push({ name, src });
  }
  return result;
}

/** Enlace directo (Smartlink). Es un enlace normal: no carga nada hasta que el lector pulsa. */
const SHORT_LINK_PATH_PATTERN = /^\/[A-Za-z0-9_-]{4,64}$/;

export function resolveSmartlink(config, format = "smartlink") {
  if (!adsActive(config)) return null;
  if (format !== "smartlink" && format !== "directLink") return null;
  const raw = config.formats?.[format]?.url;
  const standard = readAllowedUrl(raw, config.allowedLinkHosts);
  if (standard || config.provider !== "HilltopAds") return standard;
  // Booster Link de HilltopAds: https://<host permitido>/<código corto>
  try {
    const url = new URL(String(raw || ""));
    if (url.protocol !== "https:" || url.search || url.hash || url.username || url.password || url.port) return null;
    if (!Array.isArray(config.allowedLinkHosts) || !config.allowedLinkHosts.includes(url.hostname)) return null;
    return SHORT_LINK_PATH_PATTERN.test(url.pathname) ? url.href : null;
  } catch {
    return null;
  }
}

let configPromise = null;
/** Lee /ads.config.json una sola vez por página (mismo origen; no contacta con terceros). */
export function loadAdsConfig() {
  if (!configPromise) {
    configPromise = fetch("/ads.config.json", { cache: "no-store", credentials: "same-origin" })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);
  }
  return configPromise;
}

const POPUNDER_PATH_PATTERN = /^\/[A-Za-z0-9_.\-/]{16,200}$/;
const MIN_POPUNDER_HOURS = 1;
const MAX_POPUNDER_HOURS = 168;

/**
 * Popunder por enlace directo (HilltopAds): una URL https de un host permitido que se abre
 * en una pestaña nueva tras un clic del lector, como mucho una vez cada `frequencyHours`.
 * Solo con consentimiento publicitario. No carga scripts de terceros en la página.
 */
export function resolvePopunderLink(config, options = {}) {
  if (options.consentGranted !== true || !adsActive(config)) return null;
  const format = config.formats?.popunderLink;
  if (!format || typeof format !== "object") return null;
  const hours = Number(format.frequencyHours ?? 24);
  if (!Number.isFinite(hours) || hours < MIN_POPUNDER_HOURS || hours > MAX_POPUNDER_HOURS) return null;
  try {
    const url = new URL(String(format.url || ""));
    if (url.protocol !== "https:" || url.search || url.hash || url.username || url.password || url.port) return null;
    if (!Array.isArray(config.allowedLinkHosts) || !config.allowedLinkHosts.includes(url.hostname)) return null;
    if (!POPUNDER_PATH_PATTERN.test(url.pathname) || url.pathname.includes("..")) return null;
    return { url: url.href, frequencyMs: hours * 3600 * 1000 };
  } catch {
    return null;
  }
}

const MULTITAG_PATH_PATTERN = /^\/[A-Za-z0-9_.\-/]{16,300}$/;

function readMultitagSrc(raw, allowedHosts) {
  try {
    const value = String(raw || "").trim();
    const url = new URL(value.startsWith("//") ? `https:${value}` : value);
    if (url.protocol !== "https:" || url.search || url.hash || url.username || url.password || url.port) return null;
    if (!Array.isArray(allowedHosts) || !allowedHosts.includes(url.hostname)) return null;
    if (!MULTITAG_PATH_PATTERN.test(url.pathname) || url.pathname.includes("..")) return null;
    return url.href;
  } catch {
    return null;
  }
}

export const HILLTOP_GLOBAL_FORMATS = ["inPagePush", "videoSlider"];
export const HILLTOP_SLOTS = {
  banner300x100Mobile: { width: 300, height: 100, mobileOnly: true },
  banner300x250: { width: 300, height: 250, mobileOnly: false },
};

/** Multitag de página completa de HilltopAds (in-page push, video slider). Solo con consentimiento. */
export function resolveHilltopScripts(config, options = {}) {
  if (options.consentGranted !== true || !adsActive(config) || config.provider !== "HilltopAds") return [];
  const result = [];
  for (const name of HILLTOP_GLOBAL_FORMATS) {
    const src = readMultitagSrc(config.formats?.[name]?.src, config.allowedScriptHosts);
    if (src) result.push({ name, src });
  }
  return result;
}

/** Banner multitag de HilltopAds para un hueco de tamaño fijo. Solo con consentimiento. */
export function resolveHilltopSlot(config, name, options = {}) {
  if (options.consentGranted !== true || !adsActive(config) || config.provider !== "HilltopAds") return null;
  const spec = HILLTOP_SLOTS[name];
  if (!spec) return null;
  const src = readMultitagSrc(config.slots?.[name]?.src, config.allowedScriptHosts);
  return src ? { name, src, ...spec } : null;
}
