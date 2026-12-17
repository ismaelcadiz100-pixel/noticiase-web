# NOTICIASE — candidata corregida de continuidad

**Estado actual: BUILD TÉCNICO APROBADO; PRODUCCIÓN NO-GO / NO PUBLICAR.**

Esta entrega contiene la aplicación NOTICIASE y una corrección de los workflows de seguridad. No se ha aplicado a GitHub `main` ni se ha desplegado en Cloudflare Pages.

## Evidencias verificadas el 12-12-2026

- `npm run check:syntax`: correcto.
- `npm run validate-data`: correcto; 1.800 artículos y 24 clústeres.
- `npm run validate-release`: aprobado para el snapshot fechado `2026-12-12T04:18:52.598Z`: 142 feeds configurados, 98 correctos, 44 fallidos (69,01 %), 1.288 artículos recientes en ventana de 48 horas.
- `npm run test:all`: 113/113 correctas en esta revisión: 104 pruebas del proyecto y 9 controles de seguridad/continuidad de workflows.
- GitHub Actions — Build Vite de ZIP candidato, ejecución #2: el informe del artefacto confirma `npm ci`, Node 22.16.0, npm 10.9.2, Vite 6.4.6 y `npm run build` (Vite + prerender) completados. La puerta editorial aparece como `success` y la publicación como `NO REALIZADA`.
- Artefacto descargado: 138 archivos `dist/`; 51 HTML y 9 XML. Los 9 XML pasan análisis sintáctico; las referencias principales a `/assets/` existen.

Consulta `ACTUALIZACION-ULTIMA-VALIDACION-Y-PROXIMOS-PASOS-2026-12-12.md` para los hashes, límites y el orden seguro de aplicación.

## Correcciones de esta revisión

- El workflow de despliegue admite SHA-1 de 40 caracteres y SHA-256 de 64 caracteres; compara el SHA aprobado con el SHA de la ejecución y del checkout.
- El workflow de compilación registrará la huella SHA-256 exacta del ZIP candidato y el formato real de objetos Git (`git rev-parse --show-object-format`).
- Se elimina un ZIP histórico incrustado dentro de `.github/workflows/`.
- Se añaden pruebas que cubren SHA-1, SHA-256, longitudes truncadas, archivos ZIP históricos y trazabilidad del build.
- Importación y actualización editorial se mantienen en solo lectura: sin escrituras en `main`, sin commits, sin pushes ni despliegues automáticos.

## Configuración a conservar

- Dominio canónico previsto: `https://noticiase.xyz`.
- Repositorio indicado: `ismaelcadiz100-pixel/noticiase-web`, rama de producción `main`.
- Cloudflare Pages previsto: proyecto `noticiase-web`, salida `dist/`; conservar `functions/` en la raíz.
- Adsterra permanece desactivada. PayPal permanece pausado/desactivado hasta verificar la configuración real del botón y las condiciones del titular.

## Límites importantes

El artefacto Vite demuestra que el build del código fuente y `package-lock.json` incluido en el candidato anterior terminó correctamente en GitHub Actions. El informe de ese run no registró todavía la huella del ZIP candidato ni el formato Git; esta candidata incorpora esa mejora para la siguiente ejecución. La huella del ZIP descargado de `main` no es el SHA del commit.

La exportación actual de `main` todavía contiene workflows antiguos con capacidad de escritura/importación y disparadores automáticos de despliegue. **No subir otra ZIP a la raíz de `main` ni ejecutar el importador antiguo** hasta sustituir y verificar primero los workflows remotos. Tampoco ejecutar Deploy ni cambiar DNS.
