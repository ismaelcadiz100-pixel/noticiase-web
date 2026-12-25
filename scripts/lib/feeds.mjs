/**
 * Registro de fuentes de la corredera: SOLO Google News RSS (decisión de Ismael, 25/12).
 * Nada de RSS directos de medios ni de Bing. Cada feed lleva `google: true`:
 * el medio real de cada titular sale de la etiqueta <source> del propio RSS de Google.
 */

const GN = "https://news.google.com/rss";

// Ediciones (idioma, país). `lang` solo cuando el idioma es inglés.
const EDICIONES = [
  { n: "España", hl: "es", gl: "ES", ceid: "ES:es" },
  { n: "México", hl: "es-419", gl: "MX", ceid: "MX:es-419" },
  { n: "Argentina", hl: "es-419", gl: "AR", ceid: "AR:es-419" },
  { n: "Colombia", hl: "es-419", gl: "CO", ceid: "CO:es-419" },
  { n: "Chile", hl: "es-419", gl: "CL", ceid: "CL:es-419" },
  { n: "Perú", hl: "es-419", gl: "PE", ceid: "PE:es-419" },
  { n: "Venezuela", hl: "es-419", gl: "VE", ceid: "VE:es-419" },
  { n: "Ecuador", hl: "es-419", gl: "EC", ceid: "EC:es-419" },
  { n: "Uruguay", hl: "es-419", gl: "UY", ceid: "UY:es-419" },
  { n: "EE. UU. (español)", hl: "es-419", gl: "US", ceid: "US:es-419" },
  { n: "Estados Unidos", hl: "en-US", gl: "US", ceid: "US:en", lang: "en" },
  { n: "Reino Unido", hl: "en-GB", gl: "GB", ceid: "GB:en", lang: "en" },
];

const TEMAS = [
  { t: "WORLD", n: "Mundo", cat: "internacional" },
  { t: "NATION", n: "Nacional", cat: "politica" },
  { t: "BUSINESS", n: "Economía", cat: "economia" },
  { t: "TECHNOLOGY", n: "Tecnología", cat: "tecnologia" },
  { t: "ENTERTAINMENT", n: "Cultura y ocio", cat: "cultura" },
  { t: "SPORTS", n: "Deportes", cat: "deportes" },
  { t: "SCIENCE", n: "Ciencia", cat: "ciencia" },
  { t: "HEALTH", n: "Salud", cat: "salud" },
];

// Búsquedas por categoría (edición España, español). Últimas 48 h.
const BUSQUEDAS = {
  politica: [
    "Gobierno de España", "Congreso de los Diputados", "Senado España", "Pedro Sánchez", "Alberto Núñez Feijóo",
    "PP PSOE Vox Sumar", "Consejo de Ministros", "elecciones España", "Tribunal Supremo", "Tribunal Constitucional",
    "Fiscalía General del Estado", "Presupuestos Generales del Estado", "Unión Europea Parlamento Europeo",
    "Comisión Europea", "Moncloa", "Ayuntamiento de Madrid", "Generalitat de Cataluña", "Junta de Andalucía",
    "Comunidad de Madrid", "Xunta de Galicia", "Gobierno Vasco", "Generalitat Valenciana", "Junta de Castilla y León",
    "Gobierno de Canarias", "Gobierno de Aragón", "Junta de Extremadura", "Gobierno de Navarra", "Gobierno de Murcia",
    "Gobierno de Baleares", "Gobierno de Cantabria", "Gobierno de Asturias", "La Rioja Gobierno", "Castilla-La Mancha Gobierno",
    "Cádiz noticias", "Sevilla noticias", "Málaga noticias", "Granada noticias", "Córdoba noticias", "Jerez de la Frontera",
    "Barcelona noticias", "Valencia noticias", "Bilbao noticias", "Zaragoza noticias", "Alicante noticias", "Vigo noticias",
    "Valladolid noticias", "Palma noticias", "Las Palmas noticias", "Santa Cruz de Tenerife noticias", "Murcia noticias",
  ],
  internacional: [
    "guerra en Ucrania", "Gaza Israel", "Oriente Medio", "Estados Unidos Casa Blanca", "Donald Trump", "China Xi Jinping",
    "Rusia Putin", "OTAN", "Naciones Unidas ONU", "América Latina política", "Venezuela", "Cuba", "Argentina Milei", "México Sheinbaum",
    "Brasil Lula", "Colombia Petro", "Marruecos", "Francia Macron", "Alemania gobierno", "Reino Unido gobierno", "Italia Meloni",
    "Irán", "India", "Japón", "Corea", "África conflicto", "refugiados migración", "cumbre internacional", "Banco Mundial FMI",
  ],
  economia: [
    "economía España", "IBEX 35", "Banco de España", "Banco Central Europeo", "inflación IPC", "paro EPA", "SMI salario mínimo",
    "pensiones Seguridad Social", "vivienda alquiler precio", "hipotecas Euríbor", "impuestos Hacienda renta", "Bolsa de Madrid",
    "empresas resultados trimestrales", "banca Santander BBVA CaixaBank", "Inditex", "Telefónica", "Iberdrola Repsol",
    "autónomos cotizaciones", "turismo récord España", "exportaciones comercio exterior", "Wall Street", "petróleo precio", "euro dólar",
  ],
  tecnologia: [
    "inteligencia artificial", "OpenAI ChatGPT", "Apple iPhone", "Google Android", "Microsoft Windows", "Samsung Galaxy", "Tesla",
    "semiconductores chips", "ciberseguridad ataque", "redes sociales", "Meta Instagram WhatsApp", "videojuegos PlayStation Xbox Nintendo",
    "5G telecomunicaciones", "robots robótica", "startups españolas", "Xiaomi", "Amazon", "Netflix streaming",
  ],
  "ccn-cert": [
    "ciberseguridad", "ciberataque", "ransomware", "vulnerabilidad crítica", "CCN-CERT", "INCIBE", "phishing estafa", "filtración de datos",
    "hackers", "protección de datos AEPD",
  ],
  cni: [
    "Centro Nacional de Inteligencia", "Ministerio de Defensa España", "Fuerzas Armadas", "Ejército de Tierra", "Armada española",
    "Ejército del Aire", "terrorismo yihadista", "espionaje", "industria de defensa", "gasto en defensa OTAN",
  ],
  deportes: [
    "Real Madrid", "FC Barcelona", "Atlético de Madrid", "Sevilla FC", "Real Betis", "Valencia CF", "Athletic Club", "Real Sociedad",
    "Villarreal", "Cádiz CF", "Málaga CF", "LaLiga", "Champions League", "Selección española", "Copa del Rey", "baloncesto ACB",
    "NBA", "Rafa Nadal Alcaraz tenis", "Fórmula 1", "MotoGP", "ciclismo Vuelta", "balonmano", "Premier League", "Serie A", "Bundesliga",
    "Mundial 2026", "fichajes mercado", "Juegos Olímpicos",
  ],
  motor: [
    "coches eléctricos", "automóvil ventas matriculaciones", "DGT tráfico", "Fórmula 1 Alonso", "MotoGP Márquez", "Tesla Toyota Volkswagen",
    "etiqueta ambiental ZBE", "gasolina precio", "carga de vehículos eléctricos",
  ],
  cultura: [
    "cine estreno", "Premios Goya", "música concierto", "libros literatura", "teatro", "Premios Oscar", "series televisión",
    "Festival de cine", "museo exposición", "Premio Cervantes", "Carnaval de Cádiz", "Semana Santa", "flamenco", "televisión audiencias",
    "famosos celebrities", "Netflix estrenos", "Eurovisión",
  ],
  ciencia: [
    "ciencia investigación", "CSIC", "cambio climático", "astronomía", "física cuántica", "paleontología descubrimiento",
    "biología genética", "NASA ESA", "medio ambiente biodiversidad", "oceanografía", "arqueología hallazgo",
  ],
  salud: [
    "sanidad España", "Ministerio de Sanidad", "gripe covid vacuna", "cáncer investigación", "salud mental", "OMS Organización Mundial de la Salud",
    "hospitales listas de espera", "medicamentos Agencia del Medicamento", "nutrición dieta", "obesidad diabetes", "Alzheimer",
  ],
  sucesos: [
    "sucesos", "Policía Nacional detenido", "Guardia Civil operación", "accidente de tráfico", "incendio", "juicio audiencia", "narcotráfico",
    "violencia de género", "desaparecido", "robo atraco",
  ],
  educacion: [
    "educación España", "universidad", "selectividad EBAU", "colegios profesores", "becas", "Formación Profesional", "PISA informe",
  ],
  empleo: [
    "empleo ofertas trabajo", "reforma laboral", "afiliación Seguridad Social", "convenio colectivo huelga", "oposiciones empleo público",
  ],
  espacio: [
    "NASA misión", "SpaceX Starship", "Agencia Espacial Europea", "Luna Marte", "telescopio James Webb", "satélites lanzamiento",
    "astronautas Estación Espacial", "eclipse cometa", "agujero negro", "cohete lanzamiento",
  ],
  agricultura: [
    "agricultura campo", "ganadería precios", "agricultores protestas PAC", "aceite de oliva cosecha", "sequía embalses", "pesca flota",
    "vino viñedo", "frutas hortalizas exportación",
  ],
  biomedicina: [
    "biomedicina avance", "terapia génica", "ensayo clínico", "inmunoterapia", "células madre",
  ],
  criptomonedas: [
    "bitcoin", "ethereum", "criptomonedas", "blockchain", "stablecoin regulación MiCA", "CNMV criptoactivos", "binance coinbase", "NFT tokens",
  ],
  ecosistema: [
    "start-up emprendedores", "innovación empresarial", "venture capital inversión startups", "ayudas Next Generation", "fondos europeos", "ecosistema emprendedor",
    "unicornio tecnológico",
  ],
  gastronomia: [
    "gastronomía", "restaurantes Estrella Michelin", "recetas cocina", "vino denominación de origen", "tapas", "chefs", "turrón dulces Navidad",
    "aceite de oliva cocina", "cerveza artesana", "pan panadería",
  ],
  inmobiliaria: [
    "mercado inmobiliario", "precio vivienda", "alquiler turístico", "compraventa viviendas", "ley de vivienda", "construcción obra nueva",
    "idealista fotocasa", "okupación desahucios",
  ],
  moda: [
    "moda tendencias", "pasarela Cibeles", "Zara Inditex moda", "diseñadores", "belleza cosmética", "alta costura", "joyería relojes", "moda sostenible",
  ],
  renovables: [
    "energías renovables", "energía solar fotovoltaica", "energía eólica", "hidrógeno verde", "autoconsumo", "precio de la luz", "baterías almacenamiento",
  ],
  viajes: [
    "viajes turismo", "aeropuertos Aena vuelos", "Ryanair Iberia", "hoteles ocupación", "destinos vacaciones", "Renfe AVE", "cruceros", "Semana Santa viajes",
    "turismo rural",
  ],
};

const FEEDS_GENERADOS = [];

// 1) Portadas y temas de cada edición de Google News.
for (const e of EDICIONES) {
  const q = `hl=${e.hl}&gl=${e.gl}&ceid=${e.ceid}`;
  const lang = e.lang ? { lang: e.lang } : {};
  FEEDS_GENERADOS.push({
    url: `${GN}?${q}`,
    fuente: `Google News · ${e.n} · Portada`,
    categoria: "internacional",
    google: true,
    max: 60,
    ...lang,
  });
  for (const tema of TEMAS) {
    FEEDS_GENERADOS.push({
      url: `${GN}/headlines/section/topic/${tema.t}?${q}`,
      fuente: `Google News · ${e.n} · ${tema.n}`,
      categoria: tema.cat,
      google: true,
      max: 60,
      ...lang,
    });
  }
}

// 2) Búsquedas temáticas (España, español, últimas 48 h).
for (const [categoria, consultas] of Object.entries(BUSQUEDAS)) {
  for (const consulta of consultas) {
    const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({
      url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`,
      fuente: `Google News · ${consulta}`,
      categoria,
      google: true,
      max: 40,
    });
  }
}

// 3) Temas de última hora en inglés (mundo, economía, tecnología, ciencia).
for (const consulta of [
  "breaking news", "world news", "global economy", "artificial intelligence", "climate", "space exploration", "cybersecurity", "Premier League",
]) {
  const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
  FEEDS_GENERADOS.push({
    url: `${GN}/search?q=${q}&hl=en-US&gl=US&ceid=US:en`,
    fuente: `Google News · ${consulta} (EN)`,
    categoria: /economy/.test(consulta) ? "economia" : /intelligence/.test(consulta) ? "tecnologia" : /cyber/.test(consulta) ? "ccn-cert" : /space/.test(consulta) ? "espacio" : /climate/.test(consulta) ? "ciencia" : /Premier/.test(consulta) ? "deportes" : "internacional",
    google: true,
    max: 40,
    lang: "en",
  });
}

// 4) Más ediciones de Google News (países hispanos y anglófonos), con sus 8 temas.
const EDICIONES_EXTRA = [
  { n: "Bolivia", hl: "es-419", gl: "BO", ceid: "BO:es-419" },
  { n: "Paraguay", hl: "es-419", gl: "PY", ceid: "PY:es-419" },
  { n: "Costa Rica", hl: "es-419", gl: "CR", ceid: "CR:es-419" },
  { n: "Panamá", hl: "es-419", gl: "PA", ceid: "PA:es-419" },
  { n: "República Dominicana", hl: "es-419", gl: "DO", ceid: "DO:es-419" },
  { n: "Guatemala", hl: "es-419", gl: "GT", ceid: "GT:es-419" },
  { n: "Honduras", hl: "es-419", gl: "HN", ceid: "HN:es-419" },
  { n: "El Salvador", hl: "es-419", gl: "SV", ceid: "SV:es-419" },
  { n: "Nicaragua", hl: "es-419", gl: "NI", ceid: "NI:es-419" },
  { n: "Cuba", hl: "es-419", gl: "CU", ceid: "CU:es-419" },
  { n: "Puerto Rico", hl: "es-419", gl: "PR", ceid: "PR:es-419" },
  { n: "Canadá", hl: "en-CA", gl: "CA", ceid: "CA:en", lang: "en" },
  { n: "Australia", hl: "en-AU", gl: "AU", ceid: "AU:en", lang: "en" },
  { n: "Irlanda", hl: "en-IE", gl: "IE", ceid: "IE:en", lang: "en" },
  { n: "India", hl: "en-IN", gl: "IN", ceid: "IN:en", lang: "en" },
  { n: "Sudáfrica", hl: "en-ZA", gl: "ZA", ceid: "ZA:en", lang: "en" },
  { n: "Nueva Zelanda", hl: "en-NZ", gl: "NZ", ceid: "NZ:en", lang: "en" },
];
for (const e of EDICIONES_EXTRA) {
  const q = `hl=${e.hl}&gl=${e.gl}&ceid=${e.ceid}`;
  const lang = e.lang ? { lang: e.lang } : {};
  FEEDS_GENERADOS.push({ url: `${GN}?${q}`, fuente: `Google News · ${e.n} · Portada`, categoria: "internacional", google: true, max: 60, ...lang });
  for (const tema of TEMAS) {
    FEEDS_GENERADOS.push({ url: `${GN}/headlines/section/topic/${tema.t}?${q}`, fuente: `Google News · ${e.n} · ${tema.n}`, categoria: tema.cat, google: true, max: 60, ...lang });
  }
}

// 5) Provincias y grandes ciudades de España: noticias locales por tema.
const PROVINCIAS = [
  "Almería", "Cádiz", "Córdoba", "Granada", "Huelva", "Jaén", "Málaga", "Sevilla", "Huesca", "Teruel", "Zaragoza", "Asturias", "Baleares",
  "Las Palmas", "Santa Cruz de Tenerife", "Cantabria", "Ávila", "Burgos", "León", "Palencia", "Salamanca", "Segovia", "Soria", "Valladolid", "Zamora",
  "Albacete", "Ciudad Real", "Cuenca", "Guadalajara", "Toledo", "Barcelona", "Girona", "Lleida", "Tarragona", "Alicante", "Castellón", "Valencia",
  "Badajoz", "Cáceres", "A Coruña", "Lugo", "Ourense", "Pontevedra", "Madrid", "Murcia", "Navarra", "Álava", "Guipúzcoa", "Vizcaya", "La Rioja",
  "Ceuta", "Melilla", "Jerez de la Frontera", "Vigo", "Gijón", "Bilbao", "San Sebastián", "Pamplona", "Santander", "Marbella", "Algeciras",
];
const TEMAS_LOCALES = [
  { s: "sucesos", cat: "sucesos" },
  { s: "economía empresas", cat: "economia" },
  { s: "deportes fútbol", cat: "deportes" },
  { s: "cultura fiestas", cat: "cultura" },
  { s: "sanidad hospital", cat: "salud" },
  { s: "ayuntamiento alcalde pleno", cat: "politica" },
  { s: "turismo", cat: "viajes" },
  { s: "educación universidad", cat: "educacion" },
];
for (const prov of PROVINCIAS) {
  for (const tl of TEMAS_LOCALES) {
    const q = encodeURIComponent(`${prov} ${tl.s} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({
      url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`,
      fuente: `Google News · ${prov} · ${tl.s}`,
      categoria: tl.cat,
      google: true,
      max: 30,
    });
  }
}

// 6) Más búsquedas temáticas (España y mundo) y en inglés.
const BUSQUEDAS_EXTRA = {
  politica: ["Vox", "Sumar Yolanda Díaz", "Podemos", "ERC Junts", "PNV Bildu", "Isabel Díaz Ayuso", "Pedro Sánchez Feijóo debate", "moción de censura", "indultos amnistía", "corrupción investigación judicial", "CGPJ jueces", "Defensor del Pueblo", "Tribunal de Cuentas", "financiación autonómica", "inmigración regularización", "Casa Real Felipe VI", "elecciones autonómicas", "elecciones municipales", "Parlamento de Andalucía", "Parlament de Catalunya"],
  internacional: ["Unión Europea cumbre", "Brexit Reino Unido", "Argentina economía", "Venezuela Maduro", "Nicaragua Ortega", "Perú política", "Chile Boric Kast", "Bolivia gobierno", "Ecuador Noboa", "Panamá canal", "Haití crisis", "Siria", "Líbano Hezbolá", "Turquía Erdogan", "Pakistán India", "Taiwán", "Corea del Norte", "Sudán conflicto", "Etiopía", "Nigeria", "Egipto", "Arabia Saudí", "Emiratos Dubái", "Canadá Trudeau", "Australia gobierno", "Groenlandia", "Ártico", "Mar Rojo hutíes"],
  economia: ["Reserva Federal tipos de interés", "Bolsa Wall Street Nasdaq", "oro precio", "deuda pública prima de riesgo", "déficit público", "PIB crecimiento", "Eurostat", "OPEP petróleo", "aranceles comercio", "fusiones adquisiciones OPA", "Banco Sabadell BBVA", "Mercadona", "El Corte Inglés", "Amazon Walmart", "Airbus Boeing", "Seat Volkswagen", "Repsol Cepsa", "Endesa Naturgy", "Inditex Mango", "salarios convenios", "jubilación edad", "ERTE despidos", "huelga sindicatos", "cooperativas pymes"],
  tecnologia: ["Nvidia", "Google Gemini", "Anthropic Claude", "Microsoft Copilot", "Apple Vision", "iOS Android actualización", "Starlink satélite internet", "Windows 11", "ordenadores portátiles", "móviles lanzamiento", "realidad virtual", "drones", "impresión 3D", "computación cuántica", "TikTok", "X Twitter Musk", "Telegram", "Spotify", "YouTube", "Steam videojuegos", "Nintendo Switch", "Xbox", "PlayStation 5"],
  deportes: ["Barça Real Madrid clásico", "Mbappé Vinicius", "Lamine Yamal", "Champions League sorteo", "Europa League", "Liga Femenina", "Selección femenina", "Rafa Nadal", "Carlos Alcaraz", "Fernando Alonso", "Marc Márquez", "Tour de Francia", "Vuelta a España", "Roland Garros Wimbledon", "Open de Australia", "NFL", "MLB béisbol", "boxeo", "UFC MMA", "atletismo", "natación", "golf", "Copa América", "Mundial de clubes", "Mundial de baloncesto", "Euroliga", "Real Madrid baloncesto", "Barça baloncesto"],
  ciencia: ["cambio climático informe", "terremoto", "volcán erupción", "huracán tormenta", "dinosaurios", "genética ADN", "neurociencia cerebro", "física partículas CERN", "química materiales", "matemáticas", "energía nuclear fusión", "océanos", "biodiversidad especies", "gripe aviar", "Antártida"],
  salud: ["vacunas", "cáncer tratamiento", "diabetes", "salud mental depresión", "alimentación saludable", "sueño insomnio", "ejercicio salud", "Alzheimer Parkinson", "enfermedades raras", "sarampión", "dengue", "farmacias", "médicos huelga", "urgencias colapso", "donación de órganos"],
  cultura: ["cine español", "Pedro Almodóvar", "Premios Goya nominaciones", "Premios Grammy", "Premios Princesa de Asturias", "Nobel de Literatura", "Festival de San Sebastián", "Feria del Libro", "Museo del Prado", "Teatro Real ópera", "conciertos gira", "Rosalía", "Bad Bunny", "Taylor Swift", "reality televisión", "MasterChef", "La Casa de Papel", "Netflix series", "Disney Marvel", "Star Wars", "Reyes Magos cabalgata", "Navidad lotería", "Nochevieja campanadas"],
  sucesos: ["tribunales sentencia", "juicio jurado", "terrorismo", "crimen asesinato", "estafa fraude", "incendio forestal", "accidente aéreo", "temporal inundaciones DANA", "ola de frío calor", "tráfico accidentes mortales", "Policía detiene", "operación antidroga", "fugitivo detenido", "rescate montaña", "naufragio patera"],
};
for (const [categoria, consultas] of Object.entries(BUSQUEDAS_EXTRA)) {
  for (const consulta of consultas) {
    const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · ${consulta}`, categoria, google: true, max: 40 });
  }
}
// Las mismas búsquedas internacionales leídas desde México y Argentina.
for (const ed of [{ n: "MX", hl: "es-419", gl: "MX", ceid: "MX:es-419" }, { n: "AR", hl: "es-419", gl: "AR", ceid: "AR:es-419" }, { n: "CO", hl: "es-419", gl: "CO", ceid: "CO:es-419" }]) {
  for (const consulta of BUSQUEDAS.internacional.slice(0, 15).concat(BUSQUEDAS.economia.slice(0, 8), BUSQUEDAS.deportes.slice(0, 8))) {
    const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=${ed.hl}&gl=${ed.gl}&ceid=${ed.ceid}`, fuente: `Google News · ${ed.n} · ${consulta}`, categoria: BUSQUEDAS.deportes.includes(consulta) ? "deportes" : BUSQUEDAS.economia.includes(consulta) ? "economia" : "internacional", google: true, max: 30 });
  }
}
const EN_EXTRA = [
  ["Ukraine war", "internacional"], ["Middle East", "internacional"], ["White House Trump", "internacional"], ["European Union", "internacional"],
  ["stock market", "economia"], ["inflation interest rates", "economia"], ["oil prices", "economia"], ["bitcoin", "criptomonedas"],
  ["OpenAI Anthropic Google AI", "tecnologia"], ["Apple Samsung smartphone", "tecnologia"], ["ransomware attack", "ccn-cert"], ["data breach", "ccn-cert"],
  ["NASA SpaceX", "espacio"], ["climate change", "ciencia"], ["cancer research", "salud"], ["La Liga Real Madrid Barcelona", "deportes"],
  ["Champions League", "deportes"], ["NBA", "deportes"], ["Formula 1", "deportes"], ["Spain news", "politica"], ["Hollywood movies", "cultura"], ["travel tourism", "viajes"],
];
for (const [consulta, categoria] of EN_EXTRA) {
  const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
  FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=en-US&gl=US&ceid=US:en`, fuente: `Google News · ${consulta} (EN)`, categoria, google: true, max: 40, lang: "en" });
  FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=en-GB&gl=GB&ceid=GB:en`, fuente: `Google News · ${consulta} (EN-GB)`, categoria, google: true, max: 40, lang: "en" });
}

// 7) Veinte grupos temáticos nuevos (25/12) + horóscopo. Todo Google News, últimas 48 h.
const GRUPOS = [
  { g: "Mascotas y animales", cat: "ciencia", q: ["mascotas perros", "gatos adopción", "animales abandonados", "veterinarios", "fauna salvaje", "lince ibérico", "ballenas delfines", "aves migratorias", "zoológico", "caballos", "abejas", "mascotas cuidados invierno"] },
  { g: "Jardinería y naturaleza", cat: "ciencia", q: ["jardinería plantas", "huerto urbano", "bosques reforestación", "parques naturales", "senderismo rutas", "setas micología", "flores", "paisajismo"] },
  { g: "Hogar y bricolaje", cat: "inmobiliaria", q: ["decoración hogar", "reformas casa", "bricolaje", "electrodomésticos", "ahorro energético hogar", "limpieza consejos", "muebles", "domótica casa inteligente"] },
  { g: "Familia y crianza", cat: "educacion", q: ["crianza hijos", "embarazo maternidad", "conciliación familiar", "adolescentes redes sociales", "natalidad", "adopción", "ayudas familias", "bullying acoso escolar"] },
  { g: "Mayores y jubilación", cat: "salud", q: ["jubilados pensiones", "residencias de mayores", "dependencia ayudas", "envejecimiento", "soledad no deseada", "abuelos", "tercera edad actividades", "IMSERSO viajes"] },
  { g: "Fitness y deporte popular", cat: "deportes", q: ["running carreras populares", "maratón", "gimnasio entrenamiento", "ciclismo aficionado", "padel", "senderismo montaña", "triatlón", "crossfit", "fútbol base"] },
  { g: "Bienestar y mente", cat: "salud", q: ["yoga meditación", "mindfulness", "estrés ansiedad", "psicología", "hábitos saludables", "autoayuda", "descanso sueño", "terapia"] },
  { g: "Belleza y cuidado personal", cat: "moda", q: ["cosmética cuidado piel", "peluquería tendencias", "perfumes", "maquillaje", "cirugía estética", "barba cuidado", "uñas manicura", "protección solar"] },
  { g: "Música", cat: "cultura", q: ["música pop", "rock concierto", "reguetón", "hip hop rap", "música clásica", "flamenco cante", "festivales de música", "álbum nuevo lanzamiento", "Spotify ranking", "ópera zarzuela"] },
  { g: "Cine y estrenos", cat: "cultura", q: ["estrenos cine", "taquilla", "críticas películas", "directores cine español", "Netflix películas", "Disney Pixar", "cine de terror", "documentales", "actores entrevistas"] },
  { g: "Series y televisión", cat: "cultura", q: ["series estreno", "HBO Max", "Prime Video", "Movistar Plus", "audiencias TV", "programas de televisión", "reality shows", "telenovelas", "concursos televisión"] },
  { g: "Libros y literatura", cat: "cultura", q: ["novedades literarias", "novela negra", "poesía", "autores best seller", "librerías", "Premio Planeta", "Premio Nadal", "cómics manga", "bibliotecas"] },
  { g: "Arte y exposiciones", cat: "cultura", q: ["arte contemporáneo", "exposición pintura", "fotografía", "museos visitantes", "subasta de arte", "escultura", "arquitectura", "patrimonio histórico"] },
  { g: "Historia y memoria", cat: "cultura", q: ["historia de España", "Segunda Guerra Mundial", "Guerra Civil memoria", "Imperio romano", "Edad Media", "Egipto antiguo", "efemérides hoy", "yacimiento arqueológico"] },
  { g: "Religión y Vaticano", cat: "internacional", q: ["Papa León Vaticano", "Iglesia católica", "Semana Santa cofradías", "Ramadán islam", "judaísmo", "Navidad misa", "obispos España", "peregrinación Camino de Santiago"] },
  { g: "Medioambiente y clima", cat: "ciencia", q: ["contaminación aire", "reciclaje residuos", "plásticos océanos", "sequía agua", "incendios forestales", "cumbre del clima COP", "movilidad sostenible", "economía circular"] },
  { g: "Meteorología", cat: "ciencia", q: ["AEMET previsión tiempo", "temporal lluvias", "nieve frío", "ola de calor", "borrasca viento", "alerta naranja", "previsión Navidad tiempo", "tiempo fin de semana"] },
  { g: "Sorteos y loterías", cat: "cultura", q: ["Lotería de Navidad", "El Gordo sorteo", "Euromillones", "Bonoloto Primitiva", "ONCE cupón", "Lotería del Niño", "premio gordo administración", "quiniela"] },
  { g: "Consumo y ahorro", cat: "economia", q: ["consumo OCU", "rebajas ofertas", "Black Friday", "precios supermercados", "cesta de la compra", "facturas luz gas ahorro", "comparador seguros", "banca comisiones"] },
  { g: "Emprendimiento y trabajo", cat: "empleo", q: ["emprendedores autónomos", "teletrabajo", "semana laboral 4 días", "freelance", "FP dual", "oposiciones", "marca personal", "salarios por sectores"] },
];
for (const grupo of GRUPOS) {
  for (const consulta of grupo.q) {
    const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · ${grupo.g} · ${consulta}`, categoria: grupo.cat, google: true, max: 30 });
  }
}
// Horóscopo (unos pocos feeds, sección propia): diario, semanal y por signos.
const SIGNOS = ["Aries", "Tauro", "Géminis", "Cáncer", "Leo", "Virgo", "Libra", "Escorpio", "Sagitario", "Capricornio", "Acuario", "Piscis"];
for (const consulta of ["horóscopo de hoy", "horóscopo semanal", "horóscopo del amor", "horóscopo chino", "predicciones astrológicas año nuevo"]) {
  const q = encodeURIComponent(`${consulta} when:3d`).replace(/%20/g, "+");
  FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · Horóscopo · ${consulta}`, categoria: "horoscopo", google: true, max: 20 });
}
for (const signo of SIGNOS) {
  const q = encodeURIComponent(`horóscopo ${signo} when:3d`).replace(/%20/g, "+");
  FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · Horóscopo · ${signo}`, categoria: "horoscopo", google: true, max: 12 });
}

// Los nombres de fuente deben ser únicos (los comprueba validate-release).
const vistos = new Set();
export const FEEDS = FEEDS_GENERADOS.filter((f) => {
  if (vistos.has(f.fuente)) return false;
  vistos.add(f.fuente);
  return true;
});
