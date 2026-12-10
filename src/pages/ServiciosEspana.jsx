import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router";
import { Zap, Car, Landmark, BookOpen, AlertTriangle, ExternalLink, Globe, Info } from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { fetchSpainUtilities } from "../lib/newsApi.js";
import { applySectionSEO } from "../lib/seo.js";

const HUB_SEO = {
  all: {
    path: "/servicios",
    title: "Datos Oficiales de España Hoy: Luz PVPC, Gasolina, Euríbor, Tiempo y BOE | NOTICIASE 24 H",
    desc: "Panel diario gratuito de utilidad pública en España con datos oficiales de Red Eléctrica, MITECO, BCE, Banco de España, AEMET, DGT y BOE.",
    og: "/og/servicios-espana.png",
    h1: "DATOS OFICIALES Y EDICIÓN HIPERLOCAL DE ESPAÑA",
  },
  luz: {
    path: "/luz-hoy",
    title: "Precio de la Luz Hoy Hora a Hora (Tarifa PVPC Red Eléctrica) | NOTICIASE 24 H",
    desc: "Consulta el precio oficial de la luz PVPC hoy en España hora a hora (Red Eléctrica REData), franja más barata y consejos de ahorro.",
    og: "/og/como-ahorrar-factura-luz-pvpc-2026.png",
    h1: "PRECIO DE LA LUZ PVPC HOY HORA A HORA EN ESPAÑA",
  },
  carburantes: {
    path: "/carburantes",
    title: "Precio de Gasolina 95 y Diésel Hoy por Provincia en España (MITECO) | NOTICIASE 24 H",
    desc: "Precios medios oficiales de Gasolina 95 y Gasóleo A hoy en las provincias españolas con datos del Geoportal MITECO y previsión meteorológica.",
    og: "/og/mapa-carburantes-baratos-espana-miteco.png",
    h1: "PRECIO DE GASOLINA 95 Y DIÉSEL HOY POR PROVINCIA",
  },
  euribor: {
    path: "/euribor-hoy",
    title: "Euríbor Hoy, Divisas BCE y Simulador de Revisión de Hipoteca | NOTICIASE 24 H",
    desc: "Consulta el Euríbor oficial a 12 meses, tipos de cambio del Banco Central Europeo y calcula al instante la cuota de tu hipoteca en España.",
    og: "/og/euribor-hipotecas-espana-guia-revision.png",
    h1: "EURÍBOR HOY, DIVISAS BCE Y SIMULADOR HIPOTECARIO",
  },
  boe: {
    path: "/boe-hoy",
    title: "Claves del BOE Hoy: Leyes, Ayudas, Becas y Oposiciones | NOTICIASE 24 H",
    desc: "Resumen diario del Boletín Oficial del Estado (BOE Datos Abiertos) e incidencias interurbanas de carreteras DGT en España.",
    og: "/og/servicios-espana.png",
    h1: "SUMARIO DEL BOE HOY Y ESTADO DE CARRETERAS DGT",
  },
};

export default function ServiciosEspana({ initialTab = "all" }) {
  const { prefs, setProvinceSlug } = useUserPrefs();
  const [util, setUtil] = useState(null);
  const [capital, setCapital] = useState(150000);
  const [years, setYears] = useState(25);
  const [spread, setSpread] = useState(0.85);

  const seo = HUB_SEO[initialTab] || HUB_SEO.all;

  useEffect(() => {
    window.scrollTo(0, 0);
    applySectionSEO({
      title: seo.title,
      description: seo.desc,
      path: seo.path,
      section: seo.h1,
      ogImage: seo.og,
    });
  }, [seo]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchSpainUtilities({ signal: ctrl.signal })
      .then((d) => setUtil(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const provinces = util?.carburantes?.provinces || [];
  const activeProv = provinces.find((p) => p.slug === prefs.provinceSlug) || provinces[0];

  const euribor12m = util?.euriborFx?.euribor12m ?? 2.462;
  const euriborPrev = util?.euriborFx?.euriborPrevYear ?? 3.679;

  const mortgageCalc = useMemo(() => {
    function calcMonthly(principal, yrs, annualRatePct) {
      const n = Math.max(12, yrs * 12);
      const r = Math.max(0.0001, annualRatePct / 100 / 12);
      return (principal * r) / (1 - Math.pow(1 + r, -n));
    }
    const nowMonthly = calcMonthly(capital, years, euribor12m + spread);
    const prevMonthly = calcMonthly(capital, years, euriborPrev + spread);
    const diffMonth = nowMonthly - prevMonthly;
    return {
      nowMonthly: nowMonthly.toFixed(2),
      prevMonthly: prevMonthly.toFixed(2),
      diffMonth: diffMonth.toFixed(2),
      diffYear: (diffMonth * 12).toFixed(2),
    };
  }, [capital, years, spread, euribor12m, euriborPrev]);

  const hours = util?.pvpc?.hours || [];
  const maxPvpc = Math.max(0.25, ...hours.map((h) => h.eurKwh));

  const showLuz = initialTab === "all" || initialTab === "luz";
  const showFuel = initialTab === "all" || initialTab === "carburantes";
  const showEuribor = initialTab === "all" || initialTab === "euribor";
  const showBoe = initialTab === "all" || initialTab === "boe";

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main id="contenido-principal" className="flex-1 layout-shell py-7 space-y-7">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#0284c7] mb-1">
            NOTICIASE 24 H · SERVICIO PÚBLICO Y DATOS ABIERTOS OFICIALES
          </p>
          <h1 className="font-display text-3xl sm:text-5xl tracking-wide leading-none mb-3">
            {seo.h1}
          </h1>

          <div className="flex flex-wrap gap-2 font-mono text-xs">
            {[
              { id: "all", to: "/servicios", label: "Todo España" },
              { id: "luz", to: "/luz-hoy", label: "⚡ Luz PVPC 24h" },
              { id: "carburantes", to: "/carburantes", label: "⛽ Gasolina y Tiempo" },
              { id: "euribor", to: "/euribor-hoy", label: "🏦 Euríbor e Hipoteca" },
              { id: "boe", to: "/boe-hoy", label: "📜 BOE y Tráfico DGT" },
            ].map((t) => {
              const active = initialTab === t.id;
              return (
                <Link
                  key={t.id}
                  to={t.to}
                  className="px-3.5 py-2 rounded-md border font-bold transition-colors"
                  style={{
                    backgroundColor: active ? "#0284c7" : "var(--bg-surface)",
                    borderColor: active ? "#0284c7" : "var(--border-subtle)",
                    color: active ? "#ffffff" : "var(--text-secondary)",
                  }}
                >
                  {t.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Selector hiperlocal provincial */}
        {activeProv && (
          <div
            className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="flex items-center gap-2.5 flex-wrap">
              <Globe className="w-5 h-5 text-[#0284c7]" aria-hidden="true" />
              <span className="font-mono text-xs font-bold">Tu provincia seleccionada:</span>
              <select
                aria-label="Seleccionar provincia"
                value={activeProv.slug}
                onChange={(e) => setProvinceSlug(e.target.value)}
                className="px-3 py-1.5 rounded-md border font-mono text-xs font-bold cursor-pointer"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "#0284c7" }}
              >
                {provinces.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name} ({p.ccaa})
                  </option>
                ))}
              </select>
            </div>
            <div className="font-mono text-xs flex flex-wrap items-center gap-3">
              <span>🌡️ <strong>{activeProv.tempMin}º / {activeProv.tempMax}ºC</strong> ({activeProv.sky})</span>
              <span>⛽ G95: <strong>{activeProv.g95.toFixed(3)} €/L</strong></span>
              <span>Diésel: <strong>{activeProv.diesel.toFixed(3)} €/L</strong></span>
            </div>
          </div>
        )}

        {/* 1. Precio de la Luz PVPC 24 horas */}
        {showLuz && (
          <section
            className="rounded-xl border p-5 sm:p-6 space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderLeft: "4px solid #059669" }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl tracking-wide flex items-center gap-2">
                  <Zap className="w-6 h-6 text-[#059669]" aria-hidden="true" /> PRECIO DE LA LUZ PVPC HOY (24 HORAS)
                </h2>
                <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                  Fuente oficial: {util?.pvpc?.source || "Red Eléctrica (REData · CC-BY-4.0)"} · {util?.pvpc?.bestWindow}
                </p>
              </div>
              <Link to="/actualidad/como-ahorrar-factura-luz-pvpc-2026" className="font-mono text-xs font-bold text-[#059669] hover:underline">
                Leer guía de ahorro PVPC →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
              <div className="p-3.5 rounded-lg border" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Hora más barata hoy</span>
                <strong className="text-lg text-[#059669]">{util?.pvpc?.minHour} h · {util?.pvpc?.minEurKwh} €/kWh</strong>
              </div>
              <div className="p-3.5 rounded-lg border" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Precio medio diario</span>
                <strong className="text-lg text-[#0284c7]">{util?.pvpc?.avgEurKwh} €/kWh</strong>
              </div>
              <div className="p-3.5 rounded-lg border" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                <span className="block text-[10px] uppercase" style={{ color: "var(--text-muted)" }}>Hora pico más cara</span>
                <strong className="text-lg text-[#c8102e]">{util?.pvpc?.maxHour} h · {util?.pvpc?.maxEurKwh} €/kWh</strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-xs">
              {hours.map((h) => {
                const ratio = Math.round((h.eurKwh / maxPvpc) * 100);
                const tone = h.eurKwh <= 0.115 ? "#059669" : h.eurKwh >= 0.19 ? "#c8102e" : "#d97706";
                return (
                  <div
                    key={h.hour}
                    className="px-3 py-2 rounded-md border flex items-center gap-2.5"
                    style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                  >
                    <span className="w-14 shrink-0 font-bold">{h.hour}h</span>
                    <div className="flex-1 h-2.5 rounded-full overflow-hidden bg-black/20">
                      <div className="h-full rounded-full" style={{ width: `${ratio}%`, backgroundColor: tone }} />
                    </div>
                    <span className="w-20 text-right font-bold" style={{ color: tone }}>
                      {h.eurKwh.toFixed(4)} €
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 2. Euríbor, Divisas BCE y Simulador Hipotecario */}
        {showEuribor && (
          <section
            className="rounded-xl border p-5 sm:p-6 space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderLeft: "4px solid #0284c7" }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl tracking-wide flex items-center gap-2">
                  <Landmark className="w-6 h-6 text-[#0284c7]" aria-hidden="true" /> EURÍBOR HOY, DIVISAS BCE Y SIMULADOR HIPOTECARIO
                </h2>
                <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                  {util?.euriborFx?.source} · {util?.euriborFx?.note}
                </p>
              </div>
              <Link to="/actualidad/euribor-hipotecas-espana-guia-revision" className="font-mono text-xs font-bold text-[#0284c7] hover:underline">
                Guía de revisión hipotecaria →
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-xs">
              <div className="p-3 rounded-lg border" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>Euríbor 12M</span>
                <strong className="text-base text-[#0284c7]">{euribor12m} %</strong>
              </div>
              {Object.entries(util?.euriborFx?.fx || { USD: 1.0568, GBP: 0.8294, CHF: 0.9285, JPY: 158.42 }).map(([cur, val]) => (
                <div key={cur} className="p-3 rounded-lg border" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                  <span className="text-[10px] uppercase block" style={{ color: "var(--text-muted)" }}>1 EUR / {cur}</span>
                  <strong className="text-base">{val}</strong>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border space-y-4" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
              <p className="font-mono text-xs font-bold uppercase tracking-wider">
                Calculadora instantánea de revisión anual de hipoteca (100 % local en tu navegador)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                <label className="space-y-1">
                  <span>Capital pendiente (€)</span>
                  <input
                    type="number"
                    min="20000"
                    max="1500000"
                    step="5000"
                    value={capital}
                    onChange={(e) => setCapital(Number(e.target.value) || 100000)}
                    className="w-full px-3 py-2 rounded-md border"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  />
                </label>
                <label className="space-y-1">
                  <span>Años restantes</span>
                  <input
                    type="number"
                    min="1"
                    max="40"
                    value={years}
                    onChange={(e) => setYears(Number(e.target.value) || 20)}
                    className="w-full px-3 py-2 rounded-md border"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  />
                </label>
                <label className="space-y-1">
                  <span>Diferencial banco (%)</span>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.05"
                    value={spread}
                    onChange={(e) => setSpread(Number(e.target.value) || 0.8)}
                    className="w-full px-3 py-2 rounded-md border"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t font-mono text-xs" style={{ borderColor: "var(--border-subtle)" }}>
                <span>Cuota estimada actual: <strong className="text-base text-[#0284c7]">{mortgageCalc.nowMonthly} €/mes</strong></span>
                <span>Hace 1 año ({euriborPrev}%): <strong>{mortgageCalc.prevMonthly} €/mes</strong></span>
                <span className="font-bold text-[#059669]">
                  Variación: {mortgageCalc.diffMonth} €/mes ({mortgageCalc.diffYear} €/año)
                </span>
              </div>
            </div>
          </section>
        )}

        {/* 3. Carburantes MITECO y Previsión por Provincia */}
        {showFuel && (
          <section
            className="rounded-xl border p-5 sm:p-6 space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderLeft: "4px solid #7c3aed" }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl tracking-wide flex items-center gap-2">
                  <Car className="w-6 h-6 text-[#7c3aed]" aria-hidden="true" /> CARBURANTES (MITECO) Y TIEMPO POR PROVINCIA
                </h2>
                <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                  Media España hoy: Gasolina 95 <strong>{util?.carburantes?.nationalAvgG95} €/L</strong> · Gasóleo A <strong>{util?.carburantes?.nationalAvgDieselA} €/L</strong> · GLP <strong>{util?.carburantes?.nationalAvgGLP} €/L</strong>
                </p>
              </div>
              <Link to="/actualidad/mapa-carburantes-baratos-espana-miteco" className="font-mono text-xs font-bold text-[#7c3aed] hover:underline">
                Cómo ahorrar al repostar →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}>
                    <th className="py-2 pr-3">Provincia</th>
                    <th className="py-2 px-3">Gasolina 95</th>
                    <th className="py-2 px-3">Diésel A</th>
                    <th className="py-2 pl-3">Estado cielo / Temp.</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
                  {provinces.map((p) => {
                    const selected = p.slug === activeProv?.slug;
                    return (
                      <tr
                        key={p.slug}
                        onClick={() => setProvinceSlug(p.slug)}
                        className="cursor-pointer hover:opacity-85"
                        style={{ backgroundColor: selected ? "color-mix(in srgb, #7c3aed 12%, transparent)" : "transparent" }}
                      >
                        <td className="py-2.5 pr-3 font-bold">{p.name}</td>
                        <td className="py-2.5 px-3 text-[#7c3aed] font-bold">{p.g95.toFixed(3)} €/L</td>
                        <td className="py-2.5 px-3">{p.diesel.toFixed(3)} €/L</td>
                        <td className="py-2.5 pl-3" style={{ color: "var(--text-secondary)" }}>
                          {p.sky} ({p.tempMin}º / {p.tempMax}ºC)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* 4. Sumario BOE Hoy e Incidencias DGT (con nota legal de cobertura) */}
        {showBoe && (
          <section
            className="rounded-xl border p-5 sm:p-6 space-y-5"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderLeft: "4px solid #d97706" }}
          >
            <div>
              <h2 className="font-display text-2xl sm:text-3xl tracking-wide flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-[#d97706]" aria-hidden="true" /> CLAVES DEL BOE HOY (EDICIÓN N.º {util?.boe?.issueNumber || "296"})
              </h2>
              <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
                Fuente: {util?.boe?.source}
              </p>
            </div>

            <div className="space-y-3">
              {(util?.boe?.highlights || []).map((item, idx) => (
                <article
                  key={idx}
                  className="p-4 rounded-lg border space-y-1"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <p className="font-mono text-[10px] font-bold uppercase text-[#d97706]">
                    {item.section} · {item.department}
                  </p>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-editorial text-sm sm:text-base font-bold hover:underline inline-flex items-start gap-1.5"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1" aria-hidden="true" />
                  </a>
                </article>
              ))}
            </div>

            <div className="pt-4 border-t space-y-3" style={{ borderColor: "var(--border-subtle)" }}>
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#d97706]" aria-hidden="true" /> Estado de Carreteras Interurbanas (DGT NAP DATEX II)
              </h3>
              <p className="font-mono text-[11px] flex items-start gap-1.5" style={{ color: "var(--text-muted)" }}>
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{util?.dgt?.coverageExclusion}</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs">
                {(util?.dgt?.activeSummary || []).map((inc, idx) => (
                  <div key={idx} className="p-3 rounded-lg border" style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}>
                    <div className="flex items-center justify-between mb-1">
                      <strong>{inc.road} · {inc.province}</strong>
                      <span className="px-2 py-0.5 rounded-xs bg-[#d97706]/20 text-[#d97706] font-bold text-[10px] uppercase">
                        {inc.level}
                      </span>
                    </div>
                    <p style={{ color: "var(--text-secondary)" }}>{inc.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <p className="font-mono text-[11px] text-center" style={{ color: "var(--text-muted)" }}>
          {util?.disclaimer}
        </p>

        <CoffeeDonateInline />
      </main>

      <Footer />
    </div>
  );
}
