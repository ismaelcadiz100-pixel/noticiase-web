# Guía: NOTICIASE en Google AdSense

Estado (20/12/2026): no hay ningún anuncio en la web. El código de AdSense está preparado y **apagado**: se enciende solo cuando `adsenseClient` de `src/config/site.js` lleva el ID de editor (`ca-pub-…`, es público, no es un secreto).

## Lo que pasa al poner el ID

- En `<head>` de todas las páginas: la meta `google-adsense-account` y el código `adsbygoogle.js` (verificación y anuncios).
- Se genera `/ads.txt` con la línea oficial: `google.com, pub-…, DIRECT, f08c47fec0942fa0`.
- El aviso de cookies propio deja de preguntar por publicidad: lo pregunta el aviso de privacidad de Google (CMP certificada IAB TCF, obligatoria en la UE desde el 16/01/2024).
- El aviso legal muestra el texto que exige AdSense (cookies de Google, configuración de anuncios, enlace de Google sobre datos de partners y botón para cambiar la elección).
- Con IDs en `adsenseSlots` aparecen bloques rotulados «Publicidad»: uno en la portada (tras la 6.ª noticia) y uno en cada noticia.

## Pasos del titular (móvil)

1. **Antes de pedir revisión:** publicar noticias propias originales (orientativo: 20-30 de más de 500 palabras). Hoy hay 0 y AdSense rechaza las webs de titulares ajenos («contenido de poco valor» o copiado).
2. Entrar en adsense.google.com → Empezar → web `noticiase.xyz`, país España, cuenta de **particular**.
3. Copiar el ID de editor (`ca-pub-…`, en Cuenta → Información de la cuenta) y pasarlo a Claude.
4. Cuando esté publicado: Sitios → noticiase.xyz → marcar «Fragmento de código de AdSense» → Verificar → **Solicitar revisión** (días o 2-4 semanas).
5. Privacidad y mensajes → **Regulaciones europeas** → crear mensaje con 3 botones (Consentir, No consentir, Gestionar opciones) → publicar para noticiase.xyz.
6. Pagos: datos de pago, información fiscal (formulario de EE. UU. para particulares fuera de EE. UU.) y PIN por carta al llegar a 10 $. Cobro desde 70 €.
7. Tras la aprobación: Anuncios → Por bloque de anuncios → Display: crear «portada» y «noticia» y pasar sus números `data-ad-slot`. (Los anuncios automáticos también sirven, pero en una web React solo se colocan al cargar la primera página.)

## Avisos

- No hace falta ser autónomo para AdSense. Hacienda: ingresos continuados de publicidad son actividad económica; consultar con un gestor.
- La CSP ya admite `https:` en script, marcos y conexiones. Si al activarlo la consola muestra bloqueos de CSP, revisarlo en `_headers`, `vercel.json` y `functions/_middleware.js`.

Fuentes: support.google.com/adsense 9724, 7584263, 10015918, 1709871; support.google.com/admanager 13554116; developers.google.com/adsense/platforms/direct/ads-txt.
