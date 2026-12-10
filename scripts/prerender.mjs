/**
 * Motor SSG de Prerrenderizado HTML Real en tiempo de compilacion (ejecutado tras vite build).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ACTUALIDAD_ARTICLES } from "../src/data/actualidad.js";
import { SECTIONS } from "../src/config/sections.js";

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

function buildPageHtml(shellHtml, { title, desc, routePath, ogImage, ogType = "website", jsonLd = null, bodyHtml = "", noindex = false }) {
  const fullUrl = routePath === "/" ? `${BASE_URL}/` : `${BASE_URL}${routePath}`;
  const fullImg = ogImage?.startsWith("http") ? ogImage : `${BASE_URL}${ogImage || "/og/portada.png"}`;

  let out = shellHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${esc(desc)}" />`)
    .replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${esc(fullUrl)}" />`)
    .replace(/<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="${esc(ogType)}" />`)
    .replace(/<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta\s+property="og:description"[^>]*>/i, `<meta property="og:description" content="${esc(desc)}" />`)
    .replace(/<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${esc(fullUrl)}" />`)
    .replace(/<meta\s+property="og:image"[^>]*>/i, `<meta property="og:image" content="${esc(fullImg)}" />`)
    .replace(/<meta\s+name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${esc(title)}" />`)
    .replace(/<meta\s+name="twitter:description"[^>]*>/i, `<meta name="twitter:description" content="${esc(desc)}" />`)
    .replace(/<meta\s+name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${esc(fullImg)}" />`);

  if (noindex) {
    out = out.replace(/<meta\s+name="robots"[^>]*>/i, '<meta name="robots" content="noindex, follow" />');
  }

  if (jsonLd) {
    const ldScript = `\n    <script id="seo-prerender-ld" type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\u003c")}</script>`;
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
    <a href="/luz-hoy">Precio Luz PVPC</a> ·
    <a href="/carburantes">Gasolina Hoy</a> ·
    <a href="/euribor-hoy">Euríbor Hoy</a> ·
    <a href="/boe-hoy">BOE Hoy</a> ·
    <a href="/quienes-somos">Quiénes Somos</a>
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
  const utilities = readJsonSafe("data/spain/utilities.json", {});
  const express = readJsonSafe("data/express-briefing.json", { stories: [] });

  let count = 0;

  const clusterHtml = (homeData.topClusters || [])
    .slice(0, 6)
    .map(
      (c) =>
        `<article><h3>${esc(c.titulo)}</h3><p>${esc(c.resumen)} — <strong>Cobertura contrastada en ${c.sourceCount} medios:</strong> ${(c.sources || []).map((s) => esc(s.fuente)).join(", ")}.</p></article>`
    )
    .join("");
  const capaBHtml = ACTUALIDAD_ARTICLES.map(
    (a) => `<article><h3><a href="/actualidad/${esc(a.slug)}">${esc(a.titulo)}</a></h3><p>${esc(a.resumen)}</p></article>`
  ).join("");
  const secLinks = SECTIONS.map((s) => `<a href="/${esc(s.slug)}">${esc(s.label)}</a>`).join(" · ");

  writeRoute(
    "/",
    buildPageHtml(shellHtml, {
      title: "NOTICIASE 24 H — Noticias de España, Consenso de Prensa y Datos Oficiales al Minuto",
      desc: "Diario digital abierto 24 H en España: consenso multi-fuente en tiempo real, crónicas propias y paneles oficiales de luz PVPC, carburantes, Euríbor, AEMET y BOE.",
      routePath: "/",
      ogImage: "/og/portada.png",
      bodyHtml: `${renderNavHtml()}<main id="contenido-principal">
        <h1>NOTICIASE 24 H — La Corredera de Noticias y Datos Oficiales de España</h1>
        <p>Información verificada en tiempo real, cobertura comparada multi-fuente y utilidades públicas diarias sin muros de pago.</p>
        <section><h2>Datos Oficiales de España Hoy</h2>
          <ul>
            <li><a href="/luz-hoy">Precio medio Luz PVPC hoy:</a> ${esc(utilities?.pvpc?.avgEurKwh ?? "0.1466")} €/kWh (mínimo ${esc(utilities?.pvpc?.minHour ?? "03-04")} h: ${esc(utilities?.pvpc?.minEurKwh ?? "0.0945")} €/kWh)</li>
            <li><a href="/carburantes">Carburantes España (MITECO):</a> Gasolina 95 ${esc(utilities?.carburantes?.nationalAvgG95 ?? "1.494")} €/L · Diésel A ${esc(utilities?.carburantes?.nationalAvgDieselA ?? "1.403")} €/L</li>
            <li><a href="/euribor-hoy">Euríbor 12 meses y BCE:</a> ${esc(utilities?.euriborFx?.euribor12m ?? "2.462")}% · 1 € = ${esc(utilities?.euriborFx?.fx?.USD ?? "1.0568")} USD</li>
            <li><a href="/boe-hoy">Sumario Oficial del BOE:</a> Edición n.º ${esc(utilities?.boe?.issueNumber ?? "296")}</li>
          </ul>
        </section>
        <section><h2>NOTICIASE 24 H · Redacción Propia y Guías Verificadas</h2>${capaBHtml}</section>
        <section><h2>Temas de Mayor Consenso en Prensa Española</h2>${clusterHtml}</section>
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
    const artBody = `${renderNavHtml()}<main id="contenido-principal"><article>
      <p>${esc(art.etiqueta)} · Por <strong>${esc(art.autor)}</strong> (${esc(art.cargoAutor)})</p>
      <h1>${esc(art.titulo)}</h1>
      <p><strong>${esc(art.resumen)}</strong></p>
      <h2>Claves en 30 segundos</h2>
      <ul>${art.claves.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      ${art.parrafos.map((p) => `<p>${esc(p)}</p>`).join("")}
      ${tableHtml}
      <h2>Fuentes oficiales consultadas</h2>
      <ul>${(art.fuentes || []).map((f) => `<li><a href="${esc(f.url)}">${esc(f.nombre)}</a></li>`).join("")}</ul>
    </article></main>`;

    const artUrl = `${BASE_URL}/actualidad/${art.slug}`;
    const artImg = `${BASE_URL}${art.imagen || "/og/discover-16x9.png"}`;
    writeRoute(
      `/actualidad/${art.slug}`,
      buildPageHtml(shellHtml, {
        title: `${art.titulo} | NOTICIASE 24 H`,
        desc: art.resumen,
        routePath: `/actualidad/${art.slug}`,
        ogImage: art.imagen || "/og/discover-16x9.png",
        ogType: "article",
        jsonLd: {
          "@context": "https://schema.org",
          "@type": art.esNoticia === true ? "NewsArticle" : "Article",
          headline: art.titulo,
          description: art.resumen,
          url: artUrl,
          mainEntityOfPage: { "@type": "WebPage", "@id": artUrl },
          datePublished: art.fechaPublicacion,
          dateModified: art.fechaActualizacion,
          inLanguage: "es-ES",
          isAccessibleForFree: true,
          image: [artImg],
          author: { "@type": "Person", name: art.autor, jobTitle: art.cargoAutor, url: `${BASE_URL}/quienes-somos` },
          publisher: {
            "@type": "NewsMediaOrganization",
            name: "NOTICIASE",
            url: BASE_URL,
            logo: { "@type": "ImageObject", url: `${BASE_URL}/icons/logo-rrm-1000.png` },
          },
        },
        bodyHtml: artBody,
      })
    );
    count++;
  }

  const expStoriesHtml = (express.stories || [])
    .map((s) => `<article><h2>${s.rank}. ${esc(s.titulo)} (${s.sourceCount} medios)</h2><p>${esc(s.resumen)}</p></article>`)
    .join("");
  writeRoute(
    "/resumen-expres",
    buildPageHtml(shellHtml, {
      title: "Resumen Diario Exprés en 3 Minutos — Consenso y Datos Hoy | NOTICIASE 24 H",
      desc: "Las 6 noticias de mayor consenso en la prensa española hoy junto al precio oficial de la luz PVPC, carburantes y Euríbor en 3 minutos.",
      routePath: "/resumen-expres",
      ogImage: "/og/resumen-expres.png",
      ogType: "article",
      bodyHtml: `${renderNavHtml()}<main id="contenido-principal">
        <h1>NOTICIASE 24 H · Resumen Diario Exprés (Lectura en 3 minutos)</h1>
        <p>${esc(express.edition || "Edición diaria verificada")} · Por ${esc(express.author || "Ismael Recio Romero")}</p>
        ${expStoriesHtml}
      </main>`,
    })
  );
  count++;

  const pvpcTable = `<table><thead><tr><th>Franja Horaria</th><th>Precio PVPC (€/kWh)</th></tr></thead><tbody>${(utilities?.pvpc?.hours || [])
    .map((h) => `<tr><td>${esc(h.hour)} h</td><td>${esc(h.eurKwh)} €/kWh</td></tr>`)
    .join("")}</tbody></table>`;

  const fuelTable = `<table><thead><tr><th>Provincia</th><th>Gasolina 95 (€/L)</th><th>Diésel A (€/L)</th><th>Previsión</th></tr></thead><tbody>${(utilities?.carburantes?.provinces || [])
    .map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.g95)} €/L</td><td>${esc(p.diesel)} €/L</td><td>${esc(p.sky)} (${p.tempMin}º/${p.tempMax}º)</td></tr>`)
    .join("")}</tbody></table>`;

  const boeList = `<ul>${(utilities?.boe?.highlights || [])
    .map((b) => `<li><strong>${esc(b.section)} (${esc(b.department)}):</strong> <a href="${esc(b.url)}">${esc(b.title)}</a></li>`)
    .join("")}</ul>`;

  const hubs = [
    {
      path: "/servicios",
      title: "Datos Oficiales de España Hoy: Luz PVPC, Gasolina, Euríbor, Tiempo y BOE | NOTICIASE 24 H",
      desc: "Panel diario gratuito de utilidad pública en España con datos oficiales de Red Eléctrica, MITECO, BCE, Banco de España, AEMET, DGT y BOE.",
      og: "/og/servicios-espana.png",
      h1: "Datos Oficiales y Edición Hiperlocal de España",
      body: `<p>${esc(utilities?.disclaimer)}</p><h2>Precio de la Luz PVPC Hoy</h2>${pvpcTable}<h2>Carburantes y Tiempo por Provincia</h2>${fuelTable}<h2>Sumario del BOE Hoy</h2>${boeList}`,
    },
    {
      path: "/luz-hoy",
      title: "Precio de la Luz Hoy Hora a Hora (Tarifa PVPC Red Eléctrica) | NOTICIASE 24 H",
      desc: `Consulta el precio oficial de la luz PVPC hoy en España: media ${utilities?.pvpc?.avgEurKwh ?? "0.1466"} €/kWh, hora más barata (${utilities?.pvpc?.minHour ?? "03-04"} h) y tabla completa de 24 horas.`,
      og: "/og/como-ahorrar-factura-luz-pvpc-2026.png",
      h1: "Precio de la Luz PVPC Hoy Hora a Hora en España",
      body: `<p>Fuente oficial: Red Eléctrica (REData · CC-BY-4.0). Media hoy: <strong>${esc(utilities?.pvpc?.avgEurKwh)} €/kWh</strong> · Mínimo: <strong>${esc(utilities?.pvpc?.minHour)} h (${esc(utilities?.pvpc?.minEurKwh)} €/kWh)</strong> · Máximo: <strong>${esc(utilities?.pvpc?.maxHour)} h (${esc(utilities?.pvpc?.maxEurKwh)} €/kWh)</strong>.</p>${pvpcTable}`,
    },
    {
      path: "/carburantes",
      title: "Precio de Gasolina 95 y Diésel Hoy por Provincia en España (MITECO) | NOTICIASE 24 H",
      desc: `Precios medios oficiales de carburantes hoy en las provincias españolas (Geoportal MITECO): Gasolina 95 a ${utilities?.carburantes?.nationalAvgG95 ?? "1.494"} €/L y Diésel A a ${utilities?.carburantes?.nationalAvgDieselA ?? "1.403"} €/L.`,
      og: "/og/mapa-carburantes-baratos-espana-miteco.png",
      h1: "Precio de Gasolina 95 y Diésel Hoy en España por Provincia",
      body: `<p>Fuente oficial: Geoportal de Hidrocarburos MITECO. Media nacional hoy: Gasolina 95 <strong>${esc(utilities?.carburantes?.nationalAvgG95)} €/L</strong> · Gasóleo A <strong>${esc(utilities?.carburantes?.nationalAvgDieselA)} €/L</strong>.</p>${fuelTable}`,
    },
    {
      path: "/euribor-hoy",
      title: "Euríbor Hoy, Divisas BCE y Simulador de Revisión de Hipoteca | NOTICIASE 24 H",
      desc: `Consulta el Euríbor a 12 meses (${utilities?.euriborFx?.euribor12m ?? "2.462"}%), tipos oficiales de divisas del Banco Central Europeo y calcula cuánto cambia tu cuota hipotecaria.`,
      og: "/og/euribor-hipotecas-espana-guia-revision.png",
      h1: "Euríbor Hoy, Tipos de Cambio BCE y Calculadora Hipotecaria",
      body: `<p>Fuente oficial: Banco Central Europeo y Banco de España. Euríbor 12M: <strong>${esc(utilities?.euriborFx?.euribor12m)}%</strong> · Euríbor 3M: <strong>${esc(utilities?.euriborFx?.euribor3m)}%</strong> · Cambio oficial: 1 EUR = ${esc(utilities?.euriborFx?.fx?.USD)} USD / ${esc(utilities?.euriborFx?.fx?.GBP)} GBP.</p>`,
    },
    {
      path: "/boe-hoy",
      title: "Claves del BOE Hoy: Leyes, Ayudas, Becas y Oposiciones | NOTICIASE 24 H",
      desc: "Resumen claro y enlaces directos al sumario oficial de hoy del Boletín Oficial del Estado (disposiciones generales, oposiciones y ayudas).",
      og: "/og/servicios-espana.png",
      h1: `Claves del Boletín Oficial del Estado (BOE n.º ${utilities?.boe?.issueNumber ?? "Hoy"})`,
      body: `<p>Fuente oficial: Agencia Estatal BOE Datos Abiertos.</p>${boeList}`,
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
        bodyHtml: `${renderNavHtml()}<main id="contenido-principal"><h1>${esc(h.h1)}</h1>${h.body}</main>`,
      })
    );
    count++;
  }

  const legalPages = [
    ["/quienes-somos", "Quiénes Somos y Equipo Editorial | NOTICIASE 24 H", "Dirección editorial (Ismael Recio Romero), misión de acceso abierto y transparencia de NOTICIASE 24 H en España."],
    ["/politica-editorial", "Política Editorial, Verificación y Correcciones (48 h) | NOTICIASE 24 H", "Estándares de verificación con fuentes primarias, separación de capas informativas y protocolo de rectificación en 48 horas."],
    ["/aviso-legal", "Aviso Legal (LSSI-CE y Art. 129 bis LPI) | NOTICIASE 24 H", "Información legal obligatoria conforme a la Ley 34/2002 (LSSI-CE) y respeto a editores conforme al Art. 129 bis LPI."],
    ["/privacidad", "Política de Privacidad y Protección de Datos (RGPD) | NOTICIASE 24 H", "Tratamiento responsable sin perfiles comerciales propios, analítica sin cookies y ejercicio de derechos RGPD."],
    ["/cookies", "Política de Cookies y Almacenamiento Local (Guía AEPD) | NOTICIASE 24 H", "Detalle técnico de preferencias locales exentas y consentimiento previo AEPD con caducidad máxima de 24 meses."],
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
    const secItems = readJsonSafe(`data/sections/${sec.slug}.json`, []).slice(0, 18);
    const listHtml = secItems.map((it) => `<li><strong>${esc(it.fuente)}:</strong> ${esc(it.titulo)}</li>`).join("");
    writeRoute(
      `/${sec.slug}`,
      buildPageHtml(shellHtml, {
        title: sec.seoTitle,
        desc: sec.seoDesc,
        routePath: `/${sec.slug}`,
        ogImage: "/og/portada.png",
        noindex: secItems.length < 3,
        bodyHtml: `${renderNavHtml()}<main id="contenido-principal"><h1>NOTICIASE 24 H · ${esc(sec.label)}</h1><p>${esc(sec.subtitle)}</p><ul>${listHtml}</ul></main>`,
      })
    );
    count++;
  }

  console.log(`[Prerender SSG OK] ${count} rutas HTML estaticas prerrenderizadas en dist/.`);
}

main();
