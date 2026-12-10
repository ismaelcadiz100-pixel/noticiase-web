import { memo, useEffect, useState } from "react";
import { Link } from "react-router";
import { Zap, Car, Landmark, BookOpen, Globe, ArrowRight } from "lucide-react";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchSpainUtilities } from "../lib/newsApi.js";

export const SpainUtilitiesStrip = memo(function SpainUtilitiesStrip({ dailyKpis = null }) {
  const { prefs, setProvinceSlug } = useUserPrefs();
  const [util, setUtil] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchSpainUtilities({ signal: ctrl.signal })
      .then((d) => setUtil(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const provinces = util?.carburantes?.provinces || [];
  const activeProv =
    provinces.find((p) => p.slug === prefs.provinceSlug) ||
    provinces[0] || {
      slug: "cadiz",
      name: "Cádiz (Bahía / San Fernando)",
      tempMax: 18,
      tempMin: 11,
      sky: "Intervalos nubosos",
      g95: dailyKpis?.g95Avg ?? 1.489,
      diesel: dailyKpis?.dieselAvg ?? 1.398,
    };

  const pvpcAvg = util?.pvpc?.avgEurKwh ?? dailyKpis?.pvpcAvg ?? 0.1466;
  const pvpcMinHour = util?.pvpc?.minHour ?? dailyKpis?.pvpcMinHour ?? "03-04";
  const euribor = util?.euriborFx?.euribor12m ?? dailyKpis?.euribor12m ?? 2.462;
  const usd = util?.euriborFx?.fx?.USD ?? dailyKpis?.usd ?? 1.0568;
  const boeIssue = util?.boe?.issueNumber ?? dailyKpis?.boeIssue ?? "296";

  return (
    <section
      aria-label="Utilidades diarias oficiales de España y edición provincial"
      className="mb-5 rounded-xl border p-3.5 sm:p-4"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        borderTop: "3px solid #0284c7",
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 mb-3 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="flex items-center gap-2 flex-wrap">
          <Globe className="w-4 h-4 text-[#0284c7] shrink-0" aria-hidden="true" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
            Edición España · Tu provincia (sin GPS):
          </span>
          {provinces.length > 0 && (
            <select
              aria-label="Seleccionar provincia española"
              value={activeProv.slug}
              onChange={(e) => setProvinceSlug(e.target.value)}
              className="px-2.5 py-1 rounded-md border font-mono text-xs font-bold cursor-pointer outline-hidden"
              style={{
                backgroundColor: "var(--bg-elevated)",
                borderColor: "#0284c7",
                color: "var(--text-primary)",
              }}
            >
              {provinces.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <span className="font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
            · {activeProv.sky} ({activeProv.tempMin}º / {activeProv.tempMax}ºC)
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] shrink-0">
          <Link to="/resumen-expres" className="font-bold text-brand hover:underline inline-flex items-center gap-1">
            ⚡ Resumen 3 min <ArrowRight className="w-3 h-3" />
          </Link>
          <Link to="/servicios" className="font-bold text-[#0284c7] hover:underline inline-flex items-center gap-1">
            Panel España <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 min-[440px]:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono text-xs">
        <Link
          to="/luz-hoy"
          className="p-2.5 rounded-lg border flex items-center justify-between gap-2 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <div>
            <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>
              Luz PVPC Hoy (REE)
            </span>
            <strong className="text-sm text-[#059669]">{Number(pvpcAvg).toFixed(4)} €/kWh</strong>
            <span className="text-[10px] block" style={{ color: "var(--text-secondary)" }}>
              Mínima: {pvpcMinHour} h
            </span>
          </div>
          <Zap className="w-5 h-5 text-[#059669] shrink-0" aria-hidden="true" />
        </Link>

        <Link
          to="/carburantes"
          className="p-2.5 rounded-lg border flex items-center justify-between gap-2 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <div className="min-w-0">
            <span className="text-[10px] uppercase block truncate" style={{ color: "var(--text-muted)" }}>
              Carburantes · {activeProv.name.split(" ")[0]}
            </span>
            <strong className="text-sm text-[#7c3aed]">G95 {Number(activeProv.g95).toFixed(3)} €/L</strong>
            <span className="text-[10px] block" style={{ color: "var(--text-secondary)" }}>
              Diésel A: {Number(activeProv.diesel).toFixed(3)} €/L
            </span>
          </div>
          <Car className="w-5 h-5 text-[#7c3aed] shrink-0" aria-hidden="true" />
        </Link>

        <Link
          to="/euribor-hoy"
          className="p-2.5 rounded-lg border flex items-center justify-between gap-2 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <div>
            <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>
              Euríbor 12M & BCE
            </span>
            <strong className="text-sm text-[#0284c7]">{Number(euribor).toFixed(3)} %</strong>
            <span className="text-[10px] block" style={{ color: "var(--text-secondary)" }}>
              1 € = {Number(usd).toFixed(4)} USD
            </span>
          </div>
          <Landmark className="w-5 h-5 text-[#0284c7] shrink-0" aria-hidden="true" />
        </Link>

        <Link
          to="/boe-hoy"
          className="p-2.5 rounded-lg border flex items-center justify-between gap-2 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <div>
            <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>
              Sumario Oficial BOE
            </span>
            <strong className="text-sm text-[#d97706]">BOE n.º {boeIssue}</strong>
            <span className="text-[10px] block" style={{ color: "var(--text-secondary)" }}>
              Leyes, becas y oposiciones
            </span>
          </div>
          <BookOpen className="w-5 h-5 text-[#d97706] shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
});
