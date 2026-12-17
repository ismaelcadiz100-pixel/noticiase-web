# NOTICIASE — leer antes de aplicar esta candidata

**El build técnico del candidato anterior está acreditado; producción sigue en NO-GO.** Esta entrega no es un despliegue ni una autorización para publicar.

## Evidencias

- 113/113 pruebas locales correctas: 104 del proyecto y 9 controles de workflows/seguridad.
- `check:syntax`, `validate-data` y `validate-release`: correctos para el snapshot incluido.
- GitHub Actions #2 generó el artefacto Vite + prerender. El informe indica Node 22.16.0, npm 10.9.2, Vite 6.4.6 y build completado.
- `dist/` contiene 138 archivos; 9 XML válidos y 51 HTML.
- El snapshot editorial incluye 1.800 artículos, 1.288 recientes en 48 horas y 98 fuentes correctas de 142. La aprobación corresponde a la fecha de captura, no a fuentes en directo.

## Riesgo que impide importar ahora

La exportación de `main` conserva todavía un importador automático de ZIP con permisos de escritura, un workflow de despliegue con trigger `push` y una actualización editorial con escritura y posibilidad de despachar despliegues. La candidata corrige esos workflows, pero aún no se han aplicado en GitHub.

**No subas otra ZIP a la raíz de `main`, no ejecutes «Noticiase - importar ZIP automáticamente» y no pulses Deploy.** Cloudflare Pages puede tener su propia integración Git con despliegue automático, independiente de GitHub Actions.

## Orden seguro sin crear ramas

1. Desde Cloudflare Pages, verificar el estado de Build Controls/integración Git y pausar temporalmente los despliegues de producción antes de tocar `main`; guardar los datos actuales para rollback.
2. En `main`, sustituir primero `deploy-cloudflare-pages.yml` por la versión manual y con SHA-1/SHA-256 validado de esta candidata.
3. Sustituir `import-zip.yml` por la versión manual de solo lectura.
4. Sustituir `update-news.yml` por la versión de solo lectura.
5. Verificar los tres archivos en GitHub `main`. Solo después, subir la nueva ZIP candidata a la raíz y ejecutar el build de preproducción con el nombre exacto; el workflow corregido registrará la huella ZIP y el formato Git.
6. Identificar el SHA/deployment ID de Cloudflare #26, comparar contra el candidato y probar rollback. El despliegue final requiere una decisión de GO separada.

No cambiar DNS, nameservers, DNSSEC, CAA, MX, A, AAAA o CNAME en esta fase. Mantener Adsterra y PayPal desactivados/pausados.
