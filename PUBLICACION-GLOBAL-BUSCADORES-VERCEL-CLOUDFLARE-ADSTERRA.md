# NOTICIASE — publicación, buscadores, navegadores, dominios y monetización

**Estado:** guía de lanzamiento. No acredita que se hayan modificado cuentas externas ni que el sitio esté publicado.

## Arquitectura elegida

- **Dominio:** conservar `noticiase.xyz`, que el historial del proyecto identifica como registrado mediante Vercel. No comprar un segundo dominio para el mismo sitio.
- **Registro del dominio:** Vercel. El registrador puede ser distinto del proveedor DNS.
- **DNS/seguridad perimetral:** conservar la zona y los nameservers Cloudflare existentes si son los autoritativos que figuran en el panel. No cambiar nameservers, DNSSEC, CAA, MX ni A/AAAA/CNAME sin exportar la zona y comprobar el destino real.
- **Hosting único de producción:** Cloudflare Pages, proyecto documentado `noticiase-web`.
- **Repositorio fuente:** GitHub, rama `main`.
- **Build:** `npm ci --no-audit --no-fund`, luego `npm run check:syntax`, `npm run validate-data`, `npm run validate-release`, `npm run test:all` y `npm run build`. Salida `dist/`; la carpeta `functions/` permanece en la raíz para Pages Functions.
- **Vercel hosting:** no desplegar una segunda producción paralela por ahora. Vercel cumple el rol de registrador/gestión de dominio; una segunda producción añadiría dos orígenes, dos despliegues y riesgo de canonical inconsistente. Puede evaluarse un preview separado, no otra producción.

## Secuencia segura de publicación

1. Obtener y comparar el ZIP actual de GitHub `main` contra la candidata. Guardar SHA del commit y respaldo independiente.
2. En Cloudflare Pages `noticiase-web`, revisar `Production branch`, Git integration, build command, output directory y último deployment.
3. Si Pages tiene Git integration activa, pausar los despliegues automáticos de producción y previews antes de cualquier cambio en `main`, porque un `push` puede desplegar inmediatamente. Registrar captura del estado.
4. Confirmar que GitHub Actions tiene los secretos/variables mínimos sin mostrarlos: `CLOUDFLARE_API_TOKEN` como secreto y `CLOUDFLARE_ACCOUNT_ID`, `SITE_URL`, `CLOUDFLARE_GIT_PAUSED=true` como variables según proceda. No poner tokens en archivos ni chat.
5. En una rama/PR de validación, ejecutar instalación, build, tests y Lighthouse. No tocar `main` hasta CI verde.
6. Ejecutar validación editorial real. No modificar fechas ni inventar contenido para superar la puerta.
7. Solo tras aprobación protegida y confirmación de publicación, usar el único workflow manual de Wrangler. Confirmar el commit y el deployment en Cloudflare.
8. Comprobar HTTP 200, canonical HTTPS, certificado, redirects, cabeceras, rutas, feeds, sitemaps, `robots.txt`, CSP, consentimiento, navegación y rollback.
9. Reactivar la automatización deseada únicamente después de verificar que no hay dos vías de despliegue. Mantener el despliegue final como operación manual protegida.

## Google Search y Google News

- Mantener la página raíz rastreable solo cuando la puerta de contenido permita generar HTML indexable. Si el snapshot editorial es obsoleto, `noindex,follow` es una protección temporal correcta; no debe quedar así por error cuando la versión de producción esté aprobada.
- Mantener `WebSite` JSON-LD en la portada, con nombre coherente `NOTICIASE` y URL canónica `https://noticiase.xyz/`.
- Mantener `NewsArticle` únicamente en artículos originales, con autor real, fecha publicada, fecha de modificación veraz, imagen representativa y fuentes enlazadas.
- `news-sitemap.xml` debe contener únicamente artículos originales publicados en las últimas 48 horas. Que esté vacío mientras no haya noticias elegibles es correcto; no llenarlo con RSS agregado, guías permanentes ni fechas manipuladas.
- Google News genera automáticamente las páginas de publicación desde 2025 y selecciona automáticamente el contenido apto; Publisher Center/RSS enviados allí ya no son un mecanismo para crear una página de publicación ni garantizan aparición.
- En Google Search Console: verificar propiedad de dominio mediante DNS o propiedad URL-prefix con uno de los métodos aceptados; enviar `https://noticiase.xyz/sitemap-index.xml`; inspeccionar portada y artículos originales; revisar cobertura, experiencia, acciones manuales y seguridad. Las cadenas de verificación HTML/meta que ya figuran en el ZIP solo sirven si pertenecen a la propiedad correcta y el método sigue validado.

## Otros buscadores y navegadores

No existe un botón único para dar de alta una web en todos los buscadores ni en todos los navegadores. Google, Bing y otros motores mantienen sus propios índices y herramientas; los navegadores (Chrome, Firefox, Edge, Safari y Samsung Internet) son clientes para abrir y probar la web, no motores de búsqueda. Un sitemap y enlaces rastreables ayudan al descubrimiento, pero no garantizan rastreo, indexación ni posición.

## Bing y otros buscadores

- En Bing Webmaster Tools, verificar `noticiase.xyz`, preferiblemente importar la propiedad desde Search Console si la cuenta y la propiedad lo permiten, y enviar el sitemap index.
- Mantener la clave pública IndexNow y su fichero en la raíz solo después de comprobar que el fichero contiene exactamente la clave usada por el script. Notificar únicamente URLs canónicas reales tras un despliegue correcto; no enviar URLs inexistentes o privadas.
- IndexNow notifica a Bing y a los buscadores participantes, pero no es una garantía de rastreo, indexación ni posición.
- DuckDuckGo, Yahoo, Ecosia, Brave, Yandex y otros pueden descubrir páginas mediante sus propios rastreadores, índices y proveedores. No existe un único formulario que garantice el alta en todos. Mantener sitemaps válidos, enlaces internos, canonical, respuesta 200 y políticas de rastreo coherentes.
- Las cadenas de verificación antiguas no se deben dar por válidas sin verificación en cada cuenta.

## Navegadores

Los navegadores no son buscadores ni tienen un registro universal de sitios para “publicar”. La web debe funcionar en los navegadores modernos mediante estándares web, HTML accesible, CSS adaptable y JavaScript compatible. Matriz de aceptación: Chrome/Android, Samsung Internet, Firefox/Android, Edge/Windows, Safari/iOS y Firefox/Chrome/Edge de escritorio. Revisar menú móvil, formularios, consentimiento, enlaces, lectura, contraste, tamaños táctiles, modo oscuro/claro, offline, impresión y ausencia de errores en consola. No se afirma compatibilidad probada hasta ejecutar pruebas reales en esos navegadores.

## Publicidad y donaciones

- Adsterra conserva el publisher ID `3508032` y se han transcrito los tres slots que el usuario aportó: 300 × 250 (`32807889`), 728 × 90 (`32807890`) y 320 × 50 (`32807891`). Las claves se centralizan en `public/ads.config.json`; la configuración queda `enabled: false` y el build usa `VITE_ADS_ENABLED=false`. No se hacen peticiones a Adsterra antes de que exista consentimiento explícito de publicidad.
- Las claves de los formatos ya no están duplicadas en `AdSlot.jsx`: el componente consulta `public/ads.config.json` en el mismo origen solo después de aceptar publicidad, valida proveedor, clave y dimensiones, y el iframe vuelve a comprobar interruptor, slot permitido y consentimiento. Los formatos popunder, social bar, interstitial y direct link siguen prohibidos por configuración.
- **Verificación obligatoria de Adsterra:** las claves proceden de las capturas y fragmentos HTML enviados por el usuario; no se ha iniciado sesión en el panel para verificarlas de forma independiente. La candidata marca `codeStatus: pending-live-dashboard-verification` y mantiene los anuncios apagados hasta confirmar aprobación de `noticiase.xyz`, correspondencia entre ID, formato y clave, códigos vigentes y condiciones del panel. Si el panel ofrece códigos actualizados mediante Websites → GET CODE, usar exactamente los que muestre para cada slot.
- La persona titular/administradora de la cuenta debe confirmar aprobación de `https://noticiase.xyz`, inventario/formato aceptado y condiciones del proveedor. Mantener desactivada la opción BOOST CPM si ello habilita formatos que no se hayan revisado. Verificar los anuncios servidos y bloquear formatos no compatibles con la línea editorial, la audiencia o las obligaciones aplicables.
- `public/ads.txt` no debe inventarse. Solo incorporar la línea literal de vendedor proporcionada por Adsterra en el panel publisher; después comprobar HTTP 200, `text/plain` y que el registro corresponde exactamente a la cuenta y dominio.
- PayPal conserva el botón alojado actual `8TS2PD4ND9BSC`. La web presenta 1 EUR como referencia de apoyo voluntario («un café»), pero el importe real, la moneda y la periodicidad se configuran dentro de PayPal. El botón alojado se debe revisar en PayPal → botones guardados; no añadir parámetros de importe a la URL para intentar forzarlo. El importe final debe ser visible antes de confirmar y no debe existir una suscripción/cargo recurrente no solicitado.
- La publicidad y el apoyo voluntario nunca deben bloquear la lectura ni confundirse con contenido editorial. La gestión de la cuenta, los contratos, requisitos de edad/representación y los pagos deben quedar a cargo de la persona adulta o titular autorizada, sin eludir verificaciones del proveedor.

## Criterios de lanzamiento (GO)

- `npm ci` completado desde cero, lockfile sin cambios inesperados.
- `npm run check:syntax`, `npm run validate-data`, `npm run validate-release` y toda la suite `npm run test:all` en verde.
- `npm run build` real y `dist/` revisado.
- Cero secretos en el repositorio y acciones fijadas por SHA.
- Cinco o más artículos originales y verificables dentro de 48 horas si se pretende activar la sección de actualidad y News sitemap; no es requisito publicar noticias a la fuerza. Un sitio sin noticias nuevas debe mantener News sitemap vacío y comunicarlo honestamente.
- Lighthouse en móvil y escritorio; pruebas reales de navegador y rutas.
- GitHub `main`, CI y protección de rama revisados.
- Cloudflare Pages, dominio, DNS y TLS verificados desde panel y HTTP externo; rollback probado/documentado.
- Search Console/Bing configurados por sus titulares; indexación y Google News se consideran pendientes hasta que los propios buscadores rastreen/decidan.
- Publicidad apagada salvo que supere los controles de marca, consentimiento, inventario y `ads.txt`.

## Fuentes oficiales de referencia

- Google News: https://support.google.com/news/publisher-center/answer/15898024
- Google News sitemap: https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap?hl=es
- Google Article structured data: https://developers.google.com/search/docs/appearance/structured-data/article?hl=es
- Google site names: https://developers.google.com/search/docs/appearance/site-names?hl=es
- Google sitemap guidance: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap?hl=es
- Google Search Console verification: https://support.google.com/webmasters/answer/9008080?hl=es
- Bing sitemaps: https://www2.bing.com/webmasters/help/sitemaps-3b5cf6ed
- Bing URL submission/IndexNow: https://www.bing.com/webmasters/help/URL-Submission-62f2860b
- Adsterra — Ad Intelligence Engine: https://adsterra.com/blog/es/ad-intelligence-engine-de-adsterra/
- AEPD — Guía sobre el uso de las cookies (mayo 2024): https://www.aepd.es/guias/guia-cookies.pdf
- PayPal ES — editar botones alojados: https://www.paypal.com/es/cshelp/article/%C2%BFc%C3%B3mo-puedo-editar-la-informaci%C3%B3n-en-los-botones-de-pago-de-paypal-ts1166
- Cloudflare Pages Git integration: https://developers.cloudflare.com/pages/configuration/git-integration/
- Cloudflare Pages custom domains: https://developers.cloudflare.com/pages/configuration/custom-domains/
- Cloudflare Pages build configuration: https://developers.cloudflare.com/pages/configuration/build-configuration/
- Vercel domain management: https://vercel.com/docs/domains/working-with-domains


## Contacto público pendiente

El proyecto incluye `soporte@desarrollo-i-a.com` en algunos metadatos y archivos informativos. Su operatividad y titularidad no han sido verificadas. Antes de publicar, la persona titular debe confirmar que es el contacto editorial/de seguridad que desea mostrar. El proyecto no debe crear una segunda dirección sin necesidad; el usuario ha manifestado preferir su correo existente.


## Seguimiento recurrente

La candidata incluye una auditoría semanal de solo lectura de GitHub Actions (`scheduled-audit.yml`), cada lunes a las 06:17 UTC y con ejecución manual. No escribe, no despliega y no usa secretos. Se hará efectiva solo después de incorporarla al repositorio; no está activa desde este entorno.
