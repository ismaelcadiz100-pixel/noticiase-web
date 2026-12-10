# NOTICIASE v22.1 — La Corredera de Noticias

Aplicación React 19 + Vite 6 preparada para producción en `https://noticiase.xyz`, manteniendo Cloudflare Pages como alojamiento inicial, GitHub como repositorio y Vercel como registrador del dominio.

## Estado de esta versión

Esta entrega sanea aspectos de seguridad, consentimiento, fechas RSS, sitemaps, dominio canónico y automatización. **No ha cambiado DNS, cuentas externas ni el despliegue de producción.** El dominio personalizado y el certificado deben activarse desde las cuentas de Vercel y Cloudflare siguiendo `GUIA-PUESTA-EN-MARCHA-V22.md`.

## Requisitos

- Node.js 22
- npm
- Repositorio GitHub con Actions habilitado
- Proyecto Cloudflare Pages ya existente para el despliegue

## Desarrollo y comprobaciones

```bash
npm ci
npm run check:syntax
npm run validate-data
npm run build
```

## Automatización incluida

- `.github/workflows/quality-check.yml`: validación y build en PR y `main`.
- `.github/workflows/update-news.yml`: recopilación horaria de feeds, validación, build, despliegue opcional a Pages y notificación IndexNow tras un despliegue correcto. Si configuras variables y secretos sociales, genera también la difusión diaria prevista en los scripts.
- Si faltan los secretos/variables de Cloudflare, el workflow valida y compila, pero no despliega.

Configura en GitHub Actions las variables `SITE_URL`, `CLOUDFLARE_ACCOUNT_ID` y `CF_PROJECT_NAME`, y el secreto `CLOUDFLARE_API_TOKEN`. No incluyas credenciales en el repositorio.

## Publicidad y privacidad

La analítica y la publicidad parten desactivadas hasta que el visitante elija. Las decisiones se guardan bajo una nueva clave de consentimiento para volver a preguntar a quienes tenían guardada la versión anterior. Los anuncios se aíslan en un iframe sin `allow-same-origin`. La compatibilidad final con Adsterra debe probarse después del despliegue.

## HTTPS

El código configura HSTS y recursos canónicos HTTPS, pero eso **no emite por sí mismo el certificado ni activa la redirección HTTP**. Hay que vincular el dominio a Pages, esperar el certificado de Cloudflare y activar `Always Use HTTPS`. No activar la redirección canónica a partir de `pages.dev` hasta que el dominio nuevo funcione correctamente.

Consulta `CAMBIOS-V22.md`, `GUIA-PUESTA-EN-MARCHA-V22.md` y `ROADMAP-AUTONOMIA-V22.md` antes de desplegar. El snapshot RSS incluido es heredado de v21 y se refrescará en la primera ejecución correcta del workflow; no se ha hecho pasar por una captura en directo.

## DNS recomendado sin coste adicional

Consulta `DNS-OPTIMIZACION-GRATUITA.md`: Cloudflare DNS Free será el DNS autoritativo del dominio y Quad9 Secure (`dns.quad9.net`) seguirá siendo el DNS privado del Blackview. Los nameservers de Cloudflare son específicos de la zona y deben copiarse desde tu propia cuenta; este paquete no inventa ni fija esos valores.


## Cloudflare y GitHub

Consulta `GUIA-CLOUDFLARE-GITHUB.md`. Los nameservers son configuración del registrador y no se incrustan en el código ni en el ZIP.
