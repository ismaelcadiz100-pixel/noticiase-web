// Calculadora de hipoteca variable: cuota mensual por el sistema francés a partir del euríbor oficial.
// Es una estimación orientativa: no incluye comisiones, seguros, bonificaciones ni cláusulas de cada banco.

export const LIMITES = {
  capital: { min: 1000, max: 5000000 },
  anios: { min: 1, max: 40 },
  diferencial: { min: 0, max: 6 },
};

// Cuota mensual de un préstamo a interés fijo durante `anios`, con tipo anual en % (≥ 0).
export function cuotaMensual(capital, anios, tipoPct) {
  const n = Math.round(anios * 12);
  if (!(capital > 0) || !(n > 0) || !Number.isFinite(tipoPct)) return null;
  const tipo = Math.max(0, tipoPct);
  const r = tipo / 100 / 12;
  if (r === 0) return capital / n;
  return (capital * r) / (1 - Math.pow(1 + r, -n));
}

function dentro(valor, { min, max }) {
  return Number.isFinite(valor) && valor >= min && valor <= max;
}

const r2 = (x) => Math.round(x * 100) / 100;

// euribor y euriborPrev: euríbor 12 meses actual y de hace un año (en %). Devuelve null si algún dato no es válido.
export function simularHipoteca({ capital, anios, diferencial, euribor, euriborPrev }) {
  if (!dentro(capital, LIMITES.capital) || !dentro(anios, LIMITES.anios) || !dentro(diferencial, LIMITES.diferencial)) return null;
  if (!Number.isFinite(euribor) || !Number.isFinite(euriborPrev)) return null;
  const n = Math.round(anios * 12);
  const actual = cuotaMensual(capital, anios, euribor + diferencial);
  const previa = cuotaMensual(capital, anios, euriborPrev + diferencial);
  const escenarios = [-1, -0.5, 0.5, 1].map((delta) => {
    const cuota = cuotaMensual(capital, anios, euribor + delta + diferencial);
    return { delta, euribor: r2(euribor + delta), cuota: r2(cuota), dif: r2(cuota - actual) };
  });
  return {
    tipoActual: r2(Math.max(0, euribor + diferencial)),
    cuotaActual: r2(actual),
    cuotaPrevia: r2(previa),
    difMes: r2(actual - previa),
    difAnio: r2((actual - previa) * 12),
    // Intereses que quedarían por pagar si el tipo no cambiase hasta el final.
    interesesRestantes: r2(actual * n - capital),
    escenarios,
  };
}
