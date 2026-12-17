> **REGISTRO HISTÓRICO:** este documento refleja una revisión anterior. Las cifras y el estado de validación pueden haber quedado superados. Para el estado vigente, consultar `ACTUALIZACION-ULTIMA-VALIDACION-Y-PROXIMOS-PASOS-2026-12-12.md` y `RESULTADOS-VERIFICACION-LOCAL-2026-12-12.md`.

# NOTICIASE — actualización de continuidad y acciones pendientes

Fecha de actualización: 12-12-2026 03:10 UTC+1  
Base técnica revisada: candidata v22.1.2, ZIP `NOTICIASE-REVISION-INTEGRAL-PAGINA-MEJORADA-2026-12-12-NO-GO.zip`.

## 1. Identidad, propósito y arquitectura que no deben perderse

- Nombre público: **NOTICIASE / NOTICIASE 24 H — La Corredera de Noticias**.
- Dominio canónico: `https://noticiase.xyz`.
- Proyecto editorial individual con finalidad no lucrativa; no describirlo como asociación, fundación ni entidad registrada.
- Dominio gestionado/registrado en Vercel según lo comunicado; alojamiento de producción elegido: Cloudflare Pages, proyecto `noticiase-web`.
- Repositorio: `ismaelcadiz100-pixel/noticiase-web`; rama de producción: `main`; salida Vite `dist/`; conservar `functions/` en la raíz.
- Mantener la web en Cloudflare Pages; no crear una segunda producción en Vercel.
- No tocar DNS, DNSSEC, CAA, MX, A, AAAA o CNAME sin exportación de zona y comprobación técnica.
- Administración desde un Blackview Wave 8C Android. Dar instrucciones adaptadas al móvil; no depender de ordenador.
- No debilitar MFA, llaves físicas/YubiKey, passkeys o controles de seguridad para conectar GitHub. No pedir códigos, contraseñas ni tokens.

## 2. Evidencia nueva de PayPal (grabación aportada el 12-12-2026)

### Hechos que sí se observan

- El panel muestra una página de donaciones con estado **Activa**.
- El identificador del botón alojado coincide con el ya guardado en el proyecto: `8TS2PD4ND9BSC`.
- Se muestra el flujo para obtener/copiar el código oficial `PayPal.Donation.Button` y el SDK de PayPal.
- La página de donaciones muestra un nombre personal como identidad pública. Antes de cualquier publicación monetaria, el titular debe valorar con PayPal las opciones de nombre público y privacidad; no cambiar datos de identidad legal para ocultarlos.

### Hechos que la grabación NO demuestra

- No muestra una configuración confirmada de importe fijo de 1 EUR.
- No confirma la moneda que verá el donante en el checkout.
- No confirma que la aportación sea necesariamente de un solo pago ni excluye recurrencia.
- No demuestra que se haya realizado una transacción de prueba ni que el destino/retorno estén completamente verificados.

### Decisión técnica de seguridad

- Se conserva el ID alojado como referencia técnica, sin sustituirlo ni inventar otro botón.
- En esta candidata `paypalDonationsEnabled` queda en `false`.
- Los botones visibles se sustituyen por un estado no interactivo: «Aportaciones temporalmente pausadas»; no se renderiza ningún enlace de cobro mientras la bandera esté desactivada.
- La política legal de PayPal España, actualizada el 4-11-2026, exige que una persona física tenga al menos 18 años y plena capacidad legal para abrir y utilizar una cuenta. La gestión del servicio de pagos debe quedar exclusivamente en manos de un titular que cumpla las condiciones. No eludir requisitos de edad/identidad ni usar datos o cuentas de otra persona como atajo.
- Si un titular legalmente elegible revisa la cuenta en el futuro, deberá confirmar en el propio panel el importe, moneda, periodicidad y nombre público antes de reabrir cualquier flujo de aportación. No afirmar «donar 1 €» como precio fijo hasta contar con esa evidencia.
- La implementación de esta candidata utiliza un enlace alojado de PayPal únicamente en la rama condicional de activación; no incorpora el SDK de donaciones en cada página. En el estado actual la bandera es `false`.

Fuente oficial de condiciones de PayPal España: https://www.paypal.com/es/legalhub/paypal/useragreement-full

## 3. Adsterra — datos aportados, no activados

- Publisher ID comunicado: `3508032`.
- Los IDs y formatos observados en el panel/códigos aportados se mantienen en `public/ads.config.json`:
  - `32807889`: banner 300 × 250.
  - `32807890`: banner 728 × 90.
  - `32807891`: banner 320 × 50.
- Las claves técnicas se mantienen únicamente en `public/ads.config.json`; no duplicarlas dentro de React.
- Las capturas muestran los IDs y tamaños, pero no permiten asegurar por sí solas que el dominio esté aprobado o que todas las unidades sigan activas.
- `enabled` permanece `false`; `VITE_ADS_ENABLED` no se habilita. La carga también exige consentimiento publicitario independiente.
- No crear ni rellenar `ads.txt` con una línea supuesta. Copiar solo la línea exacta que el panel publisher proporcione.
- Antes de reconsiderar monetización: confirmar en el panel la aprobación de `noticiase.xyz`, la correspondencia de cada unidad, los códigos vigentes y `ads.txt`. Revisar además privacidad/consentimiento y requisitos de elegibilidad del proveedor.
- No incorporar popunder, social bar, interstitial ni direct link como parte del diseño editorial actual.

## 4. Estado técnico verificado en la candidata

Comprobaciones ejecutadas localmente después de la modificación de seguridad de PayPal:

- `npm run check:syntax`: correcto para los archivos incluidos en ese comando.
- `npm run validate-data`: correcto; 1.780 artículos inspeccionados, 24 clústeres, `home.json`, 10 tarjetas Open Graph y 7 XML estructuralmente verificados.
- `npm run test:all`: 102 pruebas de proyecto + 5 controles del Sistema Maestro = 107 aprobadas, cero fallidas.
- Prueba específica PayPal: 5/5 aprobadas, incluyendo el estado desactivado por defecto.
- `npm run validate-release`: **bloqueado**, porque el snapshot incluido no es actual ni coherente.
- Instalación `npm ci` local: agotó el límite de ejecución de 120 segundos; no se completó.
- `npm run build:preview`: no ejecutable porque `vite` no quedó instalado (`vite: not found`). No se ha certificado un build completo.
- No se ha ejecutado Chrome/Lighthouse real contra el sitio publicado en esta revisión.

## 5. Bloqueos editoriales medidos en los datos incluidos

La ejecución local de `npm run validate-release` informa:

- 142 feeds configurados; 137 registros en el snapshot de salud.
- Cinco entradas de salud ausentes del snapshot: elDiario Economía, 20minutos Vivienda, 20minutos Empleo, 20minutos Viajes y Agencia SINC Salud. Están en el inventario de feeds; falta el snapshot de salud.
- 94 feeds correctos y 43 fallidos en los registros actuales; contadores agregados incoherentes con las entradas y entre `meta.json` y `feeds-health.json`.
- Marcas de tiempo de actualización/salud/frescura fuera de la validez exigida.
- 1.780 artículos almacenados, pero cero que puedan certificarse en las últimas 48 horas; mínimo de puerta: cinco.
- Metadatos de frescura discordantes con las fechas reales.

No arreglar estos errores escribiendo a mano contadores, estados o timestamps. La fuente de verdad debe ser una ejecución RSS/Atom real en un runner con red.

## 6. Acción exacta necesaria para desbloquear la revisión

La candidata incluye este workflow de solo lectura:

`.github/workflows/editorial-sources-audit.yml`  
Nombre visible: **Noticiase — auditoría de fuentes editoriales (solo lectura)**.

Enlace directo a la página de Actions del workflow:
https://github.com/ismaelcadiz100-pixel/noticiase-web/actions/workflows/editorial-sources-audit.yml

Desde el móvil:

1. Abrir el enlace, iniciar sesión en GitHub con los métodos de seguridad habituales y seleccionar la rama `main`.
2. Pulsar `Run workflow`.
3. Esperar a que termine el workflow y descargar el artefacto `noticiase-auditoria-editorial-<número>`.
4. Adjuntar el ZIP del artefacto en la conversación.

Alcance del workflow: instala en runner efímero, ejecuta tests, actualiza RSS/Atom solo en el checkout temporal, valida datos, calcula la puerta editorial, intenta `build:preview` y guarda logs/snapshot en un artefacto. No hace commits, push, DNS ni despliegues. Un artefacto con fallos sigue siendo útil para localizar fuentes problemáticas.

## 7. Secuencia posterior

1. Leer el artefacto real y clasificar fallos de red, formato, HTTP, parsing, fechas y duplicados.
2. Corregir código/feed mappings solo si la evidencia del runner demuestra un fallo reproducible; añadir una prueba por regresión.
3. Repetir auditoría de solo lectura.
4. Solo con snapshot actual, counters coherentes, cinco o más artículos recientes verificables, release gate y build Vite completos se prepara revisión humana.
5. Antes de escribir en `main`, confirmar variables de GitHub/Cloudflare y si Cloudflare Git integration está pausada. Los pushes en `main` pueden desplegar automáticamente.
6. Preparar copia/rollback y aprobar un SHA exacto. No publicar a ciegas.
7. Después del despliegue, comprobar HTTPS, rutas, funciones, sitemap/RSS, consentimiento, navegación móvil y rendimiento desde el dominio público.

## 8. SEO y Google News

- Mantener canonical HTTPS, metadatos, Open Graph, JSON-LD correcto, robots, sitemap index, sitemap general, RSS, OpenSearch, `llms.txt`, IndexNow y ficheros de verificación existentes.
- La existencia de un fichero Google/Bing no prueba que la propiedad siga verificada en el panel.
- No prometer admisión a Google News.
- Un News Sitemap vacío es correcto cuando no hay artículos originales recientes elegibles. Google indica incluir solo artículos creados en los últimos dos días; que esté vacío durante un periodo sin publicaciones recientes no perjudica por sí mismo la Búsqueda.

Fuente oficial Google News sitemap: https://developers.google.com/search/docs/crawling-indexing/sitemaps/news-sitemap?hl=es

## 9. Monetización y privacidad — estado de esta candidata

- PayPal: identificado pero no operativo; enlace de cobro no se renderiza mientras la bandera esté en `false`.
- Adsterra: identificadores y claves centralizados, consentimiento separado, todos los anuncios apagados.
- Analítica y publicidad son categorías distintas; no cargar terceros antes del consentimiento aplicable.
- No bloquear lectura ni contenido por rechazar cookies.
- No afirmar pago, ingreso o monetización activa sin verificación real en la cuenta/proveedor.

## 10. Integraciones, credenciales y límites

- No hay herramienta autenticada de GitHub/Cloudflare visible en esta conversación; por tanto no se han leído datos remotos ni se ha modificado el repositorio.
- No se han realizado commits, pushes, importaciones, DNS, ni despliegues.
- No pedir contraseñas, YubiKey, MFA, códigos de recuperación, tokens ni credenciales bancarias.
- No afirmar que algo está publicado o indexado sin evidencia externa.
