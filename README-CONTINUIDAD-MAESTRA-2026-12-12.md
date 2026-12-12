# NOTICIASE — entrega de continuidad maestra

Esta carpeta es la candidata de trabajo v22.1.2, actualizada el 12-12-2026. No es una versión para producción.

## Qué contiene

- Aplicación React/Vite y todos sus datos públicos.
- Configuración SEO, RSS, sitemaps, PWA, cabeceras y Pages Functions.
- Workflows de auditoría, validación, actualización y despliegue controlado.
- Pruebas del proyecto y documentación de continuidad.
- Adsterra configurada con los datos aportados, pero desactivada.
- PayPal conservado como referencia de botón alojado, pero con la interfaz de aportaciones desactivada por seguridad hasta que un titular legalmente elegible pueda revisarla y confirmar sus condiciones.

## Verificación local más reciente

- Sintaxis: correcta para los archivos del comando `check:syntax`.
- Datos: 1.780 artículos, 24 clústeres, 10 tarjetas OG y 7 XML estructuralmente válidos.
- Tests: 102 del proyecto + 5 de seguridad del Sistema Maestro = 107 aprobados.
- Puerta editorial: NO-GO (snapshot antiguo, cinco registros de salud ausentes, contadores/frescura discordantes, cero noticias acreditadas en 48 horas).
- `npm ci`: agotó el tiempo disponible en este entorno.
- Vite: no instalado; build no verificado.

## Qué hacer a continuación

Leer `ACTUALIZACION-CONTINUIDAD-Y-ACCIONES-2026-12-12.md` y seguir `GUIA-ANDROID-SIGUIENTE-ACCION.md`. La siguiente ejecución debe ser el workflow de auditoría editorial de solo lectura, no el importador ZIP ni el despliegue.

## Protección de producción

No subir esta candidata a `main` ni desplegarla hasta que la auditoría actualizada supere los controles editoriales y el build Vite funcione en el runner. No modificar DNS o seguridad de cuenta.
