# Guía corta: noticias propias que funcionen en Google News

Google News solo muestra **periodismo original de actualidad**. Los titulares de otros medios que recoge la portada no cuentan. Lo que trae lectores y hace que vuelvan son tus noticias propias, publicadas con regularidad.

## Cómo publicar (desde el móvil o el ordenador)

1. Entra en GitHub › repositorio `noticiase-web` › **Issues** › **New issue** › **Nueva noticia propia**.
2. Rellena titular, entradilla, sección, texto (párrafos separados con una línea en blanco), claves si quieres, foto si tienes y fuentes (`Nombre | https://...`).
3. Pulsa **Create**. En 5–10 minutos está en `noticiase.xyz/actualidad/...`, en el sitemap de Google News, en el RSS de Redacción Propia y avisada a Bing/IndexNow. La incidencia se cierra sola con el enlace; si algo falla, te dice qué corregir.

## Frecuencia

- **Mínimo:** 3 noticias por semana. **Ideal:** 1 al día, mejor por la mañana (7–10 h).
- La regularidad importa más que el volumen: Google aprende cada cuánto publicas.
- El sitemap de Google News solo recoge noticias de las últimas 48 h: si pasan 2 días sin publicar, la web desaparece de ahí hasta la siguiente.

## Qué funciona en Google News

- **Local y cercano:** lo que pasa en tu ciudad y tu provincia y que los medios grandes no cuentan (plenos, obras, cortes de tráfico, servicios, ayudas, eventos, sucesos confirmados).
- **De servicio:** qué cambia para el lector y qué tiene que hacer (plazos, precios, ayudas del BOE explicadas, luz y gasolina con los datos de la web).
- **Con algo propio:** un dato, una foto tuya, una declaración que hayas pedido, un documento oficial leído por ti. Resumir a otro medio no basta.
- **Actualizar cuando hay novedades** en vez de escribir otra noticia casi igual.

## Qué evitar

- Copiar o reescribir textos de otros medios. Usar fotos de otros sin permiso.
- Titulares con intriga o exagerados («no vas a creer...»). Google los penaliza.
- Publicar en masa textos generados automáticamente sin revisar. Google News lo trata como spam.
- Noticias sin fuentes, o con rumores sin confirmar.

## Plantilla rápida para el texto

1. **Titular:** quién + qué + dónde, 50–90 caracteres. Ej.: «El Ayuntamiento abre en enero 200 plazas de bus nocturno gratuito».
2. **Entradilla:** qué, quién, cuándo, dónde, en una o dos frases.
3. **Párrafo 2:** los datos (cifras, fechas, a quién afecta).
4. **Párrafo 3:** contexto o antecedentes.
5. **Párrafo 4:** qué pasa ahora / qué tiene que hacer el lector.
6. **Fuentes:** el documento oficial o la persona consultada, con enlace.

## Foto

Opcional, pero ayuda mucho en Google News y Discover: horizontal, de al menos 1200 px de ancho, tuya o con permiso, y con pie de foto que diga quién la hizo. Pega su dirección `https://` (por ejemplo, de una foto subida a la propia incidencia de GitHub: arrástrala al cuadro de texto, copia el enlace que aparece y pégalo en «Foto»). Sin foto se usa la tarjeta de NOTICIASE.

## Qué hace la web por ti

- Datos estructurados `NewsArticle` con autor, fecha de publicación y actualización, sección, imagen y fuentes.
- Autoría y fecha visibles, enlace a la sección, «Sigue leyendo» con noticias relacionadas.
- Botones para compartir (WhatsApp, Telegram, X, Facebook, Bluesky, correo, copiar enlace).
- Marca «Nuevo» en lo publicado desde la última visita del lector.
- RSS de Redacción Propia: `https://noticiase.xyz/feed-redaccion.xml`.
- Botón para que el lector marque NOTICIASE como fuente preferida en Google.

## Para que te encuentren más

- Comparte cada noticia en tus redes y grupos locales nada más publicarla.
- Si creas canal de Telegram o WhatsApp, pon su enlace en Vercel (`VITE_TELEGRAM_URL`, `VITE_WHATSAPP_URL`) y aparecerá el botón «Seguir».
- Revisa cada semana en Search Console › Rendimiento › «Google News» qué noticias han funcionado y escribe más de ese tipo.
