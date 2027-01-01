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

// Páginas de inicio de los programas de suscripción y pruebas gratuitas que Amazon Afiliados admite
// (tabla «Comisiones del programa especial» de Associates Central). Solo estas URL, siempre con el tag.
export const AMAZON_PROMOS = {
  audible: { nombre: "Audible: prueba gratuita o suscripción (audiolibros)", url: "https://www.amazon.es/hz/audible/mlp/mdp/discovery?actionCode=AMSTM1450129210001" },
  musica: { nombre: "Amazon Music Unlimited (música)", url: "https://www.amazon.es/gp/dmusic/promotions/AmazonMusicUnlimited" },
  kindle: { nombre: "Kindle Unlimited (libros electrónicos)", url: "https://www.amazon.es/kindleunlimited" },
  video: { nombre: "Prime Video (series y películas)", url: "https://www.primevideo.com" },
  prime: { nombre: "Amazon Prime (envíos y servicios)", url: "https://www.amazon.es/pruebaprime" },
  pruebaPrimero: { nombre: "Prime: prueba primero, paga después", url: "https://www.amazon.es/primetrybeforeyoubuy" },
  estudiantes: { nombre: "Prime Student (para estudiantes)", url: "https://www.amazon.es/joinstudent" },
  boda: { nombre: "Lista de bodas de Amazon", url: "https://www.amazon.es/wedding/" },
  nacimiento: { nombre: "Lista de nacimiento de Amazon", url: "https://www.amazon.es/baby-reg/homepage" },
  // Anuncio de producto pedido por Ismael («Eternity», versión de hombre, B07W6Z2Y8W).
  eternity: { nombre: "Calvin Klein Eternity Eau de Parfum para hombre", url: "https://www.amazon.es/dp/B07W6Z2Y8W" }
  ,
  everyone: { nombre: "Calvin Klein Everyone Eau de Parfum para mujer", url: "https://www.amazon.es/dp/B01CGNBM7S" },
  portatil: { nombre: "Portátil 15,6 pulgadas Core i5 7Y54, 16 GB, 512 GB", url: "https://www.amazon.es/dp/B0G1M35DM7" },
  blackview: { nombre: "Blackview Wave 10, Android 16, 32 GB + 256 GB", url: "https://www.amazon.es/dp/B0H6N8JDS5" },
  camara: { nombre: "Tapo C210, cámara de vigilancia WiFi interior", url: "https://www.amazon.es/dp/B095CLQ1PT" },
  boligrafo: { nombre: "LIMU bolígrafo grabadora con IA, 64 GB", url: "https://www.amazon.es/dp/B0H4RTT847" },
  fuenteMascotas: { nombre: "PETKIT Cybertail, fuente de agua para mascotas", url: "https://www.amazon.es/dp/B0C288NXTF" },
  condroprotector: { nombre: "NUTRIEVET condroprotector para perros", url: "https://www.amazon.es/dp/B0H6N3XN36" },
  powerbank: { nombre: "INIU P50, batería externa 10.000 mAh 45 W", url: "https://www.amazon.es/dp/B0DQD457KX" },
  grabadora: { nombre: "Philips VoiceTracer 1160, grabadora de voz", url: "https://www.amazon.es/dp/B09F9RCHJS" },
  cargador: { nombre: "Anker Nano II, cargador USB-C 65 W", url: "https://www.amazon.es/dp/B0D1RB1L66" },
  antiespia: { nombre: "Detector antiespía K19 de SMT Security", url: "https://www.amazon.es/dp/B0GZNHGYZF" },
  espias: { nombre: "«Espías», de Calder Walton", url: "https://www.amazon.es/dp/8412676386" },
  manualEspia: { nombre: "«Manual del Espía», de Carlos Alonso Martin", url: "https://www.amazon.es/dp/B0DGXT9MRH" },
  reloj: { nombre: "Casio Classic F-91W, reloj digital", url: "https://www.amazon.es/dp/B086RQHJQM" },
  // Eternity de mujer: búsqueda en Amazon.es (la ficha clásica tiene poca disponibilidad y cambia de vendedor).
  eternityMujer: { nombre: "Calvin Klein Eternity para mujer", url: "https://www.amazon.es/s?k=Calvin+Klein+Eternity+mujer+eau+de+parfum" }
};

// Enlace de afiliado a una de las páginas de AMAZON_PROMOS. Devuelve "" si está apagado o la clave no existe.
export function amazonPromoUrl(key, config = SITE_CONFIG) {
  const tag = amazonTag(config);
  const promo = Object.hasOwn(AMAZON_PROMOS, key) ? AMAZON_PROMOS[key] : null;
  if (!tag || !promo) return "";
  const u = new URL(promo.url);
  u.searchParams.set("tag", tag);
  return u.toString();
}

// Atributos obligatorios de un enlace de afiliado (rotulado y sin traspasar autoridad).
export const AFFILIATE_REL = "sponsored nofollow noopener noreferrer";
