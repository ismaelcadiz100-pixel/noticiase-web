# Configuración final seleccionada — Noticiase v22.1

Fecha: 9 de diciembre de 2026

## Decisión

- Dominio/registrador: Vercel (`noticiase.xyz`).
- DNS autoritativo: Cloudflare DNS Free, Primary / Full setup.
- Alojamiento inicial: el proyecto Cloudflare Pages existente que sirve `noticiase.pages.dev`.
- Dominio canónico previsto: `https://noticiase.xyz`.
- Hostname `www`: redirección 301 a `https://noticiase.xyz`, solo tras activar ambos hostnames y TLS.
- DNS privado del Blackview: Quad9 Secure (`dns.quad9.net`, DNS-over-TLS).
- DNSSEC: desactivar cualquier DS del proveedor anterior antes de delegar; activar DNSSEC en Cloudflare y publicar el DS generado en Vercel solo después de que la zona esté Active.
- HTTPS: esperar al certificado activo de Cloudflare Pages; después activar Always Use HTTPS.
- `NOTICIASE_CANONICAL_REDIRECT=true`: únicamente tras comprobar el apex, `www` y el certificado.

## DNS records

No se prescribe ningún A/AAAA ni un CNAME apex manual: Cloudflare Pages debe asociar el dominio desde `Workers & Pages > proyecto > Custom domains > Set up a custom domain` y gestionar el registro requerido. Para `www`, añadirlo también en Custom domains; seguir el registro que muestre Cloudflare. No sustituir registros MX/TXT/CAA existentes sin identificar primero su función.

Los dos nameservers autoritativos de Cloudflare se copian desde la página Overview de la zona `noticiase.xyz` después de crearla. Son valores únicos por zona; nunca deben deducirse, inventarse ni reutilizarse desde otra cuenta.

## Orden de ejecución

1. Confirmar que el dominio está registrado y activo en Vercel; no modificar nada si hay una verificación o compra pendiente.
2. En Cloudflare, añadir `noticiase.xyz` con el plan Free / Primary Full setup. Revisar la importación DNS.
3. Conservar los registros MX, SPF, DKIM, DMARC, TXT de verificación, CAA y otros registros que correspondan a servicios realmente utilizados.
4. Revisar DNSSEC. Si hay un DS activo del proveedor anterior, retirarlo/coordinar su retirada antes de cambiar nameservers y esperar a que caduque.
5. Copiar exactamente todos los nameservers que muestre Cloudflare para esa zona. En Vercel > Domains > noticiase.xyz > Nameservers > Edit, reemplazar la lista anterior por los valores Cloudflare. Guardar y verificar.
6. Esperar que Cloudflare muestre la zona como Active y consultar NS públicamente.
7. Activar DNSSEC en Cloudflare; publicar el DS generado en el registrador si Vercel lo admite para el dominio. Verificar cadena DNSSEC.
8. En Pages, asociar `noticiase.xyz` y luego `www.noticiase.xyz` en Custom domains. No crear registros manuales alternativos antes de asociar los hostnames desde Pages.
9. Esperar certificado TLS Active. Revisar CAA si la emisión se atasca; no borrar CAA a ciegas.
10. Activar Always Use HTTPS. Comprobar HTTP→HTTPS, ausencia de errores de certificado y de contenido mixto.
11. Configurar redirecciones 301 de `www` y `pages.dev` al dominio canónico preservando path/query solo tras validar TLS.
12. Configurar GitHub Actions variables `SITE_URL=https://noticiase.xyz`, `CLOUDFLARE_ACCOUNT_ID`, `CF_PROJECT_NAME` y secret `CLOUDFLARE_API_TOKEN` de alcance mínimo. Ejecutar primero quality-check y después despliegue.
13. Añadir/verificar la propiedad de dominio en Search Console y Bing Webmaster Tools con los TXT que indiquen esas cuentas; los marcadores antiguos del ZIP no prueban una verificación actual.

## Datos que solo las cuentas pueden proporcionar

- Estado del dominio en Vercel.
- Nameservers asignados a la zona Cloudflare.
- Registros DNS actuales y DS existente.
- Nombre real del proyecto Pages, Account ID y token de despliegue.
- Estado del certificado TLS y de los Custom Domains.

Este entorno no expone acciones autenticadas para Vercel, Cloudflare o GitHub. Por ello, no se ha guardado ningún cambio externo y no se afirma que la delegación, DNSSEC o HTTPS estén ya activos.
