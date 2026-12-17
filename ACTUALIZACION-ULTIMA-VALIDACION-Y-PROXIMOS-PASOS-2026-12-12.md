# NOTICIASE — última validación integral y próximos pasos

**Fecha:** 12-12-2026  
**Estado:** BUILD TÉCNICO APROBADO PARA EL CANDIDATO ANTERIOR · **PRODUCCIÓN NO-GO / NO PUBLICAR**  
**Repositorio:** `ismaelcadiz100-pixel/noticiase-web`, rama prevista `main`  
**Dominio previsto:** `https://noticiase.xyz`  
**Hosting previsto:** Cloudflare Pages, proyecto `noticiase-web`.

## 1. Huellas verificadas

| Artefacto | Tamaño | SHA-256 |
|---|---:|---|
| ZIP de GitHub `main` recibido | 7.114.969 bytes | `81ed1513ae9a5a74bad2d4efbcaad17292a6ccfd2f4c90aa6dd4a733452e3dc4` |
| ZIP candidato anterior | 3.563.610 bytes | `629cb15037a7742a79233f288e5bbaa53b2c376987160a4a0c23c268486c53fc` |
| ZIP de Build Vite aportado | 1.900.314 bytes | `f11c84434bae47fd325a95d093e48c8ca323bf43cc24bc8c6f9cd08f63571328` |
| `package-lock.json` (main y candidato) | 84.130 bytes | `a7a418c1b2394601754b21681383b16ccdbbe63068572829d5e42cf2b052c044` |

El ZIP de `main` contiene el ZIP candidato anterior con la misma huella `629cb150…486c53fc`. El SHA-256 del archivo ZIP no es el SHA del commit Git.

## 2. Build Vite — evidencia del runner GitHub

El artefacto `noticiase-vite-dist-2.zip` corresponde a la ejecución #2 del workflow **«Noticiase — Build Vite de ZIP candidato (sin publicar)»**. El informe que contiene registra:

- Build creado: `2026-12-12T06:03:35Z`.
- `github.sha` registrado: `07a2ac5c45546c44ad736bc72a4ef507b2b316d14df314c4bc8ceffb8543cc2d` (64 caracteres hexadecimales).
- Node `v22.16.0`; npm `10.9.2`; Vite `6.4.6`.
- SHA-256 de `package-lock.json`: coincide con la exportación de `main` y el candidato anterior.
- `npm ci`: el resumen de ejecución del workflow solo permite éxito cuando instalación, sintaxis, datos, pruebas y build terminaron correctamente.
- `npm run build`: **COMPLETADO** (Vite + prerender).
- Puerta editorial: `success`.
- Publicación: **NO REALIZADA**.

El artefacto contiene 138 ficheros `dist/` (51 HTML, 9 XML, 38 JSON, 16 JS, 16 PNG y otros recursos). Los 9 XML pasan análisis sintáctico; el `sitemap-index.xml` referencia 3 sitemaps; el News sitemap está vacío; el `index.html` no referencia assets ausentes.

**Límite de trazabilidad:** el informe de la ejecución #2 guardó el `github.sha` y el hash de `package-lock.json`, pero no la huella del ZIP candidato ni el formato Git. El candidato actualizado incorpora ambas medidas para la próxima ejecución. El ID de 64 caracteres es compatible con IDs de repositorios SHA-256; la confirmación autoritativa del formato se registrará con `git rev-parse --show-object-format`.

## 3. Puerta editorial y datos

La validación local reproducida sobre el snapshot del candidato devuelve:

- Feeds configurados: 142; registros de salud: 142.
- Feeds correctos: 98; fallidos: 44.
- Ratio de disponibilidad: 69,01 % (umbral del proyecto: 60 %).
- Artículos: 1.800; dentro de las 48 horas de la captura: 1.288.
- Marca de captura: `2026-12-12T04:18:52.598Z`.
- Resultado: **aprobado para ese snapshot**.

Esto no equivale a consultar ahora en directo las 142 fuentes. Las 44 fuentes fallidas necesitan seguimiento; no se deben ocultar ni simular.

## 4. Pruebas sobre la candidata corregida en esta entrega

- `npm run check:syntax`: correcto.
- `npm run validate-data`: correcto; 1.800 artículos y 24 clústeres.
- `npm run validate-release`: aprobado para el snapshot indicado.
- `npm run test:release-gate`: 104/104 correctas.
- Controles maestros de workflow: 9/9 correctos.
- `npm run test:all`: **113/113 correctas**.
- YAML de workflows: sintaxis analizada con PyYAML; esto no equivale a `actionlint` ni a una ejecución remota.

El build remoto acreditado es del código de aplicación y `package-lock.json` del candidato anterior; los cambios nuevos de esta entrega son workflows, pruebas y documentación. La compilación debe repetirse después de aplicar los nuevos workflows a `main`.

## 5. Correcciones de esta entrega

1. El deploy manual acepta SHA-1 completo de 40 caracteres o SHA-256 completo de 64 caracteres; compara con `GITHUB_SHA` y el checkout real.
2. El workflow de build registra en futuras ejecuciones la huella SHA-256 del ZIP candidato y el formato de objetos Git.
3. `import-zip.yml` queda como validación manual de solo lectura; no hace commits ni push.
4. `update-news.yml` queda como actualización temporal de solo lectura; no escribe en `main` ni despacha despliegues.
5. Se elimina el ZIP histórico incrustado dentro de `.github/workflows/`.
6. Se agregan regresiones para SHA-1/SHA-256, longitudes no válidas, ausencia de ZIP históricos y trazabilidad del build.

## 6. Peligro aún presente en `main`

La exportación de `main` recibida aún contiene:

- `import-zip.yml`: trigger `push` al subir `*.zip`, permisos `contents: write` y `actions: write`, código que puede hacer `git push origin HEAD:main`.
- `deploy-cloudflare-pages.yml`: trigger `push` a `main`.
- `update-news.yml`: permisos de escritura y código que puede hacer push y solicitar el deploy.

La candidata sustituye esas rutas por workflows de lectura/manuales, pero **los cambios corregidos todavía no están aplicados en el repositorio remoto**. Por tanto, no subir otra ZIP a la raíz de `main` ni ejecutar el importador antiguo.

## 7. Cloudflare y despliegue pendiente

Cloudflare Pages Git integration puede desplegar automáticamente al recibir pushes. Antes de editar `main`, pausar temporalmente los despliegues automáticos de producción desde `Workers & Pages → noticiase-web → Settings → Build → Branch control`; configurar Preview branch como `None` si se decide pausar también los previews. Conservar capturas del estado inicial para poder restaurarlo.

Todavía falta comprobar en el panel el deployment #26: SHA exacto, deployment ID, rama/entorno, estado de producción y procedimiento de rollback. También falta comprobar el formato de objetos Git en el repositorio mediante el nuevo informe del build.

## 8. Monetización, DNS y buscadores

- Adsterra sigue `enabled=false`; aprobación del dominio, unidades, consentimiento y línea `ads.txt` no verificados desde el panel.
- PayPal sigue pausado/desactivado. El ID alojado no prueba importe, divisa, pago único ni funcionamiento actual.
- No modificar DNS, nameservers, DNSSEC, CAA, MX, A, AAAA o CNAME sin exportación y plan de rollback.
- Conservar HTTPS y SEO técnico. No afirmar que Search Console, Bing, Google News o indexación estén verificados sin prueba en sus paneles.

## 9. Acciones exactas, sin crear ramas

1. Desde el móvil, abrir Cloudflare Pages `noticiase-web` → Settings → Build → Branch control y enviar una captura del estado actual antes de modificarlo.
2. Pausar los despliegues automáticos de producción y, si corresponde, previews.
3. En `main`, sustituir y verificar primero `deploy-cloudflare-pages.yml`, `import-zip.yml` y `update-news.yml` por las versiones de esta candidata.
4. Solo después, subir la nueva ZIP candidata y ejecutar el workflow de build de preproducción. Comprobar la huella ZIP, formato Git, build, pruebas y snapshot.
5. Identificar deployment #26, verificar producción/rollback y decidir un GO separado. No pulsar Deploy en esta fase.

## Dictamen final

**La candidata anterior ya tiene evidencia de build Vite + prerender completado en GitHub Actions. La nueva candidata corrige la incompatibilidad SHA-1/SHA-256, añade trazabilidad de ZIP y limpia el ZIP histórico anidado; sus pruebas locales pasan 113/113.**

**PRODUCCIÓN: NO-GO / NO PUBLICAR** hasta aplicar los workflows corregidos, detener el deploy automático de Cloudflare, volver a generar evidencia con trazabilidad completa y verificar el deployment/rollback remoto.
