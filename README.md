# NOTICIASE 24 H — La Corredera de Noticias

Proyecto editorial individual y sin ánimo de lucro. Web: <https://noticiase.xyz>
(muestra los titulares de las últimas 48 horas, con enlace a cada medio original).

## Cómo se publica (automático)

1. Todo cambio en `main` lanza el control **test-build** (`.github/workflows/quality-check.yml`).
2. Vercel (proyecto `noticiase-web`) compila `main` con `npm run fetch-news && npm run build`
   y publica de forma gradual (10 % durante 5 minutos y después 100 %).
   Vercel solo acepta commits con firma verificada.
3. `.github/workflows/actualizar-web.yml` se ejecuta cada 2 horas (`17 */2 * * *`, UTC):
   - escribe la hora en `.actualizacion` con un commit verificado, lo que hace que Vercel
     vuelva a compilar con noticias recién descargadas;
   - 15 minutos después avisa a los buscadores de IndexNow (Bing, Yandex, Seznam, Naver…).

Google no usa IndexNow: lee `https://noticiase.xyz/sitemap.xml` (índice de sitemaps),
que se envía una sola vez en Google Search Console y Google vuelve a leer solo.

## Publicar una noticia propia (desde el móvil)

1. En la app de GitHub: repositorio → Issues → New → «Nueva noticia propia».
2. Rellena titular, entradilla, sección, texto y fuentes, y envía.
3. `.github/workflows/publicar-noticia.yml` la guarda en `src/data/noticias-propias.json`
   (commit verificado), Vercel la publica en `/actualidad/<slug>` y 15 minutos después
   se avisa a IndexNow. La incidencia se cierra con el enlace; si falta algo, responde con
   los errores. Solo funciona si la incidencia la abre el propietario del repositorio.

Las noticias propias de menos de 48 h entran en `news-sitemap.xml` (Google News).

## Datos del titular en el aviso legal

El NIF y el domicilio no se guardan en el repositorio. Se leen de las variables de entorno
de Vercel `VITE_TITULAR_NIF` y `VITE_TITULAR_DOMICILIO` (Production). Si están vacías, no
se muestran.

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
- Publicidad: solo Infolinks (ID público en src/config/site.js); su script se carga siempre (24/12, para que Infolinks verifique la web); tras la aprobación hay que volver a cargarlo solo con consentimiento. AdSense (cuenta cerrada por Google el 23/12), HilltopAds, Adsterra y Ezoic retirados; no se añaden otras redes.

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
