# NOTICIASE — candidata mejorada para validación

**Estado: NO-GO PARA PRODUCCIÓN.** Esta entrega incluye correcciones del flujo de noticias, accesibilidad, seguridad, SEO y configuración de monetización, pero el snapshot editorial incorporado no supera `npm run validate-release` y el build Vite no se pudo ejecutar en este entorno.

## Cambios destacados

- Una sola regla de actualidad de 48 horas para portada, secciones, fichas, recomendaciones y clústeres.
- No se muestran titulares antiguos como si fueran actuales; se conserva `noindex` cuando la fuente de actualidad está obsoleta.
- Los clústeres requieren noticia principal reciente y al menos dos fuentes recientes.
- Se corrige el doble bloque de donación en ciertos diseños de portada y se generan identificadores de componente únicos.
- Adsterra se actualiza con los tres slots e IDs comunicados por el usuario; sigue completamente desactivada hasta verificación en el panel y consentimiento publicitario.
- PayPal conserva el botón alojado `8TS2PD4ND9BSC`; «Donar 1 € para un café ☕» se expresa como referencia voluntaria, no como importe alojado ya verificado.
- Se retira un alias PayPal de respaldo que no era necesario exponer en el cliente.
- CSP de scripts endurecida, con hash para el pequeño script anti-flash.

## Resultados reproducibles

- `npm run check:syntax`: correcto.
- `npm run validate-data`: correcto; 1.780 artículos y 24 clústeres estructuralmente válidos.
- `npm run test:all`: 101/101 pruebas de proyecto y 5/5 de seguridad del Sistema Maestro.
- `npm run validate-release`: bloqueado por salud de feeds discordante, timestamps/frescura incoherentes y cero artículos verificables en 48 horas (mínimo cinco).
- `npm run build:preview`: no ejecutable en el entorno de revisión porque no estaba instalado Vite (`vite: not found`). No se afirma que exista un build correcto.

Consulta `AUDITORIA-FINAL-MEJORA-MAXIMA-2026-12-12.md` para los hallazgos completos, estado de Adsterra/PayPal y pasos de cierre.

## Ejecución local

Con Node.js 20 o superior:

```bash
npm ci --no-audit --no-fund
npm run check:syntax
npm run validate-data
npm run test:all
npm run validate-release
npm run build
```

El build normal ejecuta la puerta editorial antes de Vite. No eliminar ni saltarse `prebuild:release` para forzar la compilación de producción.

## Infraestructura conocida

- Dominio canónico: `https://noticiase.xyz`.
- Repositorio indicado: `ismaelcadiz100-pixel/noticiase-web`, rama `main`.
- Producción indicada: Cloudflare Pages, proyecto `noticiase-web`, salida `dist/`, Pages Functions en `functions/`.
- No se han realizado commits ni despliegues desde esta revisión.

## Precaución

No importar este ZIP en `main` ni desplegarlo mientras `validate-release` falle. La integración Git de Cloudflare puede desplegar automáticamente al recibir cambios en la rama de producción. Mantener Adsterra desactivada y no modificar DNS ni la seguridad avanzada de la cuenta.
