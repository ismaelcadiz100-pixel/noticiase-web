/**
 * Convierte los bytes de un RSS/Atom en texto respetando su codificación real.
 * `res.text()` asume siempre UTF-8 y rompe los acentos de las fuentes ISO-8859-1.
 */
export function decodeFeedBytes(input, contentType = "") {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);

  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);

  // UTF-8 válido es UTF-8, aunque el servidor declare otra cosa.
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Se usa la codificación declarada.
  }

  const prolog = new TextDecoder("latin1").decode(bytes.subarray(0, 256));
  const declared =
    /charset\s*=\s*["']?([\w.:-]+)/i.exec(contentType)?.[1] ||
    /<\?xml[^>]*\bencoding\s*=\s*["']([\w.:-]+)["']/i.exec(prolog)?.[1] ||
    "utf-8";

  try {
    return new TextDecoder(declared).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

/** Indica si un artículo guardado quedó con caracteres ilegibles (U+FFFD). */
export function hasBrokenText(item) {
  return `${item?.titulo || ""}${item?.descripcion || ""}`.includes("\uFFFD");
}

/** Convierte enlaces relativos de un feed (p. ej. Ministerio de Defensa) en absolutos. */
export function resolveFeedLink(link, feedUrl) {
  const value = String(link || "").trim();
  if (!value) return "";
  try {
    return new URL(value, feedUrl).href;
  } catch {
    return "";
  }
}
