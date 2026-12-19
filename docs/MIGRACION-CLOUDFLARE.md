# Migración de Vercel a Cloudflare Pages — guía paso a paso

**Estado (19/12/2026):** preparado en una rama. Vercel sigue publicando la web. Nada cambia hasta que el titular active la variable `CLOUDFLARE_PAGES_ACTIVO`, y el dominio no cambia hasta que se modifiquen los servidores DNS (paso 8), que requiere su permiso expreso.

## Por qué así

- **Cloudflare Pages, plan gratuito** ([límites oficiales](https://developers.cloudflare.com/pages/platform/limits/)): ancho de banda y peticiones a archivos estáticos ilimitados; 500 compilaciones al mes, una a la vez, máx. 20 min; 20.000 archivos (hoy usamos unos 160); 100 reglas en `_headers`; 2.100 redirecciones.
- **Functions** (el middleware): comparten las 100.000 peticiones al día del plan gratuito de Workers ([precios](https://developers.cloudflare.com/pages/functions/pricing/)). Solo pasan por ahí las páginas HTML, no las imágenes, los JSON ni los RSS. El tráfico actual está muy lejos de ese límite.
- **No gastamos las 500 compilaciones.** La web se compila en GitHub Actions (gratis en un repositorio público) y se sube ya hecha con `wrangler pages deploy` (subida directa). Con la integración de Git de Cloudflare, la actualización cada 2 h serían unas 372 compilaciones al mes, más las de cada PR, y se pasaría del límite.

## Qué se ha adaptado

| Vercel (`vercel.json`) | Cloudflare Pages |
|---|---|
| `npm run fetch-news && npm run build` | El mismo comando en `.github/workflows/desplegar-cloudflare.yml`, después de `npm run test:all` |
| Cabeceras y CSP (con el hash sha256 del script anti-flash) | `public/_headers`, más el middleware para las páginas HTML. Si cambia el script anti-flash, hay que recalcular el hash en los tres sitios (lo comprueba `csp-hardening.test`) |
| `trailingSlash: false` | El middleware quita la barra final con una redirección 308, igual que Vercel |
| Redirecciones `/ccncert`, `/finanzas`, `/guia-indexacion` | `public/_redirects` y el middleware |
| Rutas `/noticia/:id`, `/guardados`, `/archivo/:dia` | El middleware sirve la aplicación; `/noticia/*` y `/guardados` llevan `noindex, follow` |
| Páginas prerrenderizadas (`/actualidad/...`, `/luz-hoy`...) | El middleware las sirve sin barra final (por eso ya no están excluidas en `_routes.json`) |
| `VITE_TITULAR_NIF` / `VITE_TITULAR_DOMICILIO` (variables de Vercel) | Variables **cifradas** `TITULAR_NIF` y `TITULAR_DOMICILIO` en el panel de Cloudflare; el aviso legal las lee de `/api/titular`. **Nunca se guardan en GitHub** |
| Compilación abortada si no se baja el archivo de 90 días (`VERCEL=1`) | `NOTICIASE_ARCHIVO_ESTRICTO=1` en el workflow |
| Actualización cada 2 h (un commit en main) | `actualizar-web.yml` y `publicar-noticia.yml` lanzan además `desplegar-cloudflare.yml` cuando está activado |
| `*.vercel.app` | Las URL `*.pages.dev` llevan `noindex` (regla de `_headers`) |

HilltopAds, PayPal, Search Console y Bing no cambian: el dominio sigue siendo el mismo y las metas y archivos de verificación se mantienen.

## Pasos para Ismael

### A. Preparar (sin riesgo: Vercel sigue publicando)

1. **Crear la clave de Cloudflare.** En dash.cloudflare.com, entra en *Mi perfil → API Tokens → Create Token → Custom token*. En permisos elige *Account · Cloudflare Pages · Edit* y, en *Account Resources*, tu cuenta. Copia la clave **solo** en el paso 2, nunca en el chat.
2. **Guardarla en GitHub.** En el repositorio, entra en *Settings → Secrets and variables → Actions*:
   - Pestaña *Secrets*: crea `CLOUDFLARE_API_TOKEN` y pega la clave.
   - Pestaña *Variables*: crea `CLOUDFLARE_ACCOUNT_ID` con el *Account ID* que aparece en la página de inicio de Cloudflare, en la columna de la derecha.
3. **Fusionar la PR** de esta rama. Me dices «sí» y la fusiono. No cambia nada visible.
4. **Activar.** En *Variables*, crea `CLOUDFLARE_PAGES_ACTIVO` con el valor `true`. Después, en *Actions → «Noticiase — publicar en Cloudflare Pages» → Run workflow*, lánzalo a mano. Crea el proyecto `noticiase` y lo publica en `https://noticiase.pages.dev` (o un nombre parecido, si ese ya está ocupado).
5. **Tus datos del aviso legal.** En Cloudflare, entra en *Workers & Pages → noticiase → Settings → Variables and Secrets → Production → Add*. Crea `TITULAR_NIF` y `TITULAR_DOMICILIO`, ambos de tipo **Secret**, con los mismos valores que tienes en Vercel. Luego vuelve a lanzar el workflow del paso 4.
6. **Revisión.** Yo reviso la copia `*.pages.dev`: portada, secciones, noticias, aviso legal, anuncios con consentimiento, cabeceras y RSS.

### B. Cambiar el dominio (requiere tu permiso: cambia el DNS)

7. En Cloudflare, *Add a domain → noticiase.xyz → plan Free*. Al importar los registros, **conserva** el TXT `google-site-verification=...` (verifica Search Console) y **no copies** los registros A, ALIAS y CNAME que apuntan a Vercel.
8. En *Workers & Pages → noticiase → Custom domains*, añade `noticiase.xyz` y `www.noticiase.xyz`. Después, en Vercel, entra en *Domains → noticiase.xyz → Nameservers* y pon los dos servidores que te da Cloudflare. El dominio **sigue registrado y renovándose en Vercel**; solo cambia quién responde al DNS. La propagación tarda de minutos a 24 h, y mientras tanto la web sigue en línea desde Vercel.
9. Cuando Cloudflare marque el dominio como *Active*, añade la variable `NOTICIASE_CANONICAL_REDIRECT` con el valor `true` en *Variables and Secrets*. Así `www` y `*.pages.dev` redirigen a `https://noticiase.xyz`. Vuelve a lanzar el workflow.

### C. Después (1–2 semanas, y también con tu permiso)

10. Si todo va bien, desconecta Git en el proyecto de Vercel para que deje de compilar. **No borres el dominio de Vercel**: allí se renueva. Más adelante se puede dejar de hacer el commit de `.actualizacion` cada 2 h (otra PR).

## Riesgos y cómo volver atrás

- **DNS (paso 8):** es el único paso delicado. Si algo falla, vuelve a poner en Vercel sus nameservers originales y la web vuelve a servirse desde Vercel, que sigue intacto.
- **Archivo de 90 días:** cada compilación lo descarga de `noticiase.xyz`, sea Vercel o Cloudflare quien sirva el dominio. Si no se puede bajar entero, la compilación se aborta y sigue en línea la versión anterior.
- **Cupos:** si un día se pasara de 100.000 visitas a páginas HTML, el middleware dejaría de responder hasta la medianoche UTC. Con el tráfico actual no es un riesgo.
- **Sin despliegue gradual:** Pages publica al 100 % de golpe (Vercel lo hacía al 10 % durante 5 min). Para volver atrás: *Deployments → versión anterior → Rollback*.
- **Datos de carburantes:** la API del Ministerio ya falla desde servidores de EE. UU. Los de GitHub también lo son, así que seguirá «pendiente».
