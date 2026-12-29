import { FEEDS_DIRECTOS } from "./feeds-directos.mjs";
import { FEEDS_DIRECTOS_2 } from "./feeds-directos-2.mjs";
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
  const q = encodeURIComponent(`${consulta} when:1d`).replace(/%20/g, "+");
  FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · Horóscopo · ${consulta}`, categoria: "horoscopo", google: true, max: 10 });
}
for (const signo of SIGNOS) {
  const q = encodeURIComponent(`horóscopo ${signo} when:1d`).replace(/%20/g, "+");
  FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · Horóscopo · ${signo}`, categoria: "horoscopo", google: true, max: 6 });
}

// 8) Cuarenta grupos más (25/12), con más peso en las secciones con menos noticias.
const GRUPOS_40 = [
  // Ciberseguridad
  { g: "Ciberseguridad empresa", cat: "ccn-cert", q: ["ciberseguridad empresas pymes", "ataque informático hospital", "fraude bancario online", "robo de identidad", "malware Android", "vulnerabilidad Windows parche", "seguridad Microsoft Google fallo", "ENS Esquema Nacional de Seguridad", "NIS2 directiva ciberseguridad", "contraseñas filtradas", "estafa SMS smishing", "deepfake estafa"] },
  { g: "Ciberdefensa y amenazas", cat: "ccn-cert", q: ["APT grupo hacker estatal", "ciberguerra", "infraestructuras críticas ataque", "ransomware España víctima", "Europol ciberdelincuentes", "Guardia Civil ciberdelito", "bots desinformación", "cifrado privacidad"] },
  // Inteligencia y defensa
  { g: "Defensa y seguridad", cat: "cni", q: ["contratos defensa España", "Eurofighter F-35", "submarino S-80", "misiles defensa antiaérea", "ejército ucraniano", "OTAN cumbre gasto", "operaciones militares España exterior", "drones militares", "Indra defensa", "base de Rota Morón"] },
  { g: "Inteligencia y geopolítica", cat: "cni", q: ["servicios de inteligencia", "espías detenidos", "CNI Gobierno secretos oficiales", "geopolítica análisis", "Real Instituto Elcano informe", "sanciones Rusia", "Indo-Pacífico", "Mediterráneo seguridad"] },
  // Motor
  { g: "Coches y movilidad", cat: "motor", q: ["coches nuevos lanzamiento", "SUV eléctrico", "Plan Moves ayudas coche eléctrico", "prueba de coche", "matriculaciones diciembre", "BYD Tesla China", "Toyota híbridos", "coches de segunda mano", "seguros de coche", "ITV normativa"] },
  { g: "Motor competición", cat: "motor", q: ["Fórmula 1 resultados", "MotoGP carrera", "Rally Dakar", "Mundial de Rallys", "Fórmula E", "NASCAR IndyCar", "Alonso Aston Martin", "Sainz Williams", "Pedrosa Acosta Márquez", "Le Mans resistencia"] },
  // Empleo
  { g: "Mercado laboral", cat: "empleo", q: ["paro registrado", "afiliados Seguridad Social", "contratos indefinidos", "despidos ERE", "ofertas de empleo", "salario medio España", "bajas laborales", "trabajo temporal campaña Navidad", "jóvenes empleo", "mujeres brecha salarial"] },
  { g: "Empleo público y formación", cat: "empleo", q: ["oposiciones convocatoria", "empleo público plazas", "curso formación empleo", "SEPE prestaciones", "ingreso mínimo vital", "subsidio desempleo", "prácticas becarios", "teletrabajo ley"] },
  // Espacio
  { g: "Misiones espaciales", cat: "espacio", q: ["Artemis Luna misión", "Starship lanzamiento", "Blue Origin New Glenn", "Estación Espacial Internacional", "Marte rover", "sonda espacial", "telescopio espacial", "satélite lanzado", "Ariane 6", "China Tiangong"] },
  { g: "Astronomía y cielo", cat: "espacio", q: ["lluvia de estrellas", "eclipse", "cometa visible", "planeta descubierto exoplaneta", "agujeros negros descubrimiento", "luna llena", "aurora boreal", "observatorio astronomía España"] },
  // Agricultura
  { g: "Campo y ganadería", cat: "agricultura", q: ["agricultores precios origen", "cosecha de aceituna", "precio del aceite", "ganaderos dermatosis nodular", "peste porcina", "cereal cosecha precio", "regadíos trasvase", "cooperativas agroalimentarias", "ASAJA COAG UPA", "tractorada protestas", "Mercosur agricultores", "viñedo vendimia"] },
  { g: "Pesca y alimentación", cat: "agricultura", q: ["pesca flota", "acuicultura", "industria alimentaria", "exportación de frutas", "fresas Huelva", "cítricos naranja", "jamón ibérico", "queso leche precio"] },
  // Biomedicina
  { g: "Investigación biomédica", cat: "biomedicina", q: ["ensayo clínico fase 3", "terapia CAR-T", "vacuna ARN mensajero", "CRISPR edición genética", "inteligencia artificial diagnóstico", "medicina personalizada", "Alzheimer fármaco", "resistencia antibióticos", "biotecnología empresa", "Instituto de Salud Carlos III", "CNIO investigación cáncer", "trasplante avance"] },
  // Criptomonedas
  { g: "Cripto y finanzas digitales", cat: "criptomonedas", q: ["bitcoin precio hoy", "ethereum ETF", "Solana XRP", "Binance regulación", "Coinbase", "Strategy bitcoin tesorería", "memecoins", "euro digital BCE", "tokenización activos", "hackeo criptomonedas", "minería bitcoin", "CBDC"] },
  // Ecosistema
  { g: "Ecosistema y sostenibilidad", cat: "ecosistema", q: ["sostenibilidad empresas ESG", "huella de carbono", "ley de clima", "parques nacionales", "espacios protegidos Doñana", "mar Menor", "biodiversidad pérdida", "agua potable restricciones", "contaminación plásticos", "ecologismo protestas", "Greenpeace WWF", "economía azul"] },
  // Gastronomía
  { g: "Cocina y vinos", cat: "gastronomia", q: ["recetas fáciles", "recetas de Navidad", "restaurantes nuevos", "estrella Michelin 2027", "guía Repsol soles", "vinos premios", "bodegas Jerez", "cava Navidad", "cocina andaluza", "dulces típicos", "cafés cafeterías", "cócteles coctelería"] },
  // Inmobiliaria
  { g: "Vivienda y suelo", cat: "inmobiliaria", q: ["precio vivienda segunda mano", "compraventas INE", "hipotecas firmadas", "alquiler subida precios", "vivienda protegida", "suelo público vivienda", "SAREB Sepes vivienda", "desahucios", "pisos turísticos", "inversión inmobiliaria socimi", "promotoras", "Euríbor hoy"] },
  // Moda
  { g: "Moda y tendencias", cat: "moda", q: ["moda tendencias invierno", "Zara Mango Inditex", "desfile", "diseñador español", "ropa deportiva", "zapatillas lanzamiento", "bolsos lujo", "Louis Vuitton Gucci", "moda de segunda mano", "estilo celebrities alfombra roja", "joyas", "gafas"] },
  // Renovables
  { g: "Energía y renovables", cat: "renovables", q: ["fotovoltaica récord", "parque eólico marino", "baterías almacenamiento", "hidrógeno verde proyecto", "autoconsumo comunidad energética", "precio luz mercado mayorista", "red eléctrica apagón", "REE Redeia", "Iberdrola renovables", "Naturgy Endesa", "geotermia", "coche eléctrico carga"] },
  // Generalistas reforzadas
  { g: "Política nacional", cat: "politica", q: ["Congreso votación ley", "Senado PP bloqueo", "Gobierno Consejo de Ministros aprueba", "PSOE congreso", "PP Génova", "Vox Abascal", "Sumar Podemos", "Junts Puigdemont", "ERC Junqueras", "presupuestos prórroga", "financiación Cataluña", "Fiscal general juicio"] },
  { g: "Política internacional", cat: "internacional", q: ["Trump aranceles", "Putin Zelenski negociación", "Netanyahu", "Xi Jinping Trump", "Milei", "Sheinbaum", "Lula Brasil", "Maduro Venezuela", "Macron", "Starmer", "Merz", "Meloni"] },
  { g: "Economía y mercados", cat: "economia", q: ["IBEX 35 cierre", "Wall Street cierre", "euro dólar cambio", "Brent petróleo", "Banco Central Europeo tipos", "IPC adelantado", "PIB España trimestre", "deuda pública", "bancos beneficios", "bonos rentabilidad", "oro máximo histórico", "Nasdaq tecnológicas"] },
  { g: "Tecnología y gadgets", cat: "tecnologia", q: ["iPhone nuevo", "Samsung Galaxy", "Google Pixel", "ChatGPT novedades", "Gemini Google IA", "Claude Anthropic", "Meta IA", "Nvidia resultados", "portátiles análisis", "auriculares", "smartwatch", "televisores OLED"] },
  { g: "Fútbol", cat: "deportes", q: ["Real Madrid hoy", "Barcelona hoy", "Atlético hoy", "LaLiga jornada resultados", "Champions League resultados", "Copa del Rey sorteo", "fichajes invierno", "Selección española convocatoria", "Premier League jornada", "Serie A Bundesliga", "Mundial 2026 clasificados", "árbitros VAR polémica"] },
  { g: "Otros deportes", cat: "deportes", q: ["baloncesto Liga Endesa", "NBA resultados", "tenis ATP", "Alcaraz", "ciclismo", "atletismo récord", "natación", "balonmano", "voleibol", "rugby", "esquí nieve", "Juegos Olímpicos Invierno"] },
  { g: "Ciencia y descubrimientos", cat: "ciencia", q: ["descubrimiento científico", "estudio Nature Science", "universidad investigadores españoles", "inteligencia artificial ciencia", "arqueología", "paleontología", "cambio climático estudio", "fusión nuclear", "física", "químicos premio", "evolución humana", "océanos profundos"] },
  { g: "Salud pública", cat: "salud", q: ["gripe casos", "covid casos", "vacunación campaña", "cribado cáncer", "atención primaria", "médicos huelga", "listas de espera sanidad", "medicamentos desabastecimiento", "salud mental jóvenes", "alimentación ultraprocesados", "tabaco vapeadores", "obesidad infantil"] },
  { g: "Cultura y espectáculos", cat: "cultura", q: ["estreno película", "concierto gira", "teatro estreno", "festival", "premios cine", "novela premio", "exposición museo", "serie estreno plataforma", "televisión programa", "famosos pareja", "Eurovisión", "videojuegos lanzamiento"] },
  { g: "Sucesos y tribunales", cat: "sucesos", q: ["detenido", "investigan muerte", "accidente tráfico fallecidos", "incendio vivienda", "operación policial", "juicio sentencia", "violencia machista", "robos", "narcotráfico incautación", "estafa detenidos", "desaparecida búsqueda", "tiroteo"] },
  { g: "Educación y universidad", cat: "educacion", q: ["universidades ranking", "profesores huelga", "oposiciones docentes", "selectividad notas", "FP matrícula", "becas MEC", "fracaso escolar", "móviles en clase", "ley educativa", "máster precio", "Erasmus", "colegios concertados"] },
  { g: "Viajes y turismo", cat: "viajes", q: ["escapadas puente", "turistas llegadas récord", "aeropuerto retrasos", "huelga aerolíneas", "hoteles precio", "Renfe trenes", "viajar barato", "destinos 2027", "Canarias turismo", "Baleares turismo", "cruceros", "nieve estaciones esquí"] },
  { g: "Horóscopo extra", cat: "horoscopo", q: ["horóscopo mañana", "horóscopo mensual enero 2027", "tarot hoy", "astrología Luna", "numerología", "compatibilidad signos", "predicciones 2027", "horóscopo Mhoni Vidente"] },
  { g: "Mundo hispano", cat: "internacional", q: ["México noticias", "Argentina noticias", "Colombia noticias", "Chile noticias", "Perú noticias", "Venezuela noticias", "Cuba noticias", "Uruguay Paraguay noticias", "Centroamérica noticias", "Estados Unidos latinos"] },
  { g: "Mundo en inglés", cat: "internacional", q: ["Ukraine Russia latest", "Gaza ceasefire", "Trump administration", "UK politics", "China economy", "Europe energy", "India news", "Africa news"], lang: "en", hl: "en-US", gl: "US", ceid: "US:en" },
  { g: "Sociedad y tendencias", cat: "cultura", q: ["redes sociales tendencia viral", "influencers", "natalidad", "vivienda jóvenes", "soledad", "religión", "inmigración integración", "feminismo igualdad", "LGBTI", "voluntariado", "ONG solidaridad", "Navidad tradiciones"] },
  { g: "Clima y naturaleza", cat: "ecosistema", q: ["AEMET aviso", "borrasca", "nevadas", "calor récord", "lluvias inundaciones", "DANA", "incendios", "reservas embalses", "glaciares", "huracanes", "terremoto hoy", "volcán La Palma"] },
  { g: "Transporte e infraestructuras", cat: "economia", q: ["Renfe retrasos", "Adif obras", "AVE nuevas líneas", "puertos Algeciras", "carreteras autovía obra", "metro Madrid Barcelona", "aeropuerto ampliación", "peajes autopistas", "transporte público abono", "logística camiones"] },
  { g: "Empresas y negocios", cat: "economia", q: ["Telefónica", "Santander BBVA", "Repsol", "Iberdrola", "Inditex resultados", "Mercadona", "El Corte Inglés", "Amazon España", "startups ronda inversión", "fusión OPA", "Indra", "Airbus"] },
  { g: "Ocio y fin de semana", cat: "cultura", q: ["planes fin de semana", "qué hacer Navidad", "mercadillos navideños", "cartelera cine", "ferias y fiestas", "senderismo", "parques de atracciones", "conciertos esta semana"] },
  { g: "Defensa civil y emergencias", cat: "sucesos", q: ["UME emergencias", "bomberos rescate", "Protección Civil alerta", "112 emergencias", "apagón", "evacuados", "rescate montaña", "naufragio", "incendio forestal", "temporal marítimo"] },
];
for (const grupo of GRUPOS_40) {
  const ed = grupo.hl ? { hl: grupo.hl, gl: grupo.gl, ceid: grupo.ceid } : { hl: "es", gl: "ES", ceid: "ES:es" };
  const lang = grupo.lang ? { lang: grupo.lang } : {};
  for (const consulta of grupo.q) {
    const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=${ed.hl}&gl=${ed.gl}&ceid=${ed.ceid}`, fuente: `Google News · ${grupo.g} · ${consulta}`, categoria: grupo.cat, google: true, max: 30, ...lang });
  }
}

// 9) Tanda de Navidad y fin de año (25/12) y poda de feeds que no devolvían nada en 48 h.
const GRUPO_NAVIDAD = { g: "Navidad y fin de año", cat: "cultura", q: ["Nochevieja campanadas", "uvas Nochevieja", "cabalgata de Reyes", "Roscón de Reyes", "mercadillos de Navidad", "belenes", "Papá Noel", "cena de Navidad precio", "regalos de Navidad", "Lotería del Niño premios", "Año Nuevo 2027", "fuegos artificiales fin de año"] };
for (const consulta of GRUPO_NAVIDAD.q) {
  const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
  FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · ${GRUPO_NAVIDAD.g} · ${consulta}`, categoria: GRUPO_NAVIDAD.cat, google: true, max: 30 });
}
const SIN_NOTICIAS = new Set([
  "Google News · Albacete · ayuntamiento alcalde pleno",
  "Google News · Badajoz · ayuntamiento alcalde pleno",
  "Google News · Bilbao · ayuntamiento alcalde pleno",
  "Google News · Bolivia · Nacional",
  "Google News · Campo y ganadería · tractorada protestas",
  "Google News · Castellón · ayuntamiento alcalde pleno",
  "Google News · Ceuta · ayuntamiento alcalde pleno",
  "Google News · Ciberdefensa y amenazas · APT grupo hacker estatal",
  "Google News · Ciberdefensa y amenazas · Europol ciberdelincuentes",
  "Google News · Ciberdefensa y amenazas · Guardia Civil ciberdelito",
  "Google News · Ciberdefensa y amenazas · ciberguerra",
  "Google News · Ciberseguridad empresa · ataque informático hospital",
  "Google News · Coches y movilidad · Plan Moves ayudas coche eléctrico",
  "Google News · Costa Rica · Nacional",
  "Google News · Ecosistema y sostenibilidad · ecologismo protestas",
  "Google News · Ecuador · Nacional",
  "Google News · Educación y universidad · selectividad notas",
  "Google News · El Salvador · Nacional",
  "Google News · Gijón · ayuntamiento alcalde pleno",
  "Google News · Guatemala · Nacional",
  "Google News · Guipúzcoa · educación universidad",
  "Google News · Honduras · Nacional",
  "Google News · Inteligencia y geopolítica · CNI Gobierno secretos oficiales",
  "Google News · Jerez de la Frontera · educación universidad",
  "Google News · Marbella · ayuntamiento alcalde pleno",
  "Google News · Marbella · educación universidad",
  "Google News · Melilla · ayuntamiento alcalde pleno",
  "Google News · Motor competición · Pedrosa Acosta Márquez",
  "Google News · Murcia · ayuntamiento alcalde pleno",
  "Google News · Nicaragua · Nacional",
  "Google News · Ourense · ayuntamiento alcalde pleno",
  "Google News · Panamá · Nacional",
  "Google News · Paraguay · Nacional",
  "Google News · Pontevedra · ayuntamiento alcalde pleno",
  "Google News · Puerto Rico · Nacional",
  "Google News · Religión y Vaticano · Ramadán islam",
  "Google News · República Dominicana · Nacional",
  "Google News · Santander · ayuntamiento alcalde pleno",
  "Google News · Uruguay · Nacional",
  "Google News · Vizcaya · ayuntamiento alcalde pleno",
  "Google News · Vizcaya · cultura fiestas",
  "Google News · Vizcaya · deportes fútbol",
  "Google News · Vizcaya · economía empresas",
  "Google News · Vizcaya · educación universidad",
  "Google News · Vizcaya · sanidad hospital",
  "Google News · naufragio patera",
  "Google News · selectividad EBAU",
  "Google News · Álava · ayuntamiento alcalde pleno",
  "Google News · Álava · cultura fiestas",
  "Google News · Álava · educación universidad",
]);

// 10) Grupos más (25/12), 4-5 búsquedas cada uno, y poda de feeds con 6 titulares o menos en 48 h.
const GRUPOS_52 = [
  { g: "Fin de año economía", cat: "economia", q: ["IBEX 35 cierre de año", "inflación diciembre IPC", "precio de la luz mañana", "gasolina precio hoy"] },
  { g: "Hipotecas y vivienda", cat: "inmobiliaria", q: ["Euríbor hoy", "precio alquiler subida", "ley de vivienda", "compraventa vivienda récord"] },
  { g: "Pensiones y Seguridad Social", cat: "politica", q: ["revalorización pensiones 2027", "salario mínimo 2027", "cotizaciones autónomos", "paro registrado"] },
  { g: "Sanidad pública", cat: "salud", q: ["listas de espera sanidad", "urgencias saturadas", "gripe y covid incidencia", "vacunación gripe", "médicos huelga"] },
  { g: "Salud mental y bienestar", cat: "salud", q: ["salud mental jóvenes", "ansiedad depresión estudio", "dormir mejor consejos", "dieta saludable estudio"] },
  { g: "Biomedicina avances", cat: "biomedicina", q: ["terapia génica ensayo", "cáncer inmunoterapia", "Alzheimer fármaco", "CRISPR avance", "vacuna nueva ensayo"] },
  { g: "Inteligencia artificial", cat: "tecnologia", q: ["inteligencia artificial regulación", "ChatGPT novedades", "Gemini Google IA", "robots humanoides", "chips Nvidia"] },
  { g: "Móviles y gadgets", cat: "tecnologia", q: ["iPhone novedades", "Samsung Galaxy", "Xiaomi lanzamiento", "ofertas tecnología", "Netflix HBO precios"] },
  { g: "Videojuegos", cat: "cultura", q: ["PlayStation 5 ofertas", "Nintendo Switch 2", "Steam rebajas", "esports torneo", "GTA 6"] },
  { g: "Cine y series", cat: "cultura", q: ["estreno película Navidad", "Goya nominaciones", "series Netflix estreno", "taquilla España", "Oscar candidatas"] },
  { g: "Música y conciertos", cat: "cultura", q: ["gira conciertos 2027", "festival Primavera Sound", "Eurovisión España", "álbum nuevo lanzamiento"] },
  { g: "Libros y literatura", cat: "cultura", q: ["Premio Nadal", "novedades literarias", "Premio Cervantes", "libros más vendidos"] },
  { g: "Teatro y arte", cat: "cultura", q: ["exposición Prado", "museo Reina Sofía", "teatro estreno Madrid", "Premio Princesa de Asturias cultura"] },
  { g: "Fútbol España", cat: "deportes", q: ["LaLiga clasificación", "Real Madrid fichajes", "Barcelona fichajes", "Atlético de Madrid", "Sevilla Betis"] },
  { g: "Fútbol internacional", cat: "deportes", q: ["Champions League", "Premier League", "Mundial 2026 selección", "Copa del Rey sorteo"] },
  { g: "Baloncesto", cat: "deportes", q: ["Liga ACB", "NBA resultados", "Euroliga", "selección baloncesto"] },
  { g: "Tenis y otros deportes", cat: "deportes", q: ["Alcaraz", "Open de Australia", "ciclismo Vuelta", "atletismo récord", "balonmano España"] },
  { g: "Motor y F1", cat: "motor", q: ["Fórmula 1 2027 pretemporada", "MotoGP 2027", "Alonso Aston Martin", "Rally Dakar 2027"] },
  { g: "Coches eléctricos", cat: "motor", q: ["coche eléctrico ayudas", "Tesla España", "BYD China coches", "ITV cambios DGT", "DGT multas nuevas"] },
  { g: "Tráfico y carreteras", cat: "sucesos", q: ["operación salida tráfico", "accidente autopista", "DGT puentes", "atasco Madrid Barcelona"] },
  { g: "Tribunales", cat: "politica", q: ["Tribunal Supremo sentencia", "Audiencia Nacional juicio", "fiscal general", "Constitucional recurso"] },
  { g: "Política nacional", cat: "politica", q: ["Congreso pleno", "Gobierno consejo de ministros", "PP PSOE encuesta", "Presupuestos Generales"] },
  { g: "Política autonómica", cat: "politica", q: ["Junta de Andalucía", "Generalitat Cataluña", "Comunidad de Madrid Ayuso", "Xunta Galicia", "Gobierno Vasco"] },
  { g: "Unión Europea", cat: "internacional", q: ["Comisión Europea", "Parlamento Europeo", "Bruselas España fondos", "Eurogrupo"] },
  { g: "Estados Unidos", cat: "internacional", q: ["Trump aranceles", "Casa Blanca anuncio", "Congreso EEUU", "Wall Street cierre"] },
  { g: "Oriente Medio", cat: "internacional", q: ["Gaza alto el fuego", "Irán Israel", "Siria", "Líbano"] },
  { g: "Ucrania y Rusia", cat: "internacional", q: ["Ucrania frente", "Putin negociación", "Zelenski", "sanciones europeas Rusia"] },
  { g: "Asia y Pacífico", cat: "internacional", q: ["China economía", "Taiwán tensión", "Japón", "India economía", "Corea del Norte"] },
  { g: "África", cat: "internacional", q: ["Sahel golpe", "Marruecos España", "Sudán crisis", "Argelia gas"] },
  { g: "Latinoamérica política", cat: "internacional", q: ["Argentina Milei", "México Sheinbaum", "Brasil Lula", "Venezuela", "Colombia Petro"] },
  { g: "Cambio climático", cat: "ecosistema", q: ["COP cumbre clima", "ola de frío", "sequía embalses", "borrasca temporal", "nevadas puertos"] },
  { g: "Fauna y naturaleza", cat: "ecosistema", q: ["lince ibérico", "parque nacional", "aves migratorias", "especies protegidas", "Doñana"] },
  { g: "Energía", cat: "renovables", q: ["fotovoltaica autoconsumo", "eólica marina", "hidrógeno verde", "nuclear Almaraz", "baterías almacenamiento"] },
  { g: "Espacio", cat: "espacio", q: ["NASA Artemis", "SpaceX Starship", "ESA misión", "telescopio James Webb", "Marte rover"] },
  { g: "Ciencia", cat: "ciencia", q: ["CSIC investigación", "física cuántica", "paleontología hallazgo", "astronomía eclipse", "Nobel ciencia"] },
  { g: "Agricultura", cat: "agricultura", q: ["precio aceite de oliva", "cosecha naranja", "PAC ayudas", "sequía agricultores", "precio cereal"] },
  { g: "Gastronomía", cat: "gastronomia", q: ["receta Navidad", "estrella Michelin", "turrón polvorones", "vino Ribera Rioja", "restaurantes Madrid"] },
  { g: "Moda y belleza", cat: "moda", q: ["Zara Inditex colección", "pasarela moda", "tendencias 2027", "perfumes Navidad"] },
  { g: "Viajes", cat: "viajes", q: ["vuelos baratos", "Ryanair huelga", "trenes Renfe", "turismo récord", "puente de diciembre destinos"] },
  { g: "Empleo y trabajo", cat: "empleo", q: ["oferta de empleo público", "oposiciones convocatoria", "reforma jornada 37,5 horas", "teletrabajo ley", "ERE despidos"] },
  { g: "Educación", cat: "educacion", q: ["PISA informe", "FP plazas", "becas MEC", "universidad matrícula", "huelga docentes"] },
  { g: "Sucesos y policía", cat: "sucesos", q: ["Guardia Civil detenidos", "Policía Nacional operación", "narcotráfico alijo", "estafa detenido", "robo joyería"] },
  { g: "Tiempo y meteorología", cat: "ecosistema", q: ["AEMET aviso", "previsión tiempo Nochevieja", "temperaturas bajo cero", "lluvias alerta", "nieve Pirineo"] },
  { g: "Consumo", cat: "economia", q: ["OCU consumidores", "Black Friday devoluciones", "bonos transporte", "precio cesta compra"] },
  { g: "Criptomonedas", cat: "criptomonedas", q: ["Bitcoin precio", "Ethereum", "regulación MiCA", "ETF bitcoin"] },
  { g: "Sociedad", cat: "cultura", q: ["natalidad España", "inmigración regularización", "violencia de género", "dependencia ayudas"] },
  { g: "Televisión y famosos", cat: "cultura", q: ["Telecinco programa audiencia", "Gran Hermano", "Masterchef", "premios Feroz"] },
  { g: "Local y regional", cat: "politica", q: ["Sevilla ayuntamiento", "Valencia Generalitat", "Zaragoza Aragón", "Bilbao Euskadi", "Málaga Costa del Sol"] },
  { g: "Ciberseguridad ciudadana", cat: "ccn-cert", q: ["phishing aviso", "estafas WhatsApp", "INCIBE alerta", "contraseñas brecha de datos"] },
  { g: "Defensa internacional", cat: "cni", q: ["OTAN Rutte", "ejército presupuesto", "portaaviones", "misil hipersónico"] },
  { g: "Horóscopo y esoterismo", cat: "horoscopo", q: ["horóscopo Nochevieja", "horóscopo 2027 predicciones", "Mercurio retrógrado", "luna llena astrología"] },
  { g: "Lotería y juegos", cat: "economia", q: ["Lotería de Navidad premios", "El Gordo décimo", "Bonoloto resultados", "El Niño sorteo"] }
];
for (const grupo of GRUPOS_52) {
  for (const consulta of grupo.q) {
    const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · ${grupo.g} · ${consulta}`, categoria: grupo.cat, google: true, max: 30 });
  }
}
for (const n of ["Google News · A Coruña · ayuntamiento alcalde pleno", "Google News · AR · paro EPA", "Google News · Albacete · cultura fiestas", "Google News · Algeciras · ayuntamiento alcalde pleno", "Google News · Algeciras · economía empresas", "Google News · Algeciras · educación universidad", "Google News · Algeciras · turismo", "Google News · Almería · educación universidad", "Google News · Astronomía y cielo · observatorio astronomía España", "Google News · Astronomía y cielo · planeta descubierto exoplaneta", "Google News · Asturias · ayuntamiento alcalde pleno", "Google News · Badajoz · sanidad hospital", "Google News · Baleares · ayuntamiento alcalde pleno", "Google News · Bienestar y mente · autoayuda", "Google News · Bienestar y mente · mindfulness", "Google News · Bilbao · economía empresas", "Google News · Bilbao · educación universidad", "Google News · Bilbao · sanidad hospital", "Google News · Bolivia · Salud", "Google News · Burgos · ayuntamiento alcalde pleno", "Google News · Burgos · cultura fiestas", "Google News · CNMV criptoactivos", "Google News · CO · paro EPA", "Google News · Campo y ganadería · ASAJA COAG UPA", "Google News · Campo y ganadería · Mercosur agricultores", "Google News · Campo y ganadería · ganaderos dermatosis nodular", "Google News · Campo y ganadería · regadíos trasvase", "Google News · Cantabria · ayuntamiento alcalde pleno", "Google News · Cantabria · cultura fiestas", "Google News · Ceuta · cultura fiestas", "Google News · Ciberdefensa y amenazas · bots desinformación", "Google News · Ciberdefensa y amenazas · ransomware España víctima", "Google News · Ciberseguridad empresa · ENS Esquema Nacional de Seguridad", "Google News · Ciberseguridad empresa · contraseñas filtradas", "Google News · Ciberseguridad empresa · deepfake estafa", "Google News · Ciberseguridad empresa · vulnerabilidad Windows parche", "Google News · Ciencia y descubrimientos · estudio Nature Science", "Google News · Ciencia y descubrimientos · océanos profundos", "Google News · Ciencia y descubrimientos · químicos premio", "Google News · Cocina y vinos · guía Repsol soles", "Google News · Colombia · Salud", "Google News · Costa Rica · Salud", "Google News · Cripto y finanzas digitales · Strategy bitcoin tesorería", "Google News · Cripto y finanzas digitales · memecoins", "Google News · Cáceres · ayuntamiento alcalde pleno", "Google News · Defensa y seguridad · OTAN cumbre gasto", "Google News · Defensa y seguridad · base de Rota Morón", "Google News · EE. UU. (español) · Salud", "Google News · ERTE despidos", "Google News · Economía y mercados · IPC adelantado", "Google News · Ecosistema y sostenibilidad · Greenpeace WWF", "Google News · Ecosistema y sostenibilidad · espacios protegidos Doñana", "Google News · Ecuador · Salud", "Google News · Educación y universidad · FP matrícula", "Google News · Educación y universidad · colegios concertados", "Google News · Educación y universidad · móviles en clase", "Google News · El Salvador · Salud", "Google News · Empresas y negocios · Inditex resultados", "Google News · Empresas y negocios · fusión OPA", "Google News · Energía y renovables · REE Redeia", "Google News · Gijón · cultura fiestas", "Google News · Gijón · economía empresas", "Google News · Gijón · educación universidad", "Google News · Gijón · sanidad hospital", "Google News · Girona · ayuntamiento alcalde pleno", "Google News · Girona · cultura fiestas", "Google News · Girona · economía empresas", "Google News · Girona · sanidad hospital", "Google News · Granada · ayuntamiento alcalde pleno", "Google News · Guadalajara · ayuntamiento alcalde pleno", "Google News · Guatemala · Salud", "Google News · Guipúzcoa · ayuntamiento alcalde pleno", "Google News · Guipúzcoa · cultura fiestas", "Google News · Guipúzcoa · deportes fútbol", "Google News · Guipúzcoa · sanidad hospital", "Google News · Guipúzcoa · turismo", "Google News · Honduras · Salud", "Google News · Horóscopo · Acuario", "Google News · Horóscopo · Aries", "Google News · Horóscopo · Capricornio", "Google News · Horóscopo · Cáncer", "Google News · Horóscopo · Escorpio", "Google News · Horóscopo · Géminis", "Google News · Horóscopo · Leo", "Google News · Horóscopo · Libra", "Google News · Horóscopo · Piscis", "Google News · Horóscopo · Sagitario", "Google News · Horóscopo · Tauro", "Google News · Horóscopo · Virgo", "Google News · Huelva · ayuntamiento alcalde pleno", "Google News · Huelva · deportes fútbol", "Google News · Huesca · economía empresas", "Google News · Inditex Mango", "Google News · Inteligencia y geopolítica · Real Instituto Elcano informe", "Google News · Inteligencia y geopolítica · espías detenidos", "Google News · Investigación biomédica · CNIO investigación cáncer", "Google News · Investigación biomédica · CRISPR edición genética", "Google News · Jardinería y naturaleza · bosques reforestación", "Google News · Jardinería y naturaleza · setas micología", "Google News · Jaén · ayuntamiento alcalde pleno", "Google News · Jerez de la Frontera · ayuntamiento alcalde pleno", "Google News · Jerez de la Frontera · deportes fútbol", "Google News · Jerez de la Frontera · economía empresas", "Google News · Jerez de la Frontera · sanidad hospital", "Google News · Jerez de la Frontera · sucesos", "Google News · La Rioja · ayuntamiento alcalde pleno", "Google News · Las Palmas · ayuntamiento alcalde pleno", "Google News · León · ayuntamiento alcalde pleno", "Google News · Libros y literatura · autores best seller", "Google News · Lleida · ayuntamiento alcalde pleno", "Google News · Lleida · cultura fiestas", "Google News · Lleida · deportes fútbol", "Google News · Lleida · sanidad hospital", "Google News · Lugo · ayuntamiento alcalde pleno", "Google News · Lugo · cultura fiestas", "Google News · Lugo · economía empresas", "Google News · Lugo · sanidad hospital", "Google News · MX · paro EPA", "Google News · Marbella · economía empresas", "Google News · Marbella · sanidad hospital", "Google News · Medioambiente y clima · cumbre del clima COP", "Google News · Medioambiente y clima · plásticos océanos", "Google News · Mercado laboral · trabajo temporal campaña Navidad", "Google News · Misiones espaciales · Blue Origin New Glenn", "Google News · Moda y tendencias · Louis Vuitton Gucci", "Google News · Moda y tendencias · Zara Mango Inditex", "Google News · México · Salud", "Google News · Nicaragua · Salud", "Google News · Nueva Zelanda · Mundo", "Google News · Ourense · cultura fiestas", "Google News · Ourense · economía empresas", "Google News · Ourense · sanidad hospital", "Google News · Palencia · ayuntamiento alcalde pleno", "Google News · Palencia · economía empresas", "Google News · Palencia · educación universidad", "Google News · Palencia · sanidad hospital", "Google News · Pamplona · ayuntamiento alcalde pleno", "Google News · Pamplona · educación universidad", "Google News · Pamplona · sanidad hospital", "Google News · Panamá · Salud", "Google News · Paraguay · Salud", "Google News · Pesca y alimentación · fresas Huelva", "Google News · Política internacional · Starmer", "Google News · Pontevedra · cultura fiestas", "Google News · Pontevedra · economía empresas", "Google News · Pontevedra · educación universidad", "Google News · Pontevedra · sanidad hospital", "Google News · Puerto Rico · Salud", "Google News · Repsol Cepsa", "Google News · República Dominicana · Salud", "Google News · Salamanca · ayuntamiento alcalde pleno", "Google News · San Sebastián · ayuntamiento alcalde pleno", "Google News · Santa Cruz de Tenerife · ayuntamiento alcalde pleno", "Google News · Santa Cruz de Tenerife · educación universidad", "Google News · Santander · sanidad hospital", "Google News · Segovia · ayuntamiento alcalde pleno", "Google News · Segovia · deportes fútbol", "Google News · Sevilla · ayuntamiento alcalde pleno", "Google News · Soria · ayuntamiento alcalde pleno", "Google News · Tarragona · ayuntamiento alcalde pleno", "Google News · Teruel · ayuntamiento alcalde pleno", "Google News · Teruel · cultura fiestas", "Google News · Tesla Toyota Volkswagen", "Google News · Transporte e infraestructuras · AVE nuevas líneas", "Google News · Uruguay · Salud", "Google News · Venezuela · Economía", "Google News · Vigo · ayuntamiento alcalde pleno", "Google News · Vigo · sanidad hospital", "Google News · Vivienda y suelo · SAREB Sepes vivienda", "Google News · Vivienda y suelo · hipotecas firmadas", "Google News · Vivienda y suelo · inversión inmobiliaria socimi", "Google News · Vizcaya · sucesos", "Google News · Vizcaya · turismo", "Google News · Zamora · ayuntamiento alcalde pleno", "Google News · Zaragoza · ayuntamiento alcalde pleno", "Google News · agricultores protestas PAC", "Google News · biomedicina avance", "Google News · eclipse cometa", "Google News · etiqueta ambiental ZBE", "Google News · fusiones adquisiciones OPA", "Google News · idealista fotocasa", "Google News · okupación desahucios", "Google News · paro EPA", "Google News · pasarela Cibeles", "Google News · stablecoin regulación MiCA", "Google News · sueño insomnio", "Google News · Álava · sanidad hospital", "Google News · Ávila · ayuntamiento alcalde pleno"]) SIN_NOTICIAS.add(n);

for (const n of ["Infodefensa", "Politico Europe", "Real Instituto Elcano", "Nature", "Nature Biomedicine", "El Confidencial Digital", "Estrella Digital", "Andalucía Información", "Bit Life Media", "Renovables Verdes", "Nexotur", "Funcas", "CSIC"]) SIN_NOTICIAS.add(n); // fallaron en la vista previa del bloque 1
// 11) Bloque 1 de RSS directos (25/12): los 576 medios y organismos de antes, junto a Google News. Sin Bing.
for (const f of FEEDS_DIRECTOS) FEEDS_GENERADOS.push(f);

for (const n of ["Pijamasurf", "Hipertextual Ciencia", "EurekAlert", "Sky & Telescope", "Gaceta UNAM", "Hubble", "Softonic", "Xataka Colombia", "Vandal Tecnología", "INCIBE", "CCN-CERT", "Atalayar", "Chatham House", "Council on Foreign Relations", "NATO", "Instituto Español de Estudios Estratégicos", "El Economista", "Capital Madrid", "Banco de España", "VentureBeat", "Eurostat", "FMI", "Banco Mundial", "OCDE", "Emprendedores", "Xataka Empresas", "Dinero en Imagen", "Reuters Mundo", "Idealista News", "AP News", "CNN Mundo", "El Universal MX", "Haaretz", "CBC World", "CEPAL", "El Mercurio", "BID", "OMS ES", "Healthline", "Ministerio de Sanidad", "WebMD", "NIH", "Medical News Today", "Fierce Biotech", "Fisterra", "BioSpace", "Endpoints News", "Nature Medicine", "Sport", "Superdeporte", "Estadio Deportivo", "Eurosport ES", "Goal", "COE", "LaLiga", "The Athletic", "Basket Mundo", "Solo Baloncesto", "Fútbol Total", "Diario Gol", "Jenesaispop", "Los 40", "MeriStation", "HobbyConsolas", "Libros y Literatura", "Quimera", "Lecturalia", "Hoy en el Teatro", "Museo del Prado", "Arte Informado", "Fuera de Serie", "Agencia Española del Medicamento", "Lecturas", "Formulatv", "Hola", "Autocasión", "Coches.net", "Soy Motor", "Motor.es", "Autoblog", "Motorbike", "Moto1Pro", "Condé Nast Traveler ES", "National Geographic Viajes", "Turespaña", "Travel Weekly", "Viajar", "Aena", "Serious Eats", "Michelin Guide", "Recetas Gratis", "Vinos y Bodegas", "IRENA", "DGT", "AIE", "WWF España", "Ecologistas en Acción", "National Geographic Medio Ambiente", "ONU Medio Ambiente", "MITECO", "Agricultura MAPA", "Interempresas Agricola", "Eurocarne", "FAO", "Times Higher Education", "UNESCO", "Universia", "Ministerio de Educación", "Campus Madrid", "Empleate", "Idealista", "SEPE", "Recursos Humanos Digital", "Habitaclia", "Observatorio Inmobiliario", "Registradores", "Eje Prime", "INE", "Randstad Blog", "InStyle", "Glamour", "Business of Fashion", "Fashion United", "CNMV", "Modaes", "Cosmopolitan", "El Caso", "Policía Nacional", "Guardia Civil", "Protección Civil", "112 Madrid", "Interior", "Senado", "Congreso", "Tribunal Constitucional", "Poder Judicial", "CTXT", "Público", "Defensor del Pueblo", "Letra Libre", "Vozpópuli", "Nuevo Tribuna", "Diario La Ley", "Boletín Oficial de la Junta de Andalucía", "Comunidad de Madrid", "Junta de Andalucía Prensa", "Xunta de Galicia", "Generalitat Valenciana", "Gobierno de Canarias", "Gobierno de Aragón", "Junta de Castilla y León", "Gobierno de Cantabria", "Gobierno de La Rioja", "Región de Murcia", "Principado de Asturias", "Illes Balears", "Generalitat de Catalunya", "Junta de Extremadura", "Gobierno Vasco", "Ayuntamiento de Madrid", "Ayuntamiento de Barcelona", "Ayuntamiento de Málaga", "Ayuntamiento de Valencia", "Noticias Jurídicas", "Gobierno de Navarra"]) SIN_NOTICIAS.add(n); // no respondieron en la vista previa del bloque 2
// 12) Bloque 2 de RSS directos (25/12).
for (const f of FEEDS_DIRECTOS_2) FEEDS_GENERADOS.push(f);

// 13) Cincuenta grupos más (25/12 tarde) y poda de los feeds de Google que dieron 9 titulares o menos, para no pasar de ~2.000.
const GRUPOS_50B = [
  { g: "Boxeo y artes marciales", cat: "deportes", q: ["Ilia Topuria", "boxeo combate", "UFC resultados", "judo campeonato"] },
  { g: "Fútbol femenino", cat: "deportes", q: ["Liga F", "Aitana Bonmatí", "selección femenina fútbol", "Champions femenina"] },
  { g: "Fútbol base y Segunda", cat: "deportes", q: ["Segunda División", "Primera RFEF", "Copa del Rey eliminatoria", "ascenso descenso"] },
  { g: "Golf y vela", cat: "deportes", q: ["Jon Rahm", "Ryder Cup", "America's Cup vela", "Open golf"] },
  { g: "Esquí y deportes de invierno", cat: "deportes", q: ["esquí Sierra Nevada", "Copa del Mundo esquí", "snowboard", "estaciones de esquí nieve"] },
  { g: "Natación y atletismo", cat: "deportes", q: ["natación récord", "maratón Valencia", "San Silvestre", "campeonato de atletismo"] },
  { g: "Rugby y hockey", cat: "deportes", q: ["Six Naciones rugby", "hockey patines", "waterpolo", "voleibol"] },
  { g: "Ciclismo", cat: "deportes", q: ["Tour de Francia", "Vuelta a España", "Pogacar", "Remco Evenepoel"] },
  { g: "Mercados bursátiles", cat: "economia", q: ["Bolsa de Madrid", "prima de riesgo", "bono español", "Wall Street Nasdaq"] },
  { g: "Banca y seguros", cat: "economia", q: ["CaixaBank", "Sabadell BBVA", "Banco Santander resultados", "seguros auto precio"] },
  { g: "Autónomos y pymes", cat: "economia", q: ["cuota de autónomos", "ayudas pymes", "Kit Digital", "impuesto de sociedades"] },
  { g: "Impuestos y Hacienda", cat: "economia", q: ["Declaración de la Renta", "Agencia Tributaria", "IVA cambios", "impuesto patrimonio"] },
  { g: "Turismo y hostelería", cat: "economia", q: ["hoteles ocupación", "turistas extranjeros récord", "alquiler turístico", "Baleares turismo"] },
  { g: "Industria y automoción", cat: "economia", q: ["SEAT Volkswagen", "fábrica cierre", "Stellantis España", "Airbus Sevilla"] },
  { g: "Energía y precios", cat: "economia", q: ["precio gas natural", "petróleo Brent", "factura eléctrica", "Iberdrola Endesa"] },
  { g: "Comercio y consumo", cat: "economia", q: ["rebajas enero", "Amazon Prime", "comercio minorista ventas", "precios supermercados"] },
  { g: "Ayudas y subvenciones", cat: "politica", q: ["ayudas Gobierno anuncia", "bono social", "ingreso mínimo vital", "subvención convocatoria"] },
  { g: "Elecciones y partidos", cat: "politica", q: ["elecciones autonómicas", "Vox encuesta", "Sumar Podemos", "Junts ERC"] },
  { g: "Alcaldes y municipios", cat: "politica", q: ["alcalde anuncia", "pleno municipal", "Ayuntamiento obras", "presupuestos municipales"] },
  { g: "Justicia y corrupción", cat: "politica", q: ["caso corrupción juicio", "juez instrucción", "Fiscalía Anticorrupción", "condena sentencia"] },
  { g: "Defensa y Ejército", cat: "cni", q: ["Ministerio de Defensa", "militares españoles", "Armada buque", "Ejército del Aire"] },
  { g: "Terrorismo y seguridad", cat: "cni", q: ["yihadismo detenidos", "alerta antiterrorista", "Interpol", "Frontex"] },
  { g: "Ciberataques recientes", cat: "ccn-cert", q: ["ciberataque hospital", "filtración de datos", "ransomware empresa", "hackeo cuenta"] },
  { g: "Privacidad y datos", cat: "ccn-cert", q: ["AEPD multa", "protección de datos", "reconocimiento facial", "RGPD sanción"] },
  { g: "Medicina y hospitales", cat: "salud", q: ["hospital refuerzo", "trasplante récord", "cáncer detección precoz", "enfermedades raras"] },
  { g: "Nutrición y deporte", cat: "salud", q: ["dieta mediterránea", "ultraprocesados", "suplementos estudio", "obesidad infantil"] },
  { g: "Farmacia y medicamentos", cat: "salud", q: ["falta de medicamentos", "Agencia del Medicamento", "vacuna gripe", "antibióticos resistencia"] },
  { g: "Pediatría y familia", cat: "salud", q: ["bronquiolitis", "natalidad bajada", "baja maternal", "guarderías plazas"] },
  { g: "Neurociencia", cat: "biomedicina", q: ["cerebro estudio", "Parkinson", "esclerosis", "inteligencia artificial diagnóstico"] },
  { g: "Genética y oncología", cat: "biomedicina", q: ["secuenciación genoma", "terapia CAR-T", "cáncer de mama", "leucemia tratamiento"] },
  { g: "Física y materiales", cat: "ciencia", q: ["CERN", "fusión nuclear", "superconductores", "grafeno"] },
  { g: "Océanos y clima", cat: "ciencia", q: ["océano temperatura récord", "glaciares deshielo", "El Niño", "nivel del mar"] },
  { g: "Arqueología e historia", cat: "ciencia", q: ["yacimiento arqueológico", "Atapuerca", "momia hallazgo", "fósil descubierto"] },
  { g: "Matemáticas y computación", cat: "ciencia", q: ["computación cuántica", "supercomputador", "algoritmo", "matemáticas premio"] },
  { g: "Lanzamientos espaciales", cat: "espacio", q: ["cohete lanzamiento", "Ariane 6", "Blue Origin", "estación espacial ISS"] },
  { g: "Exploración lunar y marciana", cat: "espacio", q: ["Luna misión", "Artemis II", "Perseverance", "asteroide"] },
  { g: "Software y apps", cat: "tecnologia", q: ["actualización Android", "iOS novedades", "WhatsApp función", "Windows 11"] },
  { g: "Hardware y chips", cat: "tecnologia", q: ["procesador nuevo", "tarjeta gráfica", "memoria RAM precio", "fábrica semiconductores"] },
  { g: "Redes e internet", cat: "tecnologia", q: ["fibra óptica", "5G cobertura", "Starlink", "apagón internet"] },
  { g: "Redes sociales", cat: "tecnologia", q: ["TikTok", "Instagram", "X Twitter", "Meta Zuckerberg"] },
  { g: "Cine y estrenos", cat: "cultura", q: ["estreno cine esta semana", "Almodóvar", "Premios Goya", "Festival de San Sebastián"] },
  { g: "Series y plataformas", cat: "cultura", q: ["estreno Netflix", "Disney+", "Movistar Plus", "Prime Video"] },
  { g: "Música española", cat: "cultura", q: ["Rosalía", "Bad Bunny", "C. Tangana", "Estopa"] },
  { g: "Humor y espectáculos", cat: "cultura", q: ["monólogo comedia", "circo espectáculo", "musical Gran Vía", "Cirque du Soleil"] },
  { g: "Patrimonio y museos", cat: "cultura", q: ["Patrimonio de la Humanidad", "catedral restauración", "museo récord visitantes", "Alhambra"] },
  { g: "Fiestas y tradiciones", cat: "cultura", q: ["Semana Santa", "Carnaval de Cádiz", "Fallas", "Feria de Abril"] },
  { g: "Reyes Magos y Año Nuevo", cat: "cultura", q: ["cabalgata Reyes Magos", "Año Nuevo propósitos", "Nochevieja fiestas", "Roscón de Reyes precio"] },
  { g: "Mascotas y animales", cat: "ecosistema", q: ["perros abandonados", "animales protegidos", "ley bienestar animal", "veterinarios"] },
  { g: "Residuos y reciclaje", cat: "ecosistema", q: ["reciclaje plástico", "contenedor marrón", "economía circular", "basura mar"] },
  { g: "Montaña y naturaleza", cat: "ecosistema", q: ["rescate montaña", "senderismo ruta", "parque natural", "Picos de Europa"] }
];
for (const grupo of GRUPOS_50B) {
  for (const consulta of grupo.q) {
    const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · ${grupo.g} · ${consulta}`, categoria: grupo.cat, google: true, max: 30 });
  }
}
// Mejoras 29/12: refuerzo de las secciones con menos fuentes activas (horóscopo, renovables, agricultura, inmobiliaria, biomedicina, cripto, empleo, gastronomía, moda, espacio).
// Consultas nuevas y distintas de las anteriores; las que no aporten noticias las retira solo el descarte automático.
const GRUPOS_MEJORA = [
  { g: "Horóscopo por signo", cat: "horoscopo", q: ["horóscopo Aries hoy", "horóscopo Tauro hoy", "horóscopo Géminis hoy", "horóscopo Cáncer hoy", "horóscopo Leo hoy", "horóscopo Virgo hoy"] },
  { g: "Horóscopo por signo (2)", cat: "horoscopo", q: ["horóscopo Libra hoy", "horóscopo Escorpio hoy", "horóscopo Sagitario hoy", "horóscopo Capricornio hoy", "horóscopo Acuario hoy", "horóscopo Piscis hoy"] },
  { g: "Renovables y red", cat: "renovables", q: ["subasta renovables", "almacenamiento energético", "comunidad energética local", "planta solar termosolar", "biometano planta"] },
  { g: "Agricultura y campo", cat: "agricultura", q: ["precio aceite de oliva", "sequía cosechas", "Política Agraria Común", "regadío agua agricultores", "exportaciones frutas hortalizas"] },
  { g: "Vivienda y alquiler", cat: "inmobiliaria", q: ["precio vivienda récord", "alquiler zonas tensionadas", "hipotecas Euríbor", "compraventa viviendas INE", "vivienda protegida"] },
  { g: "Biomedicina e investigación", cat: "biomedicina", q: ["ensayo clínico fase 3", "terapia génica", "inmunoterapia cáncer", "vacuna nueva aprobada", "CSIC investigación salud"] },
  { g: "Criptoactivos", cat: "criptomonedas", q: ["bitcoin precio hoy", "Ethereum ETF", "regulación MiCA criptoactivos", "stablecoin euro"] },
  { g: "Mercado laboral", cat: "empleo", q: ["paro registrado", "afiliación Seguridad Social", "reforma jornada laboral", "salario mínimo", "ofertas de empleo públicas"] },
  { g: "Cocina y producto", cat: "gastronomia", q: ["Estrella Michelin", "recetas tradicionales", "denominación de origen vino", "aceite virgen extra premio"] },
  { g: "Moda y tendencias", cat: "moda", q: ["Pasarela Cibeles", "tendencias primavera moda", "Inditex colección", "diseñador español moda"] },
  { g: "Exploración espacial", cat: "espacio", q: ["misión Artemis", "SpaceX Starship lanzamiento", "agencia espacial española", "telescopio James Webb descubrimiento"] }
];
for (const grupo of GRUPOS_MEJORA) {
  for (const consulta of grupo.q) {
    const q = encodeURIComponent(`${consulta} when:2d`).replace(/%20/g, "+");
    FEEDS_GENERADOS.push({ url: `${GN}/search?q=${q}&hl=es&gl=ES&ceid=ES:es`, fuente: `Google News · ${grupo.g} · ${consulta}`, categoria: grupo.cat, google: true, max: 30 });
  }
}
for (const n of ["Google News · A Coruña · cultura fiestas", "Google News · A Coruña · sanidad hospital", "Google News · Agricultura · PAC ayudas", "Google News · Agricultura · precio cereal", "Google News · Albacete · economía empresas", "Google News · Albacete · educación universidad", "Google News · Albacete · sanidad hospital", "Google News · Algeciras · deportes fútbol", "Google News · Algeciras · sanidad hospital", "Google News · Alicante · ayuntamiento alcalde pleno", "Google News · Almería · ayuntamiento alcalde pleno", "Google News · Almería · cultura fiestas", "Google News · Almería · economía empresas", "Google News · Almería · sanidad hospital", "Google News · Alzheimer Parkinson", "Google News · Astronomía y cielo · agujeros negros descubrimiento", "Google News · Astronomía y cielo · aurora boreal", "Google News · Asturias · cultura fiestas", "Google News · Badajoz · cultura fiestas", "Google News · Badajoz · economía empresas", "Google News · Badajoz · educación universidad", "Google News · Baleares · cultura fiestas", "Google News · Baleares · educación universidad", "Google News · Baleares · sanidad hospital", "Google News · Barcelona · ayuntamiento alcalde pleno", "Google News · Barcelona · educación universidad", "Google News · Belleza y cuidado personal · barba cuidado", "Google News · Belleza y cuidado personal · peluquería tendencias", "Google News · Bienestar y mente · yoga meditación", "Google News · Bilbao · cultura fiestas", "Google News · Bilbao · turismo", "Google News · Biomedicina avances · CRISPR avance", "Google News · Biomedicina avances · terapia génica ensayo", "Google News · Biomedicina avances · vacuna nueva ensayo", "Google News · Brexit Reino Unido", "Google News · Burgos · sanidad hospital", "Google News · CCN-CERT", "Google News · CSIC", "Google News · Cambio climático · COP cumbre clima", "Google News · Cambio climático · nevadas puertos", "Google News · Campo y ganadería · cereal cosecha precio", "Google News · Campo y ganadería · cooperativas agroalimentarias", "Google News · Campo y ganadería · cosecha de aceituna", "Google News · Cantabria · sanidad hospital", "Google News · Castellón · educación universidad", "Google News · Ceuta · sanidad hospital", "Google News · Ciberseguridad empresa · estafa SMS smishing", "Google News · Ciberseguridad empresa · malware Android", "Google News · Ciencia · CSIC investigación", "Google News · Ciencia · paleontología hallazgo", "Google News · Cine y series · Oscar candidatas", "Google News · Ciudad Real · ayuntamiento alcalde pleno", "Google News · Coches eléctricos · ITV cambios DGT", "Google News · Cocina y vinos · bodegas Jerez", "Google News · Consumo y ahorro · comparador seguros", "Google News · Consumo y ahorro · facturas luz gas ahorro", "Google News · Consumo · Black Friday devoluciones", "Google News · Cripto y finanzas digitales · CBDC", "Google News · Criptomonedas · regulación MiCA", "Google News · Cuenca · ayuntamiento alcalde pleno", "Google News · Cuenca · cultura fiestas", "Google News · Cáceres · cultura fiestas", "Google News · Cáceres · economía empresas", "Google News · Cáceres · educación universidad", "Google News · Cáceres · sanidad hospital", "Google News · Cádiz · ayuntamiento alcalde pleno", "Google News · Cádiz · deportes fútbol", "Google News · Cádiz · economía empresas", "Google News · Córdoba · ayuntamiento alcalde pleno", "Google News · Defensa civil y emergencias · UME emergencias", "Google News · Defensa internacional · misil hipersónico", "Google News · Defensa y seguridad · Eurofighter F-35", "Google News · Ecosistema y sostenibilidad · sostenibilidad empresas ESG", "Google News · Educación y universidad · becas MEC", "Google News · Educación y universidad · fracaso escolar", "Google News · Empleo público y formación · prácticas becarios", "Google News · Empleo y trabajo · ERE despidos", "Google News · Empleo y trabajo · reforma jornada 37,5 horas", "Google News · Emprendimiento y trabajo · FP dual", "Google News · Emprendimiento y trabajo · freelance", "Google News · Energía y renovables · Iberdrola renovables", "Google News · Energía y renovables · Naturgy Endesa", "Google News · Energía y renovables · autoconsumo comunidad energética", "Google News · Energía y renovables · fotovoltaica récord", "Google News · Energía y renovables · geotermia", "Google News · Energía y renovables · parque eólico marino", "Google News · Energía · nuclear Almaraz", "Google News · Fitness y deporte popular · ciclismo aficionado", "Google News · Fútbol · árbitros VAR polémica", "Google News · Gastronomía · vino Ribera Rioja", "Google News · Gijón · deportes fútbol", "Google News · Girona · educación universidad", "Google News · Girona · sucesos", "Google News · Granada · cultura fiestas", "Google News · Granada · economía empresas", "Google News · Granada · sanidad hospital", "Google News · Guadalajara · cultura fiestas", "Google News · Guadalajara · sanidad hospital", "Google News · Hipotecas y vivienda · compraventa vivienda récord", "Google News · Hogar y bricolaje · bricolaje", "Google News · Hogar y bricolaje · domótica casa inteligente", "Google News · Huelva · cultura fiestas", "Google News · Huelva · economía empresas", "Google News · Huelva · educación universidad", "Google News · Huelva · sanidad hospital", "Google News · Huesca · ayuntamiento alcalde pleno", "Google News · Huesca · cultura fiestas", "Google News · Huesca · educación universidad", "Google News · Huesca · sanidad hospital", "Google News · Iberdrola Repsol", "Google News · Investigación biomédica · Alzheimer fármaco", "Google News · Investigación biomédica · ensayo clínico fase 3", "Google News · Investigación biomédica · terapia CAR-T", "Google News · Jardinería y naturaleza · huerto urbano", "Google News · Jaén · cultura fiestas", "Google News · Jaén · economía empresas", "Google News · Jaén · sanidad hospital", "Google News · Jerez de la Frontera · cultura fiestas", "Google News · Jerez de la Frontera · turismo", "Google News · Libros y literatura · Premio Nadal", "Google News · Libros y literatura · Premio Planeta", "Google News · Libros y literatura · novedades literarias", "Google News · Lleida · economía empresas", "Google News · Lleida · educación universidad", "Google News · Lugo · deportes fútbol", "Google News · Lugo · educación universidad", "Google News · MX · SMI salario mínimo", "Google News · Marbella · cultura fiestas", "Google News · Marbella · deportes fútbol", "Google News · Mascotas y animales · ballenas delfines", "Google News · Mascotas y animales · lince ibérico", "Google News · Melilla · cultura fiestas", "Google News · Misiones espaciales · Ariane 6", "Google News · Misiones espaciales · China Tiangong", "Google News · Moda y belleza · Zara Inditex colección", "Google News · Moda y tendencias · diseñador español", "Google News · Murcia · cultura fiestas", "Google News · Málaga · ayuntamiento alcalde pleno", "Google News · Málaga · educación universidad", "Google News · Móviles y gadgets · Netflix HBO precios", "Google News · Música y conciertos · festival Primavera Sound", "Google News · Navarra · ayuntamiento alcalde pleno", "Google News · Navarra · sanidad hospital", "Google News · OPEP petróleo", "Google News · Ourense · deportes fútbol", "Google News · Ourense · educación universidad", "Google News · PISA informe", "Google News · Palencia · cultura fiestas", "Google News · Palencia · deportes fútbol", "Google News · Política nacional · PP PSOE encuesta", "Google News · Política nacional · Senado PP bloqueo", "Google News · Religión y Vaticano · judaísmo", "Google News · Religión y Vaticano · peregrinación Camino de Santiago", "Google News · Ryanair Iberia", "Google News · Salamanca · sanidad hospital", "Google News · Salud mental y bienestar · dieta saludable estudio", "Google News · Salud pública · cribado cáncer", "Google News · Salud pública · listas de espera sanidad", "Google News · Salud pública · medicamentos desabastecimiento", "Google News · Sanidad pública · gripe y covid incidencia", "Google News · Sanidad pública · urgencias saturadas", "Google News · Santa Cruz de Tenerife · sanidad hospital", "Google News · Santander · cultura fiestas", "Google News · Santander · educación universidad", "Google News · Seat Volkswagen", "Google News · Segovia · cultura fiestas", "Google News · Segovia · sanidad hospital", "Google News · Sevilla · educación universidad", "Google News · Sociedad y tendencias · feminismo igualdad", "Google News · Soria · cultura fiestas", "Google News · Soria · deportes fútbol", "Google News · Soria · sanidad hospital", "Google News · Sucesos y policía · narcotráfico alijo", "Google News · Sumar Yolanda Díaz", "Google News · Tarragona · cultura fiestas", "Google News · Tarragona · deportes fútbol", "Google News · Tarragona · educación universidad", "Google News · Tarragona · sanidad hospital", "Google News · Teruel · deportes fútbol", "Google News · Teruel · economía empresas", "Google News · Teruel · educación universidad", "Google News · Teruel · sanidad hospital", "Google News · Toledo · ayuntamiento alcalde pleno", "Google News · Toledo · cultura fiestas", "Google News · Toledo · educación universidad", "Google News · Toledo · sanidad hospital", "Google News · Transporte e infraestructuras · Renfe retrasos", "Google News · Tráfico y carreteras · DGT puentes", "Google News · Tráfico y carreteras · atasco Madrid Barcelona", "Google News · Unión Europea · Eurogrupo", "Google News · Valencia · ayuntamiento alcalde pleno", "Google News · Valladolid · ayuntamiento alcalde pleno", "Google News · Valladolid · cultura fiestas", "Google News · Valladolid · sanidad hospital", "Google News · Viajes · Ryanair huelga", "Google News · Vigo · cultura fiestas", "Google News · Vigo · educación universidad", "Google News · Vigo · turismo", "Google News · Vivienda y suelo · compraventas INE", "Google News · Zara Inditex moda", "Google News · aeropuertos Aena vuelos", "Google News · ayudas Next Generation", "Google News · biología genética", "Google News · cerveza artesana", "Google News · cooperativas pymes", "Google News · física partículas CERN", "Google News · gripe covid vacuna", "Google News · médicos huelga", "Google News · oceanografía", "Google News · paleontología descubrimiento", "Google News · start-up emprendedores", "Google News · temporal inundaciones DANA", "Google News · turismo récord España", "Google News · unicornio tecnológico", "Google News · urgencias colapso", "Google News · venture capital inversión startups", "Google News · África · Argelia gas", "Google News · África · Sahel golpe", "Google News · Álava · economía empresas", "Google News · Álava · turismo", "Google News · Ávila · sanidad hospital"]) SIN_NOTICIAS.add(n);

// Los nombres de fuente deben ser únicos (los comprueba validate-release).
const vistos = new Set();
const urlsVistas = new Set();
export const FEEDS = FEEDS_GENERADOS.filter((f) => {
  if (SIN_NOTICIAS.has(f.fuente) || vistos.has(f.fuente) || urlsVistas.has(f.url)) return false;
  vistos.add(f.fuente);
  urlsVistas.add(f.url);
  return true;
});
