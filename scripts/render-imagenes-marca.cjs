/**
 * Dibuja con Playwright (Chromium) las imágenes de compartir (public/og) y los logos de Google News
 * con la paleta «Bosque y ámbar». No forma parte de la compilación: se lanza a mano con
 *   node scripts/render-imagenes-marca.cjs <carpeta-logos-google-news>
 */
const { chromium } = require("playwright");
const path = require("node:path");
const OG = path.join(__dirname, "..", "public", "og");
const GN = process.argv[2] || path.join(__dirname, "..", "tmp-google-news");

const C = { ink: "#0e2a22", line: "#1c4236", amber: "#f5b83d", mint: "#3dd6a5", coral: "#e4572e", sky: "#7dd3fc", green: "#0a6b52", text: "#f4f8f5", soft: "#d6e3dc", muted: "#a8bdb2" };
const FONT = "Inter,'Liberation Sans','DejaVu Sans',Arial,Helvetica,sans-serif";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const N_PATH = "M14 52V12h9l18 24V12h9v40h-9L23 28v24h-9z";
const logoTile = (size, bg, fg, dot) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${bg}"/><path d="${N_PATH}" fill="${fg}"/><circle cx="53" cy="11" r="5" fill="${dot}"/></svg>`;

const CARDS = [
  ["como-ahorrar-factura-luz-pvpc-2026", "ENERGÍA Y HOGAR", "Guía de la Tarifa PVPC 2026: Franjas y Ahorro Real", "Cómo aprovechar las horas solares y nocturnas de Red Eléctrica para reducir tu recibo mensual.", C.amber, 1200, 630],
  ["como-verificar-noticias-tiempo-real", "METODOLOGÍA EDITORIAL", "Cómo Verificar Noticias Urgentes en Menos de 2 Minutos", "Protocolo práctico en cinco pasos para contrastar alertas, leyes del BOE y cifras oficiales.", C.mint, 1200, 630],
  ["discover-16x9", "REDACCIÓN PROPIA · DISCOVER", "Actualidad Verificada y Datos Públicos de España en Directo", "Crónicas propias, consenso multi-fuente y herramientas diarias abiertas las 24 horas.", C.amber, 1280, 720],
  ["euribor-hipotecas-espana-guia-revision", "VIVIENDA E HIPOTECAS", "Euríbor e Hipotecas en España: Cómo Calcular tu Revisión", "Metodología oficial del Banco de España y claves para comparar tipo fijo, mixto y variable.", C.sky, 1200, 630],
  ["guia-ciberseguridad-espana-2026", "GUÍA DE REDACCIÓN", "Ciberseguridad en España 2026: Protege Móvil y Banca", "Recomendaciones oficiales de INCIBE y CCN-CERT frente a phishing, SMS fraudulentos y bloqueos DNS.", C.coral, 1200, 630],
  ["mapa-carburantes-baratos-espana-miteco", "MOVILIDAD Y AHORRO", "Carburantes en España: Cómo Localizar el Mejor Precio", "Uso inteligente de los datos oficiales del Geoportal MITECO en las 52 provincias españolas.", C.mint, 1200, 630],
  ["portada", "PORTADA EN DIRECTO", "Noticias de España y Datos Oficiales al Minuto", "Cobertura multi-fuente verificada, precio de la luz PVPC, carburantes, Euríbor, BOE y redacción propia.", C.amber, 1200, 630],
  ["resumen-expres", "RESUMEN DIARIO · 3 MIN", "Las 6 Claves del Día en Prensa y Economía Doméstica", "Síntesis multi-fuente verificada con audio integrado, luz PVPC, carburantes y Euríbor de hoy.", C.amber, 1200, 630],
  ["resumen-semanal-actualidad-espana", "SÍNTESIS SEMANAL", "Economía Doméstica, Vivienda, Empleo y Agenda Digital", "Claves verificadas sobre hipotecas, mercado laboral, transición energética y seguridad en España.", C.sky, 1200, 630],
  ["servicios-espana", "UTILIDADES PÚBLICAS ESPAÑA", "Luz PVPC, Gasolina por Provincia, Euríbor, Tiempo y BOE", "Panel diario gratuito con datos oficiales de Red Eléctrica, MITECO, BCE, AEMET, DGT y BOE.", C.mint, 1200, 630],
];

function cardHtml([, badge, title, sub, accent, w, h]) {
  const k = w / 1200;
  return `<body style="margin:0;width:${w}px;height:${h}px;background:linear-gradient(160deg,#0b221b,#071510);font-family:${FONT};position:relative;overflow:hidden">
  <div style="position:absolute;inset:0 0 auto 0;height:${14 * k}px;background:${accent}"></div>
  <div style="position:absolute;inset:0 auto 0 0;width:${16 * k}px;background:${accent}"></div>
  <div style="position:absolute;left:${56 * k}px;right:${56 * k}px;top:${52 * k}px;bottom:${52 * k}px;border:2px solid ${C.line};border-radius:${28 * k}px;background:${C.ink};padding:${36 * k}px ${36 * k}px;box-sizing:border-box;display:flex;flex-direction:column">
    <div style="display:flex;align-items:center;gap:${18 * k}px">${logoTile(60 * k, accent, C.ink, C.coral)}
      <div><div style="font-size:${38 * k}px;font-weight:900;color:${C.text};letter-spacing:-0.01em;line-height:1">NOTICIASE 24 H</div>
      <div style="font-size:${19 * k}px;font-weight:700;color:${C.muted};letter-spacing:.04em;margin-top:${6 * k}px">LA CORREDERA DE NOTICIAS EN TIEMPO REAL · ESPAÑA</div></div></div>
    <div style="margin-top:${26 * k}px"><span style="display:inline-block;background:${accent};color:${C.ink};font-weight:800;font-size:${20 * k}px;padding:${8 * k}px ${20 * k}px;border-radius:${8 * k}px;letter-spacing:.03em">${esc(badge)}</span></div>
    <div style="margin-top:${26 * k}px;font-size:${52 * k}px;font-weight:900;line-height:1.14;color:${C.text};letter-spacing:-0.015em;max-width:${960 * k}px">${esc(title)}</div>
    <div style="margin-top:${18 * k}px;font-size:${26 * k}px;line-height:1.4;color:${C.soft};max-width:${820 * k}px">${esc(sub)}</div>
    <div style="margin-top:auto;border-top:2px solid ${C.line};padding-top:${20 * k}px;font-size:${21 * k}px;font-weight:800;letter-spacing:.04em;color:${C.amber}">VERIFICADO · ACCESO ABIERTO SIN MUROS DE PAGO · DATOS OFICIALES</div>
  </div></body>`;
}

const wordmark = (size, c1, c2) => `<span style="font-size:${size}px;font-weight:900;letter-spacing:-0.03em;color:${c1}">NOTICIASE <span style="color:${c2}">24 H</span></span>`;
const LOGOS = [
  ["google-news-logo-cuadrado-1000", 1000, 1000, `<body style="margin:0;width:1000px;height:1000px;background:${C.ink};position:relative;overflow:hidden;font-family:${FONT}"><svg width="1000" height="1000" viewBox="0 0 1000 1000"><path d="M250 800V200h130l250 360V200h130v600H630L380 440v360z" fill="#ffffff"/><circle cx="850" cy="150" r="60" fill="${C.amber}"/><rect y="940" width="1000" height="60" fill="${C.amber}"/></svg></body>`],
  ["google-news-logo-rectangular-claro-2000x400", 2000, 400, `<body style="margin:0;width:2000px;height:400px;background:#ffffff;display:flex;align-items:center;font-family:${FONT}"><div style="margin-left:40px">${logoTile(320, C.ink, "#ffffff", C.amber)}</div><div style="margin-left:60px">${wordmark(190, C.ink, C.green)}</div></body>`],
  ["google-news-logo-rectangular-oscuro-2000x400", 2000, 400, `<body style="margin:0;width:2000px;height:400px;background:${C.ink};display:flex;align-items:center;font-family:${FONT}"><div style="margin-left:40px">${logoTile(320, C.amber, C.ink, C.coral)}</div><div style="margin-left:60px">${wordmark(190, "#ffffff", C.amber)}</div></body>`],
  ["portada-noticiase-1200x675", 1200, 675, `<body style="margin:0;width:1200px;height:675px;background:${C.ink};position:relative;font-family:${FONT}"><div style="position:absolute;left:90px;top:190px;display:flex;align-items:center;gap:34px">${logoTile(150, C.amber, C.ink, C.coral)}${wordmark(112, "#ffffff", C.amber)}</div><div style="position:absolute;left:90px;top:392px;font-size:28px;font-weight:700;letter-spacing:.2em;color:${C.soft}">LA CORREDERA DE NOTICIAS</div><div style="position:absolute;left:90px;top:445px;font-size:25px;font-weight:600;color:${C.muted}">Actualidad de España con fuentes enlazadas · noticiase.xyz</div><div style="position:absolute;inset:auto 0 0 0;height:18px;background:${C.amber}"></div></body>`],
];

(async () => {
  const b = await chromium.launch();
  for (const card of CARDS) {
    const p = await b.newPage({ viewport: { width: card[5], height: card[6] } });
    await p.setContent(`<!doctype html><meta charset="utf-8">${cardHtml(card)}`);
    await p.screenshot({ path: path.join(OG, card[0] + ".png") });
    await p.close();
  }
  for (const [name, w, h, html] of LOGOS) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<!doctype html><meta charset="utf-8">${html}`);
    await p.screenshot({ path: path.join(GN, name + ".png") });
    await p.close();
  }
  await b.close();
})();
