# Manifiesto de entrega NOTICIASE — revisión actualizada

- Proyecto: NOTICIASE 24 H — La Corredera de Noticias.
- Base remota aportada: exportación de `main` con SHA-256 de archivo `81ed1513ae9a5a74bad2d4efbcaad17292a6ccfd2f4c90aa6dd4a733452e3dc4`.
- Código candidato previo: SHA-256 `629cb15037a7742a79233f288e5bbaa53b2c376987160a4a0c23c268486c53fc`.
- Artefacto Build Vite previo: SHA-256 `f11c84434bae47fd325a95d093e48c8ca323bf43cc24bc8c6f9cd08f63571328`.
- Build Vite + prerender: completado en GitHub Actions #2; publicación no realizada.
- Pruebas sobre esta candidata revisada: 113/113 correctas (104 proyecto + 9 workflow/seguridad).
- Datos: 1.800 artículos, 24 clústeres.
- Puerta editorial: aprobada para snapshot incorporado; 98/142 feeds correctos.
- Cambios nuevos: soporte de SHA-1/SHA-256; build con captura futura de SHA del ZIP y formato Git; eliminación de ZIP histórico anidado.
- Servicios remotos: sin cambios desde esta sesión.
- Estado final: **NO-GO producción / NO PUBLICAR** hasta completar el control remoto GitHub/Cloudflare y aplicar los workflows corregidos.
