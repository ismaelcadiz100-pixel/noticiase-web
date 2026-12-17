# NOTICIASE — resultados de verificación y evidencia de build

**Fecha:** 12 de diciembre de 2026. **Dictamen:** build técnico acreditado; producción NO-GO.

## Controles locales reproducidos sobre esta candidata corregida

| Control | Resultado |
|---|---:|
| `npm run check:syntax` | Correcto |
| `npm run validate-data` | Correcto: 1.800 artículos, 24 clústeres |
| `npm run validate-release` | Aprobado para snapshot fechado `2026-12-12T04:18:52.598Z` |
| `npm run test:release-gate` | 104/104 correctas |
| Controles `.github/workflows/noticiase-master-safety.test.mjs` | 9/9 correctos |
| `npm run test:all` | **113/113 correctas** |

## Puerta editorial del snapshot

- 142 feeds configurados y 142 registros de salud.
- 98 feeds correctos y 44 fallidos.
- Ratio de éxito: 69,01 % (umbral configurado: 60 %).
- 1.800 artículos; 1.288 dentro de 48 horas del instante de captura.
- La aprobación describe el snapshot empaquetado, no comprueba feeds en directo en esta sesión. Las 44 fuentes fallidas necesitan seguimiento; no se deben ocultar ni simular.

## Build Vite en GitHub Actions

El usuario aportó el artefacto `noticiase-vite-dist-2.zip` de la ejecución #2 del workflow de build de candidato. Su `BUILD-VITE-REPORT.txt` indica:

- Fecha de build: `2026-12-12T06:03:35Z`.
- Commit registrado por `github.sha`: `07a2ac5c45546c44ad736bc72a4ef507b2b316d14df314c4bc8ceffb8543cc2d` (64 caracteres hexadecimales).
- Node `v22.16.0`; npm `10.9.2`; Vite `6.4.6`.
- SHA-256 de `package-lock.json`: `a7a418c1b2394601754b21681383b16ccdbbe63068572829d5e42cf2b052c044`.
- Build Vite + prerender: `COMPLETADO`.
- Puerta editorial: `success`.
- Publicación: `NO REALIZADA`.

El hash de `package-lock.json` coincide con el de la exportación de `main` y el del ZIP candidato anterior. El informe de esa ejecución no guardó la huella del ZIP candidato; por eso la trazabilidad del archivo exacto es parcial. El workflow corregido registrará ese SHA-256 en futuras ejecuciones y también `git rev-parse --show-object-format` para identificar el formato del repositorio.

El ZIP de salida contiene 138 archivos bajo `dist/`: 51 HTML, 9 XML, 38 JSON, 16 JS, 16 PNG y otros recursos. Los 9 XML pasan el parser y las referencias `/assets/` del `index.html` existen.

## Correcciones de seguridad

- Despliegue manual, sin trigger `push`, con SHA-1 de 40 o SHA-256 de 64 caracteres; el SHA tiene que coincidir con `GITHUB_SHA` y el checkout.
- Importador de ZIP en solo lectura; sin escritura de `main` ni despliegue.
- Actualización editorial en solo lectura; solo artefactos de revisión.
- ZIP histórico eliminado de `.github/workflows/`.
- Pruebas que protegen estos requisitos.

## Riesgos aún abiertos

La exportación de `main` recibida contiene workflows antiguos: `import-zip.yml` se activa al subir ZIP a la raíz y tiene `contents: write`/`actions: write` con rutas de `git push`; `deploy-cloudflare-pages.yml` tiene trigger `push` a `main`; `update-news.yml` tiene permisos de escritura y puede solicitar despliegue. La candidata corrige estas rutas, pero **esas correcciones todavía no están aplicadas a la rama remota**.

Tampoco se ha podido comprobar desde una conexión autenticada:
- el hash/algoritmo de objetos del `main` remoto mediante la API de GitHub;
- el SHA, deployment ID y estado actual del despliegue #26 de Cloudflare Pages;
- el estado de Git integration, producción branch, build controls, preview branch y rollback de Pages;
- DNS autoritativo, DNSSEC, HTTPS/certificado, Search Console, Bing, Google News;
- los paneles de Adsterra y PayPal.

## Dictamen

**BUILD TÉCNICO: APROBADO para el candidato anterior y su mismo código/package-lock.**

**PRODUCCIÓN: NO-GO / NO PUBLICAR.** Antes de importar el candidato hay que impedir despliegues automáticos desde Cloudflare, sustituir y verificar los workflows antiguos de `main` y repetir la build con trazabilidad completa del ZIP y del formato Git. No subir otra ZIP a la raíz de `main`, no ejecutar el importador antiguo y no pulsar Deploy.
