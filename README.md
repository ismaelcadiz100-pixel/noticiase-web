# NOTICIASE 24 H — La Corredera de Noticias

Proyecto editorial individual y sin ánimo de lucro. Web: <https://noticiase.xyz>
(muestra los titulares de las últimas 48 horas, con enlace a cada medio original).

## Cómo se publica (automático)

1. Todo cambio en `main` lanza el control **test-build** (`.github/workflows/quality-check.yml`).
2. Vercel (proyecto `noticiase-web`) compila `main` con `npm run fetch-news && npm run build`
   y publica de forma gradual (10 % durante 5 minutos y después 100 %).
   Vercel solo acepta commits con firma verificada.
3. `.github/workflows/actualizar-web.yml` se ejecuta cada 3 horas (`41 */3 * * *`, UTC):
   - escribe la hora en `.actualizacion` con un commit verificado, lo que hace que Vercel
     vuelva a compilar con noticias recién descargadas;
   - 15 minutos después avisa a los buscadores de IndexNow (Bing, Yandex, Seznam, Naver…).

Google no usa IndexNow: lee `https://noticiase.xyz/sitemap.xml` (índice de sitemaps),
que se envía una sola vez en Google Search Console y Google vuelve a leer solo.

## Sitemaps (se generan en cada compilación)

- `sitemap.xml` / `sitemap-index.xml`: índice.
- `sitemap-pages.xml`: portada, secciones y páginas fijas.
- `sitemap-articles.xml`: artículos de redacción propia (`/actualidad/...`).
- `news-sitemap.xml`: solo artículos propios marcados `esNoticia: true` y publicados en las
  últimas 48 h. Solo aparece en el índice cuando tiene alguno.

Las fichas `/noticia/:id` son extractos de medios externos y llevan `noindex, follow`.

## Código

React 19 + Vite 6 + Tailwind 4.

- `scripts/fetch-news.mjs`: descarga y prepara las noticias, feeds RSS y sitemaps.
- `scripts/lib/feeds.mjs`: fuentes.
- `scripts/lib/decode-feed.mjs`: codificación y enlaces relativos.
- `src/data/actualidad.js`: artículos de redacción propia.
- `src/config/site.js`: datos del sitio y botón de PayPal.
- `public/ads.config.json`: anuncios (Adsterra).

Pruebas:

```
npm ci
npm run test:all
npm run fetch-news && npm run build
```

Los datos de `public/data` y los `.xml` de `public/` que hay en el repositorio son de
referencia; se regeneran en cada compilación.

## Reglas

- El repositorio es público: no añadir datos personales del titular (DNI, domicilio).
- No inventar líneas de `ads.txt`.
- El robot de noticias (NoticiaseBot) se identifica siempre como tal.
