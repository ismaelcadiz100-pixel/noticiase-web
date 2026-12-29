/**
 * Cloudflare Pages Edge Middleware v22.1.2 (Doble Capa SEO + RUM con consentimiento + Prerender SSG)
 */
const DEFAULT_ORIGIN = "https://noticiase.xyz";
const LEGACY_PAGES_HOSTS = new Set(["noticiase.pages.dev", "noticiase-web.pages.dev"]);
const CANONICAL_HOST = "noticiase.xyz";

// Las respuestas de funciones no pasan por _headers: se añaden aquí.
const API_SECURITY_HEADERS = {
  "Cross-Origin-Resource-Policy": "same-origin",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

const ALLOWED_GSC_FILES = {
  "google4b06c79ed3e1f5b5": "google4b06c79ed3e1f5b5.html",
  "googledb91d08ae33eb8b5": "googledb91d08ae33eb8b5.html",
  "googlenntcbhtdqhjxz9yryqetxav3vqgvmkfriaxitecboo0": "googleNNtCBhtDQHJxz9YryqetXAv3VqGVmkFrIaXitEcbOo0.html",
};

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function applySecurityHeaders(baseHeaders, cacheControl, extraRobots = "") {
  const h = new Headers(baseHeaders);
  h.set("Content-Type", "text/html; charset=utf-8");
  h.set("Cache-Control", cacheControl);
  h.set("X-Frame-Options", "SAMEORIGIN");
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("X-Permitted-Cross-Domain-Policies", "none");
  h.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  h.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=(), browsing-topics=(), bluetooth=(), serial=(), hid=(), magnetometer=(), gyroscope=(), accelerometer=(), midi=(), display-capture=()");
  h.set("Content-Security-Policy", "default-src 'self'; script-src 'self' 'sha256-XM3sHKiZib6pnTvxN6MJhVfQyS09Coql+SK95Oy8EsU=' https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com https://www.paypalobjects.com https:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: https: blob:; media-src 'self' https: blob:; connect-src 'self' https:; frame-src 'self' https:; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://www.paypal.com; frame-ancestors 'self'; upgrade-insecure-requests;");
  if (extraRobots) h.set("X-Robots-Tag", extraRobots);
  return h;
}

async function loadIndexShell(env, origin) {
  let res = await env.ASSETS.fetch(new URL("/index.html", origin));
  if (!res.ok) res = await env.ASSETS.fetch(new URL("/", origin));
  return res;
}

function injectHeadAndBody(html, { title, desc, url, img, ogType = "website", robots = "", bodyHtml = "" }) {
  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[^>]*>/i, "")
    .replace(/<link\s+rel="canonical"[^>]*>/i, "")
    .replace(/<meta\s+property="og:(?:type|title|description|url|image)"[^>]*>/gi, "")
    .replace(/<meta\s+name="twitter:(?:card|title|description|image)"[^>]*>/gi, "");

  if (robots) out = out.replace(/<meta\s+name="robots"[^>]*>/gi, "");

  const headBlock = `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${esc(url)}" />
    ${robots ? `<meta name="robots" content="${esc(robots)}" />` : ""}
    <meta property="og:type" content="${esc(ogType)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(img)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(desc)}" />
    <meta name="twitter:image" content="${esc(img)}" />
  `;

  out = out.replace("</head>", `${headBlock}\n</head>`);
  if (bodyHtml) {
    out = out.replace(/<div id="root">[\s\S]*?<\/div>(?=\s*<script)/i, `<div id="root">${bodyHtml}</div>`);
  }
  return out;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);

  // Datos del titular para el aviso legal (LSSI art. 10). Se guardan como variables
  // cifradas en el panel de Cloudflare (TITULAR_NIF, TITULAR_DOMICILIO), nunca en GitHub.
  if (url.pathname === "/api/titular") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response(null, { status: 405, headers: { Allow: "GET, HEAD", "Cache-Control": "no-store", ...API_SECURITY_HEADERS } });
    }
    const limpio = (v) => String(v || "").replace(/[\r\n\0]/g, " ").trim().slice(0, 200);
    const body = JSON.stringify({ nif: limpio(env?.TITULAR_NIF), domicilio: limpio(env?.TITULAR_DOMICILIO) });
    return new Response(request.method === "HEAD" ? null : body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
        ...API_SECURITY_HEADERS,
      },
    });
  }

  if (url.pathname === "/api/rum") {
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store", ...API_SECURITY_HEADERS } });
    }
    const origin = request.headers.get("Origin");
    if (!origin || origin !== url.origin) {
      return new Response(null, { status: 403, headers: { "Cache-Control": "no-store", ...API_SECURITY_HEADERS } });
    }
    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > 2048) {
      return new Response(null, { status: 413, headers: { "Cache-Control": "no-store", ...API_SECURITY_HEADERS } });
    }
    try {
      // Lectura con tope: sin Content-Length fiable no se acepta un cuerpo mayor de 2 KB.
      let raw = "";
      if (request.body) {
        const reader = request.body.getReader();
        const dec = new TextDecoder();
        let total = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > 2048) { try { await reader.cancel(); } catch {} raw = "x".repeat(2049); break; }
          raw += dec.decode(value, { stream: true });
        }
      }
      if (raw.length <= 2048) {
        const body = JSON.parse(raw);
        const allowedNames = new Set(["LCP", "INP", "CLS", "TTFB"]);
        const allowedRatings = new Set(["good", "needs-improvement", "poor"]);
        const name = String(body?.name || "");
        const val = Number(body?.value);
        const pathValue = String(body?.path || "/");
        const rating = String(body?.rating || "");
        const attribution = String(body?.attribution || "").replace(/[\r\n\0]/g, " ").slice(0, 160);
        const metricRanges = { LCP: [0, 120000], INP: [0, 120000], CLS: [0, 10], TTFB: [0, 120000] };
        const [minValue, maxValue] = metricRanges[name] || [1, 0];
        const expectedRating = name === "CLS"
          ? (val <= 0.1 ? "good" : val <= 0.25 ? "needs-improvement" : "poor")
          : name === "LCP"
            ? (val <= 2500 ? "good" : val <= 4000 ? "needs-improvement" : "poor")
            : name === "INP"
              ? (val <= 200 ? "good" : val <= 500 ? "needs-improvement" : "poor")
              : (val <= 800 ? "good" : val <= 1800 ? "needs-improvement" : "poor");
        const pathIsSafe = pathValue.startsWith("/") && !pathValue.startsWith("//")
          && !pathValue.includes("..") && !/[\r\n\0]/.test(pathValue);
        if (allowedNames.has(name) && Number.isFinite(val) && val >= minValue && val <= maxValue
          && pathIsSafe && allowedRatings.has(rating) && rating === expectedRating
          && env?.RUM_ANALYTICS?.writeDataPoint) {
          env.RUM_ANALYTICS.writeDataPoint({
            indexes: [name],
            blobs: [pathValue.slice(0, 120), rating, attribution, String(request.cf?.country || "ES").slice(0, 2)],
            doubles: [val],
          });
        }
      }
    } catch {}
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store", ...API_SECURITY_HEADERS } });
  }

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

  if (request.method !== "GET" && request.method !== "HEAD") return next();

  const ORIGIN = url.origin || DEFAULT_ORIGIN;
  const canonicalOrigin = (env?.SITE_URL || DEFAULT_ORIGIN).replace(/\/+$/, "");
  const DEFAULT_IMG = `${canonicalOrigin}/og/portada.png`;
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  // No simular un ads.txt válido con el fallback HTML de la SPA. Hasta disponer
  // de la línea oficial del vendedor, devolver 404 explícito y no indexable.
  if (pathname === "/ads.txt") {
    const asset = await env.ASSETS.fetch(new URL("/ads.txt", ORIGIN));
    const contentType = asset.headers.get("content-type") || "";
    if (asset.ok && /text\/plain/i.test(contentType)) return asset;
    return new Response(request.method === "HEAD" ? null : "Not Found\n", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  // Activar solo tras validar el dominio, DNS y certificado HTTPS en producción.
  if (url.protocol === "https:" && env?.NOTICIASE_CANONICAL_REDIRECT === "true" &&
      (LEGACY_PAGES_HOSTS.has(url.hostname) || url.hostname === `www.${CANONICAL_HOST}`)) {
    return Response.redirect(`https://${CANONICAL_HOST}${url.pathname}${url.search}`, 301);
  }

  if (
    pathname === "/" ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/og/") ||
    pathname.startsWith("/data/") ||
    pathname.startsWith("/.well-known/") ||
    /\.[a-z0-9]{2,6}$/i.test(pathname)
  ) {
    return next();
  }

  // Vercel usa trailingSlash: false. Pages añadiría la barra final a las páginas
  // prerrenderizadas (carpeta/index.html); aquí se quita para conservar las URL canónicas.
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    return Response.redirect(`${ORIGIN}${pathname}${url.search}`, 308);
  }

  if (pathname === "/ccncert") return Response.redirect(`${ORIGIN}/ccn-cert`, 301);
  if (pathname === "/rss.xml" || pathname === "/rss") return Response.redirect(`${ORIGIN}/feed.xml`, 301);
  if (pathname === "/finanzas") return Response.redirect(`${ORIGIN}/economia`, 301);
  if (pathname === "/guia-indexacion") return Response.redirect(`${ORIGIN}/`, 301);

  // Igual que en Vercel (vercel.json): /noticia/:id y /archivo/:dia son rutas de la
  // aplicación. Se sirve la carcasa y la propia página comprueba la frescura del
  // archivo de 90 días; /noticia/* no se indexa.
  if (/^\/noticia\/[^/]+$/i.test(pathname) || /^\/archivo\/[^/]+$/i.test(pathname)) {
    const indexRes = await loadIndexShell(env, ORIGIN);
    if (!indexRes.ok) return next();
    const robots = pathname.startsWith("/noticia/") ? "noindex, follow" : "";
    return new Response(request.method === "HEAD" ? null : indexRes.body, {
      status: 200,
      headers: applySecurityHeaders(indexRes.headers, "public, max-age=0, must-revalidate", robots),
    });
  }

  if (pathname === "/guardados") {
    const indexRes = await loadIndexShell(env, ORIGIN);
    if (!indexRes.ok) return next();
    const html = injectHeadAndBody(await indexRes.text(), {
      title: "Noticias Guardadas — Archivo Offline | NOTICIASE 24 H",
      desc: "Tu lista personal de lectura guardada localmente en NOTICIASE 24 H.",
      url: `${canonicalOrigin}/guardados`,
      img: DEFAULT_IMG,
      robots: "noindex, follow",
    });
    return new Response(html, {
      status: 200,
      headers: applySecurityHeaders(indexRes.headers, "no-store", "noindex, follow"),
    });
  }

  try {
    const preRes = await env.ASSETS.fetch(new URL(`${pathname}/index.html`, ORIGIN));
    if (preRes.ok) {
      return new Response(preRes.body, {
        status: 200,
        headers: applySecurityHeaders(preRes.headers, "public, max-age=0, must-revalidate"),
      });
    }
  } catch {}

  const indexRes = await loadIndexShell(env, ORIGIN);
  if (!indexRes.ok) return next();
  const notFoundHtml = injectHeadAndBody(await indexRes.text(), {
    title: "Página no encontrada (404) | NOTICIASE 24 H",
    desc: "La ruta solicitada no existe en NOTICIASE 24 H.",
    url: `${canonicalOrigin}/`,
    img: DEFAULT_IMG,
    robots: "noindex, nofollow",
    bodyHtml: `<main style="padding:2rem;text-align:center;"><h1>404 — Página no encontrada en NOTICIASE 24 H</h1><p><a href="/">Volver a Portada</a></p></main>`,
  });
  return new Response(notFoundHtml, {
    status: 404,
    headers: applySecurityHeaders(indexRes.headers, "no-store", "noindex, nofollow"),
  });
}
