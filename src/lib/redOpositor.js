// Red Opositor (afiliación directa): todo queda apagado mientras SITE_CONFIG.redOpositorCodigo esté vacío.
// La comisión solo se atribuye si quien compra aplica el cupón al pagar, así que se muestra el código.
import { SITE_CONFIG } from "../config/site.js";

export const RED_OPOSITOR_URL = "https://redopositor.com/tienda/";

// El programa pide códigos de 4 a 20 letras y números, sin espacios.
export function redOpositorCodigo(config = SITE_CONFIG) {
  const value = String(config?.redOpositorCodigo ?? "").trim();
  return /^[a-z0-9]{4,20}$/i.test(value) ? value : "";
}

export const RED_OPOSITOR_DISCLOSURE = "Si compras en Red Opositor con este código, NOTICIASE recibe una comisión y a ti se te aplica un descuento. La comisión no condiciona los datos ni los textos.";
