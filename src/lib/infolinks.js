// Infolinks: todo queda apagado mientras SITE_CONFIG.infolinksPid esté vacío.
// El ID de publicador (infolinks_pid) es público: aparece en el código de cualquier web con Infolinks.
import { SITE_CONFIG } from "../config/site.js";

export const INFOLINKS_SCRIPT_SRC = "https://resources.infolinks.com/js/infolinks_main.js";

export function infolinksPid(config = SITE_CONFIG) {
  const value = Number(config?.infolinksPid);
  return Number.isInteger(value) && value > 0 ? value : 0;
}

export function infolinksWsid(config = SITE_CONFIG) {
  const value = Number(config?.infolinksWsid);
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

export function infolinksEnabled(config = SITE_CONFIG) {
  return infolinksPid(config) > 0;
}

// Carga el script solo si hay ID, estamos en el navegador y aún no se cargó. Devuelve true si lo añade.
export function loadInfolinks(config = SITE_CONFIG, doc = typeof document === "undefined" ? null : document, win = typeof window === "undefined" ? null : window) {
  if (!infolinksEnabled(config) || !doc || !win) return false;
  if (doc.getElementById("infolinks-script")) return false;
  win.infolinks_pid = infolinksPid(config);
  win.infolinks_wsid = infolinksWsid(config);
  const script = doc.createElement("script");
  script.id = "infolinks-script";
  script.async = true;
  script.src = INFOLINKS_SCRIPT_SRC;
  doc.head.appendChild(script);
  return true;
}
