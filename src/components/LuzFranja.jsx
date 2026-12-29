import { madridHour, tramoActual } from "../lib/luzCalc.js";

const COLORS = { barata: "#059669", normal: "#d97706", cara: "#c8102e" };

// Franja de 24 celdas: de un vistazo, qué horas del día son baratas, normales o caras.
export function LuzFranja({ hours, avgEurKwh }) {
  if (!Array.isArray(hours) || hours.length < 24 || !(avgEurKwh > 0)) return null;
  const nowHour = madridHour();
  const cells = hours.map((h) => {
    const start = Number(String(h.hour).slice(0, 2));
    const t = tramoActual([h], avgEurKwh, start);
    return { hour: h.hour, start, nivel: t?.nivel || "normal", eur: h.eurKwh };
  });
  const baratas = cells.filter((c) => c.nivel === "barata").map((c) => c.hour);
  const resumen = baratas.length ? `Horas baratas: ${baratas.join(", ")}.` : "Hoy no hay horas claramente baratas.";
  return (
    <figure className="space-y-2 font-mono text-xs" aria-label="Franja de precios por hora">
      <div className="flex gap-[2px] overflow-hidden rounded-md" role="img" aria-label={`Precio de la luz hora a hora. ${resumen}`}>
        {cells.map((c) => (
          <div
            key={c.hour}
            title={`${c.hour} h · ${Number(c.eur).toFixed(4)} €/kWh · ${c.nivel}`}
            className="flex-1 h-9"
            style={{
              backgroundColor: COLORS[c.nivel],
              outline: c.start === nowHour ? "3px solid var(--text-primary)" : "none",
              outlineOffset: "-3px",
            }}
          />
        ))}
      </div>
      <div className="flex justify-between text-[10px]" style={{ color: "var(--text-muted)" }} aria-hidden="true">
        <span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span>
      </div>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]" style={{ color: "var(--text-secondary)" }}>
        <span><span aria-hidden="true" style={{ color: COLORS.barata }}>■</span> Barata</span>
        <span><span aria-hidden="true" style={{ color: COLORS.normal }}>■</span> Normal</span>
        <span><span aria-hidden="true" style={{ color: COLORS.cara }}>■</span> Cara</span>
        <span>Contorno: hora actual</span>
      </figcaption>
      <p className="sr-only">{resumen}</p>
    </figure>
  );
}
