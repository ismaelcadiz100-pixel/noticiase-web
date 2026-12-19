// Racha de lectura y «claves del día»: todo vive en el navegador del lector
// (localStorage), sin cookies, sin servidor y sin datos personales.
const KEY = "noticiase-racha-v1";

export function madridDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

function dayDiff(a, b) {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
}

/** Suma el día de hoy a la racha: +1 si ayer también vino, se reinicia si faltó algún día. */
export function nextStreak(prev, today) {
  const p = prev && typeof prev === "object" ? prev : {};
  const best = Number(p.best) || 0;
  if (!p.last || !/^\d{4}-\d{2}-\d{2}$/.test(p.last)) return { last: today, count: 1, best: Math.max(best, 1) };
  const diff = dayDiff(p.last, today);
  if (diff <= 0) return { last: p.last, count: Number(p.count) || 1, best: Math.max(best, Number(p.count) || 1) };
  const count = diff === 1 ? (Number(p.count) || 0) + 1 : 1;
  return { last: today, count, best: Math.max(best, count) };
}

export function touchStreak(now = new Date()) {
  if (typeof window === "undefined") return { last: madridDay(now), count: 1, best: 1 };
  try {
    const prev = JSON.parse(localStorage.getItem(KEY) || "null");
    const next = nextStreak(prev, madridDay(now));
    localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  } catch {
    return { last: madridDay(now), count: 1, best: 1 };
  }
}

/** Una clave cuenta como leída si el lector abrió cualquiera de las noticias del grupo. */
export function clusterIsRead(cluster, readSet) {
  if (!cluster) return false;
  if (readSet.has(cluster.leadId)) return true;
  return (cluster.sources || []).some((s) => s && readSet.has(s.id));
}

export function dailyProgress(clusters, readIds) {
  const readSet = new Set(readIds || []);
  const items = (clusters || []).slice(0, 5).map((c) => ({ ...c, read: clusterIsRead(c, readSet) }));
  return { items, done: items.filter((i) => i.read).length, total: items.length };
}
