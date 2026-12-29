import { memo, useEffect, useState } from "react";
import { Link } from "react-router";
import { Zap, Car, Landmark, BookOpen, Globe, ArrowRight } from "lucide-react";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchSpainUtilities } from "../lib/newsApi.js";
import { madridHour, tramoActual } from "../lib/luzCalc.js";
import { getSpainUtilityFreshness } from "../lib/sourceFreshness.js";

export const SpainUtilitiesStrip = memo(function SpainUtilitiesStrip() {
  const { prefs, setProvinceSlug } = useUserPrefs();
  const [util, setUtil] = useState(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchSpainUtilities({ signal: ctrl.signal })
      .then((data) => setUtil(data))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const freshness = getSpainUtilityFreshness(util?.sourceStatus);
  const provinces = (freshness.carburantes || freshness.aemet) ? (util?.carburantes?.provinces || []) : [];
  const activeProv = provinces.find((province) => province.slug === prefs.provinceSlug) || provinces[0] || null;
  const euribor = freshness.euribor ? util?.euriborFx?.euribor12m : null;
  const usd = freshness.fxBce ? util?.euriborFx?.fx?.USD : null;
  const boeIssue = freshness.boe ? util?.boe?.issueNumber : null;
  const tramo = freshness.pvpc ? tramoActual(util?.pvpc?.hours, util?.pvpc?.avgEurKwh, madridHour()) : null;
  const hasUnverifiedSources = Object.values(freshness).some((isFresh) => !isFresh);

  return (
    <section
      aria-label="Utilidades oficiales de España con control de actualización"
      className="mb-4 sm:mb-5 rounded-xl border p-3 sm:p-4"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        borderTop: "3px solid var(--brand-accent)",
      }}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2.5 pb-2 sm:pb-3 mb-2 sm:mb-3 border-b" style={{ borderColor: "var(--border-subtle)" }}>
        <div className="flex items-center gap-2 flex-wrap">
          <Globe className="w-4 h-4 text-[#0284c7] shrink-0" aria-hidden="true" />
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
            Edición España<span className="hidden sm:inline"> · verificación de fuentes oficiales</span>
          </span>
          {activeProv ? (
            <>
              <select
                aria-label="Seleccionar provincia española"
                value={activeProv.slug}
                onChange={(event) => setProvinceSlug(event.target.value)}
                className="px-2.5 py-1 rounded-md border font-mono text-xs font-bold cursor-pointer outline-hidden"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "#0284c7", color: "var(--text-primary)" }}
              >
                {provinces.map((province) => (
                  <option key={province.slug} value={province.slug}>{province.name}</option>
                ))}
              </select>
              <span className="font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
                {freshness.aemet ? `· ${activeProv.sky} (${activeProv.tempMin}º / ${activeProv.tempMax}ºC)` : "· Meteorología pendiente de verificación"}
              </span>
            </>
          ) : (
            <span className="hidden sm:inline font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
              · Los datos provinciales aparecerán tras una comprobación oficial satisfactoria.
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] shrink-0">
          <Link to="/resumen-expres" className="font-bold text-brand hover:underline inline-flex items-center gap-1 py-1">
            ⚡ Resumen 3 min <ArrowRight className="w-3 h-3" />
          </Link>
          <Link to="/servicios" className="font-bold text-[#0284c7] hover:underline inline-flex items-center gap-1 py-1">
            Panel España <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {hasUnverifiedSources && (
        <details className="hidden sm:block mb-3 rounded-md border px-3 py-1.5 text-[10px] leading-relaxed" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
          <summary className="cursor-pointer font-bold">Transparencia: algunos datos aún no tienen comprobación oficial reciente</summary>
          <p className="mt-1.5">
            Los valores sin comprobación automática reciente se ocultan para no presentarlos como actuales. Consulta las fuentes oficiales enlazadas en el panel España.
            {util?.lastCheckedAt ? ` Última comprobación técnica: ${new Date(util.lastCheckedAt).toLocaleString("es-ES")}.` : " Aún no consta una comprobación técnica."}
          </p>
        </details>
      )}

      <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5 font-mono text-xs overflow-x-auto sm:overflow-visible snap-x snap-mandatory -mx-1 px-1 pb-1 sm:pb-0 sm:mx-0 sm:px-0">
        <Link to="/luz-hoy" className="p-2.5 rounded-lg border flex items-center justify-between gap-2 hover:opacity-90 transition-opacity shrink-0 basis-[72%] snap-start sm:basis-auto sm:shrink" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", borderLeft: "3px solid #059669" }}>
          <div>
            <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>Luz PVPC · REE</span>
            <strong className="text-[13px] sm:text-sm leading-tight block text-[#059669]">{freshness.pvpc ? `${Number(util?.pvpc?.avgEurKwh).toFixed(4)} €/kWh` : "Pendiente de verificación"}</strong>
            <span className="text-[10px] block" style={{ color: "var(--text-secondary)" }}>
              {freshness.pvpc ? (tramo ? `Ahora ${tramo.nivel} · mínima ${util?.pvpc?.minHour} h` : `Mínima: ${util?.pvpc?.minHour} h`) : "Sin precio actual confirmado"}
            </span>
          </div>
          <Zap className="w-5 h-5 text-[#059669] shrink-0" aria-hidden="true" />
        </Link>

        <Link to="/carburantes" className="p-2.5 rounded-lg border flex items-center justify-between gap-2 hover:opacity-90 transition-opacity shrink-0 basis-[72%] snap-start sm:basis-auto sm:shrink" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", borderLeft: "3px solid #7c3aed" }}>
          <div className="min-w-0">
            <span className="text-[10px] uppercase block truncate" style={{ color: "var(--text-muted)" }}>
              Carburantes{activeProv && freshness.carburantes ? ` · ${activeProv.name.split(" ")[0]}` : " · MITECO"}
            </span>
            <strong className="text-[13px] sm:text-sm leading-tight block text-[#7c3aed]">{freshness.carburantes && activeProv ? `G95 ${Number(activeProv.g95).toFixed(3)} €/L` : "Pendiente de verificación"}</strong>
            <span className="text-[10px] block" style={{ color: "var(--text-secondary)" }}>
              {freshness.carburantes && activeProv ? `Diésel A: ${Number(activeProv.diesel).toFixed(3)} €/L` : "Sin precios actuales confirmados"}
            </span>
          </div>
          <Car className="w-5 h-5 text-[#7c3aed] shrink-0" aria-hidden="true" />
        </Link>

        <Link to="/euribor-hoy" className="p-2.5 rounded-lg border flex items-center justify-between gap-2 hover:opacity-90 transition-opacity shrink-0 basis-[72%] snap-start sm:basis-auto sm:shrink" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", borderLeft: "3px solid #0284c7" }}>
          <div>
            <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>Euríbor 12M & BCE</span>
            <strong className="text-[13px] sm:text-sm leading-tight block text-[#0284c7]">{euribor !== null && euribor !== undefined ? `${Number(euribor).toFixed(3)} %` : "Pendiente de verificación"}</strong>
            <span className="text-[10px] block" style={{ color: "var(--text-secondary)" }}>
              {usd !== null && usd !== undefined ? `1 € = ${Number(usd).toFixed(4)} USD` : "Sin tipo de cambio confirmado"}
            </span>
          </div>
          <Landmark className="w-5 h-5 text-[#0284c7] shrink-0" aria-hidden="true" />
        </Link>

        <Link to="/boe-hoy" className="p-2.5 rounded-lg border flex items-center justify-between gap-2 hover:opacity-90 transition-opacity shrink-0 basis-[72%] snap-start sm:basis-auto sm:shrink" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", borderLeft: "3px solid #d97706" }}>
          <div>
            <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>Sumario oficial BOE</span>
            <strong className="text-[13px] sm:text-sm leading-tight block text-[#d97706]">{boeIssue ? `BOE n.º ${boeIssue}` : "Pendiente de verificación"}</strong>
            <span className="text-[10px] block" style={{ color: "var(--text-secondary)" }}>Leyes, ayudas y disposiciones</span>
          </div>
          <BookOpen className="w-5 h-5 text-[#d97706] shrink-0" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
});
