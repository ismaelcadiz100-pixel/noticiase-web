# DNS recomendados para Noticiase — opción gratuita

Fecha de preparación: 9 de diciembre de 2026.

## Decisión recomendada

Usar dos servicios distintos para dos funciones distintas:

1. **DNS autoritativo del dominio `noticiase.xyz`: Cloudflare DNS Free.** Cloudflare alojará la zona DNS del dominio y asignará dos nameservers propios. El plan Free ofrece DNS autoritativo sin cobrar por consultas DNS. No es necesario trasladar el registro del dominio desde Vercel ni cambiar el alojamiento de la web.
2. **DNS privado del Blackview Wave 8C: conservar Quad9 Secure.** Para Android Private DNS, el hostname recomendado es `dns.quad9.net` (DNS-over-TLS). El servicio Secure ofrece bloqueo de dominios maliciosos, validación DNSSEC y transporte cifrado, sin coste.

No hay un único “DNS mejor del mercado” para todos los usos: un DNS autoritativo publica dónde está el dominio; un resolver recursivo, como Quad9, resuelve los nombres que consulta el teléfono. No se debe introducir `9.9.9.9`, `1.1.1.1` ni `8.8.8.8` como nameserver autoritativo del dominio.

## 1. DNS autoritativo de `noticiase.xyz`

### Proveedor

Cloudflare DNS — plan Free, configuración Primary / Full setup.

Ventajas relevantes:

- Servicio DNS autoritativo disponible en el plan gratuito.
- No cobra ni limita el número de consultas DNS para los planes Free, Pro y Business, según su FAQ oficial.
- Mantiene el registrador en Vercel: únicamente se delega la zona mediante los nameservers que Cloudflare asigne.
- Permite activar DNSSEC después de completar la delegación.

### Configuración correcta

1. Confirmar en Vercel que `noticiase.xyz` aparece registrado/activo y que no hay una verificación del titular pendiente.
2. Añadir `noticiase.xyz` en Cloudflare con el plan Free y seleccionar configuración Primary / Full setup.
3. Revisar la importación de registros y compararla con la zona actual. No aceptar una migración sin comprobar todos los registros.
4. Conservar, si existen, todos los registros de correo (MX), SPF, DKIM y DMARC, así como verificaciones TXT y registros de otros servicios.
5. Copiar exactamente los dos nameservers asignados a esta zona en el panel de Cloudflare. Los nombres son específicos del dominio/cuenta; no se deben adivinar ni copiar los de otra zona.
6. Si existe un DS/DNSSEC antiguo publicado en el registrador, seguir el procedimiento de migración de Cloudflare: retirar o coordinar el DS antiguo y esperar a que caduque antes de cambiar los nameservers. Un DS antiguo incompatible puede provocar SERVFAIL y hacer que el dominio no resuelva.
7. En Vercel → Domains → `noticiase.xyz` → Nameservers → Edit, sustituir los nameservers actuales por los dos valores exactos entregados por Cloudflare. No añadir nameservers antiguos adicionales.
8. Esperar a que Cloudflare muestre la zona como Active y comprobar la resolución pública.
9. Solo después de que la zona esté Active, activar DNSSEC desde Cloudflare DNS. Si el panel del registrador exige publicar un DS, introducir únicamente el DS que Cloudflare genere para esa zona. Verificar el estado DNSSEC antes de dar el cambio por terminado.

**No cambies nameservers mientras la compra siga pendiente o antes de revisar los registros DNS actuales.** La propagación y los cachés pueden tardar; no repitas cambios de NS durante ese intervalo.

## 2. DNS de Cloudflare Pages

El alojamiento actual indicado para Noticiase es `noticiase.pages.dev`.

Después de que la zona Cloudflare esté Active:

1. Cloudflare → Workers & Pages → proyecto que sirve `noticiase.pages.dev`.
2. Custom domains → Set up a custom domain.
3. Añadir `noticiase.xyz`.
4. Esperar a que Pages complete la asignación del dominio y emita/active el certificado.
5. Añadir `www.noticiase.xyz` como segundo custom domain si se va a utilizar.
6. Aplicar una redirección 301 de `www` a `https://noticiase.xyz`, conservando path y query string, solo cuando ambos hostnames y TLS estén activos.

Dejar que el panel de Pages gestione el registro CNAME necesario. No adivinar A/AAAA/CNAME de Vercel para un sitio servido por Pages. No crear un registro CAA restrictivo sin conocer antes todos los emisores que necesitan emitir certificados.

Para registros web A/AAAA/CNAME, usar el proxy de Cloudflare cuando proceda según el flujo soportado por Pages. Los registros MX y TXT son DNS-only; no se deben poner detrás del proxy.

## 3. DNS privado del Blackview Wave 8C

Mantener Quad9 Secure, sin cambiar a un resolver adicional mientras el teléfono ya funcione correctamente:

- Android Private DNS / DNS-over-TLS hostname: `dns.quad9.net`
- IPv4: `9.9.9.9` y `149.112.112.112`
- IPv6: `2620:fe::fe` y `2620:fe::9`
- DNS-over-HTTPS: `https://dns.quad9.net/dns-query`

En Android, el ajuste “DNS privado” utiliza el nombre de host `dns.quad9.net`, no una dirección IPv4. Si ya aparece ese hostname en el Blackview, no hace falta volver a configurarlo.

La variante Quad9 Secure bloquea dominios de amenazas conocidas y valida DNSSEC. Para este proyecto no recomiendo sustituirla por un resolver sin filtrado solamente por perseguir una diferencia de velocidad que puede variar según la red y la ubicación.

## 4. No confundir estos servicios

- **Cloudflare DNS autoritativo:** publica los registros de `noticiase.xyz` y los nameservers asignados a la zona.
- **Quad9 resolver:** resuelve las consultas DNS que hace el Blackview y filtra dominios maliciosos.
- **Cloudflare 1.1.1.1:** es un resolver público recursivo distinto; no es el nameserver autoritativo que se asignará a `noticiase.xyz`.
- **HTTPS/TLS:** requiere asociar el dominio a Pages y activar un certificado válido. Cambiar DNS por sí solo no garantiza HTTPS.

## 5. Comprobaciones de aceptación

No marcar el cambio como terminado hasta verificar:

- [ ] Vercel confirma registro activo y nameservers guardados.
- [ ] Cloudflare muestra la zona `noticiase.xyz` como Active.
- [ ] Consultas NS públicas devuelven exactamente los nameservers asignados por Cloudflare.
- [ ] El apex `noticiase.xyz` resuelve hacia Cloudflare Pages.
- [ ] Se han conservado MX, SPF, DKIM, DMARC y verificaciones TXT necesarias.
- [ ] DNSSEC aparece validado tras la migración.
- [ ] Cloudflare Pages reconoce `noticiase.xyz` como Custom Domain.
- [ ] El certificado TLS está Active para el dominio principal y para `www`, si se usa.
- [ ] `http://noticiase.xyz` redirige a `https://noticiase.xyz`.
- [ ] `https://www.noticiase.xyz` redirige al dominio canónico, si se configura `www`.
- [ ] El Blackview mantiene Quad9 Secure y puede resolver páginas habituales.

## Fuentes oficiales

- Cloudflare, FAQ de DNS autoritativo gratuito: https://developers.cloudflare.com/dns/faq/
- Cloudflare, configuración Primary / Full setup: https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/
- Cloudflare, resolución de problemas de migración y DNSSEC: https://developers.cloudflare.com/dns/zone-setups/full-setup/troubleshooting/
- Cloudflare, estado del proxy DNS: https://developers.cloudflare.com/dns/proxy-status/
- Cloudflare Pages, dominios personalizados: https://developers.cloudflare.com/pages/configuration/custom-domains/
- Vercel, administración de nameservers: https://vercel.com/docs/domains/managing-nameservers
- Quad9, servicios y direcciones oficiales: https://docs.quad9.net/services/
