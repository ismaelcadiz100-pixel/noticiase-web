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

// Los nombres de fuente deben ser únicos (los comprueba validate-release).
const vistos = new Set();
export const FEEDS = FEEDS_GENERADOS.filter((f) => {
  if (vistos.has(f.fuente)) return false;
  vistos.add(f.fuente);
  return true;
});
