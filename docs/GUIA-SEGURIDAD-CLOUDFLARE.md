# Guía de seguridad: Cloudflare para noticiase.xyz (desde el móvil)

Nada de esto cambia el DNS solo. Hazlo cuando recuperes el acceso a Cloudflare. Orden recomendado.

## Ya hecho en el código (PR de seguridad)
- HSTS 2 años con subdominios (sin «preload», para poder deshacerlo).
- Referrer-Policy estricta, Permissions-Policy ampliada, COOP, nosniff, CSP sin relajar (+ upgrade-insecure-requests).
- security.txt en /.well-known/security.txt. `npm audit`: 0 vulnerabilidades. Workflows con permisos mínimos.

## Estado a 29/12
- Hecho por Ismael: la zona noticiase.xyz ya está **Active** en Cloudflare (plan Free), y Pages sirve noticiase.xyz y www.
- Pendiente (pasos 2 y 3 de abajo): ajustes de SSL/WAF/DNSSEC y transferir el dominio desde Vercel (el registrador de Cloudflare aún no lista el dominio).

## 1. Añadir el sitio (zona) — HECHO
1. dash.cloudflare.com → Add a domain → noticiase.xyz → plan Free.
2. Revisa que importe los registros DNS actuales (los de Vercel). Deben estar el TXT google-site-verification, el CNAME de www y los de Pages.
3. Cambia los nameservers en Vercel (Domains → noticiase.xyz → Nameservers) por los dos que te dé Cloudflare. Esto SÍ cambia el DNS: hazlo cuando lo decidas.
4. Espera «Active». Después, en Pages → noticiase → Custom domains, comprueba que sigue «active».

## 2. Ajustes de seguridad (zona → pestañas)
- SSL/TLS → Overview: modo **Full (strict)**.
- SSL/TLS → Edge Certificates: Always Use HTTPS = On; Minimum TLS = 1.2; TLS 1.3 = On; Automatic HTTPS Rewrites = On.
- HSTS: ya lo envía la web. No lo actives también en Cloudflare para no duplicar.
- DNS → Settings → **DNSSEC** → Enable. Copia el registro DS y pégalo en el registrador (Vercel hoy; Cloudflare si transfieres).
- Security → Settings: Security Level = Medium; Browser Integrity Check = On.
- Security → Bots → **Bot Fight Mode** = On. Ojo: no bloquees Googlebot/Bingbot (Cloudflare ya los deja pasar como bots verificados).
- Security → WAF → Managed rules: activa el Free Managed Ruleset. Crea una regla de rate limiting para /api/* (p. ej. 60 peticiones/min por IP → bloquear 10 min).
- Email: sin MX, añade TXT `v=spf1 -all` y `_dmarc` TXT `v=DMARC1; p=reject;` para que nadie falsifique correos de tu dominio.
- Caching: Always Online = Off no hace falta. No actives «Rocket Loader» ni «Auto Minify» (rompen el CSP con hash).

## 3. Transferir el dominio de Vercel a Cloudflare (Registrar)
Requisitos: dominio con más de 60 días y sin transferencia en los últimos 60 días.
1. Vercel → Domains → noticiase.xyz → desactiva DNSSEC si estaba activo y pulsa **Unlock/Transfer out** para obtener el código de autorización (EPP).
2. Cloudflare → Domain Registration → **Transfer Domains** → noticiase.xyz → pega el código EPP → paga la renovación de 1 año (precio de coste).
3. Aprueba el email de confirmación de la transferencia. Tarda hasta 5 días.
4. Al terminar: Domain Registration → Manage → **Registrar Lock = On**, Auto-renew = On y WHOIS privado.
5. Vuelve a activar DNSSEC si lo quitaste (paso 2).
Importante: la zona debe estar Active en Cloudflare (paso 1) antes de transferir, para que la web no se caiga.

## 4. Cuenta
- Activa 2FA con app o llave de seguridad (no SMS) y guarda los códigos de recuperación.
- Crea el token de API de GitHub con solo «Cloudflare Pages: Edit» y revísalo cada 90 días.
- Actívalo también en GitHub y en Vercel.

## 5. Comprobar después
- https://noticiase.xyz y www cargan; https://securityheaders.com/?q=noticiase.xyz y https://www.ssllabs.com/ssltest/ deben dar A o A+.
- Search Console sigue verificado.
