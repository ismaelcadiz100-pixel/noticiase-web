// Defensas al leer contenido de terceros (RSS): tamaño máximo y destinos no públicos.
export const MAX_FEED_BYTES = 8 * 1024 * 1024;

export function esHostNoPublico(urlStr) {
  let h;
  try { h = new URL(urlStr).hostname.toLowerCase().replace(/^\[|\]$/g, ""); } catch { return true; }
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal") || h.endsWith(".local")) return true;
  if (h === "::1" || h === "::" || /^f[cd][0-9a-f]{2}:/.test(h) || /^fe[89ab][0-9a-f]:/.test(h)) return true;
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224) return true;
  }
  return false;
}

// Lee el cuerpo sin pasar de `max` bytes; lanza si lo supera.
export async function leerLimitado(res, max = MAX_FEED_BYTES) {
  const declarado = Number(res.headers.get("content-length") || 0);
  if (declarado > max) throw new Error(`Respuesta demasiado grande (${declarado} B)`);
  if (!res.body) return await res.arrayBuffer();
  const trozos = [];
  let total = 0;
  for await (const t of res.body) {
    total += t.byteLength;
    if (total > max) { try { await res.body.cancel(); } catch {} throw new Error("Respuesta demasiado grande"); }
    trozos.push(t);
  }
  const out = new Uint8Array(total);
  let o = 0;
  for (const t of trozos) { out.set(t, o); o += t.byteLength; }
  return out.buffer;
}
