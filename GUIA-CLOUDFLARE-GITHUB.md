# Noticiase — preparación de GitHub y Cloudflare

## Qué incluye este paquete

- El proyecto Noticiase v22.1.
- Un importador ZIP que **no copia ni sobrescribe** `.github/workflows` desde el ZIP importado.
- Sincronización de `main` antes del commit y un reintento de push para reducir fallos `non-fast-forward`.
- Esta guía de conexión de GitHub con Cloudflare Pages y de delegación DNS.

## Importante: los nameservers no se configuran dentro del ZIP

El usuario ha facilitado estos nameservers:

- `alaric.ns.cloudflare.com`
- `zelda.ns.cloudflare.com`

Son valores aportados por el usuario. Antes de usarlos, comprueba en el panel de Cloudflare que aparecen exactamente como los dos nameservers asignados a la zona `noticiase.xyz`. No los introduzcas en archivos del sitio, GitHub Secrets ni en la configuración de compilación: los nameservers se cambian en el registrador del dominio (Vercel), no mediante el código de la web.

**No cambies la delegación en Vercel hasta que**:
1. `noticiase.xyz` esté añadido en la cuenta correcta de Cloudflare.
2. Cloudflare muestre esos dos nameservers como asignados a esa zona.
3. Hayas revisado/importado los registros DNS actuales, especialmente MX, SPF, DKIM, DMARC, TXT, CAA y cualquier verificación activa.
4. Hayas comprobado el estado de DNSSEC/DS para evitar una interrupción de resolución.

Cuando todo esté revisado, en Vercel abre Domains → `noticiase.xyz` → Nameservers y sustituye los servidores solo por los dos valores confirmados en Cloudflare. Después espera a que Cloudflare marque la zona como **Active**.

## Conectar GitHub con Cloudflare Pages

Este proyecto está preparado para el flujo de Pages conectado directamente a GitHub. Si ya existe el proyecto Pages, conserva su configuración y conecta el repositorio `ismaelcadiz100-pixel/noticiase-web` con la rama `main`.

Configuración de compilación prevista:
- Framework: Vite (o configuración personalizada equivalente).
- Build command: `npm run build`
- Build output directory: `dist`
- Root directory: `/` (raíz del repositorio)
- Node.js: 22, si el panel permite fijar la versión.

Si el proyecto Pages ya está conectado al repositorio, cada push correcto a `main` debería iniciar un despliegue. No crees un segundo proyecto ni cambies el dominio de producción hasta comprobar el proyecto existente.

## GitHub Actions: secretos y variables

Para un despliegue Pages conectado directamente a GitHub, **no hace falta añadir un token de Cloudflare a este workflow**. Cloudflare recibe los cambios desde la integración GitHub–Pages.

Solo si más adelante se decide desplegar desde GitHub Actions mediante la API de Cloudflare, se configurarán:
- Variable `CLOUDFLARE_ACCOUNT_ID`
- Variable `CF_PROJECT_NAME` (nombre exacto del proyecto Pages)
- Secreto `CLOUDFLARE_API_TOKEN` con el permiso mínimo de Cloudflare Pages Edit y limitado a la cuenta correspondiente.

Nunca guardes el token en el código, en el ZIP, en un archivo `.env` versionado ni en capturas. No incluyas nameservers como secretos.

## Importación del ZIP a GitHub

1. Sube este ZIP a la raíz del repositorio `noticiase-web`, rama `main`.
2. Espera a que se ejecute `Noticiase - importar ZIP automáticamente`.
3. Abre el detalle de la ejecución y confirma que se ejecutaron validación del ZIP, `npm ci`, `npm run check:syntax`, `npm run validate-data`, `npm run build` y el guardado en `main`.
4. Si falla, comparte únicamente el mensaje de error y los pasos del job; nunca compartas tokens.

## Lo que este ZIP no hace

Este archivo no inicia sesión en Cloudflare o Vercel, no cambia nameservers, no crea DNS records, no añade dominios personalizados, no emite certificados y no publica por sí solo. Esas operaciones deben realizarse en los paneles autenticados y verificarse allí.
