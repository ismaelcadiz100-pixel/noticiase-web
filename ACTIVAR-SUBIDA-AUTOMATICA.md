# Noticiase v22.1 — instalación mediante un único ZIP

## Uso
1. Guarda el archivo ZIP completo en el teléfono.
2. En GitHub abre el repositorio `ismaelcadiz100-pixel/noticiase-web`.
3. Sube el ZIP completo a la rama `main` (puede quedar en la raíz del repositorio).
4. El workflow `.github/workflows/import-zip.yml` detecta el ZIP automáticamente.
5. Comprueba GitHub → Actions. La importación valida, compila, sustituye los archivos y hace commit en `main`.

También admite una ejecución manual desde Actions: `Run workflow`, rama `main`, y ruta exacta del ZIP en `zip_path`.

## Validaciones
- Integridad ZIP, rutas seguras, ausencia de enlaces simbólicos y límite de 500 MB descomprimidos.
- `package.json` e `index.html` en la raíz del proyecto (o dentro de una única carpeta raíz).
- `npm ci`, `npm run check:syntax`, `npm run validate-data` y `npm run build` antes de sustituir el repositorio.
- Solo después de validar se actualizan los archivos y se eliminan los ZIP versionados del repositorio.
- El workflow usa `actions/checkout@v7` (soporte de repositorios SHA-256) y `actions/setup-node@v7`.
- `setup-node` no restaura caché npm; cada ejecución elimina cachés y carpetas de build temporales.

## Requisitos de GitHub
En Settings → Actions → General → Workflow permissions, el repositorio debe permitir `Read and write permissions` para `GITHUB_TOKEN`. La rama `main` no debe bloquear el push del bot mediante reglas de protección. Si el push falla con 403 o GH006, revisar esas dos opciones.

## Límites
- El proceso limpia los ZIP almacenados en el repositorio, no la caché CDN de Cloudflare ni el historial de Git.
- Cloudflare Pages debe estar conectado al repositorio y a `main`. Tras el commit, comprobar el despliegue en Cloudflare; el workflow no puede garantizarlo si la integración Git de Pages no está conectada.
- No subir `.env`, claves, tokens ni credenciales al ZIP.
- No cambiar DNS o nameservers con este proceso.
