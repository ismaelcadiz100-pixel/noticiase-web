/**
 * Cloudflare Pages Edge Middleware v22.1.2 (Doble Capa SEO + RUM con consentimiento + Prerender SSG)
 */
const DEFAULT_ORIGIN = "https://noticiase.xyz";
const LEGACY_PAGES_HOSTS = new Set(["noticiase.pages.dev", "noticiase-web.pages.dev"]);
const CANONICAL_HOST = "noticiase.xyz";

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
  h.set("Referrer-Policy", "no-referrer-when-downgrade");
  h.set("X-Permitted-Cross-Domain-Policies", "none");
  h.set("Strict-Transport-Security", "max-age=31536000");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()");
  h.set("Content-Security-Policy", "default-src 'self'; script-src 'self' 'sha256-mRx8nTDiZUszZ/fbcM51I5WIAiKC74qXQy94L0qeR2Q=' https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com https://upset-judgment.com https://www.paypalobjects.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: https: blob:; connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://cloudflareinsights.com https://upset-judgment.com; frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://upset-judgment.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://www.paypal.com; frame-ancestors 'self';");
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

  if (url.pathname === "/api/rum") {
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
    }
    const origin = request.headers.get("Origin");
    if (!origin || origin !== url.origin) {
      return new Response(null, { status: 403, headers: { "Cache-Control": "no-store" } });
    }
    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > 2048) {
      return new Response(null, { status: 413, headers: { "Cache-Control": "no-store" } });
    }
    try {
      const raw = await request.text();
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
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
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
    pathname === "/ad-frame" ||
    pathname.startsWith("/ad-frame/") ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/og/") ||
    pathname.startsWith("/data/") ||
    pathname.startsWith("/.well-known/") ||
    /\.[a-z0-9]{2,6}$/i.test(pathname)
  ) {
    return next();
  }

  if (pathname === "/ccncert") return Response.redirect(`${ORIGIN}/ccn-cert`, 301);
  if (pathname === "/finanzas") return Response.redirect(`${ORIGIN}/economia`, 301);
  if (pathname === "/guia-indexacion") return Response.redirect(`${ORIGIN}/`, 301);

  const articleMatch = pathname.match(/^\/noticia\/([a-z0-9_-]+)$/i);
  if (articleMatch) {
    const id = articleMatch[1];
    const indexRes = await loadIndexShell(env, ORIGIN);
    if (!indexRes.ok) return next();

    let article = null;
    let freshnessIsValid = false;
    try {
      const [dataRes, metaRes] = await Promise.all([
        env.ASSETS.fetch(new URL("/data/news.json", ORIGIN)),
        env.ASSETS.fetch(new URL("/data/meta.json", ORIGIN)),
      ]);
      if (dataRes.ok && metaRes.ok) {
        const [items, meta] = await Promise.all([dataRes.json(), metaRes.json()]);
        const now = Date.now();
        const stamp = (value) => Date.parse(value || "");
        const updated = stamp(meta?.updatedAt);
        const checked = stamp(meta?.freshness?.lastCheckedAt);
        const latest = stamp(meta?.freshness?.latestFreshArticleAt);
        const freshCount = Number(meta?.freshness?.freshArticlesCount);
        freshnessIsValid = meta?.freshness?.stale === false
          && Number.isInteger(freshCount) && freshCount >= 5
          && Number.isFinite(updated) && now - updated >= -300000 && now - updated <= 21600000
          && Number.isFinite(checked) && now - checked >= -300000 && now - checked <= 21600000
          && Number.isFinite(latest) && now - latest >= -600000 && now - latest <= 172800000;
        if (freshnessIsValid && Array.isArray(items)) {
          article = items.find((item) => item.id === id) || null;
          const published = stamp(article?.fecha_publicacion);
          if (!Number.isFinite(published) || published < now - 172800000 || published > now + 600000) article = null;
        }
      }
    } catch {}

    if (!freshnessIsValid) {
      const staleHtml = injectHeadAndBody(await indexRes.text(), {
        title: "Archivo de titulares temporalmente en pausa | NOTICIASE 24 H",
        desc: "Los extractos de titulares externos permanecen ocultos hasta que se complete una actualización reciente y validada.",
        url: `${canonicalOrigin}/`,
        img: DEFAULT_IMG,
        robots: "noindex, nofollow",
        bodyHtml: `<main style="padding:2rem;max-width:720px;margin:0 auto;"><h1>Archivo temporalmente en pausa</h1><p>El snapshot editorial no ha superado los controles de frescura. No mostramos extractos antiguos como si fueran actuales.</p><p><a href="/">Volver a NOTICIASE</a></p></main>`,
      });
      return new Response(staleHtml, {
        status: 503,
        headers: applySecurityHeaders(indexRes.headers, "no-store", "noindex, nofollow"),
      });
    }

    if (!article) {
      const html404 = injectHeadAndBody(await indexRes.text(), {
        title: "Noticia expirada del archivo reciente | NOTICIASE 24 H",
        desc: "Esta referencia informativa ya no se encuentra en la ventana activa de NOTICIASE 24 H.",
        url: `${canonicalOrigin}/`,
        img: DEFAULT_IMG,
        robots: "noindex, nofollow",
        bodyHtml: `<main style="padding:2rem;max-width:720px;margin:0 auto;"><h1>Noticia no disponible en el archivo reciente</h1><p><a href="/">Volver a la portada de NOTICIASE 24 H</a></p></main>`,
      });
      return new Response(html404, {
        status: 404,
        headers: applySecurityHeaders(indexRes.headers, "no-store", "noindex, nofollow"),
      });
    }

    const pageUrl = `${canonicalOrigin}/noticia/${encodeURIComponent(article.id)}`;
    const title = `${article.titulo} | NOTICIASE 24 H`;
    const desc = (article.descripcion || article.titulo || "").slice(0, 155);
    const bodyHtml = `<main style="padding:1.5rem;max-width:800px;margin:0 auto;">
      <p><a href="/">NOTICIASE 24 H</a> · Fuente original: <strong>${esc(article.fuente)}</strong></p>
      <h1>${esc(article.titulo)}</h1>
      <p>${esc(article.descripcion || "")}</p>
      <p><a href="${esc(article.enlace)}" rel="noopener noreferrer">Leer artículo íntegro en ${esc(article.fuente)} →</a></p>
    </main>`;

    const html = injectHeadAndBody(await indexRes.text(), {
      title,
      desc,
      url: pageUrl,
      img: DEFAULT_IMG,
      ogType: "article",
      robots: "noindex, follow",
      bodyHtml,
    });

    return new Response(html, {
      status: 200,
      headers: applySecurityHeaders(indexRes.headers, "public, max-age=0, must-revalidate", "noindex, follow"),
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
