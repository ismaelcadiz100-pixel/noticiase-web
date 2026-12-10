/**
 * Cloudflare Pages Edge Middleware v22.1 (Doble Capa SEO + RUM sin cookies + Prerender SSG)
 */
const DEFAULT_ORIGIN = "https://noticiase.xyz";
const LEGACY_PAGES_HOST = "noticiase.pages.dev";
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
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("X-Permitted-Cross-Domain-Policies", "none");
  h.set("Strict-Transport-Security", "max-age=31536000");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()");
  h.set("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline' https://news.google.com https://www.googletagmanager.com https://www.google-analytics.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://news.google.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https: blob:; connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://cloudflareinsights.com https: wss:; frame-src 'self' https://news.google.com https://accounts.google.com https://www.youtube-nocookie.com https://www.youtube.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://www.paypal.com https://buy.stripe.com https://news.google.com; frame-ancestors 'self';");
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
    if (request.method === "POST") {
      try {
        const body = await request.json();
        const name = String(body?.name || "").slice(0, 12);
        const val = Number(body?.value);
        if (name && Number.isFinite(val) && env?.RUM_ANALYTICS?.writeDataPoint) {
          env.RUM_ANALYTICS.writeDataPoint({
            indexes: [name],
            blobs: [
              String(body?.path || "/").slice(0, 120),
              String(body?.rating || "good").slice(0, 20),
              String(body?.attribution || "").slice(0, 160),
              String(request.cf?.country || "ES"),
            ],
            doubles: [val],
          });
        }
      } catch {}
    }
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

  if (request.method !== "GET") return next();

  const ORIGIN = url.origin || DEFAULT_ORIGIN;
  const canonicalOrigin = (env?.SITE_URL || DEFAULT_ORIGIN).replace(/\/+$/, "");
  const DEFAULT_IMG = `${canonicalOrigin}/og/portada.png`;
  const pathname = url.pathname.replace(/\/+$/, "") || "/";

  // Activar solo tras validar el dominio, DNS y certificado HTTPS en producción.
  if (url.protocol === "https:" && env?.NOTICIASE_CANONICAL_REDIRECT === "true" &&
      (url.hostname === LEGACY_PAGES_HOST || url.hostname === `www.${CANONICAL_HOST}`)) {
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
    try {
      const dataRes = await env.ASSETS.fetch(new URL("/data/news.json", ORIGIN));
      if (dataRes.ok) {
        const items = await dataRes.json();
        article = Array.isArray(items) ? items.find((item) => item.id === id) : null;
      }
    } catch {}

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
