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
        "User-Agent": "Noticiase24H-OpenData/21.0 (+https://noticiase.xyz/aviso-legal)",
        ...headers,
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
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
  try {
    const xml = await safeFetchText("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml");
    const timeMatch = xml.match(/time=['"]([0-9-]{10})['"]/i);
    if (timeMatch) out.date = timeMatch[1];
    const fx = { ...(out.fx || {}) };
    for (const cur of ["USD", "GBP", "CHF", "JPY"]) {
      const m = xml.match(new RegExp(`currency=['"]${cur}['"]\s+rate=['"]([0-9.]+)['"]`, "i"));
      if (m) fx[cur] = Number(m[1]);
    }
    out.fx = fx;
  } catch {}

  try {
    const csv = await safeFetchText("https://www.bde.es/webbe/es/estadisticas/compartido/datos/csv/ti_1_7.csv");
    const lines = csv.trim().split(/\r?\n/).filter((l) => /^\d{4}|^[A-Z]{3}/i.test(l.trim()));
    if (lines.length > 0) {
      const last = lines[lines.length - 1].split(/[;,]/);
      const nums = last.map((c) => Number(String(c).replace(",", "."))).filter((n) => Number.isFinite(n) && n > 0 && n < 15);
      if (nums.length > 0) out.euribor12m = Number(nums[0].toFixed(3));
    }
  } catch {}

  return out;
}

async function fetchBoeSummary() {
  const d = new Date();
  if (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() - 1);
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const raw = await safeFetchText(`https://www.boe.es/datosabiertos/api/boe/sumario/${ymd}`, {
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
    try {
      current = JSON.parse(fs.readFileSync(TARGET_FILE, "utf8"));
    } catch {}
  }

  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);

  const [pvpcRes, ecbRes, boeRes] = await Promise.allSettled([
    fetchReePvpc(todayStr),
    fetchEcbAndBde(current.euriborFx),
    fetchBoeSummary(),
  ]);

  const aemetWarn = checkAemetKeyExpiryAlert();

  const updated = {
    ...current,
    version: "22.1.0",
    updatedAt: nowIso,
    pvpc: pvpcRes.status === "fulfilled" && pvpcRes.value ? pvpcRes.value : current.pvpc,
    euriborFx: ecbRes.status === "fulfilled" && ecbRes.value ? ecbRes.value : current.euriborFx,
    boe: boeRes.status === "fulfilled" && boeRes.value ? boeRes.value : current.boe,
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
