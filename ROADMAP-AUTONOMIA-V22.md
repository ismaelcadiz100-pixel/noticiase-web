# Noticiase — evolución hacia autonomía editorial

## Principios

- El medio debe seguir ofreciendo contenido útil aunque el teléfono del titular esté apagado.
- La agregación RSS es un radar y una vía de enlace a las fuentes; no se debe transformar en páginas masivas de contenido duplicado.
- La IA ayuda a investigar, estructurar y redactar borradores, pero las afirmaciones importantes necesitan fuentes y revisión.
- El sistema no modifica DNS, pagos, contraseñas ni políticas de seguridad por iniciativa propia.
- Cada publicación debe tener un historial de fuentes, autoría, fechas de primera publicación y actualización, aprobación y correcciones.

## Flujo futuro recomendado

1. **Ingesta:** leer feeds RSS/Atom y fuentes oficiales autorizadas con límites y reintentos.
2. **Normalización:** conservar URL, editor, fecha original, idioma y categoría; rechazar fechas inventadas o datos incompletos.
3. **Deduplicación:** agrupar artículos sobre el mismo acontecimiento, sin presentar una fuente sindicada como corroboración independiente.
4. **Contraste:** extraer afirmaciones verificables, identificar fuentes primarias y anotar discrepancias.
5. **Borrador:** preparar texto propio con enlaces y atribución, sin copiar artículos ni ocultar la fuente.
6. **Control:** detectar citas sin fuente, fechas, nombres, cifras no verificadas, contenido sensible y similitud excesiva.
7. **Aprobación:** mantener la pieza en borrador hasta la revisión editorial; usar aprobaciones adicionales para asuntos sensibles.
8. **Publicación:** generar canonical, datos estructurados, RSS y sitemap general; añadir a News solo las noticias originales recientes.
9. **Distribución:** usar exclusivamente canales sociales autorizados y registrar cada resultado.
10. **Medición:** analizar Search Console y métricas de audiencia, separar datos reales de estimaciones.
11. **Mejora:** proponer actualizaciones editoriales basadas en evidencias, nunca refrescar fechas para simular actualidad.

## Infraestructura por fases

- **Ahora:** Cloudflare Pages + GitHub Actions + dominio Vercel. Consolidar, asegurar y validar; activar certificado TLS, redirección HTTP→HTTPS y dominio canónico antes de anunciar el nuevo dominio.
- **Después:** Workers para APIs pequeñas y tareas que necesiten ejecución en el borde.
- **Cuando exista necesidad demostrada:** R2 para archivos y snapshots; D1 para la base editorial; Workflows para procesos duraderos que esperan aprobación.
- **No introducir todos los servicios a la vez:** medir consumo, límites y coste con datos reales.

## Indicadores

- disponibilidad y errores HTTP;
- estado de certificados y redirecciones HTTPS;
- porcentaje y salud de feeds;
- duplicados y registros descartados por fecha;
- artículos propios revisados y publicados;
- impresiones, clics, CTR y consultas en Search Console;
- páginas indexadas y motivos de exclusión;
- Core Web Vitals;
- lectores recurrentes, suscripciones y bajas;
- rendimiento publicitario y aportaciones, sin sacrificar lectura ni privacidad.
