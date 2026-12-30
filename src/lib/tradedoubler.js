// Tradedoubler (afiliación): todo queda apagado mientras SITE_CONFIG.tradedoublerProgramas esté vacío.
// Cada programa lleva el enlace de seguimiento que da el panel de Tradedoubler (público, como cualquier enlace de afiliado).
import { SITE_CONFIG } from "../config/site.js";

export const TRADEDOUBLER_TEMAS = ["luz", "hipoteca", "ciberseguridad"];

// Solo se aceptan enlaces https de seguimiento de Tradedoubler (dominio tradedoubler.com y sus subdominios).
export function esEnlaceTradedoubler(url) {
  try {
    const u = new URL(String(url ?? "").trim());
    return u.protocol === "https:" && !u.username && !u.password && /(^|\.)tradedoubler\.com$/i.test(u.hostname);
  } catch {
    return false;
  }
}

export function programasTradedoubler(tema, config = SITE_CONFIG) {
  const lista = Array.isArray(config?.tradedoublerProgramas) ? config.tradedoublerProgramas : [];
  return lista
    .filter((p) => p && p.tema === tema && String(p.nombre ?? "").trim() && esEnlaceTradedoubler(p.url))
    .map((p) => ({ tema: p.tema, nombre: String(p.nombre).trim(), url: String(p.url).trim() }));
}

export function tradedoublerEnabled(config = SITE_CONFIG) {
  return TRADEDOUBLER_TEMAS.some((t) => programasTradedoubler(t, config).length > 0);
}

export const TRADEDOUBLER_DISCLOSURE = "Algunos enlaces de esta página son de afiliado (Tradedoubler): si contratas desde ellos, NOTICIASE puede recibir una comisión sin coste adicional para ti. La comisión no condiciona los datos ni los textos.";
