/**
 * Motor SSG de Prerrenderizado HTML Real en tiempo de compilacion (ejecutado tras vite build).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ALL_ARTICLES as ACTUALIDAD_ARTICLES, AUTOMATIC_PIECES } from "./lib/all-articles.mjs";
import { SECTIONS } from "../src/config/sections.js";
import { articleImage, buildArticleJsonLd, getRelatedArticles, wasUpdated, absoluteUrl } from "../src/lib/ownArticles.js";
import { swgHeadTags, swgNewsletterCtaHtml } from "../src/lib/swg.js";
import { getSpainUtilityFreshness } from "../src/lib/sourceFreshness.js";
import { evaluateNewsSnapshotFreshness } from "../src/lib/newsFreshness.js";
import { GENERAL_FEEDS, sectionFeedPath } from "./lib/section-feeds.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const PUBLIC = path.join(ROOT, "public");
const BASE_URL = (process.env.SITE_URL || "https://noticiase.xyz").replace(/\/+$/, "");

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function readJsonSafe(relPath, fallback = null) {
  const full = path.join(PUBLIC, relPath);
  if (!fs.existsSync(full)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(full, "utf8"));
  } catch {
    return fallback;
  }
}

// Buscadores: <title> ≤ 70 caracteres y description ≤ 160 (se cortan en palabra).
// og:/twitter: conservan el texto completo.
const BRAND_SUFFIX = " | NOTICIASE 24 H";
function seoTitle(title) {
  const t = String(title || "").trim();
  if (t.length <= 70) return t;
  const bare = t.endsWith(BRAND_SUFFIX) ? t.slice(0, -BRAND_SUFFIX.length) : t;
  return bare.length <= 70 ? bare : clampWords(bare, 70);
}
function seoDescription(desc) {
  return clampWords(String(desc || "").trim(), 160);
}
function clampWords(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.«(—-]+$/u, "")}…`;
}

function buildPageHtml(shellHtml, { title, desc, routePath, ogImage, ogType = "website", jsonLd = null, bodyHtml = "", noindex = false, extraHead = "" }) {
  const fullUrl = routePath === "/" ? `${BASE_URL}/` : `${BASE_URL}${routePath}`;
  const fullImg = ogImage?.startsWith("http") ? ogImage : `${BASE_URL}${ogImage || "/og/portada.png"}`;

  let out = shellHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(seoTitle(title))}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${esc(seoDescription(desc))}" />`)
    .replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${esc(fullUrl)}" />`)
    .replace(/<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="${esc(ogType)}" />`)
    .replace(/<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta\s+property="og:description"[^>]*>/i, `<meta property="og:description" content="${esc(desc)}" />`)
    .replace(/<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${esc(fullUrl)}" />`)
    .replace(/<meta\s+property="og:image"[^>]*>/i, `<meta property="og:image" content="${esc(fullImg)}" />`)
    .replace(/<meta\s+name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${esc(title)}" />`)
    .replace(/<meta\s+name="twitter:description"[^>]*>/i, `<meta name="twitter:description" content="${esc(desc)}" />`)
    .replace(/<meta\s+name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${esc(fullImg)}" />`);

  out = out.replace(
    /<meta\s+name="robots"[^>]*>/i,
    `<meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"}" />`
  );

  if (extraHead) {
    out = out.replace("</head>", `    ${extraHead}\n  </head>`);
  }

  if (jsonLd) {
    const ldScript = `\n    <script id="seo-prerender-ld" type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`;
    out = out.replace("</head>", `${ldScript}\n  </head>`);
  }

  out = out.replace(
    /<noscript>[\s\S]*?<\/noscript>/i,
    `<noscript><div style="padding:1rem;background:#0a1220;color:#fff;text-align:center;font-family:sans-serif;">Edición HTML estática accesible de <strong>NOTICIASE 24 H</strong>.</div></noscript>`
  );

  out = out.replace(
    '<div id="root"></div>',
    `<div id="root"><div class="ssr-shell" style="max-width:1200px;margin:0 auto;padding:1.5rem 1rem;">${bodyHtml}</div></div>`
  );

  return out;
}

function writeRoute(routePath, html) {
  if (routePath === "/") {
    fs.writeFileSync(path.join(DIST, "index.html"), html);
    return;
  }
  const clean = routePath.replace(/^\/+|\/+$/g, "");
  const dir = path.join(DIST, clean);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
}

function renderNavHtml() {
  return `<header><nav aria-label="Navegación principal">
    <a href="/"><strong>NOTICIASE 24 H</strong></a> ·
    <a href="/resumen-expres">Resumen Diario 3 min</a> ·
    <a href="/actualidad">Redacción Propia</a> ·
    <a href="/servicios">Datos Oficiales España</a> ·
    <a href="/luz-hoy">Panel PVPC</a> ·
    <a href="/carburantes">Panel de carburantes</a> ·
    <a href="/euribor-hoy">Panel Euríbor</a> ·
    <a href="/boe-hoy">Panel BOE</a> ·
    <a href="/quienes-somos">Quiénes Somos</a> ·
    <a href="/contacto">Contacto</a>
  </nav></header>`;
}

function main() {
  const shellPath = path.join(DIST, "index.html");
  if (!fs.existsSync(shellPath)) {
    console.warn("[Prerender] dist/index.html no existe todavia; omitiendo.");
    return;
  }
  const shellHtml = fs.readFileSync(shellPath, "utf8");
  const homeData = readJsonSafe("data/home.json", { items: [], topClusters: [] });
  const metaData = readJsonSafe("data/meta.json", {});
  const newsFreshness = evaluateNewsSnapshotFreshness(metaData);
  const newsIsFresh = newsFreshness.fresh;
  const utilities = readJsonSafe("data/spain/utilities.json", {});
  const utilityFreshness = getSpainUtilityFreshness(utilities?.sourceStatus);
  const express = readJsonSafe("data/express-briefing.json", { stories: [] });
  const pendingOfficialData = (label, url) => `<p role="status">Los datos guardados de ${esc(label)} no han superado una comprobación automática reciente. Se ocultan para no presentarlos como actuales. <a href="${esc(url)}">Consultar fuente oficial</a>.</p>`;

  let count = 0;

  const clusterHtml = (newsIsFresh ? (homeData.topClusters || []) : [])
    .slice(0, 6)
    .map(
      (c) =>
        `<article><h3>${esc(c.titulo)}</h3><p>${esc(c.resumen)} — <strong>Cobertura contrastada en ${c.sourceCount} medios:</strong> ${(c.sources || []).map((s) => esc(s.fuente)).join(", ")}.</p></article>`
    )
    .join("");
  const capaBHtml = ACTUALIDAD_ARTICLES.map(
    (a) => `<article><h3><a href="/actualidad/${esc(a.slug)}">${esc(a.titulo)}</a></h3><p>${esc(a.resumen)}</p></article>`
  ).join("");
  // Enlaces internos a las crónicas propias más recientes (secciones y paneles): reparte autoridad hacia /actualidad/*.
  const recentOwn = [...ACTUALIDAD_ARTICLES]
    .filter((a) => a?.slug && a?.titulo)
    .sort((a, b) => new Date(b.fechaPublicacion || 0).getTime() - new Date(a.fechaPublicacion || 0).getTime())
    .slice(0, 6);
  const ownLinksHtml = recentOwn.length
    ? `<section><h2>Últimas crónicas de la Redacción Propia</h2><ul>${recentOwn.map((a) => `<li><a href="/actualidad/${esc(a.slug)}">${esc(a.titulo)}</a></li>`).join("")}</ul></section>`
    : "";
  const secLinks = SECTIONS.map((s) => `<a href="/${esc(s.slug)}">${esc(s.label)}</a>`).join(" · ");

  writeRoute(
    "/",
    buildPageHtml(shellHtml, {
      title: "NOTICIASE 24 H — Noticias de España y datos públicos",
      desc: "Diario digital abierto con cobertura multi-fuente, crónicas propias y acceso a fuentes públicas. Los datos oficiales se muestran como actuales solo tras una comprobación satisfactoria.",
      routePath: "/",
      ogImage: "/og/portada.png",
      noindex: !newsIsFresh,
      // La portada pinta primero con home.json: se pide en paralelo al JS para ganar una vuelta de red.
      extraHead: `<link rel="preload" href="/data/home.json" as="fetch" type="application/json" crossorigin="anonymous" />`,
      bodyHtml: `${renderNavHtml()}<main id="contenido-principal">
        <h1>NOTICIASE 24 H — La Corredera de Noticias y Fuentes Públicas de España</h1>
        <p>Información contrastada, cobertura comparada multi-fuente y utilidades públicas con controles de vigencia y transparencia.</p>
        <section><h2>Panel de fuentes oficiales</h2>
          <ul>
            <li><a href="/luz-hoy">Precio PVPC de Red Eléctrica:</a> ${utilityFreshness.pvpc ? `${esc(utilities?.pvpc?.avgEurKwh)} €/kWh · mínimo ${esc(utilities?.pvpc?.minHour)} h` : "Pendiente de verificación automática"}</li>
            <li><a href="/carburantes">Carburantes (MITECO):</a> ${utilityFreshness.carburantes ? `Gasolina 95 ${esc(utilities?.carburantes?.nationalAvgG95)} €/L · Diésel A ${esc(utilities?.carburantes?.nationalAvgDieselA)} €/L` : "Pendiente de verificación automática"}</li>
            <li><a href="/euribor-hoy">Euríbor y divisas:</a> ${utilityFreshness.euribor ? `${esc(utilities?.euriborFx?.euribor12m)}% · 1 € = ${esc(utilities?.euriborFx?.fx?.USD)} USD` : "Pendiente de verificación automática"}</li>
            <li><a href="/boe-hoy">Sumario oficial del BOE:</a> ${utilityFreshness.boe ? `Edición n.º ${esc(utilities?.boe?.issueNumber)}` : "Pendiente de verificación automática"}</li>
          </ul>
        </section>
        <section><h2>NOTICIASE 24 H · Redacción Propia y Guías Verificadas</h2>${capaBHtml}</section>
        <section><h2>Temas de Mayor Consenso en Prensa Española</h2>${newsIsFresh ? clusterHtml : pendingOfficialData("la actualidad multi-fuente", "https://news.google.com/")}</section>
        <section><h2>Directorio de las 26 Secciones</h2><p>${secLinks}</p></section>
      </main>`,
    })
  );
  count++;

  writeRoute(
    "/actualidad",
    buildPageHtml(shellHtml, {
      title: "Redacción Propia — Crónicas, Análisis y Guías Verificadas | NOTICIASE 24 H",
      desc: "Artículos originales firmados, guías prácticas de ahorro y seguridad y análisis documentados con fuentes oficiales en España.",
      routePath: "/actualidad",
      ogImage: "/og/discover-16x9.png",
      bodyHtml: `${renderNavHtml()}<main id="contenido-principal">
        <h1>NOTICIASE 24 H · Redacción Propia — Crónicas y Guías</h1>
        <p>Periodismo de servicio público, guías verificadas con fuentes primarias oficiales y acceso 100 % abierto.</p>
        ${capaBHtml}
      </main>`,
    })
  );
  count++;

  for (const art of ACTUALIDAD_ARTICLES) {
    const tableHtml = art.tabla
      ? `<table><thead><tr>${art.tabla.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${art.tabla.rows
          .map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody></table>`
      : "";
    const sec = SECTIONS.find((s) => s.slug === art.categoria);
    const related = getRelatedArticles(art, ACTUALIDAD_ARTICLES, 3);
    const fotoHtml = art.foto?.url
      ? `<figure><img src="${esc(art.foto.url)}" alt="${esc(art.foto.pie || art.titulo)}" width="1200" height="675" style="max-width:100%;height:auto" />${art.foto.pie ? `<figcaption>${esc(art.foto.pie)}</figcaption>` : ""}${art.foto.licencia ? `<p>Licencia: ${esc(art.foto.licencia)}${art.foto.origen ? ` · <a href="${esc(art.foto.origen)}" rel="noopener noreferrer">Origen de la foto</a>` : ""}</p>` : ""}</figure>`
      : "";
    const artBody = `${renderNavHtml()}<main id="contenido-principal"><article>
      <nav aria-label="Migas de pan"><a href="/">NOTICIASE 24 H</a> / <a href="/actualidad">Redacción Propia</a>${sec ? ` / <a href="/${esc(sec.slug)}">${esc(sec.label)}</a>` : ""}</nav>
      <p>${esc(art.etiqueta)} · ${(art.automatica || art.sinPersona) ? `<a href="/politica-editorial#piezas-automaticas"><strong>${esc(art.cargoAutor)}</strong></a>` : `Por <a href="/quienes-somos#autor"><strong>${esc(art.autor)}</strong></a> (${esc(art.cargoAutor)})`}</p>
      <p>Publicada: <time datetime="${esc(art.fechaPublicacion)}">${esc(art.fechaPublicacion)}</time>${wasUpdated(art) ? ` · Actualizada: <time datetime="${esc(art.fechaActualizacion)}">${esc(art.fechaActualizacion)}</time>` : ""}${art.fechaRevision ? ` · Fuentes comprobadas: <time datetime="${esc(art.fechaRevision)}">${esc(art.fechaRevision)}</time>` : ""}</p>
      <h1>${esc(art.titulo)}</h1>
      <p><strong>${esc(art.resumen)}</strong></p>
      ${fotoHtml}
      ${art.claves?.length ? `<h2>Claves en 30 segundos</h2>
      <ul>${art.claves.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
      ${art.parrafos.map((p) => `<p>${esc(p)}</p>`).join("")}
      ${tableHtml}
      <h2>Fuentes oficiales consultadas</h2>
      <ul>${(art.fuentes || []).map((f) => `<li><a href="${esc(f.url)}">${esc(f.nombre)}</a></li>`).join("")}</ul>
      ${art.correccion ? `<p role="note"><strong>Corregido${wasUpdated(art) ? ` el <time datetime="${esc(art.fechaActualizacion)}">${esc(art.fechaActualizacion)}</time>` : ""}:</strong> ${esc(art.correccion)}</p>` : ""}
      <p>¿Has visto un error? <a href="mailto:soporte@desarrollo-i-a.com?subject=${encodeURIComponent(`Rectificación: ${art.titulo}`)}">Solicitar rectificación</a> · Se revisa en 48 horas hábiles (<a href="/politica-editorial">política de correcciones</a>).</p>
      ${swgNewsletterCtaHtml()}
    </article>
    ${related.length ? `<section><h2>Sigue leyendo</h2><ul>${related.map((r) => `<li><a href="/actualidad/${esc(r.slug)}">${esc(r.titulo)}</a></li>`).join("")}</ul></section>` : ""}
    </main>`;

    writeRoute(
      `/actualidad/${art.slug}`,
      buildPageHtml(shellHtml, {
        title: `${art.titulo} | NOTICIASE 24 H`,
        desc: art.resumen,
        routePath: `/actualidad/${art.slug}`,
        ogImage: articleImage(art),
        ogType: "article",
        jsonLd: buildArticleJsonLd(art, { baseUrl: BASE_URL, sectionLabel: sec?.label }),
        extraHead: swgHeadTags(),
        bodyHtml: artBody,
      })
    );
    count++;
  }

  const expStoriesHtml = (newsIsFresh ? (express.stories || []) : [])
    .map((s) => `<article><h2>${s.rank}. ${esc(s.titulo)} (${s.sourceCount} medios)</h2><p>${esc(s.resumen)}</p></article>`)
    .join("");
  writeRoute(
    "/resumen-expres",
    buildPageHtml(shellHtml, {
      title: "Resumen Diario Exprés en 3 Minutos — Consenso y Datos Hoy | NOTICIASE 24 H",
      desc: "Las noticias de mayor consenso en la prensa española y enlaces a los paneles de fuentes oficiales, que muestran sus estados de verificación.",
      routePath: "/resumen-expres",
      ogImage: "/og/resumen-expres.png",
      ogType: "article",
      noindex: !newsIsFresh,
      bodyHtml: `${renderNavHtml()}<main id="contenido-principal">
        <h1>NOTICIASE 24 H · Resumen Diario Exprés (Lectura en 3 minutos)</h1>
        <p>${esc(express.edition || "Edición diaria verificada")} · Por ${esc(express.author || "Ismael Recio Romero")}</p>
        ${newsIsFresh ? expStoriesHtml : pendingOfficialData("el resumen de actualidad", "https://news.google.com/")}
      </main>`,
    })
  );
  count++;

  const pvpcTable = utilityFreshness.pvpc
    ? `<table><thead><tr><th>Franja Horaria</th><th>Precio PVPC (€/kWh)</th></tr></thead><tbody>${(utilities?.pvpc?.hours || [])
      .map((h) => `<tr><td>${esc(h.hour)} h</td><td>${esc(h.eurKwh)} €/kWh</td></tr>`)
      .join("")}</tbody></table>`
    : pendingOfficialData("PVPC de Red Eléctrica", "https://www.esios.ree.es/");

  const fuelTable = utilityFreshness.carburantes
    ? `<table><thead><tr><th>Provincia</th><th>Gasolina 95 (€/L)</th><th>Diésel A (€/L)</th><th>Tiempo</th></tr></thead><tbody>${(utilities?.carburantes?.provinces || [])
      .map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.g95)} €/L</td><td>${esc(p.diesel)} €/L</td><td>${utilityFreshness.aemet ? `${esc(p.sky)} (${esc(p.tempMin)}º/${esc(p.tempMax)}º)` : "Meteorología pendiente de verificación"}</td></tr>`)
      .join("")}</tbody></table>`
    : pendingOfficialData("carburantes", "https://geoportalgasolineras.es/geoportal-instalaciones/Inicio");

  const boeList = utilityFreshness.boe
    ? `<ul>${(utilities?.boe?.highlights || [])
      .map((b) => `<li><strong>${esc(b.section)} (${esc(b.department)}):</strong> <a href="${esc(b.url)}">${esc(b.title)}</a></li>`)
      .join("")}</ul>`
    : pendingOfficialData("sumario del BOE", "https://www.boe.es/");

  const euriborSummary = utilityFreshness.euribor
    ? `<p>Última consulta comprobada: Euríbor 12M <strong>${esc(utilities?.euriborFx?.euribor12m)}%</strong> · divisas: 1 EUR = ${esc(utilities?.euriborFx?.fx?.USD)} USD / ${esc(utilities?.euriborFx?.fx?.GBP)} GBP.</p>`
    : pendingOfficialData("Euríbor y divisas", "https://www.bde.es/");

  const hubs = [
    {
      path: "/servicios",
      title: "Datos Públicos de España: PVPC, Carburantes, Euríbor y BOE | NOTICIASE 24 H",
      desc: "Panel de fuentes públicas de España. Cada bloque indica si sus datos oficiales han superado una comprobación automática reciente.",
      og: "/og/servicios-espana.png",
      h1: "Datos Oficiales y Edición Hiperlocal de España",
      body: `<p>${esc(utilities?.disclaimer)}</p><h2>Precios PVPC de Red Eléctrica</h2>${pvpcTable}<h2>Carburantes y meteorología por provincia</h2>${fuelTable}<h2>Euríbor y divisas</h2>${euriborSummary}<h2>Sumario del BOE</h2>${boeList}<h2>Incidencias de tráfico DGT</h2>${utilityFreshness.dgt ? "Datos de tráfico verificados en la última comprobación." : pendingOfficialData("incidencias de tráfico DGT", "https://nap.dgt.es/es/dataset") }<h2>Predicción meteorológica AEMET</h2>${utilityFreshness.aemet ? "Datos meteorológicos verificados en la última comprobación." : pendingOfficialData("meteorología AEMET", "https://www.aemet.es/")}`,
    },
    {
      path: "/luz-hoy",
      title: "Datos PVPC de Red Eléctrica y Verificación de Precios | NOTICIASE 24 H",
      desc: "Últimos precios PVPC publicados por Red Eléctrica REData. Los datos se muestran solo tras una comprobación automática satisfactoria.",
      og: "/og/como-ahorrar-factura-luz-pvpc-2026.png",
      h1: "Datos PVPC de Red Eléctrica",
      body: utilityFreshness.pvpc
        ? `<p>Fuente oficial: Red Eléctrica (REData · CC-BY-4.0). Precio medio comprobado: <strong>${esc(utilities?.pvpc?.avgEurKwh)} €/kWh</strong> · Mínimo: <strong>${esc(utilities?.pvpc?.minHour)} h (${esc(utilities?.pvpc?.minEurKwh)} €/kWh)</strong> · Máximo: <strong>${esc(utilities?.pvpc?.maxHour)} h (${esc(utilities?.pvpc?.maxEurKwh)} €/kWh)</strong>.</p>${pvpcTable}`
        : pvpcTable,
    },
    {
      path: "/carburantes",
      title: "Datos de Carburantes por Provincia — Fuente MITECO | NOTICIASE 24 H",
      desc: "Acceso a los precios oficiales del Geoportal MITECO. Los valores solo se muestran cuando su actualización está verificada.",
      og: "/og/mapa-carburantes-baratos-espana-miteco.png",
      h1: "Datos de Gasolina y Diésel por Provincia",
      body: utilityFreshness.carburantes
        ? `<p>Fuente oficial: Geoportal de Hidrocarburos MITECO. Última extracción comprobada: Gasolina 95 <strong>${esc(utilities?.carburantes?.nationalAvgG95)} €/L</strong> · Gasóleo A <strong>${esc(utilities?.carburantes?.nationalAvgDieselA)} €/L</strong>.</p>${fuelTable}`
        : fuelTable,
    },
    {
      path: "/euribor-hoy",
      title: "Euríbor y Divisas Oficiales BCE/Banco de España | NOTICIASE 24 H",
      desc: "Consulta las últimas series del Banco de España y del Banco Central Europeo. La vigencia de los datos se indica junto al panel.",
      og: "/og/euribor-hipotecas-espana-guia-revision.png",
      h1: "Euríbor, Tipos de Cambio BCE y Calculadora Hipotecaria",
      body: euriborSummary,
    },
    {
      path: "/boe-hoy",
      title: "Sumario y Publicaciones del Boletín Oficial del Estado | NOTICIASE 24 H",
      desc: "Resumen y enlaces directos al sumario oficial del Boletín Oficial del Estado, indicando el estado de su última comprobación.",
      og: "/og/servicios-espana.png",
      h1: utilityFreshness.boe ? `Sumario del BOE · Edición n.º ${utilities?.boe?.issueNumber}` : "Sumario del Boletín Oficial del Estado",
      body: boeList,
    },
  ];

  for (const h of hubs) {
    writeRoute(
      h.path,
      buildPageHtml(shellHtml, {
        title: h.title,
        desc: h.desc,
        routePath: h.path,
        ogImage: h.og,
        noindex: h.path === "/servicios"
          ? !Object.values(utilityFreshness).some(Boolean)
          : h.path === "/luz-hoy" ? !utilityFreshness.pvpc
          : h.path === "/carburantes" ? !utilityFreshness.carburantes
          : h.path === "/euribor-hoy" ? !utilityFreshness.euribor
          : h.path === "/boe-hoy" ? !utilityFreshness.boe : false,
        bodyHtml: `${renderNavHtml()}<main id="contenido-principal"><h1>${esc(h.h1)}</h1>${h.body}${ownLinksHtml}</main>`,
      })
    );
    count++;
  }

  const legalPages = [
    ["/quienes-somos", "Quiénes Somos y Equipo Editorial | NOTICIASE 24 H", "Dirección editorial (Ismael Recio Romero), misión de acceso abierto y transparencia de NOTICIASE 24 H en España."],
    ["/politica-editorial", "Política Editorial, Verificación y Correcciones (48 h) | NOTICIASE 24 H", "Estándares de verificación con fuentes primarias, separación de capas informativas y protocolo de rectificación en 48 horas."],
    ["/contacto", "Contacto | NOTICIASE 24 H", "Cómo escribir a NOTICIASE: rectificaciones, sugerencias, derechos de protección de datos y plazos de respuesta."],
    ["/aviso-legal", "Aviso Legal (LSSI-CE y Art. 129 bis LPI) | NOTICIASE 24 H", "Información legal obligatoria conforme a la Ley 34/2002 (LSSI-CE) y respeto a editores conforme al Art. 129 bis LPI."],
    ["/privacidad", "Política de Privacidad y Protección de Datos (RGPD) | NOTICIASE 24 H", "Tratamiento responsable sin perfiles comerciales propios, analítica sin cookies y ejercicio de derechos RGPD."],
    ["/cookies", "Política de Cookies y Almacenamiento Local (Guía AEPD) | NOTICIASE 24 H", "Detalle técnico de preferencias locales exentas y consentimiento previo AEPD con caducidad máxima de 24 meses."],
    ["/boletin", "Boletín por correo: privacidad, consentimiento y baja | NOTICIASE 24 H", "Condiciones del boletín de NOTICIASE por correo: datos que se piden, consentimiento con doble confirmación, baja en un clic y derechos RGPD."],
    ["/estadisticas", "Estadísticas, Core Web Vitals y Salud RSS | NOTICIASE 24 H", "Panel público de transparencia técnica, latencia de fuentes RSS y métricas de rendimiento en tiempo real."],
  ];
  for (const [lp, lt, ld] of legalPages) {
    writeRoute(
      lp,
      buildPageHtml(shellHtml, {
        title: lt,
        desc: ld,
        routePath: lp,
        ogImage: "/og/portada.png",
        bodyHtml: `${renderNavHtml()}<main id="contenido-principal"><h1>${esc(lt)}</h1><p>${esc(ld)} Dirección editorial: Ismael Recio Romero · Contacto: soporte@desarrollo-i-a.com.</p></main>`,
      })
    );
    count++;
  }

  for (const sec of SECTIONS) {
    const secItems = newsIsFresh ? readJsonSafe(`data/sections/${sec.slug}.json`, []).slice(0, 18) : [];
    const listHtml = secItems.map((it) => `<li><strong>${esc(it.fuente)}:</strong> ${esc(it.titulo)}</li>`).join("");
    writeRoute(
      `/${sec.slug}`,
      buildPageHtml(shellHtml, {
        title: sec.seoTitle,
        desc: sec.seoDesc,
        routePath: `/${sec.slug}`,
        ogImage: "/og/portada.png",
        noindex: !newsIsFresh || secItems.length < 3,
        extraHead: `<link rel="alternate" type="application/rss+xml" title="${esc(`NOTICIASE — ${sec.label}`)}" href="${BASE_URL}${sectionFeedPath(sec.slug)}" />`,
        bodyHtml: `${renderNavHtml()}<main id="contenido-principal"><h1>NOTICIASE 24 H · ${esc(sec.label)}</h1><p>${esc(sec.subtitle)}</p>${newsIsFresh ? `<ul>${listHtml}</ul>` : pendingOfficialData(`la sección ${sec.label}`, "https://news.google.com/")}${ownLinksHtml}</main>`,
      })
    );
    count++;
  }

  {
    const feedLink = (title, href) => `<li><a href="${esc(href)}">${esc(title)}</a> · <a href="https://feedly.com/i/subscription/feed/${encodeURIComponent(`${BASE_URL}${href}`)}" rel="noopener">Feedly</a> · <a href="https://www.inoreader.com/?add_feed=${encodeURIComponent(`${BASE_URL}${href}`)}" rel="noopener">Inoreader</a></li>`;
    const general = GENERAL_FEEDS.map((f) => feedLink(f.title, f.path)).join("");
    const bySection = SECTIONS.map((sec) => feedLink(`NOTICIASE — ${sec.label}`, sectionFeedPath(sec.slug))).join("");
    writeRoute(
      "/suscribirse",
      buildPageHtml(shellHtml, {
        title: "Suscríbete por RSS a NOTICIASE 24 H: todas las secciones",
        desc: "Canales RSS de NOTICIASE 24 H: todas las noticias, redacción propia, resumen diario y un canal por cada sección. Compatible con Feedly, Inoreader y cualquier lector.",
        routePath: "/suscribirse",
        ogImage: "/og/portada.png",
        extraHead: SECTIONS.map((sec) => `<link rel="alternate" type="application/rss+xml" title="${esc(`NOTICIASE — ${sec.label}`)}" href="${BASE_URL}${sectionFeedPath(sec.slug)}" />`).join("\n    "),
        bodyHtml: `${renderNavHtml()}<main id="contenido-principal"><h1>Suscríbete a NOTICIASE por RSS</h1><p>Recibe los titulares en tu lector de noticias. Todos los canales en un archivo: <a href="/feeds/noticiase.opml">OPML</a>.</p><h2>Canales generales</h2><ul>${general}</ul><h2>Un canal por sección</h2><ul>${bySection}</ul></main>`,
      })
    );
    count++;
  }

  {
    // Archivo de 90 días: el índice se prerrenderiza; cada día se pinta en el navegador.
    const archiveIndex = readJsonSafe("data/archivo/index.json", null);
    const archiveDays = Array.isArray(archiveIndex?.days) ? archiveIndex.days.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d?.day || "")) : [];
    const fmtDay = (day) => {
      const [y, m, d] = day.split("-").map(Number);
      return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("es-ES", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
    };
    const daysHtml = archiveDays.map((d) => `<li><a href="/archivo/${esc(d.day)}">${esc(fmtDay(d.day))}</a> · ${Number(d.count) || 0} noticias</li>`).join("");
    writeRoute(
      "/archivo",
      buildPageHtml(shellHtml, {
        title: "Archivo de noticias de los últimos 3 meses, día a día | NOTICIASE 24 H",
        desc: "Todas las noticias que ha recogido NOTICIASE en los últimos 90 días, ordenadas por día y por sección, con enlace a cada medio original.",
        routePath: "/archivo",
        ogImage: "/og/portada.png",
        noindex: archiveDays.length === 0,
        bodyHtml: `${renderNavHtml()}<main id="contenido-principal"><h1>Archivo de noticias: últimos 3 meses</h1><p>Noticias recogidas en los últimos 90 días, día a día (hora de España). Cada titular enlaza a su medio original.</p>${archiveDays.length ? `<ul>${daysHtml}</ul>` : "<p>El archivo aún no está disponible.</p>"}</main>`,
      })
    );
    count++;
  }

  writeOwnFeed();
  const piezas = writeAutomaticPieces();
  console.log(`[Piezas automáticas] ${piezas} publicadas en /data/piezas/.`);

  console.log(`[Prerender SSG OK] ${count} rutas HTML estaticas prerrenderizadas en dist/.`);
}

main();

// Piezas automáticas para el navegador: un índice ligero (portada y listado) y un JSON por pieza.
// Así no engordan el paquete de la web aunque se acumulen 60 días de piezas.
function lightPiece(a) {
  const { slug, titulo, resumen, categoria, etiqueta, autor, cargoAutor, automatica, sinPersona, esNoticia, fechaPublicacion, fechaActualizacion, fechaRevision, tiempoLectura, imagen, imagenOg } = a;
  return { slug, titulo, resumen, categoria, etiqueta, autor, cargoAutor, automatica, sinPersona, esNoticia, fechaPublicacion, fechaActualizacion, fechaRevision, tiempoLectura, imagen, imagenOg };
}
function writeAutomaticPieces() {
  const dir = path.join(DIST, "data", "piezas");
  fs.mkdirSync(dir, { recursive: true });
  const sorted = [...AUTOMATIC_PIECES].sort((a, b) => new Date(b.fechaPublicacion) - new Date(a.fechaPublicacion));
  // El índice solo lleva las 60 más recientes para que la portada lo cargue rápido.
  fs.writeFileSync(path.join(dir, "indice.json"), JSON.stringify(sorted.slice(0, 60).map(lightPiece)));
  for (const p of sorted) {
    if (/^[a-z0-9-]+$/.test(p.slug)) fs.writeFileSync(path.join(dir, `${p.slug}.json`), JSON.stringify(p));
  }
  return sorted.length;
}

// RSS solo con lo escrito por NOTICIASE (noticias propias y guías), de lo más reciente a lo más antiguo.
// Se genera en cada compilación para que una noticia nueva aparezca en cuanto se publica.
function writeOwnFeed() {
  const xml = (v) => esc(v);
  const items = [...ACTUALIDAD_ARTICLES]
    .filter((a) => Number.isFinite(new Date(a.fechaPublicacion || "").getTime()))
    .sort((a, b) => new Date(b.fechaPublicacion) - new Date(a.fechaPublicacion))
    .slice(0, 50)
    .map((a) => {
      const link = absoluteUrl(BASE_URL, `/actualidad/${a.slug}`);
      const img = absoluteUrl(BASE_URL, articleImage(a));
      const sec = SECTIONS.find((s) => s.slug === a.categoria);
      return `    <item>
      <title>${xml(a.titulo)}</title>
      <link>${xml(link)}</link>
      <guid isPermaLink="true">${xml(link)}</guid>
      <pubDate>${new Date(a.fechaPublicacion).toUTCString()}</pubDate>
      <dc:creator>${xml(a.autor)}</dc:creator>
      <category>${xml(sec?.label || a.etiqueta || "Redacción Propia")}</category>
      <description>${xml(a.resumen)}</description>
      <media:content url="${xml(img)}" medium="image" />
    </item>
`;
    })
    .join("");
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>NOTICIASE 24 H — Redacción Propia</title>
    <link>${BASE_URL}/actualidad</link>
    <description>Noticias y crónicas originales de NOTICIASE, firmadas y con sus fuentes.</description>
    <language>es-es</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <ttl>60</ttl>
    <atom:link href="${BASE_URL}/feed-redaccion.xml" rel="self" type="application/rss+xml" />
${items}  </channel>
</rss>
`;
  fs.writeFileSync(path.join(DIST, "feed-redaccion.xml"), feed);
}
