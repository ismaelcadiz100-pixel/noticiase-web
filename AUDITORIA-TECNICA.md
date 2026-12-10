# Auditoría estática — Noticiase v22.1

Fecha de revisión: 10-12-2026
Archivo analizado: `noticiase-v22.1-automatizacion-zip.zip`

## Resultado del archivo fuente
- Integridad ZIP: correcta (`testzip` sin errores).
- Entradas: 174 (151 archivos regulares más carpetas).
- Tamaño comprimido: aproximadamente 1,73 MB.
- `package.json` y `package-lock.json`: JSON válido y versiones coherentes (`noticiase-corredera` 22.1.0; lockfileVersion 3).
- JSON del proyecto: 43 archivos examinados, sin errores de parseo.
- XML del proyecto: 9 archivos examinados, sin errores de parseo.
- Scripts `.mjs` examinados con `node --check`: sin errores de sintaxis.
- Búsqueda de marcadores de claves privadas y tokens GitHub conocidos: sin coincidencias.
- Workflows originales: YAML parseable, pero todos usaban referencias antiguas de `actions/checkout` y `actions/setup-node`.
- El importador original del ZIP era distinto del workflow corregido que ya se había instalado manualmente; además, su versión empaquetada usaba un disparador limitado a `incoming/*.zip`.

## Causa concreta del fallo observado en Actions
El vídeo/log aportado anteriormente mostraba que la compilación había terminado y fallaba el paso de limpieza con:
`The -delete action automatically turns on -depth, but -prune does nothing when -depth is in effect.`

La expresión combinaba `find ... -prune` con `-delete`. GNU find activa `-depth` cuando se usa `-delete`, por lo que `-prune` deja de tener efecto y find termina con error. El commit a `main` no se ejecutó porque el paso de limpieza ocurrió antes.

Corrección aplicada:
`find . -type f -iname '*.zip' ! -path './.git/*' -print -delete`

## Correcciones incluidas en este ZIP único
1. Workflow importador con `workflow_dispatch` y detección de ZIP añadido/modificado en `main`, tanto en raíz como en `incoming/`.
2. `actions/checkout@v7`, que incorpora soporte para repositorios SHA-256 según el changelog oficial.
3. `actions/setup-node@v7`, con `package-manager-cache: false`.
4. Limpieza npm y de directorios temporales antes de instalar/compilar.
5. Validación de estructura y seguridad del ZIP antes de modificar el proyecto.
6. Ejecuta `npm ci`, `npm run check:syntax`, `npm run validate-data` y `npm run build` antes de copiar.
7. Actualiza los workflows de la versión importada.
8. Corrige el comando `find` para borrar ZIP sin el conflicto `-prune`/`-delete`.
9. Actualiza los workflows de calidad, Lighthouse y noticias para usar las acciones actuales y desactivar caché automática de npm.
10. Elimina `actions.lock.json` obsoleto que afirmaba fijar SHAs de versiones antiguas.

## Limitaciones de esta auditoría
- No se pudo completar `npm ci` en el entorno local porque agotó el tiempo de espera de la sesión. Por tanto, no se afirma que se haya realizado aquí un build limpio de Vite.
- Los registros previos aportados por el usuario sí mostraban que la compilación en GitHub Actions había terminado antes del error de limpieza, pero la nueva versión del ZIP debe volver a ejecutarse para confirmarlo.
- No se ha accedido a la cuenta GitHub, no se ha hecho commit ni se ha desplegado Cloudflare desde esta sesión.
- La auditoría no puede confirmar permisos del repositorio, reglas de protección de `main`, conexión Git de Cloudflare Pages ni estado de DNS.

## Condición necesaria para que el commit llegue a main
En GitHub: Settings → Actions → General → Workflow permissions → permitir `Read and write permissions`.
Además, las reglas de protección de `main` no deben bloquear el push de `github-actions[bot]`. Si el paso final falla con HTTP 403 o GH006, el problema será de permisos/reglas, no del ZIP.

## Sobre Plugin Eval
El Plugin Eval disponible evalúa plugins Codex que contienen `.codex-plugin/plugin.json`. Este archivo es una aplicación React/Vite con workflows GitHub Actions, no un plugin Codex. Por eso esa herramienta no aplica a este artefacto; la revisión realizada aquí es una auditoría estática del ZIP y sus workflows.
