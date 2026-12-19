/**
 * Conector de Datos Publicos Oficiales de Espana a coste 0 EUR (sin IBEX 35 / BME).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TARGET_FILE = path.join(ROOT, "public/data/spain/utilities.json");

async function safeFetchText(url, { timeoutMs = 6500, headers = {} } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Noticiase24H-OpenData/22.1.2 (+https://noticiase.xyz/aviso-legal)",
        ...headers,
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

// Serie mensual del BCE: FM.M.U2.EUR.RT.MM.EURIBOR1YD_.HSTA (12 meses) y EURIBOR3MD_ (3 meses).
export function parseEcbCsvSeries(csv) {
  const lines = String(csv || "").trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const header = lines[0].split(",").map((h) => h.replace(/"/g, "").trim());
  const iTime = header.indexOf("TIME_PERIOD");
  const iValue = header.indexOf("OBS_VALUE");
  if (iTime < 0 || iValue < 0) return [];
  return lines.slice(1)
    .map((line) => line.split(",").map((c) => c.replace(/"/g, "").trim()))
    .map((cells) => ({ period: cells[iTime], value: Number(cells[iValue]) }))
    .filter((o) => /^\d{4}-\d{2}$/.test(o.period) && Number.isFinite(o.value) && o.value > -2 && o.value < 15)
    .sort((a, b) => a.period.localeCompare(b.period));
}

async function fetchWithRetry(url, opts, attempts = 2) {
  let lastError = null;
  for (let i = 0; i < attempts; i++) {
    try {
      return await safeFetchText(url, opts);
    } catch (error) {
      lastError = error;
      if (/HTTP 4\d\d/.test(String(error?.message))) break;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw lastError;
}

async function fetchEcbEuribor() {
  const base = "https://data-api.ecb.europa.eu/service/data/FM/M.U2.EUR.RT.MM";
  const opts = { timeoutMs: 25000, headers: { Accept: "text/csv" } };
  const [y1, m3] = await Promise.all([
    fetchWithRetry(`${base}.EURIBOR1YD_.HSTA?lastNObservations=13&detail=dataonly&format=csvdata`, opts),
    fetchWithRetry(`${base}.EURIBOR3MD_.HSTA?lastNObservations=1&detail=dataonly&format=csvdata`, opts).catch(() => ""),
  ]);
  const serie = parseEcbCsvSeries(y1);
  if (!serie.length) throw new Error("El BCE no devolvió la serie del Euríbor 12 meses.");
  const last = serie[serie.length - 1];
  const prevYear = serie.find((o) => o.period === `${Number(last.period.slice(0, 4)) - 1}${last.period.slice(4)}`);
  const m3Last = parseEcbCsvSeries(m3).pop();
  return {
    euribor12m: Number(last.value.toFixed(3)),
    euriborMonth: last.period,
    ...(m3Last ? { euribor3m: Number(m3Last.value.toFixed(3)) } : {}),
    ...(prevYear ? { euriborPrevYear: Number(prevYear.value.toFixed(3)) } : {}),
  };
}

async function fetchBdeEuribor12m() {
  const csv = await safeFetchText("https://www.bde.es/webbe/es/estadisticas/compartido/datos/csv/ti_1_7.csv");
  const lines = csv.trim().split(/\r?\n/).filter((l) => /^\d{4}|^[A-Z]{3}/i.test(l.trim()));
  for (const line of lines.slice().reverse()) {
    const separator = line.includes(";") ? ";" : ",";
    const nums = line.split(separator).slice(1)
      .map((cell) => String(cell).trim().replace(/\s/g, "").replace(",", "."))
      .filter((cell) => /^\d+(?:\.\d+)?$/.test(cell))
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0 && n < 15);
    if (nums.length) return Number(nums[nums.length - 1].toFixed(3));
  }
  return null;
}

// Fecha de hoy en Madrid (YYYY-MM-DD), que es la que usa el BOE.
function madridYmd(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

// ---------- Carburantes: API REST oficial del Ministerio (Geoportal de Hidrocarburos) ----------
const parsePrecio = (v) => {
  const n = Number(String(v || "").replace(",", "."));
  return Number.isFinite(n) && n > 0.3 && n < 5 ? n : null;
};
const media = (arr) => (arr.length ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3)) : null);

export function summarizeCarburantes(json, prevProvinces = []) {
  const lista = Array.isArray(json?.ListaEESSPrecio) ? json.ListaEESSPrecio : [];
  if (lista.length < 1000) return null;
  const nac = { g95: [], diesel: [], glp: [] };
  const porProv = new Map();
  for (const e of lista) {
    const g95 = parsePrecio(e["Precio Gasolina 95 E5"]);
    const diesel = parsePrecio(e["Precio Gasoleo A"]);
    const glp = parsePrecio(e["Precio Gases licuados del petróleo"]);
    if (g95) nac.g95.push(g95);
    if (diesel) nac.diesel.push(diesel);
    if (glp) nac.glp.push(glp);
    const code = String(e.IDProvincia || "").padStart(2, "0");
    if (!porProv.has(code)) porProv.set(code, { g95: [], diesel: [] });
    if (g95) porProv.get(code).g95.push(g95);
    if (diesel) porProv.get(code).diesel.push(diesel);
  }
  if (!nac.g95.length || !nac.diesel.length) return null;
  const m = String(json?.Fecha || "").match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  const date = m ? `${m[3]}-${m[2]}-${m[1]}` : madridYmd();
  const provinces = prevProvinces.map((p) => {
    const d = porProv.get(String(p.code).padStart(2, "0"));
    return d ? { ...p, g95: media(d.g95) ?? p.g95, diesel: media(d.diesel) ?? p.diesel } : p;
  });
  return {
    source: "MITECO Geoportal de Hidrocarburos (API REST oficial de precios de carburantes)",
    date,
    stations: lista.length,
    nationalAvgG95: media(nac.g95),
    nationalAvgDieselA: media(nac.diesel),
    nationalAvgGLP: media(nac.glp),
    provinces,
  };
}

async function fetchCarburantes(prev) {
  const raw = await fetchWithRetry(
    "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/",
    { timeoutMs: 45000, headers: { Accept: "application/json" } },
    3,
  );
  return summarizeCarburantes(JSON.parse(raw), prev?.provinces || []);
}

async function fetchReePvpc(todayStr) {
  const url = `https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real?start_date=${todayStr}T00:00&end_date=${todayStr}T23:59&time_trunc=hour`;
  const raw = await safeFetchText(url, { headers: { Accept: "application/json" } });
  const data = JSON.parse(raw);
  const included = Array.isArray(data?.included) ? data.included : [];
  const pvpcSeries = included.find((s) => /pvpc/i.test(s?.attributes?.title || s?.type || "")) || included[0];
  const values = pvpcSeries?.attributes?.values;
  if (!Array.isArray(values) || values.length < 12) return null;

  const hours = values.slice(0, 24).map((v, idx) => {
    const h1 = String(idx).padStart(2, "0");
    const h2 = String((idx + 1) % 24 || 24).padStart(2, "0");
    const eurKwh = Number((Number(v.value) / 1000).toFixed(4));
    return { hour: `${h1}-${h2}`, eurKwh };
  });

  const avg = Number((hours.reduce((a, b) => a + b.eurKwh, 0) / hours.length).toFixed(4));
  const sorted = [...hours].sort((a, b) => a.eurKwh - b.eurKwh);
  const minObj = sorted[0];
  const maxObj = sorted[sorted.length - 1];

  return {
    source: "Red Eléctrica (REData · apidatos.ree.es)",
    license: "CC-BY-4.0 Red Eléctrica de España",
    date: todayStr,
    avgEurKwh: avg,
    minHour: minObj.hour,
    minEurKwh: minObj.eurKwh,
    maxHour: maxObj.hour,
    maxEurKwh: maxObj.eurKwh,
    bestWindow: `Tramo óptimo hoy: ${minObj.hour} h (${minObj.eurKwh.toFixed(4)} €/kWh)`,
    hours,
  };
}

async function fetchEcbAndBde(prev) {
  const out = { ...(prev || {}) };
  const sourceStatus = { fxBce: null, euriborBde: null };

  try {
    const xml = await safeFetchText("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml");
    const timeMatch = xml.match(/\btime=['"]([0-9-]{10})['"]/i);
    if (timeMatch) out.date = timeMatch[1];
    const fx = { ...(out.fx || {}) };
    let found = 0;
    for (const cube of xml.matchAll(/<Cube\b([^>]*)\/?>/gi)) {
      const attrs = cube[1] || "";
      const currency = attrs.match(/\bcurrency=['"]([A-Z]{3})['"]/i)?.[1]?.toUpperCase();
      const rateText = attrs.match(/\brate=['"]([0-9]+(?:\.[0-9]+)?)['"]/i)?.[1];
      if (currency && ["USD", "GBP", "CHF", "JPY"].includes(currency) && rateText) {
        const rate = Number(rateText);
        if (Number.isFinite(rate) && rate > 0) {
          fx[currency] = rate;
          found++;
        }
      }
    }
    if (!found) throw new Error("El XML del BCE no contenía divisas reconocidas.");
    out.fx = fx;
    sourceStatus.fxBce = { ok: true, checkedAt: new Date().toISOString(), sourceDate: out.date || null };
  } catch (error) {
    sourceStatus.fxBce = { ok: false, checkedAt: new Date().toISOString(), error: String(error?.message || error).slice(0, 140) };
  }

  try {
    // Euríbor oficial (media mensual que se usa para revisar hipotecas) desde el
    // portal de datos del BCE; el CSV del Banco de España queda como respaldo.
    let euribor = null;
    try {
      euribor = await fetchEcbEuribor();
    } catch (ecbError) {
      const bde = await fetchBdeEuribor12m().catch(() => null);
      if (bde === null) throw ecbError;
      euribor = { euribor12m: bde };
    }
    Object.assign(out, euribor);
    out.source = "Banco Central Europeo (tipos de cambio eurofxref y Euríbor mensual del portal de datos del BCE)";
    sourceStatus.euriborBde = { ok: true, checkedAt: new Date().toISOString(), sourceDate: euribor.euriborMonth || null };
  } catch (error) {
    sourceStatus.euriborBde = { ok: false, checkedAt: new Date().toISOString(), error: String(error?.message || error).slice(0, 140) };
  }

  return { data: out, sourceStatus };
}

async function fetchBoeSummary() {
  // El BOE de hoy puede no estar publicado aún (madrugada) y no sale los domingos:
  // se prueba hoy (hora de Madrid) y, si da 404, los días anteriores.
  let lastError = null;
  for (let back = 0; back < 5; back++) {
    const d = new Date(Date.now() - back * 86400000);
    const ymd = madridYmd(d).replace(/-/g, "");
    try {
      const summary = await fetchBoeSummaryFor(ymd);
      if (summary) return summary;
    } catch (error) {
      lastError = error;
      if (!/HTTP 404/.test(String(error?.message))) throw error;
    }
  }
  throw lastError || new Error("No se encontró un sumario del BOE en los últimos días.");
}

async function fetchBoeSummaryFor(ymd) {
  const raw = await safeFetchText(`https://www.boe.es/datosabiertos/api/boe/sumario/${ymd}`, {
    timeoutMs: 12000,
    headers: { Accept: "application/json" },
  });
  const parsed = JSON.parse(raw);
  const sumario = parsed?.data?.sumario;
  if (!sumario) return null;

  const diario = Array.isArray(sumario.diario) ? sumario.diario[0] : sumario.diario;
  const issueNumber = String(diario?.numero || "Hoy");
  const secciones = Array.isArray(diario?.seccion) ? diario.seccion : [];
  const highlights = [];

  for (const sec of secciones) {
    const secName = sec?.nombre || "Sección BOE";
    const depts = Array.isArray(sec?.departamento) ? sec.departamento : sec?.departamento ? [sec.departamento] : [];
    for (const dep of depts) {
      const depName = dep?.nombre || "Organismo Oficial";
      const epigrafes = Array.isArray(dep?.epigrafe) ? dep.epigrafe : dep?.epigrafe ? [dep.epigrafe] : [];
      const items = epigrafes.flatMap((e) => (Array.isArray(e?.item) ? e.item : e?.item ? [e.item] : []));
      const directItems = Array.isArray(dep?.item) ? dep.item : dep?.item ? [dep.item] : [];
      for (const it of [...items, ...directItems]) {
        if (it?.titulo && highlights.length < 4) {
          const href = it?.url_html
            ? it.url_html.startsWith("http")
              ? it.url_html
              : `https://www.boe.es${it.url_html}`
            : "https://www.boe.es/";
          highlights.push({
            section: secName,
            department: depName,
            title: String(it.titulo).slice(0, 200),
            url: href,
          });
        }
      }
      if (highlights.length >= 4) break;
    }
    if (highlights.length >= 4) break;
  }

  if (!highlights.length) return null;
  return {
    source: "Agencia Estatal Boletín Oficial del Estado (boe.es/datosabiertos)",
    date: `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`,
    issueNumber,
    summaryUrl: `https://www.boe.es/boe/dias/${ymd.slice(0, 4)}/${ymd.slice(4, 6)}/${ymd.slice(6, 8)}/`,
    highlights,
  };
}

function checkAemetKeyExpiryAlert() {
  const issuedAt = process.env.AEMET_KEY_ISSUED_AT;
  if (!issuedAt) return null;
  const ageDays = Math.floor((Date.now() - new Date(issuedAt).getTime()) / 86400000);
  if (ageDays >= 75) {
    const warn = `[AVISO AEMET] Tu API Key de AEMET tiene ${ageDays} dias (caduca a los 90 dias). Renuevala gratis en opendata.aemet.es.`;
    console.warn(warn);
    return warn;
  }
  return null;
}

export async function refreshSpainUtilities() {
  fs.mkdirSync(path.dirname(TARGET_FILE), { recursive: true });
  let current = {};
  if (fs.existsSync(TARGET_FILE)) {
    try { current = JSON.parse(fs.readFileSync(TARGET_FILE, "utf8")); } catch {}
  }

  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);
  const [pvpcRes, ecbRes, boeRes, fuelRes] = await Promise.allSettled([
    fetchReePvpc(todayStr),
    fetchEcbAndBde(current.euriborFx),
    fetchBoeSummary(),
    fetchCarburantes(current.carburantes),
  ]);
  const aemetWarn = checkAemetKeyExpiryAlert();

  const sourceStatus = { ...(current.sourceStatus || {}) };
  const statusFromResult = (result, previous, hasValue) => {
    const ok = result.status === "fulfilled" && Boolean(hasValue(result.value));
    return {
      automated: true,
      ok,
      checkedAt: nowIso,
      lastSuccessAt: ok ? nowIso : previous?.lastSuccessAt || null,
      lastDataDate: ok ? (result.value?.date || previous?.lastDataDate || null) : (previous?.lastDataDate || null),
      ...(result.status === "rejected" ? { error: String(result.reason?.message || result.reason).slice(0, 140) } : {}),
      ...(result.status === "fulfilled" && !ok ? { error: "La fuente no devolvió datos utilizables; se conserva el valor anterior." } : {}),
    };
  };

  sourceStatus.pvpc = statusFromResult(pvpcRes, sourceStatus.pvpc, (v) => v && Array.isArray(v.hours) && v.hours.length > 0);
  const ecbData = ecbRes.status === "fulfilled" && ecbRes.value ? ecbRes.value : { data: current.euriborFx, sourceStatus: {} };
  sourceStatus.fxBce = {
    automated: true,
    ...(ecbData.sourceStatus?.fxBce || { ok: false, checkedAt: nowIso, error: String(ecbRes.reason?.message || "No se pudo consultar el BCE.").slice(0, 140) }),
    lastSuccessAt: ecbData.sourceStatus?.fxBce?.ok ? nowIso : sourceStatus.fxBce?.lastSuccessAt || null,
    lastDataDate: ecbData.sourceStatus?.fxBce?.ok ? (ecbData.sourceStatus.fxBce.sourceDate || null) : sourceStatus.fxBce?.lastDataDate || null,
  };
  sourceStatus.euriborBde = {
    automated: true,
    ...(ecbData.sourceStatus?.euriborBde || { ok: false, checkedAt: nowIso, error: String(ecbRes.reason?.message || "No se pudo consultar el Banco de España.").slice(0, 140) }),
    lastSuccessAt: ecbData.sourceStatus?.euriborBde?.ok ? nowIso : sourceStatus.euriborBde?.lastSuccessAt || null,
    lastDataDate: sourceStatus.euriborBde?.lastDataDate || null,
  };
  sourceStatus.boe = statusFromResult(boeRes, sourceStatus.boe, (v) => v && Array.isArray(v.highlights) && v.highlights.length > 0);
  sourceStatus.carburantes = statusFromResult(fuelRes, sourceStatus.carburantes, (v) => v && v.nationalAvgG95 && v.nationalAvgDieselA);
  // Estas secciones no tienen aún una tarea de extracción activa en este conector.
  for (const key of ["dgt", "aemet"]) {
    sourceStatus[key] = {
      automated: false,
      ok: null,
      checkedAt: nowIso,
      lastDataDate: current[key]?.date || current[key]?.updatedAt || null,
      note: "Sin actualización automática configurada; se conserva el último dato disponible.",
    };
  }

  const successfulRefresh = [sourceStatus.pvpc, sourceStatus.fxBce, sourceStatus.euriborBde, sourceStatus.boe, sourceStatus.carburantes]
    .some((s) => s?.ok === true);
  const updated = {
    ...current,
    version: "22.1.2",
    // updatedAt solo cambia cuando al menos una fuente oficial devuelve datos válidos.
    updatedAt: successfulRefresh ? nowIso : (current.updatedAt || null),
    lastCheckedAt: nowIso,
    sourceStatus,
    pvpc: pvpcRes.status === "fulfilled" && pvpcRes.value ? pvpcRes.value : current.pvpc,
    euriborFx: ecbData.data || current.euriborFx,
    boe: boeRes.status === "fulfilled" && boeRes.value ? boeRes.value : current.boe,
    carburantes: sourceStatus.carburantes.ok ? fuelRes.value : current.carburantes,
    aemet: {
      ...(current.aemet || {}),
      ...(aemetWarn ? { expiryWarning: aemetWarn } : {}),
    },
  };

  fs.writeFileSync(TARGET_FILE, JSON.stringify(updated, null, 2));
  return updated;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  refreshSpainUtilities()
    .then(() => console.log("[OK] Datos publicos oficiales de Espana sincronizados."))
    .catch((e) => console.warn("[AVISO Datos Espana]", e.message));
}
