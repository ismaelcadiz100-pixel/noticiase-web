import { useState } from "react";
import { APARATOS, calcularCoste, madridHour } from "../lib/luzCalc.js";

const eur = (n) => `${n.toFixed(2).replace(".", ",")} €`;

export function LuzCalculadora({ hours }) {
  const [id, setId] = useState(APARATOS[0].id);
  const [usos, setUsos] = useState(3);
  const aparato = APARATOS.find((a) => a.id === id) || APARATOS[0];
  const r = calcularCoste(hours, aparato.kwh, madridHour());
  if (!r) return null;
  const box = { backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" };
  return (
    <section id="calculadora-luz" aria-label="Calculadora: cuándo poner el aparato" className="rounded-lg border p-4 space-y-3 font-mono text-xs scroll-mt-24" style={box}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h3 className="font-display text-xl tracking-wide">¿CUÁNDO LO PONGO?</h3>
        <label className="flex items-center gap-2">
          <span className="sr-only">Aparato</span>
          <select value={id} onChange={(e) => setId(e.target.value)} className="px-2.5 py-2 min-h-[40px] rounded-md border font-bold cursor-pointer" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" }}>
            {APARATOS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="p-3 rounded-md border" style={{ borderColor: "var(--border-subtle)" }}>
          <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Mejor tramo ({r.cheap.hour} h)</span>
          <strong className="text-base text-[#059669]">{eur(r.cheap.cost)}</strong>
        </div>
        <div className="p-3 rounded-md border" style={{ borderColor: "var(--border-subtle)" }}>
          <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>{r.now ? `Ahora (${r.now.hour} h)` : "Ahora"}</span>
          <strong className="text-base">{r.now ? eur(r.now.cost) : "sin dato"}</strong>
        </div>
        <div className="p-3 rounded-md border" style={{ borderColor: "var(--border-subtle)" }}>
          <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Peor tramo ({r.dear.hour} h)</span>
          <strong className="text-base text-[#c8102e]">{eur(r.dear.cost)}</strong>
        </div>
      </div>
      <label className="flex flex-wrap items-center gap-2">
        <span>Si lo usas</span>
        <select value={usos} onChange={(e) => setUsos(Number(e.target.value))} className="px-2.5 py-2 min-h-[40px] rounded-md border font-bold cursor-pointer" style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)", color: "var(--text-primary)" }}>
          {[1, 3, 5, 7].map((n) => <option key={n} value={n}>{n} {n === 1 ? "vez" : "veces"} por semana</option>)}
        </select>
        <span style={{ color: "var(--text-secondary)" }}>
          ahorrarías unos {eur(r.saveVsDear * usos * 52)} al año si cada día se repitiera la diferencia de hoy (cifra de orientación: los precios cambian cada día).
        </span>
      </label>
      <p style={{ color: "var(--text-secondary)" }}>
        Elegir el mejor tramo en lugar del peor ahorra unos {eur(r.saveVsDear)} por uso
        {r.saveVsNow ? `, y ${eur(r.saveVsNow)} frente a ponerlo ahora` : ""}. Consumo orientativo de {String(aparato.kwh).replace(".", ",")} kWh por uso; el tuyo puede variar. Solo energía (PVPC), sin peajes ni impuestos.
      </p>
    </section>
  );
}
