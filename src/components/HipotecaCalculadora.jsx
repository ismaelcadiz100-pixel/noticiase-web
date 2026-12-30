import { useMemo, useState } from "react";
import { LIMITES, simularHipoteca } from "../lib/hipotecaCalc.js";

const eur = (n) => `${Number(n).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const signo = (n) => `${n > 0 ? "+" : ""}${eur(n)}`;
const pct = (n) => String(n).replace(".", ",");
const num = (s) => Number(String(s).replace(",", "."));

export function HipotecaCalculadora({ euribor, euriborPrev }) {
  const [capital, setCapital] = useState("150000");
  const [anios, setAnios] = useState("25");
  const [diferencial, setDiferencial] = useState("0.85");

  const r = useMemo(
    () => simularHipoteca({ capital: num(capital), anios: num(anios), diferencial: num(diferencial), euribor, euriborPrev }),
    [capital, anios, diferencial, euribor, euriborPrev],
  );

  const field = { backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", color: "var(--text-primary)" };
  const cls = "w-full px-3 py-2 min-h-[40px] rounded-md border";
  return (
    <div id="calculadora-hipoteca" className="p-4 rounded-xl border space-y-4 scroll-mt-24" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
      <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
        Calculadora de hipoteca variable (se calcula en tu navegador, no se guarda nada)
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
        <label className="space-y-1">
          <span>Capital pendiente (€)</span>
          <input type="number" inputMode="decimal" min={LIMITES.capital.min} max={LIMITES.capital.max} step="5000" value={capital} onChange={(e) => setCapital(e.target.value)} className={cls} style={field} />
        </label>
        <label className="space-y-1">
          <span>Años restantes</span>
          <input type="number" inputMode="decimal" min={LIMITES.anios.min} max={LIMITES.anios.max} step="1" value={anios} onChange={(e) => setAnios(e.target.value)} className={cls} style={field} />
        </label>
        <label className="space-y-1">
          <span>Diferencial del banco (%)</span>
          <input type="number" inputMode="decimal" min={LIMITES.diferencial.min} max={LIMITES.diferencial.max} step="0.05" value={diferencial} onChange={(e) => setDiferencial(e.target.value)} className={cls} style={field} />
        </label>
      </div>

      {!r ? (
        <p role="status" className="font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
          Revisa los datos: capital entre {LIMITES.capital.min.toLocaleString("es-ES")} y {LIMITES.capital.max.toLocaleString("es-ES")} €, de {LIMITES.anios.min} a {LIMITES.anios.max} años y diferencial entre {LIMITES.diferencial.min} y {LIMITES.diferencial.max} %.
        </p>
      ) : (
        <div aria-live="polite" className="space-y-3 font-mono text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="p-3 rounded-md border" style={{ borderColor: "var(--border-subtle)" }}>
              <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Cuota estimada (euríbor {pct(euribor)} % + {pct(num(diferencial))} % = {pct(r.tipoActual)} %)</span>
              <strong className="text-base text-[#0284c7]">{eur(r.cuotaActual)}/mes</strong>
            </div>
            <div className="p-3 rounded-md border" style={{ borderColor: "var(--border-subtle)" }}>
              <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Con el euríbor de hace un año ({pct(euriborPrev)} %)</span>
              <strong className="text-base">{eur(r.cuotaPrevia)}/mes</strong>
              <span className="block" style={{ color: "var(--text-secondary)" }}>Diferencia: {signo(r.difMes)}/mes ({signo(r.difAnio)}/año)</span>
            </div>
            <div className="p-3 rounded-md border" style={{ borderColor: "var(--border-subtle)" }}>
              <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Intereses restantes si el tipo no cambia</span>
              <strong className="text-base">{eur(r.interesesRestantes)}</strong>
            </div>
          </div>
          <div className="rounded-md border overflow-x-auto" style={{ borderColor: "var(--border-subtle)" }}>
            <table className="w-full text-left">
              <caption className="sr-only">Cuota si el euríbor sube o baja</caption>
              <thead>
                <tr style={{ color: "var(--text-muted)" }}>
                  <th scope="col" className="p-2 font-normal">Si el euríbor fuese…</th>
                  <th scope="col" className="p-2 font-normal">Cuota</th>
                  <th scope="col" className="p-2 font-normal">Frente a hoy</th>
                </tr>
              </thead>
              <tbody>
                {r.escenarios.map((e) => (
                  <tr key={e.delta} className="border-t" style={{ borderColor: "var(--border-subtle)" }}>
                    <th scope="row" className="p-2 font-bold">{String(e.euribor).replace(".", ",")} % ({e.delta > 0 ? "+" : "−"}{String(Math.abs(e.delta)).replace(".", ",")} puntos)</th>
                    <td className="p-2">{eur(e.cuota)}</td>
                    <td className="p-2" style={{ color: e.dif > 0 ? "#c8102e" : "#059669" }}>{signo(e.dif)}/mes</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ color: "var(--text-secondary)" }}>
            Estimación orientativa con el sistema francés (cuota constante) y el mismo capital y plazo en ambas fechas: no incluye comisiones, seguros ni bonificaciones, y tu banco aplica el euríbor de la fecha de revisión de tu contrato. Contrasta siempre la cifra con tu entidad.
          </p>
        </div>
      )}
    </div>
  );
}
