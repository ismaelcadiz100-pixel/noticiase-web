export function safeUrl(url) {
  if (!url || typeof url !== "string") return "#";
  try {
    const u = new URL(url.trim());
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
  } catch {}
  return "#";
}

export function extractHostname(url) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}

export function foldAccents(str) {
  if (!str) return "";
  return String(str)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function includesNormalized(haystack, foldedNeedle) {
  if (!foldedNeedle) return true;
  if (!haystack) return false;
  return foldAccents(haystack).includes(foldedNeedle);
}

export function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateLong(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTimeShort(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

export function getEditionLabel() {
  const h = new Date().getHours();
  if (h >= 6 && h < 14) return "Edición de mañana";
  if (h >= 14 && h < 21) return "Edición de tarde";
  return "Edición nocturna";
}

export function timeAgo(dateStr) {
  if (!dateStr) return "";
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 2) return "Ahora";
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `Hace ${h} h`;
  const d = Math.floor(h / 24);
  return `Hace ${d} d`;
}

export function readingTime(text) {
  if (!text) return "1 min";
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min`;
}

export function extractYouTubeId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

const regexCache = new Map();
export function matchesKeyword(text, keyword) {
  if (!text || !keyword) return false;
  let re = regexCache.get(keyword);
  if (!re) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    re = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu");
    regexCache.set(keyword, re);
  }
  return re.test(text);
}

export function isBreakingNews(item) {
  return Boolean(item && item.urgencia === "alta");
}

/**
 * Color de acento legible como TEXTO en cualquier tema: mezcla el color de la sección
 * con el color de texto principal (oscurece en temas claros y aclara en oscuros) para
 * cumplir el contraste AA sin perder el tono de cada sección.
 */
export function readableAccent(accent) {
  if (!accent) return "var(--brand-accent)";
  return `color-mix(in srgb, ${accent} 52%, var(--text-primary))`;
}
