# NOTICIASE — estado operativo y objetivos de continuidad

Fecha de consolidación: 12-12-2026. Este documento resume el alcance acordado que debe conservarse entre conversaciones y entregas.

## Identidad y arquitectura

- Nombre público del medio: NOTICIASE / NOTICIASE 24 H — La Corredera de Noticias.
- Dominio canónico: `https://noticiase.xyz`.
- Registro/gestión del dominio: Vercel, según el estado comunicado del proyecto.
- Hosting de producción elegido: Cloudflare Pages, proyecto `noticiase-web`.
- Repositorio fuente: `ismaelcadiz100-pixel/noticiase-web`, rama `main`.
- Salida Vite: `dist/`; mantener `functions/` en raíz para Pages Functions.
- No duplicar producción en Vercel ni cambiar nameservers/DNS/DNSSEC/CAA/MX/A/AAAA/CNAME sin exportación de zona y comprobación técnica.

## Propósito editorial

Proyecto editorial individual con finalidad no lucrativa. Debe mantener una separación visible entre la capa de actualidad propia y el radar que enlaza a las publicaciones originales. Identificar fuentes, autores y fechas reales; no copiar ni presentar contenido ajeno como redacción propia. No inventar sucesos, citas, autores, timestamps o cifras para satisfacer umbrales de actualidad.

## Funciones que deben preservarse

- Portada, categorías, artículos, buscador, agrupación por temas, noticias guardadas, modo lectura, resumen exprés, voz/TTS, RSS y PWA.
- Indicadores públicos de España solo cuando las fuentes oficiales hayan respondido con frescura verificable.
- Actualización RSS/Atom programada y auditable, validación de feeds, creación de clústeres y prerenderizado.
- SEO técnico: HTTPS canónico, metadatos, canonical, Open Graph, datos estructurados cuando correspondan, robots, sitemap index, sitemap de artículos, News sitemap, RSS y `llms.txt`.
- IndexNow y Bing Webmaster Tools, Search Console de Google y seguimiento de indexación. Conservar ficheros de verificación, pero no afirmar que una propiedad está verificada por el mero hecho de que exista el fichero.
- Accesibilidad móvil: navegación por teclado/lector de pantalla, foco modal, controles táctiles de al menos 44 px, contraste y preferencias de lectura.
- Seguridad: cabeceras, CSP específica, validación de rutas, RUM solo tras consentimiento analítico, datos no actualizados ocultos y `noindex` temporal cuando la edición no sea fiable.

## Monetización acordada

### Adsterra

- Publisher ID transcrito de la cuenta: `3508032`.
- Se han asociado los IDs aportados por el usuario: `32807889` (300 × 250), `32807890` (728 × 90) y `32807891` (320 × 50), con sus claves correspondientes en `public/ads.config.json`.
- No habilitar anuncios en esta candidata: `enabled=false` y `VITE_ADS_ENABLED=false`.
- La carga requiere consentimiento separado de publicidad y validación adicional dentro del iframe.
- Las claves se centralizan en `public/ads.config.json`; el iframe valida clave y dimensiones exactas. No duplicarlas dentro de componentes React.
- Las claves se han transcrito de las capturas/códigos aportados por el usuario; no se han verificado mediante acceso directo al panel. Antes de activar, revisar Websites → GET CODE, aprobación del dominio, formatos y `ads.txt` literal.
- No crear ni rellenar `ads.txt` sin la línea de vendedor exacta proporcionada por la cuenta publisher.
- No usar popunders, social bar, interstitials ni direct links en la línea editorial acordada. Revisar inventario, aprobación del dominio, consentimiento y privacidad antes de activarlo.

### PayPal

- Conservar el botón alojado actual `8TS2PD4ND9BSC`.
- Apoyo opcional «un café», con 1 EUR como importe de referencia deseado.
- El id del botón no revela su configuración: importe, divisa y periodicidad deben comprobarse en PayPal antes de anunciar que el cobro es fijo de 1 EUR o de pago único.
- La web no debe iniciar cargos automáticos ni suscripciones. El usuario debe poder confirmar el importe en PayPal antes de finalizar.
- No incluir correos privados como destino alternativo ni claves de cuenta en el código público.

## Privacidad y consentimiento

- Analítica y publicidad son categorías separadas; no cargar terceros antes del consentimiento correspondiente.
- Rechazo disponible y no se bloquea el acceso al contenido por rechazar cookies.
- La preferencia puede retirarse en cualquier momento mediante el control de preferencias del pie de página.
- La vigencia máxima de consentimiento del proyecto es 24 meses; la AEPD recoge ese plazo como buena práctica y recomienda facilitar una retirada tan sencilla como la aceptación.

## Automatización y producción

- Mantener `main` como rama de producción.
- Workflows de actualización y auditoría con permisos mínimos, pruebas y artefactos; la actualización editorial no debe ser sinónimo de despliegue.
- La importación del ZIP exige confirmación manual, revisión de Cloudflare y validación previa. No usar `main` para probar paquetes que todavía fallan.
- El despliegue manual debe comprobar SHA aprobado, variables/secreto de Cloudflare, release gate, build, artefactos y Pages Functions.
- Cloudflare Pages Git integration puede ejecutar un deploy por cada push a la rama conectada; verificar/pautar automáticos antes de hacer cambios que sustituyan producción.

## Bloqueos demostrados en la base incluida

- Configuración: 142 feeds; snapshot de salud: 137; cinco registros de salud ausentes: elDiario Economía, 20minutos Vivienda, 20minutos Empleo, 20minutos Viajes y Agencia SINC Salud. No faltan del inventario configurado; falta reconciliar el snapshot de salud.
- Contadores de éxito/fallo inconsistentes y timestamps de frescura inválidos/incompletos.
- El snapshot local tiene 1.780 artículos, pero ninguno puede certificarse dentro de la ventana móvil de 48 horas; mínimo de publicación: 5 artículos recientes verificables.
- News sitemap vacío cuando no hay artículos originales dentro de los dos últimos días es correcto; no rellenarlo con titulares RSS antiguos.
- `npm run build:preview` no pudo arrancar en el entorno de revisión porque Vite no estaba instalado (`vite: not found`). El build debe confirmarse en GitHub Actions tras `npm ci` limpio.

## Restricciones prácticas para futuras instrucciones

- La administración se realiza desde un Blackview Wave 8C Android; explicar pasos móviles y no depender de ordenador.
- Mantener Quad9 como DNS privado del dispositivo, sin confundirlo con los DNS autoritativos del dominio.
- No pedir desactivar MFA, llaves físicas/YubiKey, passkeys o protecciones de cuenta para conectar integraciones.
- No afirmar que una subida, commit, verificación externa, publicación, pago o despliegue ha ocurrido sin evidencia en la herramienta o panel correspondiente.

## Estado de esta entrega

Candidata técnica preparada para validación; la revisión actual pasa 101 pruebas del proyecto y 5 del Sistema Maestro, pero sigue en NO-GO hasta que se reconcilien fuentes, frescura editorial, instalación limpia y compilación real en CI. Ninguna cuenta remota ni configuración DNS se ha modificado desde esta entrega.

## Actualización 12-12-2026 — evidencia de paneles y decisión de pagos

- La grabación PayPal facilitada el 12-12-2026 muestra una página de donaciones marcada como activa, el ID alojado `8TS2PD4ND9BSC` y el flujo para obtener/copiar el código HTML oficial. No muestra que el importe sea fijo 1 EUR, la moneda ni la periodicidad. La página muestra un nombre personal como identidad pública; revisar privacidad antes de cualquier reactivación.
- La candidata mantiene `paypalDonationsEnabled: false`. La interfaz informa que las aportaciones están pausadas y no muestra un enlace de cobro. El ID permanece solo como referencia técnica. PayPal España exige que una persona física tenga al menos 18 años para abrir y utilizar una cuenta; cualquier gestión futura debe realizarla un titular legalmente elegible y conforme a las condiciones del proveedor.
- Las capturas de Adsterra muestran los tres IDs y tamaños del inventario de `noticiase.xyz`; no acreditan por sí solas la aprobación final ni el estado de cada unidad. Se mantiene `enabled: false`, consentimiento separado y sin `ads.txt` inventado.
- Tras el endurecimiento de PayPal, las pruebas locales actuales son 102/102 del proyecto y 5/5 del Sistema Maestro. `validate-data` valida 1.780 artículos y 24 clústeres. Release gate sigue NO-GO y el build Vite no se verificó porque la instalación npm agotó tiempo y `vite` no quedó disponible.
- Próxima acción: ejecutar `.github/workflows/editorial-sources-audit.yml` en `main` y adjuntar el artefacto. Es una auditoría de solo lectura, sin commits, push, DNS ni despliegue.


## Actualización 12-12-2026 — build Vite y continuidad

- El ZIP de GitHub Actions `noticiase-vite-dist-2.zip` acredita que el candidato anterior terminó `npm ci`, Vite 6.4.6 y `npm run build` (Vite + prerender); el informe registra publicación no realizada.
- El artefacto contiene 138 archivos de `dist/`; sus 9 XML pasan validación sintáctica.
- La revisión local más reciente pasa 113/113 pruebas (104 del proyecto + 9 controles de seguridad/continuidad), `check:syntax`, `validate-data` y `validate-release` para el snapshot fechado.
- El informe de build registra un `github.sha` de 64 caracteres. La candidata ahora admite SHA-1 (40) y SHA-256 (64), y la futura ejecución de build registrará además la huella exacta del ZIP y `git rev-parse --show-object-format`.
- La exportación de `main` aún contiene workflows antiguos con importación/escritura y disparadores automáticos. La candidata corregida no está aplicada en remoto.
- Estado: build técnico del candidato previo acreditado; producción **NO-GO / NO PUBLICAR** hasta proteger Cloudflare Pages, sustituir workflows en `main`, identificar deployment #26 y verificar rollback.
