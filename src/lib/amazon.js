// Amazon Afiliados España: todo queda apagado mientras SITE_CONFIG.amazonTag esté vacío.
// El identificador de afiliado (tag) es público: aparece en cualquier enlace de afiliado.
import { SITE_CONFIG } from "../config/site.js";

export const AMAZON_HOST = "www.amazon.es";
// Texto de identificación que exige el programa de afiliados de Amazon.
export const AMAZON_DISCLOSURE = "Como afiliado de Amazon, obtengo ingresos por las compras adscritas que cumplen los requisitos aplicables.";

export function amazonTag(config = SITE_CONFIG) {
  const value = String(config?.amazonTag ?? "").trim();
  return /^[a-z0-9][a-z0-9-]{1,40}-21$/i.test(value) ? value : "";
}

export function amazonEnabled(config = SITE_CONFIG) {
  return amazonTag(config) !== "";
}

// Enlace de afiliado a un producto por su ASIN. Devuelve "" si está apagado o el ASIN no es válido.
export function amazonProductUrl(asin, config = SITE_CONFIG) {
  const tag = amazonTag(config);
  const code = String(asin ?? "").trim().toUpperCase();
  if (!tag || !/^[A-Z0-9]{10}$/.test(code)) return "";
  return `https://${AMAZON_HOST}/dp/${code}?tag=${encodeURIComponent(tag)}`;
}

// Atributos obligatorios de un enlace de afiliado (rotulado y sin traspasar autoridad).
export const AFFILIATE_REL = "sponsored nofollow noopener noreferrer";
