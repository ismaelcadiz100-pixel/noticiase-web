// Calculadora de la luz: coste de poner un aparato en cada tramo del PVPC del día.
// Los consumos son orientativos (kWh por uso típico); el precio sale de los datos oficiales de Red Eléctrica.
export const APARATOS = [
  { id: "lavadora", label: "Lavadora (ciclo 40 °C)", kwh: 0.9 },
  { id: "lavavajillas", label: "Lavavajillas (eco)", kwh: 1.0 },
  { id: "secadora", label: "Secadora", kwh: 2.0 },
  { id: "horno", label: "Horno (1 hora)", kwh: 1.5 },
  { id: "coche", label: "Cargar coche eléctrico (10 kWh)", kwh: 10 },
];

function hourStart(label) {
  const n = Number(String(label).slice(0, 2));
  return Number.isInteger(n) ? n : null;
}

// hours: [{hour:"04-05", eurKwh:0.12}, ...]; currentHour: 0-23 (hora de Madrid); kwh: consumo del uso.
export function calcularCoste(hours, kwh, currentHour) {
  const valid = (hours || []).filter((h) => Number.isFinite(h?.eurKwh) && hourStart(h.hour) !== null);
  if (!valid.length || !(kwh > 0)) return null;
  const sorted = [...valid].sort((a, b) => a.eurKwh - b.eurKwh);
  const cheap = sorted[0];
  const dear = sorted[sorted.length - 1];
  // Primer tramo que no ha empezado todavía; si ya pasó el último, vale el actual.
  const now = valid.find((h) => hourStart(h.hour) === currentHour) || null;
  const cost = (h) => Math.round(h.eurKwh * kwh * 100) / 100;
  return {
    now: now ? { hour: now.hour, cost: cost(now) } : null,
    cheap: { hour: cheap.hour, cost: cost(cheap) },
    dear: { hour: dear.hour, cost: cost(dear) },
    saveVsDear: Math.round((dear.eurKwh - cheap.eurKwh) * kwh * 100) / 100,
    saveVsNow: now ? Math.max(0, Math.round((now.eurKwh - cheap.eurKwh) * kwh * 100) / 100) : null,
  };
}

export function madridHour(date = new Date()) {
  const h = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", hour12: false, timeZone: "Europe/Madrid" }).format(date);
  return Number(h) % 24;
}

// Etiqueta del tramo actual frente al día: barato (≤ 90 % de la media), caro (≥ 110 %) o normal.
export function tramoActual(hours, avgEurKwh, currentHour) {
  const now = (hours || []).find((h) => hourStart(h.hour) === currentHour);
  if (!now || !Number.isFinite(now.eurKwh) || !(avgEurKwh > 0)) return null;
  const ratio = now.eurKwh / avgEurKwh;
  const nivel = ratio <= 0.9 ? "barata" : ratio >= 1.1 ? "cara" : "normal";
  return { hour: now.hour, eurKwh: now.eurKwh, nivel };
}
