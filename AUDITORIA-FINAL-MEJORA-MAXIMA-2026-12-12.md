> **REGISTRO HISTÓRICO:** este documento refleja una revisión anterior. Las cifras y el estado de validación pueden haber quedado superados. Para el estado vigente, consultar `ACTUALIZACION-ULTIMA-VALIDACION-Y-PROXIMOS-PASOS-2026-12-12.md` y `RESULTADOS-VERIFICACION-LOCAL-2026-12-12.md`.

# NOTICIASE — auditoría y mejora integral de la página

Fecha de revisión: 12-12-2026  
Aplicación base: 22.1.2  
Estado: **CANDIDATA PARA VALIDACIÓN — NO-GO PARA PRODUCCIÓN**

## 1. Alcance y límites de la revisión

Se inspeccionó el código fuente del ZIP maestro aportado por el usuario y se trabajó sobre una copia separada. No se modificó el ZIP original, GitHub, Cloudflare, Vercel, DNS, cuentas publicitarias ni PayPal. No se hizo commit, importación ni despliegue. Esta auditoría es estática y de ejecución local: no equivale a una prueba visual en navegador contra el dominio publicado.

## 2. Mejoras de comportamiento editorial

- Se centralizó el criterio de actualidad en `src/lib/newsFreshness.js`: solo se consideran artículos con fecha válida dentro de las últimas 48 horas y una tolerancia máxima de diez minutos hacia el futuro, coherente con la ruta pública de noticia.
- Portada: si la metadata declara un snapshot obsoleto o quedan menos de cinco artículos verificables, se ocultan titulares y métricas antiguas, se aplica `noindex` temporal y se muestra un aviso claro con acción para volver a comprobar.
- Carga completa: la portada ya no sustituye una lista reciente por una respuesta de archivo que incluya titulares caducados.
- Fichas: la consulta por ID, noticias relacionadas y navegación anterior/siguiente quedan limitadas a artículos recientes. Una ficha caducada deja de servirse como noticia actual.
- Secciones: se filtran titulares con el mismo criterio de 48 horas y se han retirado filtros de 7/30 días que podían producir enlaces hacia fichas que la ruta pública iba a bloquear. Se conserva `noindex` cuando no existe contenido verificable.
- Clústeres multi-fuente: el artículo principal debe ser reciente y se exigen al menos dos fuentes recientes distintas. Se descartan fuentes caducadas y duplicadas.
- La página de noticia recibe y muestra el clúster ya filtrado, en vez de dejar vacío el módulo de contraste.
- Se corrigió la duplicación del módulo de apoyo en la portada para determinados tamaños de lista y densidades.
- Se generan IDs únicos para instancias del componente de donación y se mantiene el área táctil de controles clave.

## 3. Adsterra — datos aportados por el usuario

Se actualizaron `public/ads.config.json` y las pruebas para reflejar los códigos que el usuario facilitó en capturas y fragmentos HTML:

| Unidad | Formato | ID de unidad | Clave asociada |
|---|---:|---:|---|
| `midFeedDesktop` | 728 × 90 | `32807890` | Clave suministrada para 728 × 90 |
| `midFeedMobile` | 320 × 50 | `32807891` | Clave suministrada para 320 × 50 |
| `sidebarCard` | 300 × 250 | `32807889` | Clave suministrada para 300 × 250 |

Publisher ID transcrito: `3508032`.

Medidas técnicas aplicadas:

- Configuración centralizada, sin duplicar claves en los componentes React.
- Se eliminó un proveedor alternativo que no formaba parte de los fragmentos facilitados.
- El iframe solo acepta una clave incluida en la configuración y exige que anchura y altura coincidan exactamente con el slot.
- Se conserva el consentimiento publicitario separado del consentimiento analítico.
- Se mantienen dos cierres: `enabled: false` en la configuración y `VITE_ADS_ENABLED` como interruptor de build. No se solicita publicidad a terceros mientras permanezcan desactivados.
- No se crea un `ads.txt` inventado ni se da por verificada la aprobación del dominio.

**Pendiente de cuenta:** confirmar en el panel de Adsterra que `noticiase.xyz` está aprobado, que los tres IDs y códigos siguen activos y que el código/registro `ads.txt` es el que entrega actualmente el panel. Las capturas prueban lo que se mostró al usuario, no una verificación independiente contra el servidor de Adsterra. La publicidad sigue apagada.

## 4. PayPal — botón alojado

- Se conserva el botón alojado `8TS2PD4ND9BSC` y el enlace oficial `https://www.paypal.com/donate/?hosted_button_id=8TS2PD4ND9BSC`.
- El texto público sigue siendo «Donar 1 € para un café ☕» y aclara que se trata de una aportación voluntaria; el importe es una referencia hasta confirmarlo en el panel y en la pantalla final de PayPal.
- Se conserva un enlace directo en lugar de cargar el SDK externo en todas las páginas. El usuario facilitó también el código de Donation SDK, pero el enlace al botón alojado evita ejecutar un script de un tercero en cada visita y mantiene el flujo alojado por PayPal.
- Se eliminó de la configuración pública un alias PayPal de respaldo innecesario. La página ya no incluye el identificador de respaldo ni un enlace PayPal.me alternativo.
- No se presenta Stripe como método activo.

**Pendiente de cuenta:** confirmar que el botón alojado aplica 1 EUR, EUR, pago único y ausencia de recurrencia, y revisar las URLs de retorno/cancelación. El ID del botón y el fragmento JavaScript no demuestran por sí solos la configuración monetaria alojada.

## 5. Seguridad, privacidad y SEO

- Se endureció CSP de scripts eliminando `unsafe-inline` de `script-src` en las páginas principales y permitiendo el script síncrono anti-flash mediante hash de contenido comprobado por test. El marco de Adsterra tiene una CSP separada.
- Se mantiene RUM/analítica supeditado al consentimiento analítico explícito.
- Publicidad y analítica continúan como categorías independientes; el rechazo no bloquea la lectura.
- Se mantiene la protección `noindex` temporal para snapshots editoriales obsoletos. No se eliminó para intentar forzar indexación.
- Se conservan canonical HTTPS, metadatos Open Graph/Twitter, JSON-LD base, robots, sitemap index, sitemaps de páginas/artículos, RSS, OpenSearch, PWA e IndexNow.
- `news-sitemap.xml` permanece vacío en la copia porque el snapshot no contiene noticias originales elegibles recientes; no se han usado fechas antiguas para rellenarlo.
- Los ficheros de verificación de Google/Bing se conservan, pero su presencia no demuestra que las propiedades sigan verificadas en sus cuentas.

## 6. Pruebas ejecutadas

| Comprobación | Resultado |
|---|---:|
| `npm run check:syntax` | Correcto |
| `npm run validate-data` | Correcto: 1.780 artículos, 24 clústeres, home, OG y XML verificados |
| `npm run test:all` — suite de proyecto | **101/101** |
| `npm run test:all` — controles Sistema Maestro | **5/5** |
| Total | **106/106** |
| `npm run validate-release` | **Bloqueado** por estado editorial real |
| `npm run build:preview` | No ejecutable: `vite: not found` en este entorno |
| Build de producción | No verificado |

## 7. Bloqueos medidos de la copia de datos

La ejecución actual de `npm run validate-release` devuelve:

- 142 fuentes configuradas y 137 registros en el snapshot de salud; cinco registros de salud no están presentes: elDiario Economía, 20minutos Vivienda, 20minutos Empleo, 20minutos Viajes y Agencia SINC Salud. No falta ninguna de esas cinco en el inventario configurado; el desfase corresponde al snapshot de salud.
- 94 fuentes marcadas como correctas y 43 fallidas; los contadores agregados no coinciden con todos los registros/configuración.
- Marcas de tiempo de actualización/salud/frescura inválidas o incompletas.
- 1.780 artículos almacenados y cero verificables dentro de las últimas 48 horas; mínimo configurado: cinco.
- Metadatos de frescura que no coinciden con el contenido real de `news.json`.

El inventario debe reconciliarse con una ejecución real de actualización de feeds y registros nuevos de salud. No editar contadores ni timestamps a mano ni fabricar noticias.

## 8. Pendientes para la siguiente etapa

1. Ejecutar la auditoría editorial de solo lectura y una actualización real de RSS/Atom en GitHub Actions; descargar artefactos, revisar los cinco registros ausentes y reconciliar la salud.
2. Regenerar contadores, timestamps y snapshot con datos reales. Conservar `noindex` mientras el resultado no sea actual y demostrable.
3. Ejecutar `npm ci` limpio y `npm run build` en un runner compatible; inspeccionar `dist/` y probar las rutas.
4. Verificar los tres slots y la aprobación del dominio dentro del panel Adsterra; confirmar el registro literal `ads.txt`; mantener `enabled:false` hasta entonces.
5. Verificar importe, moneda, periodicidad y URLs de retorno del botón alojado en PayPal.
6. Revisar Search Console, Bing Webmaster Tools, IndexNow, Google News y estado TLS/dominio directamente desde los paneles y desde un navegador externo.
7. Solo después de validar, preparar una importación/commit con backup y estrategia de rollback. Cloudflare Pages puede desplegar cambios de `main` automáticamente.

## 9. Regla de publicación

**No subir esta candidata a `main` ni desplegarla en producción.** Los tests unitarios y validadores estructurales pasan, pero la puerta editorial sigue bloqueando y Vite no pudo compilarse en este entorno. No se ha conectado ninguna cuenta remota ni realizado una publicación. La YubiKey y la seguridad avanzada de la cuenta deben permanecer intactas.

## 10. Actualización posterior — continuidad y seguridad de pagos (12-12-2026)

- Se revisó una grabación adicional del panel PayPal: la página aparece activa y permite obtener el código del botón alojado `8TS2PD4ND9BSC`. La grabación no prueba el importe fijo de 1 EUR, la moneda ni la periodicidad. El nombre público de la página muestra datos personales; revisar privacidad antes de cualquier reactivación.
- Se incorporó `paypalDonationsEnabled: false` en `src/config/site.js`. `CoffeeDonate.jsx` ya no renderiza enlaces de cobro con la bandera apagada y presenta un estado no interactivo. El aviso legal explica que no hay cobros activos. El identificador se conserva solo como referencia técnica.
- Se añadieron y actualizaron pruebas para esta regla; la batería final actual es 102/102 tests del proyecto y 5/5 controles del Sistema Maestro.
- Las condiciones de PayPal España publicadas el 4-11-2026 requieren que una persona física tenga al menos 18 años para abrir y usar una cuenta. Cualquier futura administración del botón debe corresponder a un titular que cumpla las condiciones. Fuente: https://www.paypal.com/es/legalhub/paypal/useragreement-full
- Las capturas de Adsterra confirman que el panel muestra los IDs y tamaños de las tres unidades, pero no confirman aprobación definitiva del dominio ni el estado de cada unidad. Se mantiene la configuración apagada.
- `npm ci` se agotó tras 120 segundos; `vite` no quedó instalado. `npm run build:preview` termina con `vite: not found`. No hay build completo verificado.
- `npm run validate-release` se mantiene en NO-GO por snapshot RSS/health antiguo, cinco filas de salud ausentes, contadores/frescura discordantes y cero artículos verificables en 48 horas.
- La página pública `https://noticiase.xyz` no pudo abrirse desde el entorno de revisión web, por lo que no se declara una inspección visual real de producción.
- No se hicieron commits, push, importación de ZIP, cambios DNS ni despliegues.
