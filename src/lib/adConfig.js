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

/** Vídeo VAST de HilltopAds: solo habilita el marco aislado si hay consentimiento y la etiqueta es de un host permitido. */
export function resolveVastVideo(config, options = {}) {
  if (options.consentGranted !== true || !adsActive(config) || config.provider !== "HilltopAds") return null;
  try {
    const url = new URL(String(config.formats?.vastVideo?.url || ""));
    if (url.protocol !== "https:" || url.hash || url.username || url.password || url.port) return null;
    if (!Array.isArray(config.allowedVastHosts) || !config.allowedVastHosts.includes(url.hostname)) return null;
    return { host: url.hostname };
  } catch {
    return null;
  }
}
