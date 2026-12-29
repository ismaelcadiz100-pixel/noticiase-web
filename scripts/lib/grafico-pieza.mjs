/**
 * Gráfico propio (SVG 1200×630) para las piezas automáticas, dibujado SOLO con los datos oficiales
 * de su propia tabla. No usa fotos ni material de terceros: es una imagen original de NOTICIASE.
 */
const W = 1200;
const H = 630;
const BG = "#0e2a22";
const TEJA = "#f5b83d"; // acento ámbar de la marca (nombre histórico de la constante)
const VERDE = "#4ade80";
const AMBAR = "#fbbf24";
const AZUL = "#7dd3fc";
const TEXTO = "#f4f1ea";
const APAGADO = "#a8bdb2";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** «0,1760», «47,1 %», «3,314 %», «+0,075» → número; si no es numérico, NaN. */
export function numeroEs(t) {
  const m = String(t ?? "").trim().replace(/\s*(%|€\/kWh)\s*$/, "").replace("−", "-").replace(/\./g, "").replace(",", ".");
  return /^[+-]?\d+(\.\d+)?$/.test(m) ? Number(m) : NaN;
}

function envuelve(texto, max, lineas) {
  const out = [];
  let cur = "";
  for (const w of String(texto).split(/\s+/)) {
    if ((cur + " " + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  if (out.length > lineas) { out.length = lineas; out[lineas - 1] = out[lineas - 1].replace(/\s+\S*$/, "") + "…"; }
  return out;
}

/** Devuelve { svg, alt } o null si la tabla no tiene una columna numérica que dibujar. */
export function graficoPieza(piece) {
  const t = piece?.tabla;
  if (!t?.rows?.length || !t.headers) return null;
  const rows = t.rows;
  let col = -1;
  for (let c = 1; c < t.headers.length; c++) {
    if (rows.every((r) => Number.isFinite(numeroEs(r[c])))) { col = c; if (!/cambio/i.test(t.headers[c])) break; }
  }
  if (col < 0) return null;
  // El euríbor llega del más reciente al más antiguo: se dibuja en orden cronológico.
  const cron = /euribor/i.test(piece.slug) ? [...rows].reverse() : rows;
  const items = cron.map((r) => ({
    label: String(r[0]),
    valor: numeroEs(r[col]),
    texto: String(r[col]),
    nivel: r[t.headers.indexOf("Nivel")] || r[t.headers.indexOf("Origen")] || "",
  }));
  const vertical = items.length >= 10 && items.every((i) => /^\d\d-\d\d h$|de 20\d\d$/.test(i.label));
  const color = (i) => (/^barata|^renovable/i.test(i.nivel) ? VERDE : /^cara/i.test(i.nivel) ? TEJA : /^media/i.test(i.nivel) ? AMBAR : /^no renovable/i.test(i.nivel) ? TEJA : AZUL);

  const titulo = envuelve(piece.titulo, 50, 2);
  const cab = titulo.map((l, k) => `<text x="60" y="${86 + k * 46}" fill="${TEXTO}" font-size="38" font-weight="700">${esc(l)}</text>`).join("");
  const top = 86 + titulo.length * 46 + 14;
  const bottom = H - 84;
  const max = Math.max(...items.map((i) => i.valor), 0);
  const min = Math.min(...items.map((i) => i.valor), 0);
  const rango = max - min || 1;
  let cuerpo = "";

  if (vertical) {
    const x0 = 70;
    const ancho = W - 140;
    const paso = ancho / items.length;
    const alto = bottom - top - 40;
    const base = top + 14 + alto * (max / rango);
    items.forEach((i, k) => {
      const h = Math.max(2, (Math.abs(i.valor) / rango) * alto);
      const y = i.valor >= 0 ? base - h : base;
      const x = x0 + k * paso + paso * 0.14;
      cuerpo += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(paso * 0.72).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${color(i)}"/>`;
      if (k % Math.ceil(items.length / 12) === 0) {
        const corto = i.label.replace(/ de 20\d\d$/, "").replace(/^(\d\d)-.*$/, "$1 h").slice(0, 12);
        cuerpo += `<text x="${(x + paso * 0.36).toFixed(1)}" y="${bottom + 24}" fill="${APAGADO}" font-size="17" text-anchor="middle">${esc(corto)}</text>`;
      }
    });
    const pMax = items.find((i) => i.valor === max);
    const pMin = items.find((i) => i.valor === Math.min(...items.map((x) => x.valor)));
    cuerpo += `<text x="${W - 60}" y="${top + 6}" fill="${APAGADO}" font-size="19" text-anchor="end">Máx. ${esc(pMax.texto)} (${esc(pMax.label)}) · Mín. ${esc(pMin.texto)} (${esc(pMin.label)})</text>`;
  } else {
    const filas = items.slice(0, 8);
    const fh = Math.min(52, (bottom - top) / filas.length);
    const lx = 60;
    const bx = 420;
    const bw = W - bx - 190;
    const mx = Math.max(...filas.map((i) => i.valor), 1);
    filas.forEach((i, k) => {
      const y = top + 8 + k * fh;
      const w = Math.max(3, (i.valor / mx) * bw);
      cuerpo += `<text x="${lx}" y="${(y + fh * 0.62).toFixed(1)}" fill="${TEXTO}" font-size="21">${esc(envuelve(i.label, 30, 1)[0])}</text>`;
      cuerpo += `<rect x="${bx}" y="${(y + fh * 0.12).toFixed(1)}" width="${w.toFixed(1)}" height="${(fh * 0.66).toFixed(1)}" rx="4" fill="${color(i)}"/>`;
      cuerpo += `<text x="${(bx + w + 12).toFixed(1)}" y="${(y + fh * 0.62).toFixed(1)}" fill="${APAGADO}" font-size="21">${esc(i.texto)}</text>`;
    });
  }

  const fuente = envuelve(String(t.caption || "").replace(/^.*Fuente:\s*/, "Fuente: "), 110, 1)[0] || "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family="Inter, 'Segoe UI', Arial, sans-serif"><title>${esc(piece.titulo)}</title><rect width="${W}" height="${H}" fill="${BG}"/><rect x="0" y="0" width="12" height="${H}" fill="${TEJA}"/>${cab}${cuerpo}<text x="60" y="${H - 22}" fill="${APAGADO}" font-size="18">${esc(fuente)}</text><text x="${W - 60}" y="${H - 22}" fill="${TEJA}" font-size="20" font-weight="700" text-anchor="end">NOTICIASE</text></svg>\n`;
  return { svg, alt: `Gráfico con los datos oficiales: ${piece.titulo}` };
}
