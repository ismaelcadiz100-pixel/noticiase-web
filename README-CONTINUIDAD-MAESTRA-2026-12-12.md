# NOTICIASE — continuidad maestra (estado actualizado)

**Estado:** build Vite comprobado en GitHub Actions; producción **NO-GO / NO PUBLICAR**.

## Alcance conservado

- Aplicación React/Vite, datos, SEO, RSS/Atom, sitemaps, PWA, cabeceras, Pages Functions y automatización editorial.
- Adsterra permanece configurada pero desactivada hasta verificar panel, aprobación, consentimiento y requisitos de `ads.txt`.
- PayPal permanece pausado/desactivado; no se afirma que el importe, moneda o periodicidad estén confirmados.

## Última validación

- 1.800 artículos y 24 clústeres validados.
- Puerta editorial aprobada para el snapshot de `2026-12-12T04:18:52.598Z`: 142 feeds, 98 correctos, 44 fallidos (69,01 %), 1.288 artículos recientes en 48 horas.
- 113/113 pruebas locales: 104 del proyecto + 9 controles de seguridad y continuidad.
- Build Vite + prerender completado en GitHub Actions #2; el artefacto `noticiase-vite-dist-2.zip` contiene 138 archivos de `dist/` y un informe de build.
- Los 9 XML del artefacto compilan y parsean; hay 51 HTML.

## Qué falta

- Aplicar de forma controlada los workflows corregidos a `main`, después de comprobar y pausar la integración de despliegue automático de Cloudflare Pages.
- Ejecutar de nuevo el workflow de build con la nueva instrumentación que registrará SHA-256 del ZIP y formato Git real.
- Obtener el hash del commit `main` y confirmar el historial/despliegue #26 en Cloudflare Pages.
- Revisar branch protection, rollback, DNS/HTTPS y paneles de monetización.

No se han creado ramas, commits, pushes, cambios DNS ni despliegues desde esta revisión. No usar el importador antiguo. La guía móvil vigente es `GUIA-ANDROID-SIGUIENTE-ACCION.md`.
