/**
 * Cloudflare Pages Edge Middleware v5.0 (Edición 100% Gratis .pages.dev)
 * - Detecta automáticamente el origen HTTPS real (noticiase.pages.dev o cualquier subdominio/dominio futuro).
 * - Excluido de activos estáticos mediante public/_routes.json para mantener cuota ilimitada.
 * - Inyecta Open Graph, Twitter Card, Canonical y JSON-LD en /noticia/:id y las 29 secciones/páginas.
 * - Sirve HTTP 404 real con noindex en rutas inexistentes o noticias expiradas.
 */

const DEFAULT_ORIGIN = "https://noticiase.pages.dev";

const STATIC_SECTIONS = {
  "ultima-hora": ["Última Hora — La Corredera en Tiempo Real", "Titulares de última hora actualizados automáticamente cada 30 minutos."],
  "mas-leidas": ["Destacadas — Selección del Día", "Las noticias más relevantes del día en España y el mundo."],
  "ccn-cert": ["Ciberseguridad y Alertas — Vulnerabilidades", "Noticias públicas de ciberseguridad, CVE, ransomware y alertas digitales."],
  "cni": ["Inteligencia y Defensa — Geopolítica", "Actualidad sobre defensa, análisis estratégico y seguridad internacional."],
  "politica": ["Política — España y Europa", "Gobierno, Parlamento, autonomías y Unión Europea en tiempo real."],
  "internacional": ["Internacional — Noticias del Mundo", "Actualidad global de Europa, América, Asia y Oriente Medio."],
  "economia": ["Economía — Mercados, Bolsa y Finanzas", "Ibex 35, empresas, bancos centrales, inflación y finanzas personales."],
  "tecnologia": ["Tecnología — IA, Gadgets y Software", "Inteligencia artificial, dispositivos, software e innovación digital."],
  "deportes": ["Deportes — Fútbol, Tenis y Baloncesto", "LaLiga, Champions League, tenis, NBA y polideportivo al minuto."],
  "ciencia": ["Ciencia — Investigación y Descubrimientos", "Física, biología, astronomía y divulgación científica."],
  "salud": ["Salud — Medicina, Nutrición y Bienestar", "Sanidad, medicina preventiva, nutrición y salud mental."],
  "biomedicina": ["Biomedicina — Genética y Biotecnología", "Investigación biomédica, oncología, neurociencia y ensayos clínicos."],
  "espacio": ["Espacio — NASA, ESA y Exploración Espacial", "Misiones espaciales, cohetes, planetas y telescopios."],
  "renovables": ["Energías Renovables — Solar, Eólica e Hidrógeno", "Transición energética, solar fotovoltaica, eólica y almacenamiento."],
  "ecosistema": ["Ecosistema — Clima y Medio Ambiente", "Cambio climático, biodiversidad, océanos y sostenibilidad."],
  "cultura": ["Cultura — Cine, Música, Arte y Libros", "Estrenos de cine y series, música, literatura, arte y videojuegos."],
  "motor": ["Motor — Coches, Eléctricos, F1 y MotoGP", "Automoción, movilidad eléctrica, Fórmula 1 y MotoGP."],
  "sucesos": ["Sucesos — Tribunales y Seguridad Ciudadana", "Última hora de tribunales, emergencias e investigaciones en España."],
  "viajes": ["Viajes — Destinos, Escapadas y Turismo", "Destinos en España y Europa, vuelos, hoteles y turismo."],
  "gastronomia": ["Gastronomía — Recetas, Restaurantes y Vinos", "Recetas, restaurantes, estrellas Michelin y mundo del vino."],
  "educacion": ["Educación — Universidad, Becas y Oposiciones", "Universidades, FP, becas, colegios y oposiciones en España."],
  "criptomonedas": ["Criptomonedas — Bitcoin, Ethereum y Web3", "Mercados cripto, blockchain, DeFi y regulación europea MiCA."],
  "moda": ["Moda — Tendencias, Pasarelas y Estilo", "Tendencias de temporada, diseñadores, pasarelas y belleza."],
  "empleo": ["Empleo — Mercado Laboral y Salarios", "Ofertas de empleo, paro, salarios, convenios y teletrabajo."],
  "inmobiliaria": ["Inmobiliaria — Vivienda, Alquiler e Hipotecas", "Precios de la vivienda, alquiler, Euríbor e hipotecas en España."],
  "agricultura": ["Agricultura — Campo, Ganadería y Agua", "Sector agrario, cultivos, ganadería, sequía y ayudas de la PAC."],
  "estadisticas": ["Estadísticas en Tiempo Real", "Transparencia, salud de fuentes y métricas reales de NOTICIASE."],
  "guardados": ["Noticias Guardadas — Mi Lista de Lectura", "Tu archivo personal de noticias guardadas en NOTICIASE."],
  "aviso-legal": ["Aviso Legal (LSSI-CE)", "Información legal obligatoria, titularidad y condiciones de uso de NOTICIASE."],
  "privacidad": ["Política de Privacidad y RGPD", "Información sobre protección de datos personales y ejercicio de derechos RGPD en NOTICIASE."],
  "cookies": ["Política de Cookies (AEPD)", "Detalle técnico del almacenamiento local, analítica y consentimiento AEPD en NOTICIASE."],
  "quienes-somos": ["Quiénes Somos y Equipo Editorial", "Dirección editorial, misión informativa, transparencia y financiación de NOTICIASE."],
  "politica-editorial": ["Política Editorial, Verificación y Correcciones", "Criterios periodísticos, transparencia sobre IA, citas de fuentes y correcciones en 48 horas."],
  "actualidad": ["Redacción Propia — Crónicas y Guías", "Análisis, resúmenes verificados y guías originales redactadas por el equipo de NOTICIASE."],
};

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function applySecurityHeaders(baseHeaders, cacheControl) {
  const h = new Headers(baseHeaders);
  h.set("Content-Type", "text/html; charset=utf-8");
  h.set("Cache-Control", cacheControl);
  h.set("X-Frame-Options", "DENY");
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return h;
}

async function loadIndexShell(env, origin) {
  let res = await env.ASSETS.fetch(new URL("/", origin));
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location") || "/index.html";
    res = await env.ASSETS.fetch(new URL(loc, origin));
  }
  if (!res.ok) {
    res = await env.ASSETS.fetch(new URL("/index.html", origin));
  }
  return res;
}

function injectHead(html, { title, desc, url, img, ogType = "website", extraMeta = "", jsonLd = null }) {
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[^>]*>/i, "")
    .replace(/<link\s+rel="canonical"[^>]*>/i, "")
    .replace(/<meta\s+property="og:(?:type|title|description|url|image)"[^>]*>/gi, "")
    .replace(/<meta\s+name="twitter:(?:card|title|description|image)"[^>]*>/gi, "");

  const ldTag = jsonLd
    ? `<script id="seo-edge-ld" type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\u003c")}</script>`
    : "";

  const headBlock = `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${esc(url)}" />
    <meta property="og:type" content="${esc(ogType)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(img)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(desc)}" />
    <meta name="twitter:image" content="${esc(img)}" />
    ${extraMeta}
    ${ldTag}
  `;

  return out.replace("</head>", `${headBlock}
</head>`);
}

const ALLOWED_GSC_FILES = {
  "google4b06c79ed3e1f5b5": "google4b06c79ed3e1f5b5.html",
  "googledb91d08ae33eb8b5": "googledb91d08ae33eb8b5.html",
  "googlenntcbhtdqhjxz9yryqetxav3vqgvmkfriaxitecboo0": "googleNNtCBhtDQHJxz9YryqetXAv3VqGVmkFrIaXitEcbOo0.html"
};

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // Verificación directa 200 OK para Google Search Console (evita redirección 308 de Pretty URLs y 404)
  if (request.method === "GET" || request.method === "HEAD") {
    const gscMatch = url.pathname.match(/^\/(google[a-z0-9_-]+?)(?:\.html)?$/i);
    if (gscMatch) {
      const exactFile = ALLOWED_GSC_FILES[gscMatch[1].toLowerCase()];
      if (exactFile) {
        const body = request.method === "HEAD" ? null : `google-site-verification: ${exactFile}`;
        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
    }
  }

  if (request.method !== "GET") return next();

  const ORIGIN = url.origin || DEFAULT_ORIGIN;
  const DEFAULT_IMG = `${ORIGIN}/og-default.png`;
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  if (
    pathname === "/" ||
    pathname === "/ad-frame" ||
    pathname.startsWith("/ad-frame/") ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/data/") ||
    pathname.startsWith("/.well-known/") ||
    /\.[a-z0-9]{2,6}$/i.test(pathname)
  ) {
    return next();
  }

  // Redirecciones 301 heredadas antes de renderizar
  if (pathname === "/ccncert") return Response.redirect(`${ORIGIN}/ccn-cert`, 301);
  if (pathname === "/finanzas") return Response.redirect(`${ORIGIN}/economia`, 301);
  if (pathname === "/guia-indexacion") return Response.redirect(`${ORIGIN}/`, 301);

  const indexRes = await loadIndexShell(env, ORIGIN);
  if (!indexRes.ok) return next();

  // 1. Artículo individual: /noticia/:id
  const articleMatch = pathname.match(/^\/noticia\/([a-z0-9_-]+)$/i);
  if (articleMatch) {
    const id = articleMatch[1];
    let article = null;
    try {
      const dataRes = await env.ASSETS.fetch(new URL("/data/news.json", ORIGIN));
      if (dataRes.ok) {
        const items = await dataRes.json();
        article = Array.isArray(items) ? items.find((item) => item.id === id) : null;
      }
    } catch {}

    if (!article) {
      const html404 = injectHead(await indexRes.text(), {
        title: "Noticia no disponible en el archivo activo | NOTICIASE 24 H",
        desc: "Esta noticia ya no se encuentra en el archivo reciente de NOTICIASE.",
        url: `${ORIGIN}/`,
        img: DEFAULT_IMG,
        extraMeta: '<meta name="robots" content="noindex, nofollow" />',
      }).replace(/<meta\s+name="robots"\s+content="index[^"]*"[^>]*>/i, "");
      return new Response(html404, {
        status: 404,
        headers: applySecurityHeaders(indexRes.headers, "no-store"),
      });
    }

    const pageUrl = `${ORIGIN}/noticia/${encodeURIComponent(article.id)}`;
    const title = `${article.titulo} | NOTICIASE 24 H`;
    const desc = (article.descripcion || article.titulo || "").slice(0, 155);
    const img = article.imagen && article.imagen.startsWith("https://") ? article.imagen : DEFAULT_IMG;
    const pubIso = article.fecha_publicacion || new Date().toISOString();

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "@id": `${pageUrl}#article`,
      headline: (article.titulo || "").slice(0, 110),
      description: desc,
      url: pageUrl,
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      datePublished: pubIso,
      dateModified: pubIso,
      inLanguage: "es-ES",
      isAccessibleForFree: true,
      author: { "@type": "Organization", name: article.fuente || "NOTICIASE", url: article.enlace || ORIGIN },
      publisher: {
        "@type": "NewsMediaOrganization",
        "@id": `${ORIGIN}/#organization`,
        name: "NOTICIASE",
        url: ORIGIN,
        logo: { "@type": "ImageObject", url: DEFAULT_IMG, width: 1200, height: 630 },
      },
      image: [img],
      sameAs: article.enlace ? [article.enlace] : [],
    };

    const extraMeta = `
      <meta property="article:published_time" content="${esc(pubIso)}" />
      <meta property="article:section" content="${esc(article.categoria || "noticias")}" />
      <meta property="article:author" content="${esc(article.fuente || "NOTICIASE")}" />
    `;

    const html = injectHead(await indexRes.text(), {
      title,
      desc,
      url: pageUrl,
      img,
      ogType: "article",
      extraMeta,
      jsonLd,
    });

    return new Response(html, {
      status: 200,
      headers: applySecurityHeaders(indexRes.headers, "public, max-age=0, must-revalidate"),
    });
  }

  // 1b. Redacción Propia Capa B: /actualidad/:slug
  if (pathname.startsWith("/actualidad/")) {
    const slugB = pathname.replace("/actualidad/", "");
    const pageUrl = `${ORIGIN}/actualidad/${encodeURIComponent(slugB)}`;
    const htmlB = injectHead(await indexRes.text(), {
      title: `Actualidad y Análisis | NOTICIASE 24 H`,
      desc: "Crónica y guía original elaborada por la redacción de NOTICIASE en España.",
      url: pageUrl,
      img: DEFAULT_IMG,
      ogType: "article",
    });
    return new Response(htmlB, {
      status: 200,
      headers: applySecurityHeaders(indexRes.headers, "public, max-age=0, must-revalidate"),
    });
  }

  // 2. Secciones y páginas estáticas
  const slug = pathname.slice(1).toLowerCase();
  if (STATIC_SECTIONS[slug]) {
    const [secTitle, secDesc] = STATIC_SECTIONS[slug];
    const pageUrl = `${ORIGIN}/${slug}`;
    const fullTitle = `${secTitle} | NOTICIASE 24 H`;
    const isGuardados = slug === "guardados";

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: fullTitle,
      description: secDesc,
      inLanguage: "es-ES",
      isPartOf: { "@id": `${ORIGIN}/#website` },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: secTitle, item: pageUrl },
        ],
      },
    };

    let rawHtml = await indexRes.text();
    if (isGuardados) {
      rawHtml = rawHtml.replace(/<meta\s+name="robots"\s+content="index[^"]*"[^>]*>/i, "");
    }

    const html = injectHead(rawHtml, {
      title: fullTitle,
      desc: secDesc,
      url: pageUrl,
      img: DEFAULT_IMG,
      ogType: "website",
      extraMeta: isGuardados ? '<meta name="robots" content="noindex, follow" />' : "",
      jsonLd,
    });

    return new Response(html, {
      status: 200,
      headers: applySecurityHeaders(indexRes.headers, "public, max-age=0, must-revalidate"),
    });
  }

  // 3. Ruta desconocida -> 404 real con noindex (evita Soft-404 en Google)
  const raw404 = (await indexRes.text()).replace(/<meta\s+name="robots"\s+content="index[^"]*"[^>]*>/i, "");
  const notFoundHtml = injectHead(raw404, {
    title: "Página no encontrada (404) | NOTICIASE 24 H",
    desc: "La ruta solicitada no existe en NOTICIASE.",
    url: `${ORIGIN}/`,
    img: DEFAULT_IMG,
    extraMeta: '<meta name="robots" content="noindex, nofollow" />',
  });
  return new Response(notFoundHtml, {
    status: 404,
    headers: applySecurityHeaders(indexRes.headers, "no-store"),
  });
}
