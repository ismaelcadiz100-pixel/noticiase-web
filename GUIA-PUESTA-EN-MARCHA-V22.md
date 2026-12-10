# NOTICIASE v22.1 — Guía de puesta en marcha, HTTPS y operación

## Estado de esta entrega

Esta carpeta contiene una actualización de código preparada para `https://noticiase.xyz`. El código incluye cambios de seguridad, consentimiento, fechas RSS, sitemaps y automatización de construcción/despliegue.

**No se ha cambiado ninguna cuenta externa ni se ha publicado a producción desde este paquete.** La asociación del dominio, nameservers, certificados y secretos requiere acceso autenticado a Vercel, Cloudflare y GitHub.

## 0. Alcance y limitación de esta entrega

El paquete deja preparado el código, los sitemaps, las cabeceras y los workflows. No tiene acceso autenticado a tus paneles y, por ello, no puede cambiar nameservers, asociar el dominio, activar `Always Use HTTPS`, emitir/verificar certificados, crear secretos ni publicar a producción. El sitio no debe considerarse ya migrado a HTTPS en `noticiase.xyz` hasta completar y comprobar los pasos siguientes.

## 1. Dominio y DNS: Vercel → Cloudflare

1. En Vercel, abre **Domains** y selecciona `noticiase.xyz`. Comprueba que el registro está completado y que no hay una verificación del titular pendiente. No cambies nameservers mientras la compra siga pendiente.
2. En Cloudflare, selecciona **Add a site** e incorpora `noticiase.xyz`. Revisa el escaneo de DNS. Antes de cambiar nameservers, conserva los registros que necesites, especialmente MX, SPF, DKIM, DMARC y cualquier registro de verificación de servicios.
3. Cloudflare te mostrará dos nameservers exactos para tu zona. Copia esos valores; no utilices nombres de ejemplo ni los adivines.
4. Vuelve a Vercel → Domains → `noticiase.xyz` → **Nameservers** → **Edit**. Introduce los dos nameservers entregados por Cloudflare y guarda.
5. Si el dominio tenía DNSSEC configurado en el registrador, comprueba el estado antes de la delegación. Una migración con DS antiguo puede romper la resolución; coordina la desactivación en el registrador y la activación posterior en Cloudflare.
6. Espera a que Cloudflare muestre la zona como **Active**. La propagación puede tardar; no elimines la zona ni repitas cambios de nameservers por impaciencia. Si Vercel muestra un estado pendiente de registro o verificación del titular, detente y resuelve ese aviso antes de cambiar la delegación.

## 2. Vincular Cloudflare Pages

1. Abre Cloudflare → **Workers & Pages** → proyecto Pages que actualmente sirve `noticiase.pages.dev`.
2. Entra en **Custom domains** → **Set up a custom domain** y añade `noticiase.xyz`.
3. Añade también `www.noticiase.xyz` como dominio personalizado si se desea conservar esa variante.
4. Espera a que el certificado de borde de Cloudflare para `noticiase.xyz` y `www.noticiase.xyz` aparezca como **Active**. No fuerces redirecciones antes de que el DNS y los certificados estén preparados. Si permanece pendiente, revisa si existen registros CAA que restrinjan las autoridades certificadoras; Cloudflare documenta los emisores que Pages puede necesitar. No borres ni sustituyas CAA sin revisar primero qué servicios dependen de ellos.
5. Configura una redirección 301 de `www.noticiase.xyz` a `https://noticiase.xyz`, preservando ruta y query string.

## 3. Activar HTTPS de forma completa

HTTPS no se activa solo cambiando el HTML. Se necesitan DNS correctos, dominio personalizado vinculado y certificado TLS emitido.

1. En Cloudflare → **SSL/TLS → Edge Certificates**, comprueba que Universal SSL está activo y cubre los hostnames utilizados.
2. En **SSL/TLS → Edge Certificates**, activa **Always Use HTTPS**. Cloudflare recomienda hacer esta redirección en el borde, no en el servidor de origen, para evitar bucles.
3. No utilices el modo **Flexible**. Para Cloudflare Pages utiliza el modo de cifrado recomendado por Cloudflare para Pages y comprueba la conexión al origen antes de cambiar cualquier modo. No copies una configuración pensada para un servidor propio: Pages gestiona su propio origen.
4. El paquete configura HSTS para el hostname servido con `max-age=31536000`, sin `includeSubDomains` ni preload. Solo amplía HSTS a subdominios cuando todos estén inventariados, utilicen HTTPS y hayan sido probados.
5. Comprueba en el navegador del Blackview Wave 8C que `http://noticiase.xyz` termina en `https://noticiase.xyz`, que no aparece ninguna advertencia de certificado y que no existen recursos mixtos HTTP. Repite con `https://www.noticiase.xyz` si se activa `www`.
6. Después de validar dominio, certificado y redirecciones, configura la variable de entorno de Pages `NOTICIASE_CANONICAL_REDIRECT=true`. Esto hará que el hostname antiguo `noticiase.pages.dev` y `www.noticiase.xyz` redirijan al dominio canónico. No la actives antes de verificar el dominio nuevo.

## 4. Variables y secretos de GitHub Actions

En GitHub → Repository → **Settings → Secrets and variables → Actions**:

**Variables (no secretas):**

- `SITE_URL` = `https://noticiase.xyz`
- `CLOUDFLARE_ACCOUNT_ID` = ID real de tu cuenta Cloudflare
- `CF_PROJECT_NAME` = nombre exacto del proyecto Pages existente

**Secret:**

- `CLOUDFLARE_API_TOKEN` = token de Cloudflare con el permiso mínimo necesario para desplegar en Cloudflare Pages en esa cuenta.

**Integraciones sociales opcionales:**

- Variables: `TELEGRAM_CHANNEL_ID`, `BLUESKY_HANDLE`, `MASTODON_INSTANCE`.
- Secretos: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`, `BLUESKY_APP_PASSWORD`, `MASTODON_TOKEN`.

El flujo no publica en redes si esos valores no están configurados. Para Bluesky utiliza una App Password creada para la integración, nunca la contraseña principal. Configura únicamente las redes que realmente administres y quieras conectar.

No escribas el token en el código, en un archivo `.env` público, en una issue ni en este documento. No compartas contraseñas ni tokens en el chat.

El workflow horario ejecuta `npm ci`, actualiza feeds, valida datos, compila y, cuando el secreto y las variables existen, despliega a Pages. Si el token no está configurado, el build y las validaciones se ejecutan pero el despliegue se omite. Tras un despliegue correcto llama a IndexNow para comunicar las URLs de la lista; IndexNow alcanza motores participantes como Bing, no sustituye a Search Console ni envía solicitudes de indexación a Google.

## 5. Dominio canónico, sitemap y buscadores

- Dominio canónico del build: `https://noticiase.xyz`.
- Sitemap general: `https://noticiase.xyz/sitemap-index.xml`.
- Sitemap de News: `https://noticiase.xyz/news-sitemap.xml`.
- Feed principal: `https://noticiase.xyz/feed.xml`.
- Feed exprés: `https://noticiase.xyz/feed-express.xml`.

Añade la propiedad de dominio `noticiase.xyz` en Google Search Console y completa su verificación DNS con el registro que Google proporcione en tu propia cuenta. Después envía el sitemap general. Haz lo mismo en Bing Webmaster Tools.

El sitemap de News ahora solo admite piezas periodísticas originales con `esNoticia: true` y fecha ISO real dentro de las últimas 48 horas. Las guías permanentes y la agregación RSS no se incluirán automáticamente. El sitemap puede estar vacío hasta que exista una noticia original que cumpla esos criterios; es preferible un sitemap honesto a fechar de nuevo guías antiguas.

No existe garantía de indexación ni de presencia en Google News. La elegibilidad depende del contenido y de las políticas de los buscadores.

## 6. Adsterra, consentimiento y PayPal

- Los anuncios se cargan solo después de que el visitante active expresamente la categoría de publicidad.
- El espacio publicitario ya no acepta todas las cookies por sí solo.
- El iframe publicitario pierde `allow-same-origin`; el código del anuncio queda aislado del origen principal.
- Los endpoints iniciales del frame se construyen desde claves publicitarias definidas en el código; el parámetro `src` arbitrario se ha eliminado. La CSP interna del frame permite recursos HTTPS adicionales para compatibilidad con las creatividades del proveedor, pero el frame permanece aislado sin `allow-same-origin`. Verifica los formatos en un entorno de prueba.
- El archivo `ads.txt` no se inventa. Añade exactamente la línea que indique el panel oficial de Adsterra para tu publisher.
- El botón de PayPal existente no permite confirmar desde el código cuál es el importe fijado en la configuración alojada en PayPal. La web ya no anuncia cantidades incompatibles; verifica el botón alojado fuera del código antes de afirmar que el importe es fijo de 1 EUR. La gestión de cualquier cuenta de pagos debe respetar sus condiciones de edad y titularidad y, cuando sea necesario, quedar a cargo de un adulto responsable.

## 7. Validación técnica

En un entorno Node.js 22:

```bash
npm ci
npm run check:syntax
npm run validate-data
npm run build
```

La validación de datos v22 debe pasar antes de cada despliegue. El paquete incluye un workflow de control de calidad para pull requests y cambios en `main`.

## 8. Qué sigue sin quedar automatizado en esta versión

Esta v22.1 sanea la base existente; no crea todavía un redactor autónomo ni una cuenta de Google Search Console, Vercel, Cloudflare, Adsterra o PayPal. Las siguientes fases deben implementar, con credenciales y proveedores aprobados:

1. Panel editorial privado móvil con autenticación y roles.
2. Flujo de noticias: detección → agrupación → corroboración → borrador → aprobación → publicación.
3. Persistencia editorial durable (por ejemplo, D1) y copias verificadas (R2).
4. Notificaciones y distribución social conectadas a cuentas reales.
5. Conector de Search Console de solo lectura y cuadro de mando de audiencia.
6. Monitor de disponibilidad, certificados, errores, feeds y sitemaps.
7. Copias de seguridad y procedimiento de restauración probado.

No automatizar la publicación de noticias no verificadas ni los cambios de DNS, pagos, claves o políticas de seguridad.

## 9. Operación desde un único teléfono

El panel y las páginas deben seguir siendo utilizables desde el Blackview Wave 8C. Los procesos programados se ejecutan en GitHub Actions/Cloudflare, no en el móvil. Quad9 y Firewall AI protegen o filtran el tráfico del dispositivo, pero no sustituyen al DNS autoritativo, al certificado del sitio ni a los controles de seguridad del servidor.

## 10. Estado de los datos incluidos y límites de prueba

Los archivos `public/data/` que acompañan al paquete son el snapshot heredado de la v21; no se han re-fechado ni presentado como datos nuevos. La primera ejecución correcta de `update-news.yml` volverá a consultar las fuentes y generará un snapshot actualizado. La comprobación estática de v22 valida ese snapshot heredado, pero no equivale a una consulta en directo de las 142 fuentes.

En este entorno se completaron `npm run check:syntax`, `npm run validate-data`, la lectura de JSON y XML y las comprobaciones de cabeceras/workflows. La instalación completa de dependencias con `npm ci` agotó el tiempo disponible en dos intentos; por esa razón no se pudo ejecutar `npm run build` ni certificar visualmente el frontend. El workflow `quality-check.yml` realizará esa comprobación en GitHub antes del despliegue.


## Estado DNS y publicación de esta revisión

La opción seleccionada es Cloudflare DNS Free como DNS autoritativo, manteniendo Vercel como registrador y Cloudflare Pages como alojamiento inicial. El Blackview conserva Quad9 Secure mediante `dns.quad9.net`.

Los nombres de los nameservers Cloudflare son únicos de la zona y solo aparecen después de añadir `noticiase.xyz` a la cuenta correcta de Cloudflare. No se incluyen valores ficticios. El cambio en Vercel, la activación DNSSEC, la asociación del dominio Pages, la emisión de TLS y Always Use HTTPS siguen pendientes hasta ejecutarlos y verificarlos en las cuentas reales.

No se ha podido ejecutar ninguna operación autenticada de Vercel, Cloudflare o GitHub desde el entorno de esta conversación. La conectividad DNS pública tampoco está disponible en este entorno, por lo que no se confirma el estado actual de `noticiase.xyz` ni de `noticiase.pages.dev`.

La guía `DNS-OPTIMIZACION-GRATUITA.md` está incluida en la raíz de este paquete y contiene el procedimiento completo. El script `scripts/setup-cloudflare-project.mjs` solo verifica un proyecto Pages existente y falla de forma segura si faltan los identificadores; no crea proyectos ni modifica DNS.
