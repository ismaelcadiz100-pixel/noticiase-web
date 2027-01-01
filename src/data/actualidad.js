// Para incluir una pieza en news-sitemap.xml debe ser periodismo original de actualidad,
// revisado editorialmente, y llevar esNoticia: true y fechaPublicacion ISO fiable.
// Las guías permanentes y explicadores NO deben marcarse como noticias.
import NOTICIAS_PROPIAS from "./noticias-propias.json" with { type: "json" };
import GUIAS_REVISION from "./guias-revision.json" with { type: "json" };

// Las noticias propias se publican desde una incidencia de GitHub (plantilla «Nueva noticia propia»)
// y se guardan en noticias-propias.json. Van primero, de la más reciente a la más antigua.
// Ismael (19/12): en toda la web se muestran noticias desde 3 meses atrás (90 días) hasta hoy.
// Las guías fijas no son noticias y no caducan.
export const VENTANA_NOTICIAS_MS = 90 * 24 * 60 * 60 * 1000;
export function dentroDeVentana(art, nowMs = Date.now()) {
  const t = new Date(art?.fechaPublicacion || "").getTime();
  return Number.isFinite(t) && nowMs - t <= VENTANA_NOTICIAS_MS && t - nowMs <= 10 * 60 * 1000;
}

const PROPIAS_ORDENADAS = [...NOTICIAS_PROPIAS].filter((a) => dentroDeVentana(a)).sort(
  (a, b) => new Date(b.fechaPublicacion).getTime() - new Date(a.fechaPublicacion).getTime()
);

// Cada guía fija lleva fechaRevision: la última vez que scripts/revisar-guias.mjs comprobó, solo y
// sin tocar el texto, que sus fuentes oficiales siguen respondiendo (se guarda en guias-revision.json).
const GUIAS_BASE = [
  {
    slug: "guia-ciberseguridad-espana-2026",
    relacionadas: ["guia-llave-seguridad-fido2-yubico-security-key-nfc"],
    titulo: "Guía práctica de ciberseguridad en España 2026: cómo proteger tu móvil, tu banca y tus cuentas frente al fraude DNS y el phishing",
    resumen: "Manual actualizado y verificado con recomendaciones oficiales de INCIBE y CCN-CERT para detectar estafas por SMS, llamadas suplantadas y redirecciones maliciosas en redes móviles españolas.",
    categoria: "ccn-cert",
    etiqueta: "Guía de Redacción",
    autor: "Ismael Recio Romero",
    cargoAutor: "Dirección Editorial · NOTICIASE 24 H",
    fechaPublicacion: "2026-12-09T08:30:00Z",
    fechaActualizacion: "2026-12-23T20:30:00Z",
    tiempoLectura: "5 min",
    imagen: "/og/guia-ciberseguridad-espana-2026.png",
    claves: [
      "Sustituye los códigos SMS por llaves de acceso (Passkeys) o aplicación autenticadora en banca y correo principal.",
      "Nunca instales archivos APK recibidos por mensajería ni pulses enlaces de paquetería, peajes o multas enviados por SMS.",
      "Ante dudas o incidentes en España, contacta con la línea oficial, gratuita y confidencial 017 de INCIBE."
    ],
    parrafos: [
      "Durante 2026, el fraude digital dirigido a ciudadanos y autónomos en España ha perfeccionado sus técnicas de suplantación: los mensajes masivos con errores ortográficos han sido reemplazados por campañas de smishing e inserción en hilos reales de SMS que imitan el identificador de entidades bancarias, la Agencia Tributaria, la DGT y empresas de mensajería.",
      "De acuerdo con los boletines preventivos del Instituto Nacional de Ciberseguridad (INCIBE) y del Centro Criptológico Nacional (CCN-CERT), el patrón más dañino combina urgencia psicológica —un cargo retenido o un bloqueo de cuenta— con dominios recién registrados que clonan al milímetro la pasarela de acceso.",
      "La defensa más eficaz en Android e iOS consiste en activar llaves criptográficas de acceso (Passkeys): a diferencia de un código SMS de seis dígitos que un atacante puede obtener mediante engaño telefónico o duplicado de tarjeta SIM, una Passkey verifica matemáticamente el dominio real antes de desbloquear la credencial.",
      "Complementariamente, revisar mensualmente las aplicaciones con permisos de accesibilidad o lectura de notificaciones y acudir escribiendo manualmente la dirección oficial del banco reduce de forma muy notable los intentos de intrusión doméstica."
    ],
    tabla: {
      caption: "Comparativa de niveles de protección para cuentas personales en España (2026)",
      headers: ["Método de protección", "Resistencia a phishing web", "Riesgo ante duplicado SIM", "Recomendación editorial"],
      rows: [
        ["Contraseña única sin 2FA", "Muy baja", "Crítico", "Descartar de inmediato"],
        ["Código por SMS tradicional", "Baja (vulnerable a webs clónicas)", "Alto", "Solo como respaldo secundario"],
        ["App Autenticadora (TOTP)", "Media-Alta", "Nulo", "Recomendado en redes y servicios"],
        ["Llave de acceso (Passkey / FIDO2)", "Máxima (valida el dominio real)", "Nulo", "Estándar óptimo para banca y correo"]
      ]
    },
    fuentes: [
      { nombre: "INCIBE — Línea de Ayuda 017 y Alertas", url: "https://www.incibe.es/" },
      { nombre: "CCN-CERT — Portal Oficial", url: "https://www.ccn-cert.cni.es/" }
    ]
  },
  {
    slug: "como-ahorrar-factura-luz-pvpc-2026",
    relacionadas: ["guia-medir-consumo-electrico-enchufe-inteligente-tapo-p110"],
    titulo: "Guía práctica de la tarifa PVPC en España: cómo leer las 24 horas de Red Eléctrica y ahorrar en tu factura de luz",
    resumen: "Análisis claro de los tramos horarios oficiales de Red Eléctrica (REData), ventanas solares y nocturnas y consejos verificados para desplazar consumos domésticos sin perder confort.",
    categoria: "renovables",
    etiqueta: "Energía y Hogar",
    autor: "Ismael Recio Romero",
    cargoAutor: "Dirección Editorial · NOTICIASE 24 H",
    fechaPublicacion: "2026-12-09T08:15:00Z",
    fechaActualizacion: "2026-12-23T20:30:00Z",
    tiempoLectura: "5 min",
    imagen: "/og/como-ahorrar-factura-luz-pvpc-2026.png",
    claves: [
      "Red Eléctrica publica cada tarde a partir de las 20:30 h los precios oficiales PVPC de las 24 horas del día siguiente.",
      "La ventana solar de mediodía (14:00–16:00 h) y la madrugada (02:00–05:00 h) concentran habitualmente los precios mínimos.",
      "Evitar electrodomésticos de resistencia térmica entre las 19:00 y las 22:00 h recorta de forma directa el término de energía."
    ],
    parrafos: [
      "El Precio Voluntario para el Pequeño Consumidor (PVPC) continúa siendo el termómetro diario del mercado eléctrico regulado en España para millones de hogares con contador inteligente y potencia contratada de hasta 10 kW.",
      "Gracias a la aportación creciente de generación solar fotovoltaica y eólica en la península, la curva horaria española presenta dos valles claros de ahorro: el tramo de madrugada (entre las 02:00 y las 05:00 h) y las horas centrales de radiación solar (entre las 13:00 y las 16:00 h), frente al pico vespertino que se concentra entre las 19:00 y las 22:00 h.",
      "En el panel diario de Luz PVPC de NOTICIASE 24 H conectamos directamente con los datos abiertos de Red Eléctrica (REData) convirtiendo el valor mayorista/regulado a euros por kilovatio hora (€/kWh) para que puedas identificar en cinco segundos la mejor hora para programar lavadora, lavavajillas, termo eléctrico o recarga de vehículo.",
      "Además del horario, ajustar la potencia contratada en tramos valle y punta a la demanda real de la vivienda permite ahorrar de forma fija todos los meses sin cambiar hábitos cotidianos."
    ],
    tabla: {
      caption: "Franjas orientativas de consumo doméstico en tarifa regulada PVPC",
      headers: ["Tramo habitual", "Horario orientativo (L-V)", "Impacto en recibo", "Uso doméstico recomendado"],
      rows: [
        ["Valle madrugada", "00:00 – 08:00 h", "Bajo / Muy bajo", "Termo programable, carga de vehículo eléctrico"],
        ["Ventana solar central", "13:00 – 16:00 h", "Bajo (alta fotovoltaica)", "Lavadora, lavavajillas y cocción eficiente"],
        ["Tramo llano", "08:00–10:00 y 16:00–18:00 h", "Moderado", "Teletrabajo e iluminación LED"],
        ["Punta vespertina", "19:00 – 22:00 h", "Máximo del día", "Evitar horno, secadora y calefacción resistiva"]
      ]
    },
    fuentes: [
      { nombre: "Red Eléctrica — REData Datos Abiertos", url: "https://www.ree.es/es/datos/apidatos" },
      { nombre: "CNMC — Comparador Oficial de Energía", url: "https://comparador.cnmc.gob.es/" }
    ]
  },
  {
    slug: "euribor-hipotecas-espana-guia-revision",
    titulo: "Euríbor e hipotecas en España: cómo se calcula tu cuota con la referencia oficial del Banco de España",
    resumen: "Explicación práctica de la revisión anual o semestral de hipotecas variables, publicación oficial en el BOE y criterios financieros para comparar tipo fijo, mixto y variable.",
    categoria: "inmobiliaria",
    etiqueta: "Vivienda y Bolsillo",
    autor: "Ismael Recio Romero",
    cargoAutor: "Dirección Editorial · NOTICIASE 24 H",
    fechaPublicacion: "2026-12-09T07:50:00Z",
    fechaActualizacion: "2026-12-23T20:30:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/euribor-hipotecas-espana-guia-revision.png",
    claves: [
      "La revisión hipotecaria no usa el dato diario aislado, sino la media mensual oficial confirmada por el Banco de España y publicada en el BOE.",
      "Tu nueva cuota depende de tres variables: capital pendiente, plazo restante y suma de Euríbor + diferencial pactado.",
      "Puedes simular al instante el cambio de tu mensualidad en nuestra herramienta gratuita /euribor-hoy sin introducir datos personales."
    ],
    parrafos: [
      "Para millones de familias con préstamo hipotecario a tipo variable o en el segundo tramo de una hipoteca mixta en España, cada décima de variación en el Euríbor a 12 meses se traduce en decenas de euros mensuales de ahorro o sobrecoste.",
      "Conviene distinguir entre la cotización diaria interbancaria y el índice hipotecario legal: al revisar una escritura, las entidades financieras aplican la media mensual oficial del mes anterior (o de dos meses antes, según cláusula contractual) certificada por el Banco de España y publicada en el Boletín Oficial del Estado.",
      "Bajo el sistema de amortización francés —el estándar casi universal en España—, los primeros años del préstamo concentran una mayor proporción de intereses sobre la cuota total. Por ello, una bajada del Euríbor reduce mucho más la cuota en una hipoteca firmada hace tres años que en una a la que restan pocos ejercicios de vencimiento.",
      "En nuestro panel /euribor-hoy hemos integrado una calculadora local sin registro conectada a la última referencia del Banco de España y a los tipos oficiales de divisas del Banco Central Europeo."
    ],
    tabla: {
      caption: "Impacto orientativo por cada 0,50 % de bajada del Euríbor (plazo restante 25 años)",
      headers: ["Capital pendiente", "Ahorro mensual aprox.", "Ahorro anual aprox.", "Perfil habitual"],
      rows: [
        ["100.000 €", "~26 € / mes", "~312 € / año", "Segunda revisión o vivienda media"],
        ["150.000 €", "~39 € / mes", "~468 € / año", "Hipoteca familiar estándar en España"],
        ["220.000 €", "~57 € / mes", "~684 € / año", "Grandes áreas metropolitanas"]
      ]
    },
    fuentes: [
      { nombre: "Banco de España — Tipos de referencia oficiales", url: "https://www.bde.es/" },
      { nombre: "Banco Central Europeo — Estadísticas Eurosistema", url: "https://www.ecb.europa.eu/" }
    ]
  },
  {
    slug: "mapa-carburantes-baratos-espana-miteco",
    titulo: "Precios de gasolina y diésel en España: cómo localizar las estaciones más económicas por provincia con datos oficiales MITECO",
    resumen: "Cómo funcionan los datos abiertos del Geoportal de Hidrocarburos del MITECO, por qué varían los precios entre provincias y cuánto ahorra al año elegir estación.",
    categoria: "motor",
    etiqueta: "Movilidad y Ahorro",
    autor: "Ismael Recio Romero",
    cargoAutor: "Dirección Editorial · NOTICIASE 24 H",
    fechaPublicacion: "2026-12-08T18:20:00Z",
    fechaActualizacion: "2026-12-23T20:30:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/mapa-carburantes-baratos-espana-miteco.png",
    claves: [
      "Todas las estaciones de servicio terrestres en España están obligadas a comunicar sus cambios de precio al Ministerio (MITECO).",
      "La diferencia entre repostar en autovía principal o en un polígono periurbano cercano supera con frecuencia los 14–18 céntimos por litro.",
      "Canarias, Ceuta y Melilla presentan precios netamente inferiores por su régimen fiscal específico (IGIC/IPSI frente a IVA)."
    ],
    parrafos: [
      "El gasto en combustible representa una de las partidas más sensibles para trabajadores desplazados, transportistas y familias en España. Sin embargo, dentro de un mismo municipio conviven diferencias superiores a 9 euros por cada depósito de 55 litros entre estaciones situadas a menos de diez minutos.",
      "El Ministerio para la Transición Ecológica y el Reto Demográfico (MITECO) mantiene una infraestructura pública ejemplar a través de su Geoportal de Hidrocarburos, donde las estaciones terrestres de todo el país reportan sus precios vigentes de Gasolina 95 E5, Gasóleo A y GLP.",
      "Al analizar las medias provinciales que publicamos a diario en /carburantes, se observan tres factores estructurales: la fiscalidad diferenciada en Canarias, el sobrecoste logístico insular en Illes Balears y la competencia de estaciones automatizadas en corredores industriales de Valencia, Murcia, Madrid y Andalucía.",
      "Seleccionar tu provincia en la franja superior de NOTICIASE 24 H te permite seguir a diario la evolución media oficial de tu zona sin compartir tu ubicación GPS con terceros."
    ],
    fuentes: [
      { nombre: "MITECO — Geoportal Oficial de Gasolineras", url: "https://geoportalgasolineras.es/" },
      { nombre: "DGT — Información de Tráfico e Incidencias", url: "https://www.dgt.es/" }
    ]
  },
  {
    slug: "guia-mini-pc-oficina-casa-nipogi-ak1plus",
    relacionadas: ["guia-tarjeta-microsd-que-comprar-netac-128gb"],
    titulo: "Guía para elegir un mini PC para casa u oficina: en qué fijarse y para quién no compensa, con el NiPoGi AK1PLUS como ejemplo",
    resumen: "Qué es un mini PC, para qué tareas sirve, qué datos de la ficha conviene contrastar antes de comprar y cuándo es mejor otra opción. Guía con un enlace de afiliado de Amazon; no hemos probado el equipo.",
    categoria: "tecnologia",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B099KMCT4X", nombre: "NiPoGi AK1PLUS (Intel N5030, 12 GB de RAM, 256 GB de SSD)" },
    fechaPublicacion: "2026-12-30T01:58:00Z",
    fechaActualizacion: "2026-12-30T01:58:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Un mini PC es un ordenador de sobremesa muy pequeño: sirve para ofimática, navegar, vídeo y tareas ligeras, no para juegos ni edición pesada.",
      "Antes de comprar, contrasta procesador, memoria RAM, tipo y tamaño de almacenamiento, salidas de vídeo, conexiones y garantía.",
      "No hemos probado el NiPoGi AK1PLUS: lo usamos solo como ejemplo, con datos de su ficha pública, y esa ficha tiene incoherencias que debes revisar."
    ],
    parrafos: [
      "Un mini PC es un ordenador de sobremesa reducido a su mínima expresión: cabe en la palma de la mano, se conecta a una pantalla por HDMI o DisplayPort y se maneja con teclado y ratón como cualquier torre. Su atractivo es práctico. Ocupa poco, consume poco y suele costar menos que un portátil de prestaciones parecidas. Su límite también es claro: la refrigeración y la potencia están pensadas para tareas ligeras, no para el uso intensivo.",
      "Sirve bien para ofimática, navegación con varias pestañas, videollamadas, reproducción de vídeo, clases en línea o como equipo secundario para un negocio pequeño, un punto de información o un televisor que haga de pantalla. No es la mejor opción si vas a jugar, editar vídeo, trabajar con diseño 3D o ejecutar máquinas virtuales pesadas. Para eso necesitas procesadores y gráficos de gama muy superior, y entonces un mini PC potente cuesta casi lo mismo que un equipo convencional.",
      "La primera cifra que conviene mirar es el procesador. En equipos de este tipo es habitual encontrar procesadores de bajo consumo de Intel de la gama Pentium o Celeron, pensados para gastar poca energía y generar poco calor. Sacan adelante tareas cotidianas, pero se quedan cortos con programas exigentes o con muchas aplicaciones abiertas a la vez. Compara siempre el modelo exacto del procesador, no solo la marca, y busca su ficha en la web del fabricante.",
      "La segunda cifra es la memoria RAM y el almacenamiento. Para usar Windows 11 con soltura, 8 GB es un mínimo razonable y 16 GB da más margen. Un SSD de 256 GB basta para el sistema y los programas, pero se llena pronto si guardas fotos y vídeos. Comprueba si el equipo tiene una ranura libre para ampliar el disco y qué tipo de unidad admite, porque no todas las ranuras M.2 aceptan los mismos modelos.",
      "Después revisa las conexiones. Cuenta cuántos puertos USB hay y de qué tipo, si tiene salidas de vídeo suficientes para el número de pantallas que quieres usar, qué resolución y frecuencia admite cada una, si incluye conexión de red por cable además de wifi y qué versión de wifi y de Bluetooth lleva. Un wifi antiguo puede limitar la velocidad de tu conexión aunque tu fibra sea rápida.",
      "Por último, mira la garantía y quién vende el producto. Pregunta si es el propio fabricante, Amazon o un vendedor externo, qué plazo de garantía ofrece y cómo se gestiona una devolución. En la Unión Europea tienes derecho a la garantía legal de dos años en productos nuevos, pero conviene saber ante quién se reclama.",
      "Un ejemplo de lo que decimos es el NiPoGi AK1PLUS en la versión con Intel N5030, 12 GB de RAM y 256 GB de SSD que aparece en Amazon con el enlace de esta guía. Según la ficha pública, es un mini PC con procesador Intel N5030 de cuatro núcleos, gráficos Intel UHD 605, Windows 11 Pro preinstalado, ranura M.2 para ampliar el almacenamiento, conexión de red por cable, wifi de doble banda y Bluetooth. Lo decimos con prudencia: son datos del fabricante y del vendedor, no mediciones nuestras.",
      "Hay además detalles de esa ficha que no cuadran entre sí. Por ejemplo, el peso, las dimensiones y el consumo eléctrico que se indican no son los mismos en todos los apartados, y se mencionan distintos números de puertos. Esto no demuestra que el producto sea malo, pero es exactamente el tipo de incoherencia que debes aclarar antes de comprar: lee la ficha completa, las preguntas y respuestas y las condiciones de garantía, y escribe al vendedor si algo no queda claro.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto, porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales y porque cambian a menudo. Para ver el precio y la disponibilidad actuales, consulta la ficha en Amazon. Antes de decidir, compara con otras opciones del mismo rango, incluidos portátiles económicos y equipos reacondicionados, que a veces ofrecen más potencia por el mismo dinero."
    ],
    tabla: {
      caption: "Qué comprobar antes de comprar un mini PC (lista orientativa)",
      headers: ["Aspecto", "Qué mirar", "Por qué importa"],
      rows: [
        ["Procesador", "Modelo exacto y su ficha oficial", "Marca el rendimiento real en tareas diarias"],
        ["Memoria RAM", "Cantidad, tipo y si se puede ampliar", "Con poca RAM, Windows 11 va justo"],
        ["Almacenamiento", "Tipo (SSD), capacidad y ranura libre", "Define cuánto puedes guardar y ampliar"],
        ["Salidas de vídeo", "Número, tipo y resolución máxima", "Determina cuántas pantallas y con qué calidad"],
        ["Conexiones", "USB, red por cable, versión de wifi y Bluetooth", "Evita cuellos de botella y adaptadores"],
        ["Garantía y vendedor", "Plazo, quién responde y devoluciones", "Facilita reclamar si hay un problema"]
      ]
    },
    fuentes: []
  },
  {
    slug: "guia-tarjeta-microsd-que-comprar-netac-128gb",
    relacionadas: ["guia-mini-pc-oficina-casa-nipogi-ak1plus"],
    titulo: "Guía para elegir una tarjeta microSD: capacidad, clases de velocidad y cómo evitar falsificaciones, con la Netac de 128 GB como ejemplo",
    resumen: "Qué significan U3, V30 y A1, cuánta capacidad necesitas para móvil, cámara, dron o consola y cómo comprobar que una tarjeta es auténtica. Guía con un enlace de afiliado de Amazon; no hemos probado la tarjeta.",
    categoria: "tecnologia",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B0833WZ8NT", nombre: "Netac microSDXC de 128 GB (U3, V30, A1)" },
    fechaPublicacion: "2026-12-30T02:20:00Z",
    fechaActualizacion: "2026-12-30T02:20:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "La capacidad (GB) y la velocidad son cosas distintas: una tarjeta grande puede ser lenta para grabar vídeo.",
      "Para vídeo en 4K suele pedirse como mínimo clase U3 o V30; la clase A1 o A2 importa si vas a instalar aplicaciones en la tarjeta.",
      "Compra a vendedores fiables y comprueba la capacidad real al recibirla: las tarjetas falsificadas existen."
    ],
    parrafos: [
      "Una tarjeta microSD es la memoria extraíble que usan móviles con ranura, tabletas, cámaras de acción, drones, videoconsolas portátiles y cámaras de vigilancia. Elegir bien importa más de lo que parece: una tarjeta lenta provoca vídeos entrecortados o errores de grabación, y una falsificada puede perder fotos sin avisar. Estos son los criterios que conviene comprobar antes de comprar.",
      "El primer dato es la capacidad. Las tarjetas se venden en tamaños como 32, 64, 128 o 256 GB. Con 64 GB tienes espacio para unas cuantas horas de vídeo Full HD, pero si grabas en 4K o guardas muchas fotos, 128 GB ofrece más margen. Elige también según el dispositivo: cada aparato admite un máximo, y conviene mirarlo en su manual antes de comprar una tarjeta grande. Las tarjetas de más de 32 GB se llaman microSDXC y suelen venir formateadas en exFAT.",
      "El segundo dato es la velocidad, y aquí hay varias etiquetas que se mezclan. La clase de velocidad (el número dentro de una C, por ejemplo Clase 10) indica una escritura mínima sostenida de 10 MB/s. La clase UHS (U1 o U3) asegura 10 o 30 MB/s de escritura mínima. La clase de vídeo (V30, por ejemplo) garantiza 30 MB/s para grabar vídeo de alta resolución. Para grabar en 4K con una cámara o un dron suele recomendarse al menos U3 o V30.",
      "El tercer dato es la clase de aplicaciones, A1 o A2. Mide la capacidad de la tarjeta para ejecutar programas, es decir, la rapidez con que lee y escribe pequeños archivos. Solo es relevante si vas a instalar juegos o aplicaciones en la tarjeta, como en una videoconsola portátil o en un móvil Android que lo permita. Si solo vas a guardar fotos y vídeo, no es lo más importante.",
      "Fíjate además en que la velocidad que anuncia el fabricante suele ser de lectura, mientras que para grabar importa la de escritura. Es normal que la lectura anunciada sea mucho mayor que la escritura. Los fabricantes indican que esas cifras proceden de pruebas internas y que el resultado real depende del dispositivo y de las condiciones de uso.",
      "Un ejemplo es la Netac microSDXC de 128 GB que enlazamos con esta guía. Según la ficha pública en Amazon, es una tarjeta con interfaz UHS-I, clases U3, V30 y A1, y una lectura de hasta 100 MB/s y una escritura anunciada de 30 MB/s, pensada para móviles, tabletas, cámaras de acción, drones y la Nintendo Switch. Son datos del fabricante y del vendedor, no mediciones nuestras. Existen otras capacidades de la misma tarjeta en la ficha.",
      "Para evitar falsificaciones, compra a un vendedor fiable y fíjate en si lo vende el propio fabricante, Amazon u otro vendedor. Al recibirla, comprueba que la capacidad que muestra tu dispositivo se parece a la anunciada y haz una prueba con un programa de verificación antes de guardar fotos importantes. Si el precio es mucho más bajo que el de tarjetas equivalentes, desconfía. Y haz copias de seguridad: ninguna tarjeta es un almacén permanente.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto, porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales y porque cambian a menudo. Consúltalos en la ficha de Amazon antes de comprar."
    ],
    tabla: {
      caption: "Resumen de las etiquetas de velocidad de las tarjetas microSD",
      headers: ["Etiqueta", "Qué indica", "Cuándo importa"],
      rows: [
        ["Clase 10", "Escritura mínima sostenida de 10 MB/s", "Fotos y vídeo Full HD básico"],
        ["U1 / U3", "Escritura mínima de 10 / 30 MB/s (UHS)", "U3 para vídeo en 4K"],
        ["V30", "Escritura mínima de 30 MB/s para vídeo", "Cámaras de acción y drones"],
        ["A1 / A2", "Rendimiento al ejecutar aplicaciones", "Consolas portátiles y apps en la tarjeta"]
      ]
    },
    fuentes: []
  },
  {
    slug: "guia-suscripciones-amazon-prime-audible-kindle-musica",
    titulo: "Suscripciones de Amazon: qué ofrecen Prime, Audible, Kindle Unlimited y Amazon Music, cómo probarlas y cómo evitar cobros que no quieres",
    resumen: "Guía para decidir si te compensa una suscripción de Amazon, qué comprobar en una prueba gratuita, cómo cancelar a tiempo y qué alternativas gratuitas existen. Contiene enlaces de afiliado de Amazon.",
    categoria: "tecnologia",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía con enlaces de afiliado · redactada con ayuda de IA, sin prueba de los servicios",
    sinPersona: true,
    promos: ["prime", "pruebaPrimero", "video", "audible", "kindle", "musica", "estudiantes", "boda", "nacimiento"],
    fechaPublicacion: "2026-12-30T02:50:00Z",
    fechaActualizacion: "2026-12-30T02:50:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Antes de suscribirte, decide qué vas a usar de verdad: series, libros, audiolibros, música o envíos.",
      "Si hay prueba gratuita, apunta la fecha de fin el mismo día y cancela con antelación si no quieres seguir.",
      "Condiciones, precios y pruebas los fija Amazon y cambian: compruébalos en su página antes de aceptar."
    ],
    parrafos: [
      "Amazon ofrece varios servicios de suscripción que se contratan por separado o agrupados: Prime, Prime Video, Audible, Kindle Unlimited, Amazon Music Unlimited y Prime Student. Cada uno cubre un uso distinto, y lo que más suele fallar no es el servicio, sino contratarlo sin pensar si lo aprovecharás. Esta guía te ayuda a decidir y a evitar sorpresas en la factura.",
      "Amazon Prime agrupa ventajas de compra, como envíos más rápidos en productos que lo admiten, con otros servicios como Prime Video. Tiene sentido si compras con frecuencia en Amazon o ya ibas a pagar por alguno de los servicios incluidos. Si solo compras de vez en cuando, haz la cuenta de cuántos pedidos al año te ahorrarían gastos de envío antes de suscribirte.",
      "Prime Video es el servicio de series y películas. Fíjate en que parte del catálogo puede requerir un pago aparte o contratar canales adicionales, y que lo disponible cambia con el tiempo. Antes de contratar, comprueba si lo que quieres ver está incluido en tu suscripción.",
      "Audible es la plataforma de audiolibros. Es útil si lees poco por falta de tiempo pero escuchas en trayectos o tareas domésticas. Kindle Unlimited funciona como una biblioteca de libros electrónicos por suscripción: compensa si lees mucho y los títulos que te interesan están en el catálogo, no si buscas una novedad concreta. Amazon Music Unlimited es el servicio de música a la carta, comparable a otros del mercado.",
      "Prime Student es una modalidad pensada para estudiantes que cumplan los requisitos que Amazon establece. Si lo eres, compara sus condiciones con las de la suscripción general antes de elegir. Amazon ofrece además una variante llamada «Prime: prueba primero, paga después», pensada para quien quiere probar el servicio con un pedido antes de pagar la primera vez; revisa en su página cómo funciona y qué condiciones tiene.",
      "Amazon también tiene listas de bodas y de nacimiento. No son suscripciones, sino herramientas para que familiares y amigos te regalen lo que de verdad necesitas. Pueden ser prácticas si vas a casarte o vas a tener un bebé: revisa en cada página qué ventajas ofrece, qué artículos admite y los plazos que fija Amazon.",
      "Si Amazon ofrece una prueba gratuita, aprovéchala con cabeza. Normalmente exige un método de pago y, al terminar la prueba, la suscripción pasa a ser de pago salvo que la canceles antes. Anota en el calendario la fecha de fin, con un aviso un par de días antes, y comprueba en tu cuenta de Amazon cómo cancelar. Ten en cuenta que las pruebas suelen estar limitadas a clientes que no las hayan usado antes.",
      "Conviene revisar también las suscripciones que ya tienes. Entra de vez en cuando en tu cuenta, en el apartado de suscripciones y pagos, y cancela las que no uses. Si cancelas, en general conservas el servicio hasta el final del periodo ya pagado, pero confirma las condiciones exactas en la propia página de Amazon.",
      "Existen alternativas gratuitas que merece la pena conocer antes de pagar. En España, las bibliotecas públicas ofrecen préstamo digital de libros electrónicos y audiolibros mediante el servicio eBiblio, y RTVE Play permite ver gratis buena parte de la programación de la televisión pública. No sustituyen a todos los servicios de pago, pero cubren muchas necesidades.",
      "Los enlaces de esta guía son de afiliado: si contratas un servicio desde ellos, NOTICIASE puede recibir una comisión sin coste extra para ti. No incluimos precios ni condiciones concretas porque los fija Amazon y cambian, y no hemos probado los servicios. Decide siempre con las condiciones que veas en la página de Amazon."
    ],
    tabla: {
      caption: "Qué cubre cada suscripción de Amazon y qué comprobar (orientativo)",
      headers: ["Servicio", "Para qué sirve", "Qué comprobar antes"],
      rows: [
        ["Amazon Prime", "Ventajas de compra y otros servicios incluidos", "Cuántos pedidos al año haces"],
        ["Prime Video", "Series y películas", "Si lo que quieres ver está incluido"],
        ["Audible", "Audiolibros", "Si escuchas con regularidad"],
        ["Kindle Unlimited", "Libros electrónicos por suscripción", "Si el catálogo tiene tus lecturas"],
        ["Amazon Music Unlimited", "Música a la carta", "Si ya pagas otro servicio de música"],
        ["Prime Student", "Modalidad para estudiantes", "Si cumples los requisitos"],
        ["Prime: prueba primero, paga después", "Probar con un pedido antes del primer pago", "Condiciones en la página de Amazon"],
        ["Lista de bodas o de nacimiento", "Recibir regalos que necesitas", "Qué admite y qué plazos tiene"]
      ]
    },
    fuentes: []
  },
  {
    slug: "guia-medir-consumo-electrico-enchufe-inteligente-tapo-p110",
    relacionadas: ["como-ahorrar-factura-luz-pvpc-2026"],
    titulo: "Cómo saber cuánto gasta cada aparato en casa: guía para medir el consumo eléctrico con un enchufe inteligente, con el Tapo P110 como ejemplo",
    resumen: "Cómo calcular el coste de un aparato en kWh, qué mide un enchufe con medidor de consumo, qué límites tiene y cómo usarlo junto a las horas baratas de la tarifa PVPC. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    categoria: "renovables",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B09BFT7NZJ", nombre: "TP-Link Tapo P110, enchufe inteligente wifi con medición de consumo" },
    fechaPublicacion: "2026-12-30T03:10:00Z",
    fechaActualizacion: "2026-12-30T03:10:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "El coste de un aparato se calcula con su potencia (W), las horas de uso y el precio del kWh.",
      "Un enchufe con medidor muestra cuánto consume un aparato concreto, incluido el que parece apagado (consumo en espera).",
      "No conectes aparatos de mucha potencia sin comprobar el límite del enchufe en su ficha y en su etiqueta."
    ],
    parrafos: [
      "La factura de la luz se compone de potencia contratada y de energía consumida, y esta última se mide en kilovatios hora (kWh). Saber qué aparatos consumen más es el primer paso para reducirla, y la manera más directa es medirlos. Un enchufe inteligente con medidor de consumo se coloca entre la toma de pared y el aparato, y muestra en una aplicación cuánta energía gasta.",
      "Antes de medir, conviene entender el cálculo. Un aparato de 100 vatios (W) encendido durante 10 horas consume 1.000 vatios hora, es decir, 1 kWh. La fórmula es potencia en vatios multiplicada por las horas de uso y dividida entre 1.000. Si multiplicas el resultado por el precio del kWh que figura en tu factura, obtienes el coste. Con un medidor no tienes que adivinar la potencia ni las horas: te da el dato real.",
      "Los candidatos habituales para medir son los aparatos que pasan mucho tiempo enchufados: televisor y decodificador, ordenador y monitor, router, cargadores, consola, nevera pequeña, deshumidificador o el termo eléctrico en una toma accesible. También sirve para detectar el consumo en espera, la energía que gastan algunos aparatos aunque parezcan apagados. Si un aparato se usa poco, quizá compense desenchufarlo del todo.",
      "El segundo uso es programar. Estos enchufes permiten encender y apagar el aparato a una hora concreta desde el móvil. En la tarifa regulada PVPC el precio cambia cada hora, y en la tarifa 2.0TD hay tres periodos, punta, llano y valle, con el valle por la noche y todo el día en fines de semana y festivos nacionales. Si puedes retrasar un consumo flexible, como cargar un aparato, a las horas más baratas, reduces el coste. Consulta la guía del PVPC de esta web para ver cómo leer los precios horarios.",
      "Ahora, un ejemplo. El TP-Link Tapo P110 que enlazamos con esta guía se presenta, según su ficha pública en Amazon, como un enchufe inteligente wifi con medición de consumo y control por aplicación y por voz. Son datos del vendedor, no mediciones nuestras. Existen otros modelos similares de distintas marcas, y la medición de consumo de los enchufes de este tipo es orientativa, no un contador homologado como el de tu vivienda.",
      "Hay límites que conviene respetar. Cada enchufe soporta una potencia máxima, que figura en su ficha y en su etiqueta, y no debes superarla. Los aparatos que producen calor, como estufas, radiadores, hornos o planchas, consumen mucho y requieren especial cuidado: comprueba la potencia del aparato y la del enchufe antes de conectarlos y no uses alargadores en cadena. Si tienes dudas, consulta a un electricista.",
      "Comprueba también la compatibilidad. Los enchufes inteligentes necesitan conexión wifi, una aplicación en el móvil y, a veces, una cuenta de usuario. Si no quieres que el fabricante gestione una cuenta tuya, revisa antes su política de privacidad. Y recuerda que un enchufe que está siempre conectado también consume algo de energía.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto, porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales y porque cambian a menudo. Consulta la ficha de Amazon antes de comprar y compara con otros modelos."
    ],
    tabla: {
      caption: "Ejemplo de cálculo del coste de un aparato (precio del kWh supuesto de 0,15 €; el tuyo figura en tu factura)",
      headers: ["Aparato (ejemplo)", "Potencia", "Uso", "Energía", "Coste aprox."],
      rows: [
        ["Televisor", "100 W", "4 h al día durante 30 días", "12 kWh", "1,80 €"],
        ["Ordenador de sobremesa", "150 W", "6 h al día durante 30 días", "27 kWh", "4,05 €"],
        ["Router", "10 W", "24 h al día durante 30 días", "7,2 kWh", "1,08 €"]
      ]
    },
    fuentes: []
  },
  {
    slug: "guia-llave-seguridad-fido2-yubico-security-key-nfc",
    relacionadas: ["guia-ciberseguridad-espana-2026"],
    titulo: "Llave de seguridad FIDO2: qué es, cuándo compensa y cómo usarla para proteger tu correo y tu banca, con la Yubico Security Key NFC como ejemplo",
    resumen: "Qué es una llave de seguridad física, en qué se diferencia de una llave de acceso (passkey) en el móvil, qué comprobar antes de comprar y por qué conviene tener una de respaldo. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    categoria: "ccn-cert",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B0BVNPWPCN", nombre: "Yubico Security Key NFC (FIDO U2F/FIDO2)" },
    fechaPublicacion: "2026-12-30T03:30:00Z",
    fechaActualizacion: "2026-12-30T03:30:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Una llave de seguridad es un dispositivo físico que confirma que eres tú al iniciar sesión, y no se puede robar por phishing como una contraseña o un código por SMS.",
      "No todos los servicios la admiten: comprueba que tu correo, tu banca y tus redes ofrecen llaves de seguridad o llaves de acceso.",
      "Compra siempre dos y regístralas en cada cuenta: si pierdes la única llave, puedes quedarte fuera."
    ],
    parrafos: [
      "Las contraseñas se filtran, se adivinan y se roban con páginas falsas. Los códigos por SMS mejoran la situación, pero un atacante puede engañarte para que se los des o duplicar tu tarjeta SIM. Por eso los organismos de ciberseguridad recomiendan métodos más resistentes, como las llaves de seguridad físicas y las llaves de acceso. Esta guía explica qué es una llave de seguridad y cuándo merece la pena comprar una.",
      "Una llave de seguridad es un pequeño dispositivo que se conecta por USB o se acerca al móvil por NFC. Cuando inicias sesión en un servicio compatible, el servicio te pide que la toques o la acerques. La clave está en que la llave comprueba la dirección real de la web: si te llega un enlace a una página falsa que imita a tu banco, la llave no responde, porque el dominio no coincide. Es la razón por la que resiste mucho mejor el phishing.",
      "El estándar que usan estas llaves se llama FIDO2, y su antecesor, U2F. Es un estándar abierto, con lo que una misma llave puede funcionar en servicios de distintos fabricantes. Las llaves de acceso (passkeys) son la evolución del mismo sistema: suelen guardarse en tu móvil u ordenador y se desbloquean con tu huella, tu cara o tu PIN. Una llave física es una alternativa independiente de tu móvil, útil si quieres una protección extra para tu cuenta de correo, que es la puerta de entrada a casi todo lo demás.",
      "Antes de comprar, comprueba tres cosas. Primero, la compatibilidad de los servicios que más te importan: mira en los ajustes de seguridad de tu correo, tu banca y tus redes si admiten llaves de seguridad. Segundo, la conexión: USB-A, USB-C o NFC, según el móvil y el ordenador que uses. Tercero, el estándar que soporta, que debe figurar en la ficha como FIDO2 o FIDO U2F.",
      "Un ejemplo es la Yubico Security Key NFC que enlazamos con esta guía. Según el título de su ficha pública en Amazon, es una llave de seguridad para la autenticación de dos factores con conexión por USB-A o NFC y certificación FIDO U2F y FIDO2. Son datos del vendedor, no una prueba nuestra. Si tu ordenador solo tiene puertos USB-C, mira si necesitas otra versión o un adaptador.",
      "Compra siempre dos llaves y registra ambas en cada cuenta importante. Guarda una de respaldo en un lugar seguro. Muchos servicios ofrecen además códigos de recuperación de un solo uso: guárdalos también fuera del ordenador. Perder la única llave sin alternativa de recuperación puede dejarte fuera de la cuenta.",
      "Una llave no te protege de todo. No sustituye a mantener el sistema actualizado ni a desconfiar de mensajes sospechosos, y no evita que instales una aplicación maliciosa. Si sospechas de un fraude en España, puedes llamar a la línea gratuita y confidencial 017 de INCIBE. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha de Amazon antes de comprar."
    ],
    tabla: {
      caption: "Comparativa orientativa de métodos de verificación en dos pasos",
      headers: ["Método", "Resistencia al phishing", "Depende del móvil", "Observación"],
      rows: [
        ["Código por SMS", "Baja", "Sí", "Mejor que nada, pero vulnerable a engaños y a duplicado de SIM"],
        ["Aplicación autenticadora", "Media", "Sí", "No depende de la red móvil"],
        ["Llave de acceso (passkey)", "Alta", "Normalmente", "Se desbloquea con huella, cara o PIN"],
        ["Llave de seguridad física", "Alta", "No", "Conviene tener una de respaldo"]
      ]
    },
    fuentes: [
      { nombre: "INCIBE — Línea de Ayuda 017", url: "https://www.incibe.es/" }
    ]
  },
  {
    slug: "guia-radio-emergencia-manivela-solar-apagon",
    relacionadas: ["como-ahorrar-factura-luz-pvpc-2026"],
    titulo: "Kit para un apagón: por qué una radio de emergencia con manivela y carga solar es la pieza clave y qué comprobar antes de comprarla",
    resumen: "Qué material conviene tener en casa ante un corte de luz prolongado, por qué la radio es esencial cuando fallan el móvil y el wifi, y qué comprobar en una radio de manivela con carga solar. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    categoria: "renovables",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B0FXG5B618", nombre: "Gemmac, linterna y radio de emergencia con manivela y carga solar" },
    fechaPublicacion: "2026-12-30T03:35:00Z",
    fechaActualizacion: "2026-12-30T03:35:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Cuando falla la luz también fallan el wifi y, a menudo, la cobertura móvil: una radio autónoma sigue informando.",
      "Elige una radio que funcione con manivela, carga solar y USB, y con una linterna incorporada.",
      "Una radio de emergencia no sustituye al kit completo: añade agua, medicamentos, pilas y copias de documentos."
    ],
    parrafos: [
      "Un corte de electricidad prolongado deja sin servicio a casi todo lo que usamos para informarnos: el router, la televisión y, con el paso de las horas, también las redes móviles. El apagón del 28 de abril de 2025, que afectó a gran parte de la península ibérica, mostró lo rápido que se complica la comunicación cuando falla la red eléctrica, y muchas personas siguieron las noticias por radio. De ahí la utilidad de tener en casa una radio que no dependa de la corriente.",
      "Las autoridades de protección civil recomiendan preparar un kit básico de emergencia con material para algunos días. Suelen incluirse agua, comida que no requiera cocinado, linterna, pilas, botiquín, medicamentos habituales, copia de los documentos importantes y una radio a pilas o de manivela. La radio es la pieza que te permite saber qué ocurre y qué indican los servicios de emergencia sin necesitar cobertura de datos.",
      "Una radio de emergencia moderna combina varias formas de alimentación: una manivela que genera energía al girarla, un pequeño panel solar y un puerto USB para cargarla desde la red cuando hay corriente. Muchas incorporan además linterna LED y a veces una función de carga del móvil. Conviene comprobar qué combina el modelo que te interesa y no fiarte de una sola vía de carga.",
      "Fíjate en las bandas que sintoniza. Para seguir la información local suelen bastar las emisoras de FM y de onda media (AM); algunas añaden onda corta. En una emergencia, las emisoras públicas y de ámbito nacional transmiten avisos oficiales, y puedes consultar de antemano qué frecuencias tienes en tu zona para dejarlas anotadas.",
      "Comprueba también la autonomía de la batería, cuántos minutos de uso da una carga completa y cuánto cuesta cargarla a manivela. Las cifras de los fabricantes son orientativas y dependen de las condiciones. Revisa si la batería es sustituible, si la radio resiste el agua y el polvo y si es cómoda de usar con una mano. Las reseñas de clientes ayudan a detectar fallos habituales, aunque aquí no podemos reproducirlas.",
      "Un ejemplo es la radio-linterna Gemmac que enlazamos con esta guía. Según el título de su ficha pública en Amazon, es una linterna solar y radio de emergencia con manivela, pequeña y portátil, que sintoniza FM, AM y onda corta. Son datos del vendedor, no una prueba nuestra: revisa en la ficha qué otras funciones incluye antes de decidir.",
      "Si compras una, pruébala al recibirla y guárdala en un lugar accesible junto al resto del kit. Cárgala de vez en cuando para que la batería no se degrade y revisa cada pocos meses que todo funciona. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha de Amazon antes de comprar."
    ],
    tabla: {
      caption: "Lista orientativa para un kit básico ante un corte de luz",
      headers: ["Elemento", "Para qué sirve", "Consejo"],
      rows: [
        ["Radio de manivela o a pilas", "Seguir la información oficial sin red", "Anota las frecuencias de tu zona"],
        ["Linterna y pilas de repuesto", "Moverte con seguridad", "Evita velas por riesgo de incendio"],
        ["Agua y comida sin cocinado", "Cubrir varios días", "Revisa las caducidades"],
        ["Botiquín y medicación", "Atender necesidades básicas", "Guarda una copia de las recetas"],
        ["Batería externa del móvil", "Mantener una comunicación mínima", "Cárgala de forma periódica"]
      ]
    },
    fuentes: []
  },
  {
    slug: "guia-regleta-interruptor-proteccion-sobretensiones-standby",
    relacionadas: ["como-ahorrar-factura-luz-pvpc-2026", "guia-medir-consumo-electrico-enchufe-inteligente-tapo-p110"],
    titulo: "Regleta con interruptor y protección contra sobretensiones: cómo cortar el consumo en espera y proteger tus aparatos, con la Brennenstuhl Eco-Line como ejemplo",
    resumen: "Qué es el consumo en espera, cuánto puede importar de verdad, qué comprobar al elegir una regleta con interruptor y protección contra sobretensiones y qué no debes enchufar a ella. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    categoria: "renovables",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B002OJYK5G", nombre: "Brennenstuhl Eco-Line, regleta de 6 tomas con protección contra sobretensiones" },
    fechaPublicacion: "2026-12-31T03:50:00Z",
    fechaActualizacion: "2026-12-31T03:50:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Muchos aparatos siguen consumiendo apagados con el piloto encendido: una regleta con interruptor permite cortarlos todos de una vez.",
      "El ahorro depende de lo que tengas conectado; mídelo antes de comprar nada para no esperar más de lo real.",
      "Una regleta con protección contra sobretensiones ayuda ante picos, pero no sustituye a la protección de la instalación ni sirve para aparatos de mucha potencia."
    ],
    parrafos: [
      "En muchos hogares hay un rincón donde conviven el televisor, la consola, el reproductor, el router y los cargadores, casi siempre apagados con un piloto encendido. Ese consumo en espera es pequeño aparato a aparato, pero funciona las 24 horas del día todo el año. Esta guía explica cómo comprobar si te importa y qué comprobar al elegir una regleta con interruptor y protección contra sobretensiones.",
      "El consumo en espera es la electricidad que gasta un aparato que parece apagado: un televisor que espera el mando, un cargador enchufado sin móvil, una consola en reposo o un decodificador que nunca se apaga. Cada uno ronda cifras muy pequeñas, que varían mucho según el modelo y su antigüedad. Lo útil no es fiarse de una media, sino medir tu caso. Con un medidor de consumo o un enchufe inteligente con medición, como el que repasamos en otra guía de esta web, puedes ver cuántos vatios gasta cada aparato en espera y calcular lo que supone al mes con tu tarifa.",
      "Si el resultado es relevante, una regleta con interruptor general es la solución más sencilla y barata. Con un solo gesto cortas la alimentación de todo lo que cuelga de ella y evitas tener que desenchufar cada aparato. Hay dos detalles que conviene mirar. Primero, que el interruptor sea bipolar, es decir, que corte tanto la fase como el neutro, y que esté iluminado para saber si la regleta está activa. Segundo, que no apagues aparatos que necesitan estar siempre encendidos, como el router, un grabador o un equipo que se actualiza de noche.",
      "La protección contra sobretensiones es un extra que no todas las regletas incluyen. Se trata de un componente que desvía a tierra parte de un pico de tensión, como los que pueden producirse en una tormenta o por una incidencia en la red, para que llegue atenuado a tus aparatos. Su capacidad se expresa en una corriente máxima de descarga, en amperios o kiloamperios. Una cifra más alta indica una protección más robusta, pero no es una garantía absoluta: un rayo cercano puede dañar cualquier equipo, y estos componentes se desgastan con cada pico que absorben.",
      "Un ejemplo es la Brennenstuhl Eco-Line que enlazamos con esta guía. Según el título y la ficha pública de Amazon, es una regleta de 6 tomas con cable de 1,5 metros, interruptor iluminado, protección contra sobretensiones de hasta 13.500 A y tomas dispuestas a 45 grados para admitir enchufes angulares. Son datos del vendedor, no una prueba nuestra. Comprueba en la ficha que estás eligiendo una unidad y no un paquete de varias, porque Amazon ofrece variantes distintas del mismo modelo.",
      "También conviene recordar los límites de cualquier regleta. Mira la potencia máxima que admite, normalmente 3.680 W a 16 A, y no conectes a ella aparatos de mucha potencia como radiadores, hornos, calefactores o aires acondicionados, que deben ir a una toma de pared. Evita encadenar una regleta a otra, no la dejes bajo una alfombra o un mueble y sustitúyela si notas calor, olor a quemado o la carcasa deformada.",
      "Si en tu casa hay tormentas frecuentes o aparatos delicados, valora también preguntar a un instalador por protecciones en el cuadro eléctrico, que protegen toda la vivienda. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha de Amazon antes de comprar."
    ],
    tabla: {
      caption: "Qué conviene conectar o no a una regleta con interruptor",
      headers: ["Aparato", "¿Va bien en la regleta?", "Observación"],
      rows: [
        ["Televisor, consola y decodificador", "Sí", "Cortar el interruptor elimina el consumo en espera"],
        ["Cargadores y ordenador de sobremesa", "Sí", "Comprueba que no estén en plena carga o actualización"],
        ["Router y grabador", "Mejor no apagarlos", "Necesitan conexión continua"],
        ["Radiador, horno o aire acondicionado", "No", "Conéctalos a una toma de pared"]
      ]
    },
    fuentes: []
  },
  {
    slug: "guia-router-wifi-6-como-elegir-tp-link-archer-ax55",
    relacionadas: ["guia-ciberseguridad-espana-2026", "guia-llave-seguridad-fido2-yubico-security-key-nfc"],
    titulo: "Router wifi 6: cómo elegir uno para casa y configurarlo con seguridad, con el TP-Link Archer AX55 como ejemplo",
    resumen: "Qué aporta el wifi 6, qué mirar antes de cambiar de router, cómo asegurar la red doméstica con unos pocos ajustes y cuándo no hace falta comprar nada. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    categoria: "ccn-cert",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B09BMXXW6N", nombre: "TP-Link Archer AX55, router wifi 6 AX3000 de doble banda" },
    fechaPublicacion: "2026-12-31T03:55:00Z",
    fechaActualizacion: "2026-12-31T03:55:00Z",
    tiempoLectura: "5 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Antes de comprar, comprueba si el problema es el router o la cobertura: a veces basta con recolocarlo o con un repetidor.",
      "Un router wifi 6 de doble banda sirve para la mayoría de hogares; no necesitas pagar más por velocidades que tu conexión no alcanza.",
      "Cambiar la contraseña de administración, usar WPA2 o WPA3 y actualizar el firmware importa más que la marca."
    ],
    parrafos: [
      "El router es la puerta de entrada de todo lo que haces en internet en casa, y casi nadie lo toca desde que lo instala el operador. Cambiarlo puede mejorar la cobertura y la estabilidad, pero también puede ser un gasto innecesario. Esta guía ayuda a decidir si te hace falta, qué mirar al elegir uno y cómo dejar la red razonablemente protegida.",
      "Lo primero es identificar el problema. Si la conexión va lenta solo en una habitación lejana, probablemente sea un problema de cobertura y no de velocidad contratada. Prueba a colocar el router en una zona central y elevada, lejos de microondas y de paredes gruesas, antes de cambiar nada. Si la lentitud es general, mide la velocidad conectando un ordenador por cable y compara con lo que contrataste; si por cable también falla, el problema está en la línea y no en el wifi.",
      "El wifi 6, también llamado 802.11ax, es la generación actual más extendida. Su principal ventaja no es tanto la velocidad máxima como la capacidad para atender a muchos dispositivos a la vez, algo útil en casas con móviles, televisores, altavoces y bombillas conectadas. Un router de doble banda emite en 2,4 GHz, que llega más lejos pero es más lenta, y en 5 GHz, que es más rápida a corta distancia. Para la mayoría de hogares, un equipo así es suficiente.",
      "Fíjate en los puertos. Si tu conexión es de fibra con velocidades de un gigabit, necesitas puertos de red gigabit, que son los habituales en este tipo de routers. Revisa también si admite el modo punto de acceso, útil si ya tienes un router del operador y solo quieres mejorar el wifi, y si es compatible con sistemas de malla, que permiten añadir más puntos para ampliar la cobertura sin cambiar de marca.",
      "Un ejemplo es el TP-Link Archer AX55 que enlazamos con esta guía. Según la ficha pública de Amazon, es un router wifi 6 AX3000 de doble banda, con 2.402 Mbps en 5 GHz y 574 Mbps en 2,4 GHz, cuatro antenas externas, tecnología Beamforming y OFDMA para atender a más dispositivos a la vez. Son datos del fabricante y del vendedor, no una prueba nuestra. Existe también una variante con puerto de 2,5 G, así que comprueba cuál eliges.",
      "Un router nuevo no sirve de mucho si se queda con la configuración por defecto. Cambia la contraseña de acceso al panel de administración, que no es la del wifi, y desactiva la administración remota si no la necesitas. Usa cifrado WPA2 o, si todos tus dispositivos lo admiten, WPA3, con una contraseña larga y única. Comprueba cada cierto tiempo si hay actualizaciones de firmware, y desactiva WPS, un sistema de emparejamiento cómodo pero que ha tenido fallos de seguridad. Si recibes visitas, crea una red de invitados separada.",
      "Si el operador te cedió un router, consulta antes de cambiarlo si puedes usar el tuyo y qué ajustes necesita, por ejemplo para la televisión o el teléfono sobre IP. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha de Amazon antes de comprar. Para más consejos sobre seguridad, consulta nuestra guía de ciberseguridad y la de llaves de seguridad."
    ],
    tabla: {
      caption: "Qué ajustar y por qué en un router doméstico",
      headers: ["Ajuste", "Recomendación", "Motivo"],
      rows: [
        ["Contraseña del panel de administración", "Cámbiala por una larga y única", "Las contraseñas de fábrica son conocidas"],
        ["Cifrado del wifi", "WPA2 o WPA3", "Evita que terceros lean tu tráfico"],
        ["WPS", "Desactivarlo", "Ha tenido fallos de seguridad"],
        ["Firmware", "Actualizarlo periódicamente", "Corrige vulnerabilidades"],
        ["Red de invitados", "Crearla para las visitas", "Separa sus dispositivos de los tuyos"]
      ]
    },
    fuentes: [
      { nombre: "INCIBE — Oficina de Seguridad del Internauta", url: "https://www.incibe.es/" }
    ]
  },
  {
    slug: "guia-localizador-gatos-perros-llaves-sin-suscripcion-qoosea",
    relacionadas: ["guia-llave-seguridad-fido2-yubico-security-key-nfc", "guia-mini-pc-oficina-casa-nipogi-ak1plus"],
    titulo: "Localizador para gatos, perros, llaves o maletas sin cuotas: qué comprobar antes de comprar uno, con el Qoosea como ejemplo",
    resumen: "Cómo funcionan los localizadores Bluetooth con red de dispositivos, qué límites tienen en interiores y para mascotas, y qué mirar antes de comprar uno. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    categoria: "tecnologia",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B0GX9RBPTG", nombre: "Qoosea, rastreador para gatos y perros sin suscripción" },
    fechaPublicacion: "2026-12-31T04:10:00Z",
    fechaActualizacion: "2026-12-31T04:10:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Un localizador de este tipo no es un GPS: se apoya en una red de móviles cercanos, así que funciona mejor al aire libre y donde hay gente.",
      "Para una mascota que sale sola, comprueba el peso, el collar, la resistencia al agua y qué hace la app cuando no hay cobertura.",
      "Antes de comprar, mira con qué ecosistema funciona (iPhone, Android o ambos) y si pide cuota mensual."
],
    parrafos: [
      "Perder las llaves, la maleta o, peor, el gato que sale a pasear al jardín del vecino, es un problema cotidiano. Los pequeños localizadores con batería de botón se han popularizado como solución barata. Esta guía explica cómo funcionan, qué límites tienen y qué conviene comprobar antes de comprar uno.",
      "La mayoría de estos aparatos no tiene GPS propio. Emiten una señal Bluetooth de baja energía que otros móviles cercanos pueden captar y comunicar a la nube sin que sus dueños lo noten; así, tú ves en la app la última posición registrada. Dicho de otro modo, dependen de que pase cerca algún teléfono compatible con esa red. En una calle concurrida, la localización suele ser útil. En el campo, en un sótano o en una zona poco transitada, puede no actualizarse.",
      "Esa diferencia es importante para las mascotas. Un localizador de este tipo ayuda a encontrar a un gato que se esconde en un jardín o a un perro que se ha alejado en un barrio con gente, pero no sustituye al microchip ni a la placa identificativa, ni es un seguimiento en tiempo real como el de un GPS con tarjeta SIM, que suele requerir cuota. Conviene llevar siempre los datos del microchip actualizados.",
      "Antes de comprar, comprueba tres cosas. La primera, con qué móviles funciona: algunos modelos usan la red de un fabricante concreto y solo se integran con iPhone o con Android. La segunda, si pide suscripción para el historial o para funciones extra. La tercera, la batería: muchos usan una pila de botón sustituible y anuncian meses de duración, una cifra que depende del uso y de la temperatura.",
      "Un ejemplo es el Qoosea que enlazamos con esta guía. Según el título y la ficha pública de Amazon, es un rastreador para gatos y perros compatible con iOS y Android, sin suscripción, resistente al agua con certificación IP67, con una pila reemplazable, un peso de unos 6,5 gramos y un collar incluido. La propia ficha avisa de que el rendimiento óptimo es en espacios abiertos y de que en interiores puede mostrarse la última ubicación conocida. Son datos del vendedor, no una prueba nuestra.",
      "Si lo vas a usar en un gato, asegúrate de que el collar tenga cierre de seguridad o elástico para que no se enganche, de que el peso sea adecuado para el tamaño del animal y de revisarlo a menudo. Para llaves y maletas, tenlo claro: sirve para saber dónde se quedaron, no para recuperarlas de un robo, y no debes seguir con él a otras personas sin su consentimiento. Su uso para vigilar a terceros es ilegal y puede tener consecuencias penales. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha de Amazon antes de comprar."
],
    tabla: {
      "caption": "Qué esperar de un localizador Bluetooth frente a un GPS",
      "headers": [
            "Aspecto",
            "Localizador Bluetooth",
            "GPS con SIM"
      ],
      "rows": [
            [
                  "Cobertura",
                  "Depende de móviles cercanos",
                  "Cobertura móvil propia"
            ],
            [
                  "Cuota mensual",
                  "Normalmente no",
                  "Suele haberla"
            ],
            [
                  "Batería",
                  "Pila de botón, meses",
                  "Recarga, días o semanas"
            ],
            [
                  "Mejor uso",
                  "Llaves, maletas, mascotas en zonas con gente",
                  "Seguimiento continuo en el campo"
            ]
      ]
},
    fuentes: []
  },
  {
    slug: "guia-cinta-doble-cara-transparente-sin-agujeros-hogar",
    relacionadas: ["guia-regleta-interruptor-proteccion-sobretensiones-standby"],
    titulo: "Cinta de doble cara transparente: cuándo sustituye a los taladros y cuándo no, con la cinta lavable de 6 metros como ejemplo",
    resumen: "Para qué sirve una cinta de doble cara fuerte y transparente, en qué superficies funciona, cuánto peso aguanta de forma realista y cómo evitar daños en la pared. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    categoria: "inmobiliaria",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B09F69V13Z", nombre: "Cinta adhesiva de doble cara transparente y lavable de 6 m" },
    fechaPublicacion: "2026-12-31T04:10:00Z",
    fechaActualizacion: "2026-12-31T04:10:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Sirve para objetos ligeros sobre superficies lisas y limpias: no para estanterías, espejos grandes ni nada que pueda caer sobre alguien.",
      "La preparación de la superficie decide más que la marca: límpiala, sécala y presiona unos segundos.",
      "Si vives de alquiler, prueba antes en una zona poco visible: algunas cintas arrancan pintura."
],
    parrafos: [
      "Colgar un marco, fijar el cable de la lámpara o sujetar una alfombra sin hacer agujeros es lo que promete la cinta de doble cara. Con las expectativas correctas es muy práctica; con las equivocadas, acaba con algo en el suelo. Esta guía explica cuándo sirve y cuándo conviene taladrar.",
      "Las cintas de doble cara transparentes de este tipo suelen ser de gel o de poliuretano, finas y flexibles, que se cortan a la medida. Muchas se anuncian como lavables y reutilizables: se limpian con agua, se dejan secar y vuelven a pegar. Su fuerza se indica en kilos, pero esa cifra depende de la superficie, de la temperatura y de la humedad, así que conviene tomarla como una referencia máxima y no como una garantía.",
      "Funcionan mejor sobre superficies lisas, limpias y no porosas: vidrio, azulejo, metal, plástico o madera barnizada. Funcionan mal en paredes con pintura mate, yeso, gotelé, papel pintado o superficies húmedas, grasientas o que se calientan mucho. Antes de pegar, limpia con alcohol isopropílico o un paño humedecido y deja secar por completo. Presiona con firmeza durante unos 30 segundos y espera un rato antes de cargar peso.",
      "Un ejemplo es la cinta de la marca Euiooctory que enlazamos con esta guía. Según la ficha pública de Amazon, es un pack de dos rollos de 6 metros por 20 milímetros de ancho y 1 milímetro de grosor, transparente, lavable y reutilizable, que declara una fuerza adhesiva de 1 kilogramo. La propia ficha indica que no es resistente al agua. Son datos del vendedor, no una prueba nuestra.",
      "Úsala para objetos ligeros: un marco de fotos pequeño, un organizador de cables, una alfombrilla antideslizante o un soporte de plástico. No la uses para estanterías, espejos, televisores, detectores de humo, objetos pesados o cualquier cosa que, si cae, pueda herir a alguien, ni en techos. Para eso, utiliza tacos y tornillos adecuados o consulta a un profesional.",
      "Si vives de alquiler, haz una prueba en una zona poco visible antes de pegar nada. Una cinta fuerte puede arrancar pintura al retirarla; para despegarla, calienta con un secador y tira despacio de uno de los extremos, siempre en paralelo a la pared. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha de Amazon antes de comprar."
],
    tabla: {
      "caption": "Dónde sirve y dónde no una cinta de doble cara",
      "headers": [
            "Uso",
            "¿Adecuado?",
            "Observación"
      ],
      "rows": [
            [
                  "Marco o cuadro ligero",
                  "Sí, con superficie lisa",
                  "Prueba el peso antes"
            ],
            [
                  "Alfombra sobre suelo liso",
                  "Sí",
                  "Limpia el suelo antes"
            ],
            [
                  "Organizador de cables",
                  "Sí",
                  "Evita zonas calientes"
            ],
            [
                  "Estantería, espejo o televisor",
                  "No",
                  "Usa tacos y tornillos"
            ]
      ]
},
    fuentes: []
  },
  {
    slug: "guia-kit-disfraz-agente-seguridad-secreto-fiesta",
    relacionadas: [],
    titulo: "Disfraz de agente secreto o guardia de seguridad para fiestas: qué comprobar antes de comprar un kit de accesorios y qué no hacer con él",
    resumen: "Qué suele incluir un kit de accesorios de agente secreto, qué comprobar en la ficha, cómo elegir bien para una fiesta o carnaval y por qué no debe usarse para hacerse pasar por un agente real. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    categoria: "moda",
    etiqueta: "Guía de compra",
    autor: "NOTICIASE 24 H",
    cargoAutor: "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    sinPersona: true,
    afiliado: { asin: "B0F37SHNRD", nombre: "Kit de disfraz de agente de seguridad secreto, accesorios" },
    fechaPublicacion: "2026-12-31T04:20:00Z",
    fechaActualizacion: "2026-12-31T04:20:00Z",
    tiempoLectura: "3 min",
    imagen: "/og/discover-16x9.png",
    claves: [
      "Es un kit de accesorios de disfraz, no un uniforme: comprueba en la ficha qué incluye exactamente antes de comprar.",
      "La ficha tiene poca información y pocas opiniones: tenlo en cuenta y no esperes materiales de calidad profesional.",
      "Un disfraz no te da ninguna autoridad: hacerse pasar por un agente real es delito."
],
    parrafos: [
      "Un disfraz de agente secreto es una apuesta segura para una fiesta, un carnaval o una despedida. Los kits de accesorios, con gafas oscuras, un pinganillo o una placa de juguete, son baratos y se combinan con un traje que ya tengas. Esta guía repasa qué comprobar antes de comprar uno y qué límites conviene respetar.",
      "Lo primero es entender qué estás comprando. Un kit de accesorios no incluye traje ni camisa: sirve para completar un atuendo oscuro. Los componentes varían de un vendedor a otro, así que la clave es leer qué piezas lleva y cuántas. Pregúntate si te falta algo esencial, como corbata, gafas o auricular, y si el tamaño es válido para adulto.",
      "La ficha pública del producto que enlazamos es escasa: indica que es un kit de traje de guardia de seguridad secreto, con accesorios de disfraz para agente y de tipo juego de rol, para adultos y de unisex. No detalla materiales ni medidas, y tiene pocas opiniones de clientes. Por eso no podemos describir su calidad y no lo hemos probado. Si lo compras, espera un artículo de fiesta, no un producto duradero, y revisa su estado al recibirlo.",
      "Mira también la seguridad. Si el kit incluye piezas pequeñas, no es adecuado para menores de tres años. Las gafas de fiesta no son gafas de sol homologadas y no deben usarse para conducir. Si el kit incluye una placa o una insignia, comprueba que no imite a la de un cuerpo policial real.",
      "Sobre ese último punto hay un límite legal claro: usar insignias, uniformes o distintivos que imiten a los de la Policía, la Guardia Civil o la seguridad privada para hacerse pasar por ellos puede constituir un delito de usurpación de funciones públicas o un delito de uso público de uniforme o insignia sin derecho. Un disfraz es para una fiesta, no para dar órdenes a nadie ni acceder a lugares restringidos.",
      "Para completar el disfraz sin gastar mucho, combina el kit con un traje oscuro y una camisa blanca que ya tengas. Si es para un evento con niños, mejor elige una versión claramente de juguete y evita las que parecen reales. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha de Amazon antes de comprar."
],
    tabla: {
      "caption": "Qué comprobar en un kit de disfraz",
      "headers": [
            "Punto",
            "Qué mirar"
      ],
      "rows": [
            [
                  "Contenido",
                  "Qué piezas incluye y cuántas"
            ],
            [
                  "Talla",
                  "Si es para adulto y si es ajustable"
            ],
            [
                  "Seguridad",
                  "Piezas pequeñas y edad recomendada"
            ],
            [
                  "Legalidad",
                  "Que la insignia no imite a un cuerpo real"
            ]
      ]
},
    fuentes: []
  },
  {
    "slug": "guia-perfume-calvin-klein-everyone-eau-de-parfum-mujer",
    "relacionadas": [],
    "titulo": "Calvin Klein Everyone eau de parfum para mujer: notas, tamaños y cómo elegir un perfume sin probarlo",
    "resumen": "Qué dice la ficha pública de Calvin Klein Everyone para mujer (notas, tamaños, uso), cómo elegir un perfume sin olerlo antes y qué comprobar al comprarlo online. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "moda",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B01CGNBM7S",
      "nombre": "Calvin Klein Everyone Eau de Parfum para mujer"
    },
    "fechaPublicacion": "2027-01-01T00:40:00Z",
    "fechaActualizacion": "2027-01-01T00:40:00Z",
    "tiempoLectura": "3 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según la ficha, es una fragancia especiada y floral con bergamota, lirio blanco, rosa blanca y sándalo.",
      "Se vende en varios tamaños (30, 50 y 100 ml): compara el coste por mililitro en Amazon, no solo el precio total.",
      "Un perfume es muy personal: no lo hemos probado y no podemos decirte cómo huele sobre tu piel."
    ],
    "parrafos": [
      "Elegir un perfume por internet tiene un problema evidente: no se puede oler. Esta guía no pretende convencerte de nada. Reúne lo que la ficha pública de Calvin Klein Everyone eau de parfum para mujer dice del producto, explica cómo leer una descripción de fragancia y recuerda qué comprobar antes de comprar.",
      "Según la ficha de Amazon, es una fragancia femenina especiada y floral, descrita como cálida y romántica. Las notas de salida que cita son la bergamota, el lirio blanco y la rosa blanca, y el fondo termina con notas picantes de madera de sándalo. La ficha indica que se pulveriza en los puntos de pulso y en las zonas cálidas, como las muñecas, el cuello y el escote. Son datos de la descripción comercial, no una valoración nuestra.",
      "Para interpretar esas notas conviene saber que un perfume evoluciona. Las notas de salida son las que se perciben al pulverizar y se evaporan primero; las de corazón aparecen después y las de fondo, como la madera de sándalo, son las que quedan más horas. Por eso una prueba de un minuto en una tienda dice poco: lo habitual es esperar un rato y ver cómo queda sobre tu propia piel, que cambia el resultado de una persona a otra.",
      "La ficha ofrece varios formatos: 30, 50 y 100 ml. Si ya sabes que te gusta, el tamaño grande suele salir más barato por mililitro, pero si dudas, el pequeño te evita gastar de más. Comprueba en la página de Amazon el precio actual de cada formato, porque cambia con frecuencia, y fíjate en quién vende y envía el producto.",
      "Al comprar perfumería por internet, revisa que el vendedor sea Amazon o una tienda de confianza, que el producto venga precintado y que la marca y el modelo coincidan con lo que quieres. Desconfía de precios muy por debajo de los habituales y consulta la política de devoluciones: los perfumes abiertos suelen no admitir devolución por motivos de higiene.",
      "Una última precisión: el nombre «Everyone» alude a una línea pensada para cualquier persona, pero la ficha que enlazamos la presenta en su versión para mujer. Si buscas otra versión, comprueba el nombre exacto del modelo en la página. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar."
    ],
    "tabla": {
      "caption": "Qué comprobar al comprar un perfume online",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Versión",
          "Que el nombre exacto y la versión (mujer, hombre, tamaño) sean los que buscas"
        ],
        [
          "Tamaño",
          "Compara precio por mililitro entre 30, 50 y 100 ml"
        ],
        [
          "Vendedor",
          "Que venda y envíe Amazon o una tienda de confianza"
        ],
        [
          "Devolución",
          "Los perfumes abiertos suelen no admitir devolución"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-portatil-15-pulgadas-core-i5-7y54-16gb-512gb-que-mirar",
    "relacionadas": [
      "guia-mini-pc-oficina-casa-nipogi-ak1plus"
    ],
    "titulo": "Portátil de 15,6 pulgadas con Core i5 7Y54, 16 GB y 512 GB: qué significa ese procesador y qué comprobar antes de comprarlo",
    "resumen": "Qué dice la ficha de un portátil de 15,6 pulgadas con Core i5 7Y54, 16 GB de RAM y 512 GB de SSD, por qué conviene mirar la generación del procesador y qué comprobar en vendedor, garantía y batería. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0G1M35DM7",
      "nombre": "Portátil DIAKUOE 15,6 pulgadas Core i5 7Y54, 16 GB RAM, 512 GB SSD"
    },
    "fechaPublicacion": "2027-01-01T00:40:00Z",
    "fechaActualizacion": "2027-01-01T00:40:00Z",
    "tiempoLectura": "3 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "El procesador Core i5 7Y54 es de séptima generación, de dos núcleos y bajo consumo: sirve para ofimática y navegación, no para tareas exigentes.",
      "La ficha indica 16 GB de RAM DDR3, SSD de 512 GB, pantalla Full HD y Windows 11; comprueba la licencia y la garantía.",
      "El vendedor no es Amazon y la marca tiene pocas opiniones: revisa devoluciones y garantía antes de comprar."
    ],
    "parrafos": [
      "Un portátil de 15,6 pulgadas con 16 GB de RAM y 512 GB de SSD suena muy completo por el precio que suelen tener, y por eso conviene fijarse en el detalle que más decide cómo irá en el día a día: el procesador. Esta guía repasa qué dice la ficha del modelo que enlazamos y qué conviene comprobar.",
      "Según la ficha, el equipo monta un Intel Core i5 7Y54, con dos núcleos y cuatro hilos y una frecuencia máxima de 3,2 GHz. La «Y» indica que es un chip de muy bajo consumo pensado para equipos finos, y el «7» que es de séptima generación, una familia que lleva años en el mercado. Para navegar, ver vídeo, trabajar con documentos y videollamadas puede bastar; para edición de vídeo, juegos o muchas aplicaciones abiertas a la vez, no es la mejor opción.",
      "La memoria RAM que indica la ficha es de 16 GB de tipo DDR3, una tecnología anterior a la actual. Tener 16 GB ayuda con muchas pestañas abiertas, pero no compensa la lentitud de un procesador de dos núcleos. El almacenamiento es un SSD de 512 GB, que es lo que más se nota al arrancar el sistema y abrir programas. La pantalla es de 15,6 pulgadas con resolución Full HD (1920 x 1080), y el teclado, según la descripción, es retroiluminado y con teclado numérico.",
      "La ficha dice que viene con Windows 11 y con software Office preinstalado. Conviene comprobar al recibirlo que el sistema está activado con una licencia legítima y qué versión de Office incluye exactamente, porque en equipos de marcas poco conocidas esa información no siempre es clara. La batería que indica es de 38 Wh, modesta para 15,6 pulgadas, así que no esperes una autonomía larga.",
      "Mira también quién lo vende. En la ficha consultada, el vendedor es un comercio distinto de Amazon, aunque el envío lo gestiona Amazon, y la marca tiene pocas valoraciones. Eso no es malo en sí mismo, pero te obliga a leer bien la garantía (la ficha habla de dos años del fabricante), el plazo de devolución y cómo contactar con el vendedor si algo falla.",
      "Si tu uso es básico y el presupuesto es ajustado, puede ser una opción; si trabajas con programas pesados, compáralo con otros equipos de generaciones más recientes. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar."
    ],
    "tabla": {
      "caption": "Qué comprobar en un portátil de gama básica",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Procesador",
          "Generación y número de núcleos: uno de séptima generación y dos núcleos es básico"
        ],
        [
          "RAM",
          "Cantidad y tipo (DDR3 es antiguo; DDR4 o DDR5 son más actuales)"
        ],
        [
          "Sistema",
          "Licencia de Windows y Office activada al recibirlo"
        ],
        [
          "Vendedor",
          "Quién vende, garantía y plazo de devolución"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-movil-blackview-wave-10-android-16-ram-virtual-que-mirar",
    "relacionadas": [
      "guia-tarjeta-microsd-que-comprar-netac-128gb"
    ],
    "titulo": "Blackview Wave 10: móvil con Android 16, «32 GB de RAM» y 256 GB de almacenamiento, qué significan esas cifras y qué comprobar antes de comprarlo",
    "resumen": "Qué dice la ficha del Blackview Wave 10, por qué los «32 GB de RAM» incluyen 24 GB virtuales, qué resolución y conectividad tiene y qué comprobar antes de comprar un móvil de una marca poco conocida. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0H6N8JDS5",
      "nombre": "Blackview Wave 10, Android 16, 6,88 pulgadas 120 Hz, 32 GB + 256 GB"
    },
    "fechaPublicacion": "2027-01-01T00:40:00Z",
    "fechaActualizacion": "2027-01-01T00:40:00Z",
    "tiempoLectura": "3 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "La ficha habla de 32 GB de RAM, pero son 8 GB físicos y 24 GB virtuales: la memoria virtual usa almacenamiento y no equivale a RAM real.",
      "Pantalla de 6,88 pulgadas a 120 Hz pero de resolución HD+ (720 x 1640), batería de 5000 mAh y conectividad 4G.",
      "Es una marca poco conocida y con pocas opiniones: comprueba compatibilidad de bandas, garantía y actualizaciones."
    ],
    "parrafos": [
      "Los móviles económicos de marcas menos conocidas suelen presentarse con cifras muy llamativas. Esta guía repasa lo que dice la ficha pública del Blackview Wave 10 y explica cómo leerlo, para que compares con criterio.",
      "La ficha lo describe con Android 16, pantalla de 6,88 pulgadas con 120 Hz de frecuencia de refresco, una batería de 5000 mAh, doble ranura para SIM más tarjeta de memoria, lector de huella, desbloqueo facial y GPS con los cuatro sistemas de navegación principales. Las cámaras que indica son de 32 MP la trasera y 13 MP la frontal, con grabación de vídeo a 1080p.",
      "El dato que más confunde es la memoria. La ficha anuncia hasta 32 GB de RAM, pero aclara que son 8 GB físicos y 24 GB virtuales. La RAM virtual reserva parte del almacenamiento para simular memoria; ayuda algo en multitarea, pero es mucho más lenta que la RAM real, así que a efectos prácticos hay que pensar en un móvil de 8 GB. Los 256 GB de almacenamiento son reales y la ficha indica que se puede ampliar con tarjeta hasta 2 TB.",
      "Fíjate también en la pantalla. Una diagonal de 6,88 pulgadas con 120 Hz se ve fluida, pero la resolución indicada es HD+ (720 x 1640), inferior a la de muchos móviles actuales, lo que se traduce en menos nitidez. Además, la ficha menciona un procesador de gama alta junto a prestaciones de gama económica. Son datos que conviene contrastar con las especificaciones del fabricante y con análisis independientes antes de dar por buena una cifra.",
      "La ficha también presume de funciones de inteligencia artificial integradas y de asistente de voz. Trátalas como promesas comerciales: no las hemos probado, y lo útil es comprobar qué funciona en español. Comprueba además que el móvil soporta las bandas 4G de tu operador, que no incluye 5G, y cuántos años de actualizaciones de seguridad ofrece la marca, porque es un punto débil habitual en este tipo de terminales.",
      "Mira quién lo vende, qué garantía ofrece (la ficha habla de dos años del fabricante) y cómo se gestiona una devolución. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar."
    ],
    "tabla": {
      "caption": "Cómo leer las cifras de un móvil económico",
      "headers": [
        "Cifra anunciada",
        "Qué significa"
      ],
      "rows": [
        [
          "32 GB de RAM",
          "8 GB físicos más 24 GB virtuales: cuentan los 8 GB"
        ],
        [
          "120 Hz",
          "Fluidez al desplazar; no mejora la nitidez"
        ],
        [
          "HD+ 720 x 1640",
          "Resolución baja para 6,88 pulgadas"
        ],
        [
          "Actualizaciones",
          "Pregunta cuántos años de seguridad promete la marca"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-mini-camara-power-bank-1080p-que-dice-la-ley-antes-de-comprarla",
    "relacionadas": [
      "guia-tarjeta-microsd-que-comprar-netac-128gb"
    ],
    "titulo": "Mini cámara con batería externa de 5000 mAh y grabación 1080p: qué dice la ley en España antes de comprar una cámara oculta",
    "resumen": "Qué dice la ficha de una mini cámara 1080p con batería externa de 5000 mAh, qué límites legales tiene grabar a otras personas en España y qué comprobar antes de comprarla. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0H7XGV1BY",
      "nombre": "Mini cámara con batería externa de 5000 mAh, 1080p"
    },
    "fechaPublicacion": "2027-01-01T00:55:00Z",
    "fechaActualizacion": "2027-01-01T00:55:00Z",
    "tiempoLectura": "4 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "La ficha describe una mini cámara de 1080p a 30 fotogramas, con batería de 5000 mAh que también carga otros dispositivos, visión nocturna infrarroja y ranura microSD de hasta 128 GB.",
      "Grabar a otras personas a escondidas en espacios privados puede ser delito en España: úsala solo en lo tuyo, con aviso y sin captar la intimidad ajena.",
      "Es de un vendedor externo con pocas opiniones: revisa garantía y devoluciones antes de comprar."
    ],
    "parrafos": [
      "Las minicámaras con forma de batería externa se venden como cámaras de seguridad discretas para casa, viajes o el coche. Antes de comprar una conviene entender qué ofrece y, sobre todo, qué se puede hacer legalmente con ella. Esta guía repasa la ficha pública y los límites legales básicos.",
      "Según la ficha de Amazon, es una cámara de 1080p a 30 fotogramas por segundo que guarda clips automáticos de 20 minutos en una tarjeta microSD de hasta 128 GB, con grabación en bucle que borra lo más antiguo cuando se llena. Incorpora visión nocturna infrarroja con un alcance indicado de cinco metros, un ángulo de visión de 90 grados y una batería de 5000 mAh que, según el vendedor, permite grabar más de 17 horas y cargar un móvil. La ficha también indica que no graba audio y que no es resistente al agua, así que es para interior.",
      "El punto importante es el legal. En España, captar imágenes de otras personas sin que lo sepan en lugares donde tienen una expectativa razonable de intimidad, como un baño, un dormitorio, un vestuario o la vivienda de un tercero, puede constituir un delito contra la intimidad. Colocar una cámara oculta para vigilar a una pareja, un inquilino, un vecino o un empleado sin informarles es un riesgo penal y también puede infringir la normativa de protección de datos.",
      "Si quieres usarla de forma legítima, piensa en tu propio espacio: vigilar una vivienda vacía, vigilar a tu mascota o grabar tu coche aparcado. Aun así, si la cámara capta una zona común, la calle o a terceros, debes señalizarlo con un cartel de zona videovigilada y cumplir las obligaciones de protección de datos. En el trabajo, informar a la plantilla es obligatorio. Nunca la uses para grabar a alguien que no lo sabe en un espacio privado.",
      "Desde el punto de vista técnico, comprueba que la tarjeta microSD admite la capacidad que necesitas, que la batería cumple lo que promete y que puedes descargar los vídeos con facilidad. La ficha indica que el vendedor es externo a Amazon y que tiene pocas valoraciones, así que mira la garantía y el plazo de devolución. No hemos probado el producto y no podemos confirmar ni la calidad de imagen ni la autonomía reales.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. Si tienes dudas sobre un uso concreto, consulta a un abogado o a la Agencia Española de Protección de Datos."
    ],
    "tabla": {
      "caption": "Qué comprobar antes de comprar una minicámara",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Uso legal",
          "Solo en tu propio espacio, con cartel si capta zonas comunes o a terceros"
        ],
        [
          "Grabación",
          "Resolución, ranura microSD y si graba audio"
        ],
        [
          "Batería",
          "Autonomía real y si sirve como cargador"
        ],
        [
          "Vendedor",
          "Garantía, devolución y soporte"
        ]
      ]
    },
    "fuentes": [
      {
        "nombre": "Agencia Española de Protección de Datos (AEPD)",
        "url": "https://www.aepd.es/"
      }
    ]
  },
  {
    "slug": "guia-camara-vigilancia-wifi-interior-tapo-c210-que-mirar",
    "relacionadas": [
      "guia-mini-camara-power-bank-1080p-que-dice-la-ley-antes-de-comprarla",
      "guia-tarjeta-microsd-que-comprar-netac-128gb"
    ],
    "titulo": "Cámara de vigilancia wifi para casa: qué ofrece la Tapo C210 y cómo usar una cámara visible cumpliendo la ley",
    "resumen": "Qué dice la ficha de la cámara Tapo C210 (2K, giratoria 360°, visión nocturna, microSD), cómo instalar una cámara de vigilancia visible en casa sin problemas legales y qué comprobar antes de comprarla. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B095CLQ1PT",
      "nombre": "Tapo C210, cámara de vigilancia WiFi interior 360º, 2K"
    },
    "fechaPublicacion": "2027-01-01T01:15:00Z",
    "fechaActualizacion": "2027-01-01T01:15:00Z",
    "tiempoLectura": "4 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según la ficha, graba en 2K (3 MP), gira 360° en horizontal y hasta 114° en vertical, tiene visión nocturna, detección de movimiento y de llanto de bebé, y guarda en microSD de hasta 512 GB (no incluida).",
      "Solo funciona con wifi de 2,4 GHz y la ficha indica uso en interior: es una cámara visible, pensada para vigilar tu propia casa.",
      "Si la cámara capta zonas comunes o a terceros, pon el cartel de zona videovigilada y cumple la normativa de protección de datos."
    ],
    "parrafos": [
      "Una cámara wifi visible es la forma más sencilla y legal de vigilar tu casa, a tu mascota o al bebé mientras no estás. Esta guía repasa lo que dice la ficha pública de la Tapo C210, de TP-Link, y qué hay que tener en cuenta para usarla bien.",
      "Según la ficha de Amazon, la C210 graba en resolución 2K (3 MP) y tiene un cabezal motorizado que gira hasta 360° en horizontal y hasta 114° en vertical. Incluye visión nocturna, detección de movimiento con notificaciones en la aplicación Tapo, seguimiento del sujeto, alarma de luz y sonido, audio bidireccional y detección de llanto de bebé. La ficha indica además un modo de privacidad que cierra físicamente la lente y un almacenamiento local en tarjeta microSD de hasta 512 GB, que no se incluye, o en la nube con una prueba gratuita de 30 días.",
      "Hay límites técnicos que conviene conocer. La cámara solo se conecta a redes wifi de 2,4 GHz, necesita corriente con cable y, según la ficha, es para interior. Si quieres guardar grabaciones sin pagar la nube, necesitas comprar aparte una tarjeta microSD; en nuestra guía de tarjetas microSD explicamos qué mirar. Para seguridad, activa la verificación en dos pasos en tu cuenta, cambia la contraseña por defecto y actualiza el firmware.",
      "Pasemos a lo legal. Una cámara dentro de tu vivienda que grabe solo tu espacio y de la que avises a quien viva o trabaje en ella es un uso razonable. Si la cámara enfoca una zona común, la calle o a otras personas, debes poner un cartel de zona videovigilada visible y cumplir la normativa de protección de datos, y no conviene grabar fuera de tu propiedad. Si tienes a una persona empleada en casa, por ejemplo una cuidadora, debes informarle de la cámara. Nunca la coloques en baños o dormitorios de terceros.",
      "Por eso recomendamos una cámara visible frente a las cámaras ocultas: cumple su función disuasoria, evita problemas legales y deja claro a todos que hay vigilancia. Tenemos otra guía sobre lo que dice la ley con las cámaras ocultas, por si quieres entender los riesgos.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué comprobar antes de comprar una cámara de vigilancia",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Conexión",
          "Solo wifi de 2,4 GHz y alimentación por cable"
        ],
        [
          "Almacenamiento",
          "microSD aparte (hasta 512 GB) o nube de pago tras la prueba"
        ],
        [
          "Privacidad",
          "Modo de privacidad, contraseña fuerte y verificación en dos pasos"
        ],
        [
          "Legalidad",
          "Cartel de zona videovigilada si capta zonas comunes o terceros"
        ]
      ]
    },
    "fuentes": [
      {
        "nombre": "Agencia Española de Protección de Datos (AEPD)",
        "url": "https://www.aepd.es/"
      }
    ]
  },
  {
    "slug": "guia-reloj-digital-casio-f-91w-clasico-que-mirar",
    "relacionadas": [
      "guia-camara-vigilancia-wifi-interior-tapo-c210-que-mirar"
    ],
    "titulo": "Casio F-91W: el reloj digital clásico, qué ofrece y qué comprobar antes de comprarlo",
    "resumen": "Qué dice la ficha del reloj digital Casio Classic F-91W (cronómetro de 1/100 s, alarma diaria, señal horaria, calendario automático), por qué sigue siendo un clásico y qué comprobar al comprarlo online. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "moda",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B086RQHJQM",
      "nombre": "Casio Classic F-91W, reloj digital de cuarzo"
    },
    "fechaPublicacion": "2027-01-01T01:35:00Z",
    "fechaActualizacion": "2027-01-01T01:35:00Z",
    "tiempoLectura": "3 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según la ficha, es un reloj de cuarzo resistente al agua con cronómetro de 1/100 de segundo, alarma diaria, señal horaria, calendario automático y formato de 12 o 24 horas.",
      "Es un reloj sencillo y ligero, sin conexión ni aplicaciones: no necesita carga ni móvil.",
      "Hay muchas versiones y vendedores del mismo modelo: comprueba el código exacto, quién lo vende y la garantía."
    ],
    "parrafos": [
      "El Casio F-91W es uno de los relojes digitales más reconocibles que existen. Su diseño apenas ha cambiado en décadas y sigue siendo una opción sencilla, ligera y asequible frente a los relojes inteligentes. Esta guía repasa lo que dice la ficha pública de la versión Classic F91W y qué conviene comprobar al comprarlo.",
      "Según la ficha de Amazon, es un reloj de cuarzo resistente al agua, con cronómetro de 1/100 de segundo, alarma diaria, señal horaria cada hora, calendario automático y formato de hora de 12 o 24 horas. Indica también un fondo de caja de acero inoxidable. Son funciones básicas que cubren lo que mucha gente necesita: ver la hora, cronometrar y despertarse.",
      "Conviene matizar lo de la resistencia al agua. En relojes de este tipo suele significar que aguanta salpicaduras y lluvia, no que sirva para bucear ni para nadar con él en profundidad; comprueba en la ficha y en el manual la indicación exacta. Al ser de cuarzo y sin conectividad, no hay que cargarlo ni emparejarlo con el móvil, y tampoco te notifica nada, algo que hay quien valora como una ventaja.",
      "A la hora de comprarlo, fíjate en que existen muchas versiones del mismo modelo, con distintos colores, correas y referencias, y que en Amazon lo venden tanto Casio como vendedores externos con precios diferentes. Comprueba la referencia exacta, quién vende y envía el producto, y la garantía. Desconfía de precios muy por debajo de los habituales.",
      "Si buscas algo más, como pantalla iluminada, resistencia al agua mayor o conexión con el móvil, hay otros relojes de la misma marca y de otras. Pero si lo que quieres es un reloj sencillo y fiable para el día a día, el F-91W es una opción conocida.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué comprobar al comprar un reloj digital clásico",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Referencia",
          "El código exacto del modelo, color y correa"
        ],
        [
          "Resistencia al agua",
          "Qué significa en el manual: salpicaduras, no buceo"
        ],
        [
          "Vendedor",
          "Casio, Amazon o un vendedor externo, y garantía"
        ],
        [
          "Funciones",
          "Cronómetro, alarma, señal horaria y calendario"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-boligrafo-grabadora-voz-ia-limu-64gb-que-mirar-y-privacidad",
    "relacionadas": [
      "guia-mini-camara-power-bank-1080p-que-dice-la-ley-antes-de-comprarla"
    ],
    "titulo": "Bolígrafo grabadora con IA (LIMU, 64 GB): qué ofrece, qué comprobar y cuándo puedes grabar",
    "resumen": "Qué dice la ficha del bolígrafo grabadora LIMU con transcripción por IA y 64 GB, qué conviene comprobar antes de comprarlo y qué debes tener en cuenta sobre grabar a otras personas. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0H4RTT847",
      "nombre": "LIMU bolígrafo grabadora de voz con IA, 64 GB"
    },
    "fechaPublicacion": "2027-01-01T01:15:00Z",
    "fechaActualizacion": "2027-01-01T01:15:00Z",
    "tiempoLectura": "4 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según la ficha, es un bolígrafo con grabadora de 64 GB, hasta 20 horas por carga, botón físico de grabación y luz indicadora visible.",
      "Las funciones de IA (transcripción, resúmenes, traducción) funcionan con una app móvil; la ficha indica un año de IA ilimitada y luego 400 minutos gratis al mes.",
      "Grabar una conversación en la que participas suele ser legal en España, pero difundirla o grabar conversaciones ajenas puede no serlo: avisa siempre y pide permiso."
    ],
    "parrafos": [
      "Un bolígrafo grabadora reúne en un objeto pequeño un bolígrafo y una grabadora de voz. Este modelo de LIMU se dirige a estudiantes y profesionales que quieren grabar clases, reuniones o entrevistas y obtener la transcripción con ayuda de inteligencia artificial.",
      "Según la ficha de Amazon, el dispositivo tiene 64 GB de memoria, graba hasta 20 horas seguidas por carga, pesa unos 24 gramos y se carga y conecta por USB-C. Tiene un botón físico de grabación y una luz indicadora visible, y se conecta al móvil por Bluetooth 5 para usar su aplicación para iOS y Android.",
      "La parte de IA es lo que más conviene leer con calma. La ficha indica que incluye un año de funciones de IA sin límite y que, a partir del segundo año, se mantienen 400 minutos gratuitos al mes sin necesidad de suscripción. Antes de comprar, comprueba en la ficha y en las condiciones de la app qué incluye exactamente, en qué idiomas funciona y dónde se procesan y almacenan tus grabaciones. El vendedor afirma que se cifran conforme a la normativa alemana de protección de datos; es una declaración suya que no hemos verificado.",
      "Grabar tiene implicaciones legales. En España, grabar una conversación en la que participas no suele ser delito, pero divulgarla o usarla para fines distintos puede tener consecuencias, y grabar conversaciones en las que no participas puede vulnerar el derecho a la intimidad. Además, si grabas a alumnos, pacientes o clientes, puede aplicarse la normativa de protección de datos. La regla práctica es avisar y pedir permiso a quienes vayan a ser grabados. En clase o en el trabajo, consulta antes las normas del centro o de la empresa.",
      "Un dispositivo así es útil para tomar apuntes, pero no sustituye a tu propio criterio: revisa siempre las transcripciones, porque la IA puede equivocarse con nombres, cifras o ruido de fondo. Comprueba también la garantía y quién vende y envía el producto, ya que en Amazon lo pueden vender vendedores externos.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué comprobar antes de comprar un bolígrafo grabadora con IA",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "IA incluida",
          "Cuánto dura lo gratuito y qué ocurre después"
        ],
        [
          "Privacidad",
          "Dónde se guardan y procesan las grabaciones"
        ],
        [
          "Idiomas",
          "Si transcribe bien el español y los que necesitas"
        ],
        [
          "Uso legal",
          "Avisar y pedir permiso antes de grabar a otras personas"
        ],
        [
          "Vendedor",
          "Quién vende y envía, y la garantía"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-fuente-de-agua-para-gatos-y-perros-petkit-cybertail-que-mirar",
    "relacionadas": [],
    "titulo": "Fuente de agua para gatos y perros (PETKIT Cybertail): qué mirar antes de comprarla",
    "resumen": "Qué dice la ficha de la fuente de agua PETKIT Cybertail para mascotas, qué comprobar en una fuente con filtro y bomba, y por qué conviene desconfiar de los «antibióticos naturales» para animales. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "hogar",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0C288NXTF",
      "nombre": "PETKIT Cybertail, fuente de agua para gatos y perros"
    },
    "fechaPublicacion": "2027-01-01T01:25:00Z",
    "fechaActualizacion": "2027-01-01T01:25:00Z",
    "tiempoLectura": "3 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según la ficha, es una fuente de 1,8 litros con bomba inalámbrica, menos de 25 dB, filtro y luces LED, para gatos, perros y otras mascotas.",
      "Una fuente con filtro necesita limpieza y cambio de filtro periódicos: comprueba su coste y disponibilidad.",
      "Ningún producto de venta online sustituye al veterinario: desconfía de los «antibióticos naturales» para mascotas."
    ],
    "parrafos": [
      "Muchos gatos y perros beben más si el agua está en movimiento, y por eso se venden fuentes con bomba y filtro. Esta guía repasa la ficha pública de la PETKIT Cybertail y lo que conviene comprobar en cualquier fuente de este tipo.",
      "Según la ficha de Amazon, tiene capacidad de 1,8 litros, bomba inalámbrica, menos de 25 decibelios de ruido, filtro de carbón, luces LED y está pensada para gatos, perros y otras mascotas. Son datos del fabricante y del vendedor que no hemos verificado.",
      "Antes de comprar una fuente, piensa en el tamaño de tu animal y en cuánta agua bebe: 1,8 litros es razonable para un gato o un perro pequeño, pero no para varios animales o un perro grande. Comprueba si es apta para lavavajillas, si las piezas son fáciles de desmontar y cuánto cuestan y dónde se compran los filtros de recambio.",
      "El mantenimiento importa tanto como el aparato. Hay que limpiarla con regularidad y cambiar el filtro, y conviene vigilar que nunca funcione sin agua para no dañar la bomba. Si tu mascota deja de beber o bebe mucho más de lo habitual, consulta al veterinario: una fuente no resuelve ese problema.",
      "Una advertencia de salud: en internet se venden líquidos que se anuncian como «antibióticos naturales» para perros o gatos. No hemos encontrado respaldo para que un suplemento pueda tratar una infección, y un tratamiento mal elegido puede retrasar el diagnóstico de un animal enfermo. Los antibióticos los receta el veterinario tras examinar al animal. Por eso no recomendamos este tipo de productos.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué comprobar al comprar una fuente para mascotas",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Capacidad",
          "Suficiente para tu animal o animales"
        ],
        [
          "Ruido",
          "Decibelios de la bomba, importante para gatos"
        ],
        [
          "Mantenimiento",
          "Limpieza, filtros de recambio y su precio"
        ],
        [
          "Vendedor",
          "Quién vende y envía, y la garantía"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-condroprotector-perros-nutrievet-masticables-que-mirar",
    "relacionadas": [
      "guia-fuente-de-agua-para-gatos-y-perros-petkit-cybertail-que-mirar"
    ],
    "titulo": "Condroprotector para perros (NUTRIEVET, 120 masticables): qué dice la ficha y qué consultar al veterinario",
    "resumen": "Qué declara la ficha del condroprotector NUTRIEVET con probióticos y mejillón de labio verde para perros, cómo se dosifica según el peso y por qué conviene hablar con el veterinario antes de darlo. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "hogar",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0H6N3XN36",
      "nombre": "NUTRIEVET condroprotector para perros con probióticos, 120 masticables"
    },
    "fechaPublicacion": "2027-01-01T01:35:00Z",
    "fechaActualizacion": "2027-01-01T01:35:00Z",
    "tiempoLectura": "4 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Es un complemento alimenticio en masticables, no un medicamento: según la ficha combina glucosamina, condroitina, MSM, colágeno tipo II, mejillón de labio verde y probióticos.",
      "La ficha indica un masticable al día por cada 10 kg de peso, empezando con media dosis los primeros días.",
      "Si tu perro cojea o le cuesta moverse, el primer paso es el veterinario: un complemento no sustituye al diagnóstico ni al tratamiento."
    ],
    "parrafos": [
      "Con los años, muchos perros se mueven con menos soltura: les cuesta levantarse, subir al sofá o aguantar los paseos. Para apoyar las articulaciones se venden complementos llamados condroprotectores. Esta guía repasa lo que declara la ficha de uno de ellos, el NUTRIEVET en masticables, y qué conviene tener en cuenta.",
      "Según la ficha de Amazon, cada dosis de dos masticables aporta glucosamina (500 mg), condroitina (150 mg), MSM (200 mg), colágeno tipo II (100 mg), mejillón de labio verde (250 mg), ácido hialurónico, harpagofito, vitaminas C y E y zinc, además de 1.000 millones de UFC del probiótico Enterococcus faecium. Es un masticable blando con sabor a pollo, sin gluten, cereales, maíz ni soja, y fabricado en España. Son datos del fabricante y del vendedor que no hemos verificado.",
      "La dosis que indica la ficha es un masticable al día por cada 10 kg de peso: uno hasta 10 kg, dos de 11 a 20 kg y tres de 21 a 30 kg, empezando con media dosis los primeros días. Con 120 unidades, el bote dura unos cuatro meses a un perro pequeño y unos dos a uno mediano, por lo que conviene calcular el coste mensual según el peso de tu perro.",
      "Conviene ser prudente con lo que se espera de estos productos. Se venden como complementos, no como medicamentos, y la evidencia sobre su eficacia en perros es limitada y variable según el ingrediente; los resultados, si los hay, no son inmediatos. Tampoco son adecuados para todos los animales: perros con alergias, enfermedades, en tratamiento o cachorros pueden necesitar otra pauta. Antes de empezar, consulta al veterinario, sobre todo si tu perro cojea o muestra dolor, porque puede haber una causa que requiera diagnóstico.",
      "Al comprar, comprueba quién vende y envía el producto, la fecha de caducidad y las condiciones de devolución. La ficha indica una valoración muy reciente y con pocas opiniones, así que no hay un historial largo que la respalde.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué comprobar antes de dar un condroprotector a tu perro",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Veterinario",
          "Consultarlo antes, sobre todo si cojea o está medicado"
        ],
        [
          "Dosis",
          "Según el peso: un masticable por cada 10 kg al día"
        ],
        [
          "Duración",
          "Cuántos meses dura el bote y su coste mensual"
        ],
        [
          "Expectativas",
          "Es un complemento, no un tratamiento médico"
        ],
        [
          "Vendedor",
          "Quién vende y envía, y la caducidad"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-bateria-externa-iniu-p50-10000mah-45w-que-mirar",
    "relacionadas": [
      "guia-movil-blackview-wave-10-android-16-ram-virtual-que-mirar"
    ],
    "titulo": "Batería externa INIU de 10.000 mAh y 45 W: qué dice la ficha y cómo elegir un power bank",
    "resumen": "Qué declara la ficha de la batería externa INIU P50 (10.000 mAh, 45 W, tres puertos), qué significan esas cifras y qué comprobar para viajar con ella en avión. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0DQD457KX",
      "nombre": "INIU P50, batería externa de 10.000 mAh y 45 W"
    },
    "fechaPublicacion": "2027-01-01T01:45:00Z",
    "fechaActualizacion": "2027-01-01T01:45:00Z",
    "tiempoLectura": "4 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según la ficha, tiene 10.000 mAh, 45 W de potencia, dos puertos USB-C y uno USB-A, pesa 160 g y mide unos 8 x 5 x 2,6 cm.",
      "Los 45 W sirven para móviles y, según el fabricante, también para portátiles pequeños y consolas portátiles; comprueba que tu dispositivo admite esa potencia.",
      "Una batería de 10.000 mAh no llega a 100 Wh, por lo que en general se admite en cabina de avión; confirma siempre las normas de tu aerolínea."
    ],
    "parrafos": [
      "Las baterías externas, o power banks, se han vuelto un accesorio básico para viajar o pasar el día fuera. Esta guía repasa la ficha pública de la INIU P50 y explica qué significan sus cifras para que puedas comparar con otros modelos.",
      "Según la ficha de Amazon, es una batería de polímero de litio de 10.000 mAh con 45 W de potencia máxima y tres puertos: dos USB-C y uno USB-A. Pesa 160 gramos, tiene pantalla digital, incluye un cable USB-C desmontable y la garantía indicada es de dos años, aunque el texto comercial menciona tres. Comprueba cuál es la vigente en la ficha antes de comprar. Son datos del fabricante y del vendedor que no hemos verificado.",
      "Conviene entender las cifras. Los miliamperios hora (mAh) indican la capacidad: 10.000 mAh equivalen a unos 37 Wh, suficientes para cargar un móvil actual una o dos veces, pero no un portátil entero, y en la práctica se aprovecha algo menos por las pérdidas de conversión. Los vatios indican la velocidad máxima: 45 W solo se alcanza si tu dispositivo y el cable admiten carga rápida por USB-C. Para un móvil que carga a 25 o 30 W no notarás más velocidad.",
      "Si viajas en avión, las baterías externas deben ir en el equipaje de mano y, por debajo de 100 Wh, se admiten con carácter general; las normas concretas dependen de la aerolínea, así que revísalas antes de volar. Comprueba que la batería lleve la capacidad en Wh o mAh visible y no uses baterías hinchadas, golpeadas o con el cable dañado.",
      "Al comprar, fíjate en quién vende y envía el producto, en la garantía y en que el cable y el cargador de pared que uses sean también de calidad: un cable barato limita la potencia. Hay muchas versiones por color y número de puertos con la misma marca, así que verifica que eliges la variante con los puertos que necesitas.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué comprobar al elegir una batería externa",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Capacidad",
          "mAh y Wh reales frente a lo que necesitas cargar"
        ],
        [
          "Potencia",
          "Vatios que admite tu dispositivo por USB-C"
        ],
        [
          "Puertos",
          "Cuántos y de qué tipo, y qué variante eliges"
        ],
        [
          "Viaje en avión",
          "Menos de 100 Wh y normas de la aerolínea"
        ],
        [
          "Garantía",
          "La indicada en la ficha y quién vende y envía"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-grabadora-de-voz-philips-voicetracer-1160-que-mirar-y-cuando-grabar",
    "relacionadas": [
      "guia-boligrafo-grabadora-voz-ia-limu-64gb-que-mirar-y-privacidad"
    ],
    "titulo": "Grabadora de voz Philips VoiceTracer 1160: qué ofrece y cuándo puedes grabar",
    "resumen": "Qué declara la ficha de la grabadora Philips VoiceTracer 1160 (8 GB, 44 horas, activación por voz), qué comprobar al comprarla y por qué conviene avisar siempre antes de grabar a alguien. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B09F9RCHJS",
      "nombre": "Philips VoiceTracer 1160, grabadora de voz de 8 GB"
    },
    "fechaPublicacion": "2027-01-01T04:20:00Z",
    "fechaActualizacion": "2027-01-01T04:20:00Z",
    "tiempoLectura": "4 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según la ficha, tiene 8 GB, hasta unas 44 horas de grabación con 2 pilas AAA, pantalla de 1,3 pulgadas, activación por voz y se conecta por USB.",
      "Es una grabadora visible, pensada para notas, clases y reuniones: no es un dispositivo para grabar a escondidas.",
      "Antes de grabar a otra persona, avísala y pide su permiso; divulgar una grabación sin consentimiento puede tener consecuencias legales."
    ],
    "parrafos": [
      "Una grabadora de voz clásica sigue siendo útil para tomar notas sin depender del móvil: no gasta su batería ni se interrumpe con llamadas. Esta guía repasa la ficha pública de la Philips VoiceTracer 1160, un modelo sencillo de una marca conocida.",
      "Según la ficha de Amazon, tiene 8 GB de memoria, una pantalla de 1,3 pulgadas, funciona con dos pilas AAA y ofrece hasta 44 horas de grabación. Graba en formatos ADPCM y WAV, con micrófono mono incorporado, sello de fecha y hora en cada archivo y función de activación por voz para grabar manos libres. Se conecta al ordenador por USB 2.0 y pesa unos 77 gramos. La ficha indica también una garantía de dos años. Son datos del fabricante y del vendedor que no hemos verificado.",
      "Conviene tener en cuenta algunos límites. El micrófono es mono, por lo que no recoge el espacio en estéreo; para una clase o una entrevista cercana suele bastar, pero en una sala grande la calidad dependerá de la distancia. La ficha indica que el idioma es inglés, así que comprueba si el manual y el menú te sirven. Y al usarse pilas, conviene llevar recambio.",
      "Grabar tiene implicaciones legales. En España, grabar una conversación en la que participas no suele ser delito, pero difundirla o usarla para otros fines puede tenerlas, y grabar conversaciones ajenas puede vulnerar el derecho a la intimidad. Si grabas a alumnos, pacientes o clientes, puede aplicarse la normativa de protección de datos. La regla práctica es avisar y pedir permiso, y en clase o en el trabajo consultar antes las normas del centro o de la empresa.",
      "Por eso no recomendamos las micrograbadoras diseñadas para pasar inadvertidas, como las magnéticas o las que se venden como «espía»: su uso más evidente es grabar sin que la otra persona lo sepa.",
      "Al comprar, comprueba quién vende y envía el producto, el plazo de entrega y la garantía. Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué comprobar al elegir una grabadora de voz",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Autonomía",
          "Horas de grabación y tipo de pilas o batería"
        ],
        [
          "Memoria",
          "Capacidad y formato del archivo"
        ],
        [
          "Micrófono",
          "Mono o estéreo, según dónde vayas a grabar"
        ],
        [
          "Uso legal",
          "Avisar y pedir permiso antes de grabar a otras personas"
        ],
        [
          "Vendedor",
          "Quién vende y envía, plazo y garantía"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-cargador-usb-c-65w-anker-nano-ii-que-mirar",
    "relacionadas": [
      "guia-bateria-externa-iniu-p50-10000mah-45w-que-mirar"
    ],
    "titulo": "Cargador USB-C de 65 W (Anker Nano II): qué significan los vatios y qué comprobar",
    "resumen": "Qué indica la ficha del cargador Anker Nano II de 65 W con tres puertos y PPS, cómo saber si tu móvil o portátil lo aprovechan y por qué conviene comprar cargadores de marca y desconfiar de los «cargadores» con funciones ocultas. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0D1RB1L66",
      "nombre": "Anker Nano II, cargador USB-C de 65 W con 3 puertos"
    },
    "fechaPublicacion": "2027-01-01T04:40:00Z",
    "fechaActualizacion": "2027-01-01T04:40:00Z",
    "tiempoLectura": "4 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según el título de la ficha, es un cargador de 65 W con tres puertos y compatibilidad PPS, de la marca Anker.",
      "Los vatios máximos solo se aprovechan si tu dispositivo y tu cable admiten esa potencia.",
      "Un cargador es un producto eléctrico: conviene de marca reconocida, y evitar «cargadores» que esconden otras funciones, como cámaras."
    ],
    "parrafos": [
      "Un solo cargador de 65 W puede servir para el móvil, la tableta y un portátil pequeño. Esta guía repasa lo que indica la ficha pública del Anker Nano II y cómo elegir bien un cargador USB-C.",
      "Según el título de la ficha de Amazon, es un cargador de carga rápida por USB-C de 65 W con tres puertos y compatibilidad PPS, de la marca Anker. El resto de características, como el tamaño o el reparto de potencia entre puertos, conviene leerlo en la ficha del vendedor antes de comprar.",
      "Los vatios indican la potencia máxima que el cargador puede entregar, no la que recibirá tu dispositivo: el móvil y el cable negocian entre sí y solo se usa lo que ambos admiten. Un móvil que carga a 25 o 30 W no irá más rápido con 65 W; en cambio, un portátil pequeño puede beneficiarse. Si usas varios puertos a la vez, la potencia suele repartirse, así que comprueba cuánto queda para cada uno.",
      "El cable importa tanto como el cargador. Para 65 W conviene un cable USB-C preparado para esa potencia, y muchos cables de regalo o muy baratos no la admiten.",
      "Por seguridad, compra cargadores de marca reconocida y con las marcas de conformidad que correspondan, porque una mala fabricación puede sobrecalentarse. Desconfía también de los «cargadores» que se anuncian con funciones ocultas, como cámaras o micrófonos para grabar sin que se note: no los recomendamos, y grabar a personas sin su conocimiento puede ser ilegal.",
      "Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué comprobar al elegir un cargador USB-C",
      "headers": [
        "Punto",
        "Qué mirar"
      ],
      "rows": [
        [
          "Potencia",
          "Vatios que admite tu dispositivo"
        ],
        [
          "Puertos",
          "Cuántos y cómo se reparte la potencia"
        ],
        [
          "Cable",
          "Preparado para la potencia que quieres usar"
        ],
        [
          "Marca y seguridad",
          "Fabricante reconocido y marcas de conformidad"
        ],
        [
          "Vendedor",
          "Quién vende y envía, y la garantía"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-detector-antiespia-k19-camaras-ocultas-que-puede-detectar",
    "relacionadas": [
      "guia-mini-camara-power-bank-1080p-que-dice-la-ley-antes-de-comprarla"
    ],
    "titulo": "Detector antiespía K19: qué puede (y qué no) detectar para protegerte de cámaras ocultas",
    "resumen": "Qué declara la ficha del detector antiespía K19 de SMT Security (RF, lente oculta, infrarrojos), cuáles son sus límites reales y qué hacer si encuentras una cámara oculta en un alojamiento o en casa. Contiene un enlace de afiliado de Amazon; no hemos probado el producto.",
    "categoria": "tecnologia",
    "etiqueta": "Guía de compra",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Guía de compra con enlace de afiliado · redactada con ayuda de IA, sin prueba del producto",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0GZNHGYZF",
      "nombre": "Detector antiespía K19 de SMT Security"
    },
    "fechaPublicacion": "2027-01-01T04:50:00Z",
    "fechaActualizacion": "2027-01-01T04:50:00Z",
    "tiempoLectura": "5 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Según la ficha, combina detección de radiofrecuencia (10 MHz a 12 GHz), un buscador de lentes con LED rojo, detección magnética y una alarma de vibración, con batería de 1,5 horas de uso.",
      "Un detector no garantiza encontrarlo todo: una cámara sin emisión de radio, como las que graban en tarjeta SD, puede pasar desapercibida para la detección RF.",
      "Si encuentras una cámara oculta en un alojamiento, no la manipules: fotografía, sal y denuncia."
    ],
    "parrafos": [
      "Las cámaras y micrófonos ocultos en alojamientos turísticos, vestuarios o baños son un riesgo real para la intimidad. Por eso existen los detectores antiespía. Esta guía repasa lo que declara la ficha pública del K19 de SMT Security y, sobre todo, sus límites.",
      "Según la ficha de Amazon, el dispositivo detecta emisiones de radiofrecuencia en un rango de 10 MHz a 12 GHz, lo que en teoría cubre cámaras wifi, micrófonos GSM, dispositivos Bluetooth y algunos rastreadores GPS. Incluye además un buscador de lentes con LED rojo, detección magnética, una alarma de vibración y un modo para localizar cámaras de visión nocturna por infrarrojos. Pesa unos 65 gramos, se carga por USB-C y la ficha indica unas 1,5 horas de uso continuo. Son datos del fabricante y del vendedor que no hemos verificado.",
      "Conviene ser realista sobre lo que un detector puede hacer. La detección por radiofrecuencia solo encuentra dispositivos que emiten señal en ese momento. Una cámara que graba en una tarjeta SD sin wifi no emite nada y puede no aparecer; para esas, el buscador de lentes y una revisión visual de objetos sospechosos son más útiles. Además, en un edificio hay muchas emisiones legítimas, como routers o móviles, que pueden dar falsas alarmas. Ningún aparato de este precio garantiza que una habitación esté limpia.",
      "Un buen método combina varias cosas: apagar las luces y buscar reflejos o pequeños puntos luminosos, revisar enchufes, detectores de humo, relojes, cargadores y peluches, y barrer la habitación con el detector despacio. Si tu alojamiento es de confianza y sospechas de algo, puedes cambiar de habitación.",
      "Si encuentras una cámara oculta, no la toques ni la desenchufes: fotografía la escena, sal de la habitación, avisa a la Policía o a la Guardia Civil y presenta una denuncia. Grabar a alguien en un espacio íntimo sin su conocimiento puede ser un delito contra la intimidad. Por eso tampoco recomendamos comprar cámaras camufladas para grabar a otras personas.",
      "Al comprar, comprueba quién vende y envía el producto y la garantía. La ficha mostraba muy pocas valoraciones cuando la consultamos, así que conviene ser prudente con las promesas de «detección total». Esta guía no incluye precio, valoraciones ni fotos del producto porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. No hemos probado el producto."
    ],
    "tabla": {
      "caption": "Qué cubre cada método para detectar cámaras ocultas",
      "headers": [
        "Método",
        "Qué detecta",
        "Límite"
      ],
      "rows": [
        [
          "Detección de radiofrecuencia",
          "Cámaras y micrófonos que emiten señal",
          "No ve los que graban sin emitir"
        ],
        [
          "Buscador de lentes",
          "Reflejos de lentes con luz roja",
          "Requiere revisar con calma y oscuridad"
        ],
        [
          "Revisión visual",
          "Objetos sospechosos: enchufes, relojes, detectores",
          "Depende de tu atención"
        ],
        [
          "Denuncia",
          "Si hay una cámara, no la manipules",
          "Avisa a las autoridades"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-libro-espias-calder-walton-guerra-inteligencia-este-oeste",
    "relacionadas": [
      "guia-detector-antiespia-k19-camaras-ocultas-que-puede-detectar"
    ],
    "titulo": "«Espías», de Calder Walton: qué ofrece este libro sobre la guerra de inteligencia entre el Este y el Oeste",
    "resumen": "Ficha del libro «Espías: La épica guerra de inteligencia entre el Este y el Oeste», de Calder Walton (Ediciones Salamina, 2024): datos de la edición en español y a quién puede interesar. Contiene un enlace de afiliado de Amazon; no hemos leído el libro.",
    "categoria": "cultura",
    "etiqueta": "Guía de lectura",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Ficha con enlace de afiliado · redactada con ayuda de IA, sin reseña propia del libro",
    "sinPersona": true,
    "afiliado": {
      "asin": "8412676386",
      "nombre": "«Espías», de Calder Walton (Ediciones Salamina)"
    },
    "fechaPublicacion": "2027-01-01T05:10:00Z",
    "fechaActualizacion": "2027-01-01T05:10:00Z",
    "tiempoLectura": "3 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Autor: Calder Walton; traducción de Hugo A. Cañete Carrasco; editorial Ediciones Salamina, publicado el 3 de abril de 2024.",
      "Edición en tapa blanda en español, de 542 páginas (ISBN 978-8412676389).",
      "Es un libro de historia de la inteligencia y del espionaje, no una obra de ficción."
    ],
    "parrafos": [
      "«Espías: La épica guerra de inteligencia entre el Este y el Oeste» es un libro de no ficción de Calder Walton, traducido al español por Hugo A. Cañete Carrasco y publicado por Ediciones Salamina en abril de 2024. Esta ficha recoge los datos de la edición que figuran en la página del producto; no hemos leído el libro y no incluimos reseña propia.",
      "Según la ficha de Amazon, la edición en tapa blanda tiene 542 páginas, mide unos 15 x 23 cm, pesa unos 800 gramos y su ISBN-13 es 978-8412676389. Amazon lo clasifica en categorías como ciencias militares, relaciones internacionales e historia militar. También hay versiones en inglés y en otros formatos, por lo que conviene comprobar que eliges la edición en español.",
      "Por el título y la clasificación, se trata de un libro para quien quiera entender la historia de los servicios de inteligencia y el espionaje entre los bloques occidental y oriental. Puede interesar a lectores de historia contemporánea, de relaciones internacionales o de seguridad. Si prefieres formarte antes de comprar, consulta la sinopsis y las primeras páginas en la ficha de Amazon.",
      "Por coherencia con nuestras normas, esta página no muestra precio, valoraciones ni la portada del libro, porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha antes de comprar. El enlace es de afiliado: si compras a través de él, NOTICIASE puede recibir una comisión sin coste extra para ti."
    ],
    "tabla": {
      "caption": "Datos de la edición según la ficha de Amazon",
      "headers": [
        "Dato",
        "Valor"
      ],
      "rows": [
        [
          "Autor",
          "Calder Walton"
        ],
        [
          "Traductor",
          "Hugo A. Cañete Carrasco"
        ],
        [
          "Editorial",
          "Ediciones Salamina"
        ],
        [
          "Publicación",
          "3 de abril de 2024"
        ],
        [
          "Formato y páginas",
          "Tapa blanda, 542 páginas"
        ],
        [
          "Idioma",
          "Español"
        ],
        [
          "ISBN-13",
          "978-8412676389"
        ]
      ]
    },
    "fuentes": []
  },
  {
    "slug": "guia-libro-manual-del-espia-carlos-alonso-martin-que-mirar",
    "relacionadas": [
      "guia-libro-espias-calder-walton-guerra-inteligencia-este-oeste"
    ],
    "titulo": "«Manual del Espía», de Carlos Alonso Martin: qué mirar antes de comprarlo",
    "resumen": "Ficha del libro «Manual del Espía: Tácticas, Estrategias y Futuro del Espionaje», de Carlos Alonso Martin (edición independiente, 2024): datos de la edición y cautelas. Contiene un enlace de afiliado de Amazon; no hemos leído el libro.",
    "categoria": "cultura",
    "etiqueta": "Guía de lectura",
    "autor": "NOTICIASE 24 H",
    "cargoAutor": "Ficha con enlace de afiliado · redactada con ayuda de IA, sin reseña propia del libro",
    "sinPersona": true,
    "afiliado": {
      "asin": "B0DGXT9MRH",
      "nombre": "«Manual del Espía», de Carlos Alonso Martin"
    },
    "fechaPublicacion": "2027-01-01T05:25:00Z",
    "fechaActualizacion": "2027-01-01T05:25:00Z",
    "tiempoLectura": "3 min",
    "imagen": "/og/discover-16x9.png",
    "claves": [
      "Autor: Carlos Alonso Martin; publicado el 12 de septiembre de 2024 en edición independiente (autopublicada).",
      "Tapa blanda en español de 240 páginas (ISBN-13 979-8339107439); también existe en Kindle y tapa dura.",
      "Es una obra divulgativa sobre espionaje: conviene leer la sinopsis y compararla con libros de historiadores antes de comprar."
    ],
    "parrafos": [
      "«Manual del Espía: Tácticas, Estrategias y Futuro del Espionaje» es un libro de Carlos Alonso Martin publicado en septiembre de 2024. Esta ficha recoge los datos que figuran en la página del producto; no hemos leído el libro y no incluimos reseña propia.",
      "Según la ficha de Amazon, la edición en tapa blanda tiene 240 páginas, mide unos 14 x 21,6 cm, pesa unos 372 gramos y su editorial es «Independently published», es decir, una edición autopublicada. Amazon lo clasifica en historia militar, historia del siglo XX y XXI y psicología. Existen también versiones Kindle y en tapa dura.",
      "Al ser una edición independiente, no ha pasado necesariamente por el control editorial de una editorial tradicional. No es un defecto en sí mismo, pero conviene leer la sinopsis, las primeras páginas disponibles y las opiniones de otros lectores antes de decidir. Si buscas una obra de referencia histórica, puedes compararla con la ficha que publicamos del libro «Espías», de Calder Walton.",
      "Esta página no muestra precio, valoraciones ni la portada del libro, porque las condiciones del programa de afiliados de Amazon no permiten mostrarlos sin sus herramientas oficiales; consúltalos en la ficha. El enlace es de afiliado: si compras a través de él, NOTICIASE puede recibir una comisión sin coste extra para ti."
    ],
    "tabla": {
      "caption": "Datos de la edición según la ficha de Amazon",
      "headers": [
        "Dato",
        "Valor"
      ],
      "rows": [
        [
          "Autor",
          "Carlos Alonso Martin"
        ],
        [
          "Editorial",
          "Independently published (autopublicación)"
        ],
        [
          "Publicación",
          "12 de septiembre de 2024"
        ],
        [
          "Formato y páginas",
          "Tapa blanda, 240 páginas"
        ],
        [
          "Idioma",
          "Español"
        ],
        [
          "ISBN-13",
          "979-8339107439"
        ]
      ]
    },
    "fuentes": []
  },
  {
    slug: "como-verificar-noticias-tiempo-real",
    titulo: "Cómo verificar noticias de última hora en menos de dos minutos sin caer en bulos virales",
    resumen: "Protocolo editorial en cinco comprobaciones rápidas que aplicamos en NOTICIASE 24 H para contrastar titulares urgentes, cifras económicas y alertas oficiales antes de compartirlas.",
    categoria: "politica",
    etiqueta: "Metodología Editorial",
    autor: "Ismael Recio Romero",
    cargoAutor: "Dirección Editorial · NOTICIASE 24 H",
    fechaPublicacion: "2026-12-08T11:00:00Z",
    fechaActualizacion: "2026-12-23T20:30:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/como-verificar-noticias-tiempo-real.png",
    claves: [
      "Comprueba siempre nuestra etiqueta «Cobertura en N medios»: un suceso real de impacto suele ser confirmado por varias redacciones independientes.",
      "Verifica fecha y hora exactas: gran parte de la desinformación viral recicla vídeos o capturas reales de años anteriores.",
      "Acude al documento primario (BOE, INE, AEMET, Banco de España) cuando una noticia cite leyes, ayudas o estadísticas."
    ],
    parrafos: [
      "En ciclos informativos de máxima velocidad, la frontera entre informarse con rigor y amplificar un rumor se decide en segundos. Los algoritmos de redes sociales premian la indignación instantánea, terreno fértil para capturas descontextualizadas.",
      "Por ese motivo hemos incorporado en NOTICIASE 24 H un motor determinista de agrupación multi-fuente: cuando dos o más cabeceras cubren el mismo acontecimiento, agrupamos sus enfoques para que puedas comparar titulares, horas y matices de un solo vistazo.",
      "Para cualquier lector, cinco comprobaciones bastan para descartar la mayoría de los bulos: identificar el medio real detrás de una imagen, revisar la marca temporal, confirmar si existe consenso entre redacciones distintas, consultar la fuente pública primaria y desconfiar de mensajes que exigen reenvío urgente.",
      "Este hábito, unido al nuevo Modo Lectura Calma disponible en la cabecera del portal, devuelve serenidad y precisión a la lectura diaria de prensa."
    ],
    fuentes: [
      { nombre: "Agencia Estatal Boletín Oficial del Estado (BOE)", url: "https://www.boe.es/" },
      { nombre: "Instituto Nacional de Estadística (INE)", url: "https://www.ine.es/" }
    ]
  },
  {
    slug: "resumen-semanal-actualidad-espana",
    titulo: "Claves de la semana en España: economía doméstica, vivienda, empleo y agenda tecnológica",
    resumen: "Síntesis clara y ordenada de los temas que marcan el bolsillo y el debate público en España: mercado inmobiliario, empleo, transición energética y seguridad digital.",
    categoria: "economia",
    etiqueta: "Síntesis Semanal",
    autor: "Ismael Recio Romero",
    cargoAutor: "Dirección Editorial · NOTICIASE 24 H",
    fechaPublicacion: "2026-12-08T09:00:00Z",
    fechaActualizacion: "2026-12-23T20:30:00Z",
    tiempoLectura: "4 min",
    imagen: "/og/resumen-semanal-actualidad-espana.png",
    claves: [
      "Vivienda, revisión de hipotecas y cesta energética continúan centrando las decisiones financieras de los hogares españoles.",
      "El mercado laboral acelera la contratación en perfiles técnicos, logística, energías renovables y ciberseguridad.",
      "Nuestro Resumen Diario Exprés (/resumen-expres) sintetiza cada jornada en 3 minutos los hechos de mayor consenso en prensa."
    ],
    parrafos: [
      "El tramo final del año concentra decisiones económicas relevantes para familias, autónomos y pymes en España. Más allá del ruido parlamentario cotidiano, tres vectores determinan el presupuesto doméstico: el coste habitacional en compra y alquiler, la estabilidad del empleo y la factura energética.",
      "En vivienda, la moderación del Euríbor a 12 meses ofrece alivio progresivo en las revisiones anuales de hipotecas variables, aunque la escasez de oferta residencial en capitales y zonas costeras mantiene tensionados los precios de acceso.",
      "En paralelo, la digitalización de trámites administrativos y medios de pago exige combinar formación continua con higiene de ciberseguridad básica en dispositivos móviles.",
      "Desde la Redacción Propia de NOTICIASE 24 H seguiremos ampliando nuestras guías verificadas y herramientas gratuitas de datos oficiales para acompañarte cada día sin muros de pago."
    ],
    fuentes: [
      { nombre: "Banco de España — Publicaciones Económicas", url: "https://www.bde.es/" },
      { nombre: "SEPE — Estadísticas de Empleo", url: "https://www.sepe.es/" }
    ]
  }
];

export const ARTICULOS_FIJOS = GUIAS_BASE.map((g) => (
  GUIAS_REVISION[g.slug]?.revisada ? { ...g, fechaRevision: GUIAS_REVISION[g.slug].revisada } : g
));

export const ACTUALIDAD_ARTICLES = [...PROPIAS_ORDENADAS, ...ARTICULOS_FIJOS];

// Piezas automáticas con datos oficiales (precio de la luz de REE y sumario del BOE).
// Las escribe scripts/generar-piezas-datos.mjs en src/data/piezas-automaticas.json. No se meten en
// el paquete del navegador (pesan mucho): el prerender las publica en /data/piezas/ y la web las pide.
export function mergeArticles(automaticas = []) {
  const fechadas = [...NOTICIAS_PROPIAS, ...automaticas].filter((a) => dentroDeVentana(a)).sort(
    (a, b) => new Date(b.fechaPublicacion).getTime() - new Date(a.fechaPublicacion).getTime()
  );
  const vistos = new Set();
  return [...fechadas, ...ARTICULOS_FIJOS].filter((a) => !vistos.has(a.slug) && vistos.add(a.slug));
}

// Piezas diarias automáticas (luz, BOE, generación…): el slug acaba en la fecha (AAAA-MM-DD). Todas las de una misma
// serie son casi iguales, así que solo la más reciente de cada serie se deja indexable; las demás siguen
// accesibles en la web pero llevan noindex y no van a los sitemaps.
export function serieDePieza(slug) {
  const m = /^(.+)-\d{4}-\d{2}-\d{2}$/.exec(String(slug || ""));
  return m ? m[1] : null;
}

export function esIndexable(art, todas = []) {
  if (!art?.automatica) return true;
  const serie = serieDePieza(art.slug);
  if (!serie) return true;
  const t = new Date(art.fechaPublicacion || 0).getTime();
  return !todas.some(
    (o) => o.slug !== art.slug && o.automatica && serieDePieza(o.slug) === serie && new Date(o.fechaPublicacion || 0).getTime() > t
  );
}

export function getActualidadBySlug(slug) {
  return ACTUALIDAD_ARTICLES.find((a) => a.slug === slug) || null;
}
