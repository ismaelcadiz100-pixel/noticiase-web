// Revisión automática diaria de las guías fijas de Redacción.
// No reescribe texto ni inventa datos: solo comprueba que los enlaces a las fuentes oficiales de cada
// guía responden y, si todos responden, anota la fecha de esa comprobación en src/data/guias-revision.json.
// La web la muestra como «Fuentes comprobadas el …», aparte de la fecha de actualización del contenido.
// Uso: node scripts/revisar-guias.mjs src/data/guias-revision.json
import fs from "node:fs";
import { ARTICULOS_FIJOS } from "../src/data/actualidad.js";

const salida = process.argv[2] || "src/data/guias-revision.json";
const MIN_HORAS = 20; // no reescribir más de una vez al día

export async function comprobar(url, fetchFn = fetch) {
  for (const method of ["HEAD", "GET"]) {
    try {
      const r = await fetchFn(url, { method, redirect: "follow", signal: AbortSignal.timeout(15000), headers: { "user-agent": "NOTICIASE-revision/1.0 (+https://noticiase.xyz)" } });
      if (r.status < 400) return true;
    } catch { /* se prueba con GET */ }
  }
  return false;
}

export async function revisar(guias, previo, ahora = new Date(), fetchFn = fetch) {
  const nuevo = { ...previo };
  for (const g of guias) {
    const urls = (g.fuentes || []).map((f) => f.url).filter(Boolean);
    if (!urls.length) continue;
    const antes = new Date(previo[g.slug]?.revisada || 0).getTime();
    if (ahora.getTime() - antes < MIN_HORAS * 3600e3) continue;
    const res = await Promise.all(urls.map((u) => comprobar(u, fetchFn)));
    if (res.every(Boolean)) nuevo[g.slug] = { revisada: ahora.toISOString(), fuentes: urls.length };
  }
  return nuevo;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let previo = {};
  try { previo = JSON.parse(fs.readFileSync(salida, "utf8")); } catch { /* primera vez */ }
  const nuevo = await revisar(ARTICULOS_FIJOS, previo);
  const txt = JSON.stringify(nuevo, null, 2) + "\n";
  if (txt !== JSON.stringify(previo, null, 2) + "\n") fs.writeFileSync(salida, txt);
  console.log(Object.keys(nuevo).length);
}
