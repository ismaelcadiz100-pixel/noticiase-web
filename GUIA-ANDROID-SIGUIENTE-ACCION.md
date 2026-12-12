# Noticiase — siguiente acción desde Android

La única acción necesaria ahora es ejecutar la auditoría editorial de solo lectura en GitHub Actions.

1. Abre: https://github.com/ismaelcadiz100-pixel/noticiase-web/actions/workflows/editorial-sources-audit.yml
2. Usa la rama `main`.
3. Pulsa `Run workflow`.
4. Cuando termine, abre la ejecución y descarga el artefacto `noticiase-auditoria-editorial-...`.
5. Adjunta ese ZIP aquí.

Este workflow no hace commits, push, cambios DNS ni despliegues. Actualiza RSS/Atom únicamente en un runner temporal y conserva informe, logs y snapshot como artefacto.

No ejecutes `import-zip.yml` ni hagas commits de la candidata actual. La puerta editorial y el build siguen sin estar aprobados.

No desactives MFA, YubiKey ni las protecciones de tu cuenta. Nunca compartas contraseñas, tokens ni códigos de acceso.
