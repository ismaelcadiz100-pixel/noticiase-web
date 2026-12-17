# NOTICIASE — siguiente acción desde Android (sin crear ramas)

**No subas otra ZIP a `main` ni ejecutes el importador/deploy actual.** La exportación de `main` que acabamos de revisar contiene workflows antiguos que todavía pueden escribir en `main` y activar despliegues.

## Paso inmediato: pausar despliegues automáticos de Cloudflare Pages

Desde Chrome en tu Blackview:

1. Abre el panel de Cloudflare y entra en **Workers & Pages**.
2. Abre el proyecto Pages **`noticiase-web`**.
3. Entra en **Settings → Build → Branch control**.
4. Localiza **Enable automatic production branch deployments**.
5. Antes de cambiar nada, envía una captura de esa pantalla para conservar el estado actual y comprobar que estás en el proyecto correcto.

Cloudflare documenta que Pages puede desplegar automáticamente al recibir pushes en el repositorio. La opción de Branch control permite pausar los despliegues de producción y configurar `Preview branch` como `None` para detener previews automáticas. No desconectes GitHub ni borres el proyecto. Referencia oficial: https://developers.cloudflare.com/pages/configuration/git-integration/

## Después de comprobar la captura

Una vez confirmado el proyecto, la pausa se hará con el ajuste de Branch control. Después actualizaremos en `main`, sin crear ramas, estos tres workflows y los verificaremos antes de subir o importar el candidato:

- `.github/workflows/deploy-cloudflare-pages.yml` — manual, solo SHA aprobado.
- `.github/workflows/import-zip.yml` — validación manual de solo lectura.
- `.github/workflows/update-news.yml` — snapshot temporal de solo lectura.

A continuación se volverá a ejecutar la compilación, esta vez registrando el SHA-256 exacto del ZIP y el formato de objetos Git. La publicación seguirá requiriendo un GO separado y la comprobación del deployment/rollback.

## No hacer

- No ejecutar `Noticiase - importar ZIP automáticamente`.
- No ejecutar `Deploy Noticiase to Cloudflare Pages`.
- No subir otra ZIP a la raíz de `main` mientras siga activo el workflow antiguo.
- No modificar DNS, nameservers, DNSSEC, CAA, MX, A, AAAA o CNAME.
- No activar Adsterra ni PayPal; permanecen desactivados/pausados.
- No compartir contraseñas, tokens, cookies ni códigos MFA.

La tarea administrativa se mantiene en un solo móvil Android; no requiere crear ramas ni usar Google Cloud.
