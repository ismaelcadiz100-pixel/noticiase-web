# Corrección de seguridad y trazabilidad de workflows — 2026-12-12

## Cambios realizados en esta candidata

- `import-zip.yml`: validación manual aislada, `contents: read`; no sustituye archivos, no hace commit/push y no solicita despliegues.
- `validate-candidate-zip.yml`: validación independiente de integridad ZIP de solo lectura.
- `deploy-cloudflare-pages.yml`: solo `workflow_dispatch`, `contents: read`, SHA completo aprobado de 40 caracteres (SHA-1) o 64 (SHA-256), comparado con `GITHUB_SHA` y el checkout real.
- `update-news.yml`: solo lectura; genera un artefacto temporal de revisión, sin commits/push ni despliegues.
- `scheduled-audit.yml`: auditoría programada de solo lectura.
- `NOTICIASE-BUILD-VITE-CANDIDATO-2026-12-11.yml`: captura la huella SHA-256 del ZIP candidato y el formato Git real, además de la versión Node/npm/Vite, hash de `package-lock.json` y resultado de build.
- `noticiase-master-safety.test.mjs`: incorpora controles para SHA-1/SHA-256, longitudes inválidas, ZIP históricos en `.github/workflows/` y trazabilidad del build.
- Se elimina el ZIP histórico que estaba incrustado en `.github/workflows/`.

## Validación reproducida

- Suite de proyecto: 104/104.
- Controles maestros de workflow: 9/9.
- Total: **113/113 correctas**.
- Sintaxis JS/MJS: correcta.
- Validación de datos: correcta (1.800 artículos, 24 clústeres).
- Puerta editorial: aprobada para el snapshot incorporado.
- Build Vite + prerender: completado en GitHub Actions #2 para el candidato anterior, con el mismo `package-lock.json` (SHA-256 `a7a418c1b2394601754b21681383b16ccdbbe63068572829d5e42cf2b052c044`).

## Límites

- Esta ZIP no se ha importado a GitHub.
- No se ha aplicado ningún cambio a GitHub `main`.
- No se ha modificado Cloudflare Pages, DNS, Vercel, Adsterra ni PayPal.
- El nuevo campo de huella ZIP y la detección de formato Git quedan pendientes de una nueva ejecución remota una vez aplicados los workflows.
- Producción sigue bloqueada hasta verificar el deployment remoto, la integración de Cloudflare y el rollback.
