# NOTICIASE v22.1 — Registro de cambios

## Seguridad y HTTPS
- Dominio canónico y enlaces de SEO preparados para `https://noticiase.xyz`.
- Añadida cabecera HSTS de un año para el hostname servido, sin preload ni `includeSubDomains` anticipados.
- Añadidas/normalizadas cabeceras de seguridad en páginas dinámicas.
- Política de contenido sin `unsafe-eval`.
- Preparada una redirección condicional desde `noticiase.pages.dev` y `www.noticiase.xyz`, desactivada hasta verificar DNS, dominio y certificado.
- Guía para asociar el dominio de Vercel a Cloudflare Pages, emitir el certificado y activar `Always Use HTTPS`.

## Privacidad y publicidad
- Analítica y publicidad comienzan desactivadas hasta consentimiento expreso.
- Cambiada la clave de consentimiento para volver a preguntar a quienes tenían guardada la versión anterior.
- Botones de aceptar y rechazar con el mismo nivel visual.
- El espacio publicitario ya no acepta todas las cookies por sí solo.
- Iframe de anuncios sin `allow-same-origin` ni navegación superior directa.
- El iframe construye endpoints permitidos desde claves conocidas y no acepta URLs arbitrarias como parámetro.
- Se mantiene pendiente probar el render de Adsterra después del despliegue.

## Integridad editorial y SEO
- Las entradas RSS sin fecha fiable o con fechas futuras se descartan; el proceso deja de inventar una fecha actual.
- Sitemap de Google News limitado a artículos originales marcados explícitamente y publicados dentro de las últimas 48 horas.
- Guías permanentes tipadas como `Article`; solo piezas marcadas `esNoticia: true` se tipan como `NewsArticle`.
- El dominio canónico HTTPS se aplica a la configuración de sitio y a los generadores.
- Eliminadas promesas de actualización fija cada 30 minutos que no estaban demostradas.

## Automatización y mantenimiento
- Workflow de actualización sustituido por un proceso que hace checkout del repositorio, instala dependencias, recopila, valida, compila y despliega solo si están configurados los secretos/variables de Cloudflare.
- Eliminada la extracción automática del ZIP más reciente y la clonación redundante del propio repo.
- Añadido workflow de control de calidad para Pull Requests y `main`.
- Añadidos controles de sintaxis para scripts de mantenimiento.
- Preparadas variables/secretos opcionales para Telegram, Bluesky y Mastodon; no se publica sin credenciales que el titular configure.
- El despliegue correcto llama al script IndexNow para comunicar las URLs definidas a motores participantes.
- Actualizados README, guía de puesta en marcha y roadmap de autonomía.

## Verificaciones realizadas
- `npm run check:syntax`: correcto.
- `npm run validate-data`: correcto; 1.793 artículos, 24 clusters, 10 tarjetas OG y XML verificados en snapshot incluido.
- JSON y XML: 41 JSON y 9 XML parseados correctamente.
- Comprobación estática de HSTS, CSP y workflow: correcta.
- `npm ci`: agotó el tiempo en este entorno; no se pudo completar `npm run build`. GitHub Actions debe completar el build antes de permitir el despliegue.

## No ejecutado
- No se modificaron las cuentas de Vercel, Cloudflare, GitHub, Search Console, Adsterra ni PayPal.
- No se cambiaron nameservers ni se emitió un certificado real para `noticiase.xyz`.
- No se activó `Always Use HTTPS` ni se publicó a producción.
- No se conectaron cuentas sociales ni se activó el panel editorial autónomo.
- La llamada IndexNow quedó en el workflow para ejecutarse después de un futuro despliegue autenticado; no se ha enviado ninguna notificación desde esta sesión.
- No se confirmó que el botón alojado de PayPal tenga el importe fijo de 1 EUR.


## Revisión v22.1 — DNS y configuración final

- Incluye en la raíz `DNS-OPTIMIZACION-GRATUITA.md` y `CONFIGURACION-FINAL-DNS-HTTPS.md`.
- Selecciona Cloudflare DNS Free como DNS autoritativo y mantiene Quad9 Secure para el DNS privado del Blackview.
- El script `setup-cloudflare-project.mjs` ya no utiliza un Account ID predeterminado ni crea proyectos automáticamente; exige el identificador real y verifica un proyecto Pages existente.
- Actualiza la versión del paquete y la identificación de los scripts a 22.1.0.
- No aplica cambios en cuentas externas: la delegación, DNSSEC, dominio Pages, certificado TLS y publicación deben verificarse en las cuentas autorizadas.
