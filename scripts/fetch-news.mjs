/**
 * NOTICIASE.ES v4.0 — Motor Autónomo Inteligente de La Corredera de Noticias
 *
 * Mejoras v4.0:
 * - Reintento automático con backoff ante fallos temporales de red o HTTP 5xx/429
 * - Soporte completo RSS 2.0 (<item>, <content:encoded>), Atom (<entry>) y RDF
 * - Limpieza automática de coletillas basura de RSS ("La entrada... se publicó primero en...", "The post... appeared first on...")
 * - Truncado inteligente por límite de palabra (nunca corta palabras a la mitad)
 * - Resolución de imágenes relativas/protocol-relative a HTTPS absoluto
 * - Auto-clasificación multicapa (categoría principal + secundarias + tags + urgencia)
 * - Deduplicación doble: URL canónica limpia + similitud semántica Jaccard >= 0.72
 * - Garantía de news-sitemap.xml y feed.xml siempre válidos para Google Search Console
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { buildStoryClusters } from "./lib/cluster-engine.mjs";
import { refreshSpainUtilities } from "./fetch-spain-utilities.mjs";
import { ensureOgCards } from "./generate-og.mjs";
import { runSyndicationAndAlerts } from "./syndicate-social.mjs";
import { ACTUALIDAD_ARTICLES } from "../src/data/actualidad.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(PUBLIC_DIR, "data");
const SECTIONS_DIR = path.join(DATA_DIR, "sections");

const BASE_URL = (process.env.SITE_URL || "https://noticiase.xyz").replace(/\/+$/, "");
if (!BASE_URL.startsWith("https://") && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(BASE_URL)) throw new Error(`SITE_URL debe usar HTTPS (excepto localhost): ${BASE_URL}`);
const MAX_TOTAL_ARTICLES = 1800;
const MAX_AGE_DAYS = 14;
const MAX_PER_FEED = 22;
const CONCURRENCY = 18;
const FETCH_TIMEOUT_MS = 8000;

const FEEDS = [
  // ── Política / España / Portada ──────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/espana/portada", fuente: "El País", categoria: "politica" },
  { url: "https://www.elmundo.es/rss/espana.xml", fuente: "El Mundo", categoria: "politica" },
  { url: "https://www.abc.es/rss/feeds/abc_EspanaEspana.xml", fuente: "ABC", categoria: "politica" },
  { url: "https://www.lavanguardia.com/rss/home.xml", fuente: "La Vanguardia", categoria: "politica" },
  { url: "https://www.elconfidencial.com/rss/espana.xml", fuente: "El Confidencial", categoria: "politica" },
  { url: "https://www.eldiario.es/rss/", fuente: "elDiario.es", categoria: "politica" },
  { url: "https://www.elespanol.com/rss/", fuente: "El Español", categoria: "politica" },
  { url: "https://www.publico.es/rss/publico/politica", fuente: "Público", categoria: "politica" },
  { url: "https://www.rtve.es/api/noticias.rss", fuente: "RTVE", categoria: "politica" },
  { url: "https://www.20minutos.es/rss/ultima-hora/", fuente: "20minutos", categoria: "politica" },
  { url: "https://cadenaser.com/rss/portada/", fuente: "Cadena SER", categoria: "politica" },
  { url: "https://www.ondacero.es/rss/noticias.xml", fuente: "Onda Cero", categoria: "politica" },
  { url: "https://www.elperiodico.com/es/rss/rss_portada.xml", fuente: "El Periódico", categoria: "politica" },

  // ── Ciberseguridad ───────────────────────────────────────────────────────
  { url: "https://www.incibe.es/rss/alertas-avisos.xml", fuente: "INCIBE", categoria: "ccn-cert" },
  { url: "https://www.cisa.gov/cybersecurity-advisories/all.xml", fuente: "CISA", categoria: "ccn-cert" },
  { url: "https://www.bleepingcomputer.com/feed/", fuente: "BleepingComputer", categoria: "ccn-cert" },
  { url: "https://feeds.feedburner.com/TheHackersNews", fuente: "The Hacker News", categoria: "ccn-cert" },
  { url: "https://krebsonsecurity.com/feed/", fuente: "Krebs on Security", categoria: "ccn-cert" },
  { url: "https://www.helpnetsecurity.com/feed/", fuente: "Help Net Security", categoria: "ccn-cert" },
  { url: "https://securelist.com/feed/", fuente: "Kaspersky Securelist", categoria: "ccn-cert" },
  { url: "https://www.darkreading.com/rss.xml", fuente: "Dark Reading", categoria: "ccn-cert" },
  { url: "https://www.redeszone.net/feed/", fuente: "RedesZone", categoria: "ccn-cert" },
  { url: "https://www.muyseguridad.net/feed/", fuente: "MuySeguridad", categoria: "ccn-cert" },

  // ── Inteligencia y Defensa ───────────────────────────────────────────────
  { url: "https://www.defensa.gob.es/Galerias/rss/gabinete-comunicacion-noticias.xml", fuente: "Ministerio de Defensa", categoria: "cni" },
  { url: "https://www.ieee.es/rss/publicaciones.xml", fuente: "IEEE España", categoria: "cni" },
  { url: "https://www.realinstitutoelcano.org/feed/", fuente: "Real Instituto Elcano", categoria: "cni" },
  { url: "https://www.lisainstitute.com/blogs/blog/rss.xml", fuente: "LISA Institute", categoria: "cni" },
  { url: "https://www.infodefensa.com/rss", fuente: "Infodefensa", categoria: "cni" },
  { url: "https://www.defensa.com/rss", fuente: "Defensa.com", categoria: "cni" },

  // ── Internacional ────────────────────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/internacional/portada", fuente: "El País Internacional", categoria: "internacional" },
  { url: "https://www.elmundo.es/rss/internacional.xml", fuente: "El Mundo Internacional", categoria: "internacional" },
  { url: "https://www.lavanguardia.com/rss/internacional.xml", fuente: "La Vanguardia Internacional", categoria: "internacional" },
  { url: "https://feeds.bbci.co.uk/news/world/rss.xml", fuente: "BBC News", categoria: "internacional" },
  { url: "https://www.aljazeera.com/xml/rss/all.xml", fuente: "Al Jazeera", categoria: "internacional" },
  { url: "https://www.theguardian.com/world/rss", fuente: "The Guardian", categoria: "internacional" },
  { url: "https://www.euronews.com/rss?format=mrss&level=theme&name=news", fuente: "Euronews", categoria: "internacional" },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml", fuente: "The New York Times", categoria: "internacional" },
  { url: "https://www.infobae.com/feeds/rss/", fuente: "Infobae", categoria: "internacional" },
  { url: "https://www.politico.eu/feed/", fuente: "Politico Europe", categoria: "internacional" },

  // ── Tecnología ───────────────────────────────────────────────────────────
  { url: "https://www.xataka.com/feedburner.xml", fuente: "Xataka", categoria: "tecnologia" },
  { url: "https://www.genbeta.com/feedburner.xml", fuente: "Genbeta", categoria: "tecnologia" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/tecnologia/portada", fuente: "El País Tecnología", categoria: "tecnologia" },
  { url: "https://www.elmundo.es/rss/tecnologia.xml", fuente: "El Mundo Tecnología", categoria: "tecnologia" },
  { url: "https://www.lavanguardia.com/rss/tecnologia.xml", fuente: "La Vanguardia Tecnología", categoria: "tecnologia" },
  { url: "https://www.theverge.com/rss/index.xml", fuente: "The Verge", categoria: "tecnologia" },
  { url: "https://techcrunch.com/feed/", fuente: "TechCrunch", categoria: "tecnologia" },
  { url: "https://feeds.arstechnica.com/arstechnica/technology-lab", fuente: "Ars Technica", categoria: "tecnologia" },
  { url: "https://www.wired.com/feed/rss", fuente: "Wired", categoria: "tecnologia" },

  // ── Economía ─────────────────────────────────────────────────────────────
  { url: "https://www.expansion.com/rss/portada.xml", fuente: "Expansión", categoria: "economia" },
  { url: "https://www.eleconomista.es/rss/rss-seleccion-ee.php", fuente: "elEconomista", categoria: "economia" },
  { url: "https://cincodias.elpais.com/seccion/rss/economia/", fuente: "Cinco Días", categoria: "economia" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/economia/portada", fuente: "El País Economía", categoria: "economia" },
  { url: "https://www.elconfidencial.com/rss/economia.xml", fuente: "El Confidencial Economía", categoria: "economia" },
  { url: "https://www.elmundo.es/rss/economia.xml", fuente: "El Mundo Economía", categoria: "economia" },
  { url: "https://www.bolsamania.com/noticias/rss/", fuente: "Bolsamanía", categoria: "economia" },

  // ── Deportes ─────────────────────────────────────────────────────────────
  { url: "https://e00-marca.uecdn.es/rss/portada.xml", fuente: "Marca", categoria: "deportes" },
  { url: "https://www.as.com/rss/tags/ultimas_noticias.xml", fuente: "AS", categoria: "deportes" },
  { url: "https://www.mundodeportivo.com/rss/home.xml", fuente: "Mundo Deportivo", categoria: "deportes" },
  { url: "https://www.sport.es/rss/portada.xml", fuente: "Sport", categoria: "deportes" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/portada", fuente: "El País Deportes", categoria: "deportes" },
  { url: "https://feeds.bbci.co.uk/sport/rss.xml", fuente: "BBC Sport", categoria: "deportes" },

  // ── Ciencia ──────────────────────────────────────────────────────────────
  { url: "https://www.agenciasinc.es/rss/Noticias", fuente: "Agencia SINC", categoria: "ciencia" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/ciencia/portada", fuente: "El País Ciencia", categoria: "ciencia" },
  { url: "https://www.elmundo.es/rss/ciencia.xml", fuente: "El Mundo Ciencia", categoria: "ciencia" },
  { url: "https://www.lavanguardia.com/rss/ciencia.xml", fuente: "La Vanguardia Ciencia", categoria: "ciencia" },
  { url: "https://www.nationalgeographic.com.es/rss/ciencia", fuente: "National Geographic", categoria: "ciencia" },
  { url: "https://phys.org/rss-feed/", fuente: "Phys.org", categoria: "ciencia" },
  { url: "https://feeds.nature.com/nature/rss/current", fuente: "Nature", categoria: "ciencia" },

  // ── Salud ────────────────────────────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/salud/portada", fuente: "El País Salud", categoria: "salud" },
  { url: "https://www.elmundo.es/rss/salud.xml", fuente: "El Mundo Salud", categoria: "salud" },
  { url: "https://www.lavanguardia.com/rss/vida/salud.xml", fuente: "La Vanguardia Salud", categoria: "salud" },
  { url: "https://www.infosalus.com/rss/", fuente: "Infosalus", categoria: "salud" },
  { url: "https://feeds.bbci.co.uk/news/health/rss.xml", fuente: "BBC Salud", categoria: "salud" },

  // ── Biomedicina ──────────────────────────────────────────────────────────
  { url: "https://www.sciencedaily.com/rss/health_medicine.xml", fuente: "ScienceDaily Medicine", categoria: "biomedicina" },
  { url: "https://feeds.nature.com/nature/rss/subject/biomedicine", fuente: "Nature Biomedicine", categoria: "biomedicina" },
  { url: "https://www.medicalnewstoday.com/rss/news", fuente: "Medical News Today", categoria: "biomedicina" },
  { url: "https://www.csic.es/es/actualidad/noticias/rss", fuente: "CSIC", categoria: "biomedicina" },

  // ── Espacio ──────────────────────────────────────────────────────────────
  { url: "https://www.nasa.gov/rss/dyn/breaking_news.rss", fuente: "NASA", categoria: "espacio" },
  { url: "https://www.esa.int/rssfeed/Our_Activities/Space_Science", fuente: "ESA", categoria: "espacio" },
  { url: "https://www.space.com/feeds/all", fuente: "Space.com", categoria: "espacio" },
  { url: "https://spacenews.com/feed/", fuente: "SpaceNews", categoria: "espacio" },
  { url: "https://www.universetoday.com/feed/", fuente: "Universe Today", categoria: "espacio" },

  // ── Renovables ───────────────────────────────────────────────────────────
  { url: "https://www.energias-renovables.com/feed/", fuente: "Energías Renovables", categoria: "renovables" },
  { url: "https://www.pv-magazine.es/feed/", fuente: "PV Magazine España", categoria: "renovables" },
  { url: "https://electrek.co/feed/", fuente: "Electrek", categoria: "renovables" },
  { url: "https://www.evwind.com/feed/", fuente: "EVWind", categoria: "renovables" },

  // ── Ecosistema ───────────────────────────────────────────────────────────
  { url: "https://www.ecoticias.com/rss/", fuente: "Ecoticias", categoria: "ecosistema" },
  { url: "https://www.ambientum.com/feed/", fuente: "Ambientum", categoria: "ecosistema" },
  { url: "https://www.eldiario.es/rss/medioambiente/", fuente: "elDiario Medio Ambiente", categoria: "ecosistema" },
  { url: "https://www.greenpeace.org/spain/feed/", fuente: "Greenpeace España", categoria: "ecosistema" },
  { url: "https://www.lavanguardia.com/rss/natural.xml", fuente: "La Vanguardia Natural", categoria: "ecosistema" },

  // ── Cultura ──────────────────────────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/cultura/portada", fuente: "El País Cultura", categoria: "cultura" },
  { url: "https://www.elmundo.es/rss/cultura.xml", fuente: "El Mundo Cultura", categoria: "cultura" },
  { url: "https://www.lavanguardia.com/rss/cultura.xml", fuente: "La Vanguardia Cultura", categoria: "cultura" },
  { url: "https://www.ecartelera.com/rss/", fuente: "eCartelera", categoria: "cultura" },
  { url: "https://vandal.elespanol.com/rss/noticias/", fuente: "Vandal", categoria: "cultura" },

  // ── Motor ────────────────────────────────────────────────────────────────
  { url: "https://www.motorpasion.com/feedburner.xml", fuente: "Motorpasión", categoria: "motor" },
  { url: "https://www.motorsport.com/rss/f1/news/", fuente: "Motorsport F1", categoria: "motor" },
  { url: "https://www.autopista.es/rss/", fuente: "Autopista", categoria: "motor" },
  { url: "https://www.crash.net/rss/f1", fuente: "Crash.net F1", categoria: "motor" },

  // ── Sucesos ──────────────────────────────────────────────────────────────
  { url: "https://www.elmundo.es/rss/espana/sucesos.xml", fuente: "El Mundo Sucesos", categoria: "sucesos" },
  { url: "https://www.abc.es/rss/feeds/abc_Sucesos.xml", fuente: "ABC Sucesos", categoria: "sucesos" },
  { url: "https://www.lavanguardia.com/rss/sucesos.xml", fuente: "La Vanguardia Sucesos", categoria: "sucesos" },
  { url: "https://www.elconfidencial.com/rss/espana/sucesos.xml", fuente: "El Confidencial Sucesos", categoria: "sucesos" },

  // ── Viajes ───────────────────────────────────────────────────────────────
  { url: "https://www.nationalgeographic.com.es/rss/viajes", fuente: "Nat Geo Viajes", categoria: "viajes" },
  { url: "https://www.lavanguardia.com/rss/viajes.xml", fuente: "La Vanguardia Viajes", categoria: "viajes" },
  { url: "https://www.elmundo.es/rss/viajes.xml", fuente: "El Mundo Viajes", categoria: "viajes" },
  { url: "https://www.viajejet.com/feed/", fuente: "Viajejet", categoria: "viajes" },

  // ── Gastronomía ──────────────────────────────────────────────────────────
  { url: "https://www.directoalpaladar.com/feedburner.xml", fuente: "Directo al Paladar", categoria: "gastronomia" },
  { url: "https://www.lavanguardia.com/rss/comer.xml", fuente: "La Vanguardia Comer", categoria: "gastronomia" },
  { url: "https://www.gastronomiaycia.com/feed/", fuente: "Gastronomía & Cía", categoria: "gastronomia" },
  { url: "https://www.recetasderechupete.com/feed/", fuente: "Recetas de Rechupete", categoria: "gastronomia" },

  // ── Educación ────────────────────────────────────────────────────────────
  { url: "https://www.educaciontrespuntocero.com/feed/", fuente: "Educación 3.0", categoria: "educacion" },
  { url: "https://www.lavanguardia.com/rss/vida/educacion.xml", fuente: "La Vanguardia Educación", categoria: "educacion" },
  { url: "https://www.abc.es/rss/feeds/abc_Educacion.xml", fuente: "ABC Educación", categoria: "educacion" },
  { url: "https://www.eldiario.es/rss/educacion/", fuente: "elDiario Educación", categoria: "educacion" },

  // ── Criptomonedas ────────────────────────────────────────────────────────
  { url: "https://es.cointelegraph.com/rss", fuente: "Cointelegraph ES", categoria: "criptomonedas" },
  { url: "https://www.criptonoticias.com/feed/", fuente: "CriptoNoticias", categoria: "criptomonedas" },
  { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", fuente: "CoinDesk", categoria: "criptomonedas" },
  { url: "https://decrypt.co/feed", fuente: "Decrypt", categoria: "criptomonedas" },
  { url: "https://beincrypto.es/feed/", fuente: "BeInCrypto ES", categoria: "criptomonedas" },

  // ── Moda ─────────────────────────────────────────────────────────────────
  { url: "https://www.vogue.es/rss", fuente: "Vogue España", categoria: "moda" },
  { url: "https://www.trendencias.com/feedburner.xml", fuente: "Trendencias", categoria: "moda" },
  { url: "https://www.elle.com/es/rss/all.xml/", fuente: "ELLE España", categoria: "moda" },
  { url: "https://fashionunited.es/rss", fuente: "FashionUnited ES", categoria: "moda" },

  // ── Empleo ───────────────────────────────────────────────────────────────
  { url: "https://www.expansion.com/rss/empleo.xml", fuente: "Expansión Empleo", categoria: "empleo" },
  { url: "https://www.eleconomista.es/rss/rss-empleo.php", fuente: "elEconomista Empleo", categoria: "empleo" },
  { url: "https://www.elconfidencial.com/rss/economia/laboral.xml", fuente: "El Confidencial Laboral", categoria: "empleo" },
  { url: "https://blog.infojobs.net/feed", fuente: "InfoJobs Blog", categoria: "empleo" },

  // ── Inmobiliaria ─────────────────────────────────────────────────────────
  { url: "https://www.idealista.com/news/feed", fuente: "idealista/news", categoria: "inmobiliaria" },
  { url: "https://www.expansion.com/rss/inmobiliario.xml", fuente: "Expansión Inmobiliario", categoria: "inmobiliaria" },
  { url: "https://www.eleconomista.es/rss/rss-inmobiliario.php", fuente: "elEconomista Inmobiliario", categoria: "inmobiliaria" },
  { url: "https://www.elconfidencial.com/rss/vivienda.xml", fuente: "El Confidencial Vivienda", categoria: "inmobiliaria" },

  // ── Agricultura ──────────────────────────────────────────────────────────
  { url: "https://www.agronegocios.es/feed/", fuente: "Agronegocios", categoria: "agricultura" },
  { url: "https://www.agrodigital.com/feed/", fuente: "AgroDigital", categoria: "agricultura" },
  { url: "https://www.agronewscastillayleon.com/feed/", fuente: "AgroNews CyL", categoria: "agricultura" },
  { url: "https://www.freshplaza.es/rss/", fuente: "FreshPlaza ES", categoria: "agricultura" },
  // Respaldo extra para verticales de baja cadencia
  { url: "https://www.eldiario.es/rss/economia/", fuente: "elDiario Economía", categoria: "economia" },
  { url: "https://www.20minutos.es/rss/vivienda/", fuente: "20minutos Vivienda", categoria: "inmobiliaria" },
  { url: "https://www.20minutos.es/rss/empleo/", fuente: "20minutos Empleo", categoria: "empleo" },
  { url: "https://www.20minutos.es/rss/viajes/", fuente: "20minutos Viajes", categoria: "viajes" },
  { url: "https://www.agenciasinc.es/rss/Noticias/Salud", fuente: "Agencia SINC Salud", categoria: "biomedicina" },
];

const ALL_SECTION_SLUGS = [
  "ultima-hora", "mas-leidas", "ccn-cert", "cni",
  "politica", "internacional", "economia", "tecnologia", "deportes", "ciencia",
  "salud", "biomedicina", "espacio", "renovables", "ecosistema", "cultura",
  "motor", "sucesos", "viajes", "gastronomia", "educacion", "criptomonedas",
  "moda", "empleo", "inmobiliaria", "agricultura",
];

const TOPIC_RULES = {
  "ccn-cert": ["ransomware", "ciberataque", "malware", "phishing", "zero-day", "cve-", "vulnerabilidad crítica", "incibe", "cisa", "brecha de datos"],
  cni: ["ciberespionaje", "otan", "defensa nacional", "armada española", "fuerzas armadas", "geopolítica", "contrainteligencia"],
  tecnologia: ["inteligencia artificial", "openai", "chatgpt", "nvidia", "smartphone", "iphone", "android", "semiconductores", "computación cuántica"],
  economia: ["ibex 35", "inflación", "tipos de interés", "banco central europeo", "reserva federal", "bolsa española", "aranceles", "déficit"],
  deportes: ["champions league", "laliga", "real madrid", "fc barcelona", "atlético de madrid", "baloncesto", "nba", "wimbledon", "roland garros"],
  ciencia: ["investigación científica", "física cuántica", "csic", "descubrimiento científico", "telescopio", "arqueología"],
  salud: ["ministerio de sanidad", "vacuna", "hospital", "salud mental", "nutrición", "epidemia"],
  biomedicina: ["ensayo clínico", "crispr", "terapia génica", "oncología", "inmunoterapia", "genoma", "cáncer", "alzhéimer", "alzheimer", "biomédica", "células madre", "fármaco"],
  espacio: ["nasa", "spacex", "james webb", "artemis", "estación espacial", "exoplaneta", "cohete espacial"],
  renovables: ["energía solar", "fotovoltaica", "parque eólico", "hidrógeno verde", "aerogenerador", "autoconsumo"],
  ecosistema: ["cambio climático", "biodiversidad", "emisiones de co2", "sequía", "deforestación", "océanos"],
  motor: ["fórmula 1", "motogp", "coche eléctrico", "dgt", "ferrari", "verstappen", "fernando alonso"],
  criptomonedas: ["bitcoin", "ethereum", "blockchain", "stablecoin", "regulación mica", "criptomonedas"],
  inmobiliaria: ["euríbor", "euribor", "hipoteca", "hipotecas", "alquiler", "vivienda", "viviendas", "inmobiliario", "inmobiliaria", "pisos", "arrendamiento", "compraventa de casas"],
  empleo: ["salario mínimo", "smi", "tasa de paro", "paro", "sepe", "teletrabajo", "convenio colectivo", "desempleo", "mercado laboral", "contratos", "empleo", "trabajadores", "seguridad social", "pensiones"],
  agricultura: ["política agraria común", "cosecha", "aceite de oliva", "ganadería", "regadío", "agricultores", "campo español", "sector agrario", "cultivos", "pesca", "agrícola"],
  educacion: ["universidad", "selectividad", "evau", "oposiciones", "becas erasmus", "formación profesional"],
  gastronomia: ["estrella michelin", "receta", "restaurante", "gastronomía", "bodega"],
  viajes: ["aerolínea", "turismo", "escapada", "crucero", "hotel"],
  cultura: ["premios goya", "premios oscar", "estreno de cine", "videojuego", "festival de música", "museo del prado"],
  moda: ["pasarela", "semana de la moda", "alta costura", "inditex", "diseñador de moda"],
  sucesos: ["guardia civil", "policía nacional", "audiencia nacional", "tribunal supremo", "incendio forestal"],
};

const COMPILED_TOPIC_RULES = Object.fromEntries(
  Object.entries(TOPIC_RULES).map(([cat, kws]) => [
    cat,
    kws.map((kw) => ({
      kw,
      re: new RegExp(`(?<![\\p{L}\\p{N}])${kw.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu"),
    })),
  ])
);

const HIGH_URGENCY_RE = /(?<![\p{L}\p{N}])(alerta roja|estado de emergencia|estado de alarma|terremoto|tsunami|atentado|evacuación masiva|apagón general|vulnerabilidad crítica|zero-day|ransomware|ciberataque|brecha de datos)(?![\p{L}\p{N}])/iu;
const MED_URGENCY_RE = /(?<![\p{L}\p{N}])(última hora|alerta naranja|emergencia|huelga general|rescate|explosión)(?![\p{L}\p{N}])/iu;

const NAMED_ENTITIES = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
  ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", Uuml: "Ü",
  iquest: "¿", iexcl: "¡", laquo: "«", raquo: "»",
  ndash: "–", mdash: "—", hellip: "…", euro: "€",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
};

const STOPWORDS = new Set([
  "para","como","sobre","entre","desde","hasta","contra","hacia","según","tras","ante","bajo","cabe","mediante",
  "este","esta","estos","estas","aquel","aquella","todo","toda","todos","todas","otro","otra","otros","otras",
  "pero","porque","cuando","donde","quien","cual","como","aunque","mientras","luego","entonces","además","también",
  "solo","sólo","muy","más","menos","poco","mucho","algo","nada","nadie","alguien","cada","mismo","misma","propio",
  "haber","tener","hacer","poder","decir","deber","estar","será","sido","está","están","tiene","tienen","hace","hacen",
  "puede","pueden","dice","dicen","quiere","quieren","llega","llegan","sigue","siguen","pasa","pasan","deja","dejan",
  "nuevo","nueva","nuevos","nuevas","gran","grande","grandes","mejor","peor","primer","primera","primero","último","última",
  "años","año","días","día","meses","horas","hora","semana","semanas","tiempo","vida","mundo","país","españa","español",
  "parte","caso","forma","manera","punto","momento","lugar","vez","veces","tipo","nivel","medio","medios","noticia","noticias",
  "millones","millón","euros","euro","dólares","ciento","según","ahora","siempre","nunca","tras","bajo","hacia","frente","dhabi","lunes","martes","miércoles","jueves","viernes","sábado","domingo","enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre","española","españoles","gobierno","pasado","próximo","clave","claves","datos","muestra","asegura","anuncia","confirma","pide","vuelve","podría","deben","hacen","puede","fueron","estaba","tenía","cuenta","nueva","nuevo","grandes","primer","última","último","contra","entre","sobre","desde","hasta","para","como","todo","toda","todos","todas","with","from","that","this","have","will","your","what","when","where","about","after","before","over","under","into",
  "more","most","than","they","them","their","been","were","would","could","should","news","report","says","amid","first","just",
]);

function decodeEntities(str) {
  if (!str) return "";
  let entityCounter = 0;
  const MAX_ENTITIES = 2048;
  return String(str).slice(0, 120_000)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      if (++entityCounter > MAX_ENTITIES) return ""; const cp = parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      if (++entityCounter > MAX_ENTITIES) return ""; const cp = parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    })
    .replace(/&([a-zA-Z]+);/g, (m, name) => NAMED_ENTITIES[name] ?? m);
}

function truncateSmart(str, maxLen) {
  if (!str || str.length <= maxLen) return str;
  const sub = str.slice(0, maxLen - 1);
  const lastSpace = sub.lastIndexOf(" ");
  return (lastSpace > maxLen * 0.65 ? sub.slice(0, lastSpace) : sub).replace(/[.,;:—–-]+$/, "") + "…";
}

function cleanText(raw, maxLen = 280) {
  if (!raw) return "";
  const decoded = decodeEntities(raw);
  let stripped = decoded
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  stripped = decodeEntities(stripped)
    // Limpiar coletillas automáticas de WordPress / RSS
    .replace(/\s*La entrada .*? se publicó primero en .*$/i, "")
    .replace(/\s*The post .*? appeared first on .*$/i, "")
    .replace(/\s*(?:Leer más|Sigue leyendo|Continue reading)\s*»?\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return truncateSmart(stripped, maxLen);
}

function normalizeUrl(raw) {
  if (!raw) return "";
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    if (u.hostname.includes("news.google.com")) return "";
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|ref$|source$|mc_cid|mc_eid)/i.test(key)) {
        u.searchParams.delete(key);
      }
    }
    u.hash = "";
    return u.toString();
  } catch {
    return "";
  }
}

function parseIsoDate(raw) {
  // No inventar fechas: los elementos RSS sin fecha fiable se descartan.
  if (!raw || typeof raw !== "string") return "";
  const d = new Date(raw.trim());
  if (Number.isNaN(d.getTime())) return "";
  const now = Date.now();
  if (d.getTime() > now + 10 * 60 * 1000) return "";
  return d.toISOString();
}

function makeId(url) {
  return crypto.createHash("sha256").update(url).digest("hex").slice(0, 14);
}

function extractTag(block, tagName) {
  const escaped = tagName.replace(":", "\\:");
  const re = new RegExp(
    `<${escaped}(?:\\s[^>]*)?>\\s*(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([\\s\\S]*?))\\s*<\\/${escaped}>`,
    "i"
  );
  const m = re.exec(block);
  return m ? (m[1] ?? m[2] ?? "").trim() : "";
}

function extractImage(block, rawDesc, rawContent, baseLink) {
  const htmlPool = `${rawDesc || ""} ${rawContent || ""}`;
  const candidates = [
    block.match(/<media:content[^>]+url=["']([^"']+)["'][^>]*>/i)?.[1],
    block.match(/<media:thumbnail[^>]+url=["']([^"']+)["'][^>]*>/i)?.[1],
    block.match(/<enclosure[^>]+type=["']image\/[^"']*["'][^>]+url=["']([^"']+)["']/i)?.[1],
    block.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image\//i)?.[1],
    htmlPool.match(/<img[^>]+(?:src|data-src)=["']([^"']+)["']/i)?.[1],
  ];
  for (const c of candidates) {
    if (!c || c.startsWith("data:")) continue;
    try {
      const resolved = new URL(decodeEntities(c.trim()), baseLink);
      if (resolved.protocol === "http:") resolved.protocol = "https:";
      if (resolved.protocol === "https:" && !/pixel|tracker|1x1|feedburner/i.test(resolved.href)) {
        return resolved.toString().slice(0, 500);
      }
    } catch {}
  }
  return "";
}

function classifyArticle(titulo, descripcion, baseCategoria) {
  const haystack = `${titulo} ${descripcion}`;
  const scores = new Map([[baseCategoria, 3]]);
  const matchedTags = [];

  for (const [cat, rules] of Object.entries(COMPILED_TOPIC_RULES)) {
    let score = 0;
    for (const { kw, re } of rules) {
      if (re.test(haystack)) {
        score += 2;
        if (matchedTags.length < 3 && !matchedTags.includes(kw)) {
          matchedTags.push(kw);
        }
      }
    }
    if (score > 0) {
      scores.set(cat, (scores.get(cat) || 0) + score);
    }
  }

  const ranked = [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat)
    .slice(0, 2);

  let urgencia = "normal";
  if (HIGH_URGENCY_RE.test(haystack)) urgencia = "alta";
  else if (MED_URGENCY_RE.test(haystack)) urgencia = "media";

  return {
    categoria: baseCategoria,
    categorias: ranked,
    tags: matchedTags,
    urgencia,
  };
}

function titleTokens(titulo) {
  return new Set(
    (titulo || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !STOPWORDS.has(w))
  );
}

function jaccardSimilarity(setA, setB) {
  if (setA.size < 3 || setB.size < 3) return 0;
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

const PROMO_URL_RE = /\/(cupones|descuentos|ofertas|shopping|bazares|deals|promo-code|chollos|afiliados|patrocinado)(\/|$|\?)/i;
const PROMO_TITLE_RE = /(c[oó]digo promocional|cupones? de descuento|chollo|la ganga de hoy|el flechazo de hoy|mejor precio en amazon|patrocinado|oferta flash|descuento exclusivo|por menos de \d+ euros)/i;

function isPromoOrCoupon(url, titulo) {
  return PROMO_URL_RE.test(url || "") || PROMO_TITLE_RE.test(titulo || "");
}

const EN_SOURCES_GLOBAL = new Set([
  "CISA", "BleepingComputer", "The Hacker News", "Krebs on Security", "Help Net Security",
  "Kaspersky Securelist", "Dark Reading", "BBC News", "BBC Sport", "BBC Salud",
  "Al Jazeera", "The Guardian", "Euronews", "The New York Times", "Politico Europe",
  "The Verge", "TechCrunch", "Ars Technica", "Wired", "Phys.org", "Nature",
  "ScienceDaily Medicine", "Nature Biomedicine", "Medical News Today",
  "NASA", "ESA", "Space.com", "SpaceNews", "Universe Today", "Electrek", "EVWind",
  "Motorsport F1", "Crash.net F1", "CoinDesk", "Decrypt"
]);

function detectArticleLang(fuente, titulo, descripcion = "") {
  if (EN_SOURCES_GLOBAL.has(fuente)) return "en";
  const text = `${titulo || ""} ${descripcion || ""}`;
  if (/[áéíóúñ¿¡]/i.test(text)) return "es";
  const enHits = (text.match(/\b(the|and|with|from|after|over|says|how|why|new|for|against|amid|that|this|will|have|what|where)\b/gi) || []).length;
  const esHits = (text.match(/\b(el|la|los|las|del|con|por|para|una|uno|que|como|pero|sus|tras|entre|sobre)\b/gi) || []).length;
  if (enHits >= 2 && enHits > esHits) return "en";
  return "es";
}

function parseFeedXml(rawXml, feed) {
  const xml = String(rawXml || "").slice(0, 5_000_000).replace(/<!DOCTYPE[\s\S]*?>/gi, "").replace(/<!ENTITY[\s\S]*?>/gi, "");
  const items = [];
  const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
  const blockRe = isAtom
    ? /<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi
    : /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;

  let m;
  while ((m = blockRe.exec(xml)) !== null && items.length < MAX_PER_FEED) {
    const block = m[1];
    const titulo = cleanText(extractTag(block, "title"), 220);
    if (!titulo || titulo.length < 10) continue;

    let rawLink = "";
    if (isAtom) {
      rawLink =
        block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i)?.[1] ||
        block.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] ||
        "";
    } else {
      rawLink =
        extractTag(block, "link") ||
        block.match(/<guid[^>]+isPermaLink=["']true["'][^>]*>([^<]+)<\/guid>/i)?.[1] ||
        "";
    }

    const enlace = normalizeUrl(decodeEntities(rawLink));
    if (!enlace) continue;
    if (isPromoOrCoupon(enlace, titulo)) continue;

    const rawDesc = extractTag(block, "description") || extractTag(block, "summary") || "";
    const rawContent = extractTag(block, "content:encoded") || extractTag(block, "content") || "";
    const descripcion = cleanText(rawDesc || rawContent, 280);

    const rawDate =
      extractTag(block, "pubDate") ||
      extractTag(block, "published") ||
      extractTag(block, "updated") ||
      extractTag(block, "dc:date") ||
      "";
    const fecha_publicacion = parseIsoDate(rawDate);
    if (!fecha_publicacion) continue;
    const imagen = extractImage(block, rawDesc, rawContent, enlace);
    const cls = classifyArticle(titulo, descripcion, feed.categoria);

    const lang = detectArticleLang(feed.fuente, titulo, descripcion);
    items.push({
      id: makeId(enlace),
      titulo,
      descripcion,
      enlace,
      imagen,
      fuente: feed.fuente,
      lang,
      categoria: cls.categoria,
      categorias: cls.categorias,
      tags: cls.tags,
      urgencia: cls.urgencia,
      fecha_publicacion,
    });
  }
  return items;
}

async function fetchWithRetry(url, retries = 1) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: ctrl.signal,
        headers: {
          "User-Agent": `NoticiaseBot/5.0 (+${BASE_URL}/aviso-legal)`,
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.1",
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.7",
        },
      });
      if (!res.ok) {
        if ((res.status === 429 || res.status >= 500) && attempt < retries) {
          await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
          continue;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

async function runPool(tasks, concurrency) {
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < tasks.length) {
      const current = idx++;
      results[current] = await tasks[current]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, tasks.length) }, worker));
  return results;
}

function extractTrendingTopics(articles) {
  const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
  const recent = articles.filter((a) => new Date(a.fecha_publicacion).getTime() >= cutoff24h && (a.lang || "es") === "es");
  const sample = recent.length >= 25 ? recent : articles.filter((a) => (a.lang || "es") === "es").slice(0, 300);

  const entitySources = new Map();
  const entityCount = new Map();
  const displayLabel = new Map();

  const CONNECTORS = new Set(["de", "del", "la", "las", "los", "y", "e", "en"]);
  const FORBIDDEN_TREND = new Set(["dhabi", "millones", "euros", "horas", "dias", "anos", "espana", "mundo", "hoy", "ayer", "nuevo", "nueva"]);

  function normKey(s) {
    return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  }

  for (const item of sample) {
    const src = item.fuente || "unknown";
    const titulo = String(item.titulo || "").replace(/[«»"'()\[\]]/g, " ");
    const tokens = titulo.split(/\s+/).map((w) => w.replace(/^[.,;:!?¿¡—–-]+|[.,;:!?¿¡—–-]+$/g, "")).filter(Boolean);
    const seenInItem = new Set();

    for (let i = 0; i < tokens.length; i++) {
      const w1 = tokens[i];
      if (!/^[A-ZÁÉÍÓÚÑ][a-záéíóúñA-ZÁÉÍÓÚÑ-]{2,}$/.test(w1)) continue;
      if (i === 0 && STOPWORDS.has(normKey(w1))) continue;

      let phrase = null;
      if (i + 1 < tokens.length && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñA-ZÁÉÍÓÚÑ-]{2,}$/.test(tokens[i + 1])) {
        phrase = `${w1} ${tokens[i + 1]}`;
        if (i + 2 < tokens.length && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñA-ZÁÉÍÓÚÑ-]{2,}$/.test(tokens[i + 2])) {
          phrase = `${phrase} ${tokens[i + 2]}`;
        }
      } else if (
        i + 2 < tokens.length &&
        CONNECTORS.has(tokens[i + 1].toLowerCase()) &&
        /^[A-ZÁÉÍÓÚÑ][a-záéíóúñA-ZÁÉÍÓÚÑ-]{2,}$/.test(tokens[i + 2])
      ) {
        phrase = `${w1} ${tokens[i + 1].toLowerCase()} ${tokens[i + 2]}`;
      }

      if (phrase) {
        const key = normKey(phrase);
        if (!seenInItem.has(key) && key.length >= 6) {
          seenInItem.add(key);
          entityCount.set(key, (entityCount.get(key) || 0) + 2);
          if (!entitySources.has(key)) entitySources.set(key, new Set());
          entitySources.get(key).add(src);
          if (!displayLabel.has(key)) displayLabel.set(key, phrase);
        }
        for (const part of phrase.split(" ")) seenInItem.add(normKey(part));
        continue;
      }

      const key = normKey(w1);
      if (key.length >= 4 && !STOPWORDS.has(key) && !FORBIDDEN_TREND.has(key) && !/^\d+$/.test(key) && !seenInItem.has(key)) {
        seenInItem.add(key);
        entityCount.set(key, (entityCount.get(key) || 0) + 1);
        if (!entitySources.has(key)) entitySources.set(key, new Set());
        entitySources.get(key).add(src);
        if (!displayLabel.has(key)) displayLabel.set(key, w1);
      }
    }
  }

  return [...entityCount.entries()]
    .filter(([key, count]) => count >= 3 && (entitySources.get(key)?.size || 0) >= 2 && !FORBIDDEN_TREND.has(key))
    .sort((a, b) => (entitySources.get(b[0]).size - entitySources.get(a[0]).size) || (b[1] - a[1]))
    .slice(0, 10)
    .map(([key, count]) => ({
      term: displayLabel.get(key) || key,
      query: displayLabel.get(key) || key,
      count,
      sources: entitySources.get(key)?.size || 1,
    }));
}

function escXml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function main() {
  fs.mkdirSync(SECTIONS_DIR, { recursive: true });
  const newsPath = path.join(DATA_DIR, "news.json");
  const existingMap = new Map();
  const minAllowedTs = Date.now() - MAX_AGE_DAYS * 86400000;

  if (fs.existsSync(newsPath)) {
    try {
      const prev = JSON.parse(fs.readFileSync(newsPath, "utf8"));
      if (Array.isArray(prev)) {
        for (const item of prev) {
          if (!item?.id || !item?.enlace || item.id.startsWith("demo") || isPromoOrCoupon(item.enlace, item.titulo)) continue;
          if (!item.lang) item.lang = detectArticleLang(item.fuente, item.titulo, item.descripcion);
          const ts = new Date(item.fecha_publicacion).getTime();
          if (Number.isNaN(ts) || ts < minAllowedTs) continue;
          existingMap.set(item.id, item);
        }
      }
    } catch {}
  }

  let okFeeds = 0;
  let failedFeeds = 0;
  let newCount = 0;
  const feedHealth = [];

  const tasks = FEEDS.map((feed) => async () => {
    const t0 = Date.now();
    try {
      const xml = await fetchWithRetry(feed.url, 1);
      const parsed = parseFeedXml(xml, feed);
      const latencyMs = Date.now() - t0;
      okFeeds++;
      feedHealth.push({ fuente: feed.fuente, categoria: feed.categoria, ok: true, items: parsed.length, latencyMs });
      return parsed;
    } catch (err) {
      const latencyMs = Date.now() - t0;
      failedFeeds++;
      feedHealth.push({ fuente: feed.fuente, categoria: feed.categoria, ok: false, items: 0, latencyMs, error: String(err.message).slice(0, 60) });
      return [];
    }
  });

  const batches = await runPool(tasks, CONCURRENCY);
  for (const parsed of batches) {
    for (const item of parsed) {
      if (!existingMap.has(item.id)) {
        newCount++;
        existingMap.set(item.id, item);
      } else {
        const old = existingMap.get(item.id);
        if (!old.imagen && item.imagen) old.imagen = item.imagen;
        if (!old.descripcion && item.descripcion) old.descripcion = item.descripcion;
        if (!old.categorias?.length && item.categorias?.length) old.categorias = item.categorias;
      }
    }
  }

  const sortedRaw = [...existingMap.values()].sort(
    (a, b) => new Date(b.fecha_publicacion).getTime() - new Date(a.fecha_publicacion).getTime()
  );

  const deduped = [];
  const recentTokenWindow = [];
  for (const item of sortedRaw) {
    const tokens = titleTokens(item.titulo);
    let isDup = false;
    for (let i = 0; i < recentTokenWindow.length; i++) {
      if (jaccardSimilarity(tokens, recentTokenWindow[i].tokens) >= 0.72) {
        if (!recentTokenWindow[i].item.imagen && item.imagen) {
          recentTokenWindow[i].item.imagen = item.imagen;
        }
        isDup = true;
        break;
      }
    }
    if (!isDup) {
      deduped.push(item);
      recentTokenWindow.push({ tokens, item });
      if (recentTokenWindow.length > 120) recentTokenWindow.shift();
      if (deduped.length >= MAX_TOTAL_ARTICLES) break;
    }
  }

  if (deduped.length === 0) {
    throw new Error("No se obtuvo ningún artículo en este ciclo; abortando para proteger el archivo actual.");
  }

  const { clusters, articleClusterMap } = buildStoryClusters(deduped, { maxItems: 600, threshold: 0.31 });
  for (const item of deduped) {
    const cmeta = articleClusterMap.get(item.id);
    if (cmeta) {
      item.clusterCount = cmeta.sourceCount;
      item.clusterId = cmeta.clusterId;
    }
  }

  fs.writeFileSync(newsPath, JSON.stringify(deduped));
  fs.writeFileSync(path.join(DATA_DIR, "latest.json"), JSON.stringify(deduped.slice(0, 180)));

  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);
  const topClusters = clusters.slice(0, 24);
  fs.writeFileSync(
    path.join(DATA_DIR, "clusters.json"),
    JSON.stringify({ version: "22.1.0", updatedAt: nowIso, totalClusters: clusters.length, clusters: topClusters }, null, 2)
  );

  const utilities = await refreshSpainUtilities().catch(() => ({}));

  const byCategory = {};
  const bySource = {};
  for (const item of deduped) {
    const cats = Array.isArray(item.categorias) && item.categorias.length ? item.categorias : [item.categoria];
    for (const c of cats) (byCategory[c] ||= []).push(item);
    bySource[item.fuente] = (bySource[item.fuente] || 0) + 1;
  }

  for (const slug of ALL_SECTION_SLUGS) {
    let subset;
    if (slug === "ultima-hora") {
      subset = deduped.slice(0, 150);
    } else if (slug === "mas-leidas") {
      const seenSources = new Map();
      subset = deduped
        .filter((item) => {
          const count = seenSources.get(item.fuente) || 0;
          if (count >= 3) return false;
          seenSources.set(item.fuente, count + 1);
          return true;
        })
        .sort((a, b) => Number(Boolean(b.imagen)) - Number(Boolean(a.imagen)))
        .slice(0, 120);
    } else {
      subset = (byCategory[slug] || []).slice(0, 150);
    }
    fs.writeFileSync(path.join(SECTIONS_DIR, `${slug}.json`), JSON.stringify(subset));
  }

  const trendingTopics = extractTrendingTopics(deduped);
  const avgLatencyMs = okFeeds > 0
    ? Math.round(feedHealth.filter((f) => f.ok).reduce((acc, f) => acc + f.latencyMs, 0) / okFeeds)
    : 0;

  const categoryCounts = {
    "ultima-hora": Math.min(150, deduped.length),
    "mas-leidas": Math.min(120, deduped.length),
    ...Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, v.length])),
  };

  const topSources = Object.entries(bySource)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .map(([fuente, count]) => ({ fuente, count }));

  const sortedHealth = feedHealth.sort((a, b) => Number(b.ok) - Number(a.ok) || b.items - a.items);
  const failureRatio = FEEDS.length > 0 ? Number((1 - okFeeds / FEEDS.length).toFixed(4)) : 0;

  const feedsHealthPayload = {
    version: "22.1.0",
    checkedAt: nowIso,
    feedsOk: okFeeds,
    feedsTotal: FEEDS.length,
    failureRatio,
    alertTriggered: failureRatio > 0.2,
    avgLatencyMs,
    feeds: sortedHealth,
  };
  fs.writeFileSync(path.join(DATA_DIR, "feeds-health.json"), JSON.stringify(feedsHealthPayload, null, 2));

  const meta = {
    version: "22.1.0",
    updatedAt: nowIso,
    totalArticles: deduped.length,
    totalClusters: clusters.length,
    newInLastRun: newCount,
    feedsOk: okFeeds,
    feedsFailed: failedFeeds,
    feedsTotal: FEEDS.length,
    avgLatencyMs,
    trendingTopics,
    categoryCounts,
    topSources,
    feedHealth: sortedHealth,
  };
  fs.writeFileSync(path.join(DATA_DIR, "meta.json"), JSON.stringify(meta, null, 2));

  const dailyKpis = {
    pvpcAvg: utilities?.pvpc?.avgEurKwh ?? 0.1466,
    pvpcMinHour: utilities?.pvpc?.minHour ?? "03-04",
    pvpcMin: utilities?.pvpc?.minEurKwh ?? 0.0945,
    g95Avg: utilities?.carburantes?.nationalAvgG95 ?? 1.494,
    dieselAvg: utilities?.carburantes?.nationalAvgDieselA ?? 1.403,
    euribor12m: utilities?.euriborFx?.euribor12m ?? 2.462,
    usd: utilities?.euriborFx?.fx?.USD ?? 1.0568,
    boeIssue: utilities?.boe?.issueNumber ?? "Hoy",
  };

  const expressStories = topClusters.slice(0, 6).map((cl, idx) => ({
    rank: idx + 1,
    clusterId: cl.clusterId,
    sourceCount: cl.sourceCount,
    leadId: cl.leadId,
    titulo: cl.titulo,
    resumen: cl.resumen,
    categoria: cl.categoria,
    sources: cl.sources.slice(0, 4).map((s) => ({ fuente: s.fuente, enlace: s.enlace, id: s.id })),
  }));

  const hourUtc = new Date().getUTCHours();
  const editionLabel = `${hourUtc < 13 ? "Edición Matinal" : "Edición Vespertina"} · ${todayStr}`;
  const waLines = [
    "📰 *NOTICIASE 24 H · RESUMEN EXPRÉS (3 MIN)*",
    `📅 ${editionLabel}`,
    "",
    `⚡ *Luz PVPC hoy:* media ${dailyKpis.pvpcAvg} €/kWh (mín ${dailyKpis.pvpcMinHour} h: ${dailyKpis.pvpcMin} €/kWh)`,
    `⛽ *Carburantes España:* G95 ${dailyKpis.g95Avg} €/L · Diésel ${dailyKpis.dieselAvg} €/L`,
    `🏦 *Euríbor 12M:* ${dailyKpis.euribor12m}% · 1 € = ${dailyKpis.usd} $`,
    "",
    "🔥 *CONSENSO EN PRENSA ESPAÑOLA:*",
    ...expressStories.slice(0, 5).map((s) => `${s.rank}. ${s.titulo} _(${s.sourceCount} medios)_`),
    "",
    `👉 Lectura abierta: ${BASE_URL}/resumen-expres`,
  ];

  const expressBriefing = {
    version: "22.1.0",
    edition: editionLabel,
    updatedAt: nowIso,
    readingTime: "3 min",
    author: "Ismael Recio Romero · Redacción NOTICIASE 24 H",
    kpis: dailyKpis,
    stories: expressStories,
    whatsappText: waLines.join("\n"),
  };
  fs.writeFileSync(path.join(DATA_DIR, "express-briefing.json"), JSON.stringify(expressBriefing, null, 2));

  const esLeadPool = deduped.filter((i) => (i.lang || "es") === "es");
  const homeItems = (esLeadPool.length >= 40 ? esLeadPool : deduped).slice(0, 42);
  fs.writeFileSync(
    path.join(DATA_DIR, "home.json"),
    JSON.stringify({
      version: "22.1.0",
      updatedAt: nowIso,
      totalArticles: deduped.length,
      trendingTopics,
      categoryCounts,
      topSources: topSources.slice(0, 20),
      dailyKpis,
      topClusters: topClusters.slice(0, 6),
      items: homeItems,
    })
  );

  fs.writeFileSync(
    path.join(DATA_DIR, "manifest.json"),
    JSON.stringify({
      version: "22.1.0",
      updatedAt: nowIso,
      totalArticles: deduped.length,
      latestIds: deduped.slice(0, 10).map((i) => i.id),
      categoryCounts,
    })
  );

  ensureOgCards([
    { slug: "portada", badge: "PORTADA", title: "NOTICIASE 24 H", subtitle: "España en directo" },
    { slug: "resumen-expres", badge: "RESUMEN 3 MIN", title: "Resumen Diario Exprés", subtitle: editionLabel },
    { slug: "servicios-espana", badge: "DATOS ESPAÑA", title: "Luz PVPC, Carburantes y BOE", subtitle: "Datos oficiales" },
    ...ACTUALIDAD_ARTICLES.map((a) => ({ slug: a.slug, badge: a.etiqueta, title: a.titulo, subtitle: a.resumen })),
  ]);

  function toW3cSec(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString().replace(/\.\d{3}Z$/, "Z");
  }

  function cleanNewsTitle(t) {
    const clean = String(t || "").replace(/[\x00-\x1F\x7F]/g, " ").replace(/\s+/g, " ").trim();
    if (clean.length <= 135) return clean;
    const cut = clean.slice(0, 132);
    const sp = cut.lastIndexOf(" ");
    return (sp > 90 ? cut.slice(0, sp) : cut) + "…";
  }

  // Solo noticias originales, marcadas explícitamente y publicadas en las últimas 48 h.
  // Guías permanentes y resúmenes de agregación van al sitemap general, no al de Google News.
  const newsCutoff = Date.now() - 48 * 60 * 60 * 1000;
  const eligibleNewsArticles = ACTUALIDAD_ARTICLES.filter((art) => {
    if (art.esNoticia !== true) return false;
    const published = new Date(art.fechaPublicacion || "").getTime();
    return Number.isFinite(published) && published <= Date.now() + 10 * 60 * 1000 && published >= newsCutoff;
  });

  let newsSitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n`;
  for (const art of eligibleNewsArticles) {
    const publicationDate = toW3cSec(art.fechaPublicacion);
    if (!publicationDate) continue;
    newsSitemap += `  <url>\n    <loc>${BASE_URL}/actualidad/${escXml(art.slug)}</loc>\n    <news:news>\n      <news:publication>\n        <news:name>NOTICIASE</news:name>\n        <news:language>es</news:language>\n      </news:publication>\n      <news:publication_date>${escXml(publicationDate)}</news:publication_date>\n      <news:title>${escXml(cleanNewsTitle(art.titulo))}</news:title>\n    </news:news>\n  </url>\n`;
  }
  newsSitemap += `</urlset>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "news-sitemap.xml"), newsSitemap);

  const UTILITY_HUBS = [
    ["resumen-expres", "Resumen Diario Exprés en 3 Minutos", "/og/resumen-expres.png"],
    ["servicios", "Datos Oficiales y Edición Hiperlocal de España", "/og/servicios-espana.png"],
    ["luz-hoy", "Precio de la Luz PVPC Hoy Hora a Hora en España", "/og/como-ahorrar-factura-luz-pvpc-2026.png"],
    ["carburantes", "Precio de Gasolina 95 y Diésel Hoy por Provincia (MITECO)", "/og/mapa-carburantes-baratos-espana-miteco.png"],
    ["euribor-hoy", "Euríbor Hoy, Divisas BCE y Simulador de Hipoteca", "/og/euribor-hipotecas-espana-guia-revision.png"],
    ["boe-hoy", "Claves del BOE Hoy: Leyes, Ayudas, Becas y Oposiciones", "/og/servicios-espana.png"],
  ];

  let articlesXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n`;
  for (const [hSlug, hTitle, hOg] of UTILITY_HUBS) {
    articlesXml += `  <url>\n    <loc>${BASE_URL}/${hSlug}</loc>\n    <lastmod>${todayStr}</lastmod>\n    <changefreq>hourly</changefreq>\n    <priority>0.9</priority>\n    <image:image>\n      <image:loc>${BASE_URL}${hOg}</image:loc>\n      <image:title>${escXml(hTitle)} | NOTICIASE 24 H</image:title>\n    </image:image>\n  </url>\n`;
  }
  for (const art of ACTUALIDAD_ARTICLES) {
    const imgPath = art.imagen || `/og/${art.slug}.png`;
    const articleLastmod = toW3cSec(art.fechaActualizacion || art.fechaPublicacion).slice(0, 10) || todayStr;
    articlesXml += `  <url>\n    <loc>${BASE_URL}/actualidad/${escXml(art.slug)}</loc>\n    <lastmod>${articleLastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n    <image:image>\n      <image:loc>${BASE_URL}${escXml(imgPath)}</image:loc>\n      <image:title>${escXml(cleanNewsTitle(art.titulo))}</image:title>\n    </image:image>\n  </url>\n`;
  }
  articlesXml += `</urlset>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap-articles.xml"), articlesXml);

  let rssItems = "";
  for (const item of deduped.filter((i) => !isPromoOrCoupon(i.enlace, i.titulo)).slice(0, 80)) {
    const loc = `${BASE_URL}/noticia/${item.id}`;
    const rfcDate = new Date(item.fecha_publicacion).toUTCString();
    const safeCdata = `${item.descripcion || item.titulo} — Fuente: ${item.fuente}`.replace(/\]\]>/g, "]]]]><![CDATA[>");
    rssItems += `    <item>\n      <title>${escXml(item.titulo)}</title>\n      <link>${escXml(loc)}</link>\n      <guid isPermaLink="true">${escXml(loc)}</guid>\n      <pubDate>${rfcDate}</pubDate>\n      <category>${escXml(item.categoria)}</category>\n      <description><![CDATA[${safeCdata}]]></description>\n    </item>\n`;
  }
  const rss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>NOTICIASE 24 H — La Corredera de Noticias</title>\n    <link>${BASE_URL}/</link>\n    <description>Corredera de noticias en tiempo real de España y el mundo.</description>\n    <language>es-es</language>\n    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n    <ttl>60</ttl>\n    <atom:link href="${BASE_URL}/feed.xml" rel="self" type="application/rss+xml" />\n${rssItems}  </channel>\n</rss>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "feed.xml"), rss);

  const rfcNow = new Date().toUTCString();
  let expRssItems = `    <item>\n      <title>${escXml(`Resumen Diario Exprés (3 min) — ${editionLabel}`)}</title>\n      <link>${BASE_URL}/resumen-expres</link>\n      <guid isPermaLink="false">noticiase-expres-${todayStr}</guid>\n      <pubDate>${rfcNow}</pubDate>\n      <category>Resumen Diario</category>\n      <description><![CDATA[Luz PVPC media hoy: ${dailyKpis.pvpcAvg} €/kWh · Gasolina 95: ${dailyKpis.g95Avg} €/L · Euríbor 12M: ${dailyKpis.euribor12m}%. Incluye los ${expressStories.length} temas de mayor consenso en prensa española.]]></description>\n    </item>\n`;
  for (const art of ACTUALIDAD_ARTICLES) {
    expRssItems += `    <item>\n      <title>${escXml(art.titulo)}</title>\n      <link>${BASE_URL}/actualidad/${escXml(art.slug)}</link>\n      <guid isPermaLink="true">${BASE_URL}/actualidad/${escXml(art.slug)}</guid>\n      <pubDate>${rfcNow}</pubDate>\n      <category>Redacción Propia</category>\n      <description><![CDATA[${art.resumen}]]></description>\n    </item>\n`;
  }
  const feedExpress = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>NOTICIASE 24 H — Boletín Diario Exprés y Redacción Propia</title>\n    <link>${BASE_URL}/resumen-expres</link>\n    <description>Edición diaria curada en 3 minutos, crónicas originales y datos oficiales de España.</description>\n    <language>es-es</language>\n    <lastBuildDate>${rfcNow}</lastBuildDate>\n    <ttl>120</ttl>\n    <atom:link href="${BASE_URL}/feed-express.xml" rel="self" type="application/rss+xml" />\n${expRssItems}  </channel>\n</rss>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "feed-express.xml"), feedExpress);

  const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap>\n    <loc>${BASE_URL}/sitemap-pages.xml</loc>\n    <lastmod>${todayStr}</lastmod>\n  </sitemap>\n  <sitemap>\n    <loc>${BASE_URL}/sitemap-articles.xml</loc>\n    <lastmod>${todayStr}</lastmod>\n  </sitemap>\n  <sitemap>\n    <loc>${BASE_URL}/news-sitemap.xml</loc>\n    <lastmod>${todayStr}</lastmod>\n  </sitemap>\n</sitemapindex>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap-index.xml"), sitemapIndex);
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), sitemapIndex);

  let pagesXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  pagesXml += `  <url><loc>${BASE_URL}/</loc><lastmod>${todayStr}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>\n`;
  pagesXml += `  <url><loc>${BASE_URL}/actualidad</loc><lastmod>${todayStr}</lastmod><changefreq>daily</changefreq><priority>0.95</priority></url>\n`;
  for (const [hSlug] of UTILITY_HUBS) {
    pagesXml += `  <url><loc>${BASE_URL}/${hSlug}</loc><lastmod>${todayStr}</lastmod><changefreq>hourly</changefreq><priority>0.9</priority></url>\n`;
  }
  for (const slug of ALL_SECTION_SLUGS) {
    if ((categoryCounts[slug] || 0) < 3) continue;
    pagesXml += `  <url><loc>${BASE_URL}/${slug}</loc><lastmod>${todayStr}</lastmod><changefreq>hourly</changefreq><priority>0.8</priority></url>\n`;
  }
  pagesXml += `  <url><loc>${BASE_URL}/quienes-somos</loc><lastmod>${todayStr}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>\n`;
  pagesXml += `  <url><loc>${BASE_URL}/politica-editorial</loc><lastmod>${todayStr}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>\n`;
  pagesXml += `  <url><loc>${BASE_URL}/estadisticas</loc><lastmod>${todayStr}</lastmod><changefreq>hourly</changefreq><priority>0.5</priority></url>\n`;
  pagesXml += `  <url><loc>${BASE_URL}/aviso-legal</loc><lastmod>${todayStr}</lastmod><changefreq>monthly</changefreq><priority>0.3</priority></url>\n`;
  pagesXml += `  <url><loc>${BASE_URL}/privacidad</loc><lastmod>${todayStr}</lastmod><changefreq>monthly</changefreq><priority>0.3</priority></url>\n`;
  pagesXml += `  <url><loc>${BASE_URL}/cookies</loc><lastmod>${todayStr}</lastmod><changefreq>monthly</changefreq><priority>0.3</priority></url>\n`;
  pagesXml += `</urlset>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap-pages.xml"), pagesXml);

  const robotsTxt = [
    "# NOTICIASE 24 H — Gobernanza Web y Buscadores IA (GEO 2026)",
    "# Reserva de derechos TDM (Art. 4 Directiva UE 2019/790): Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "",
    "User-agent: Googlebot", "Allow: /", "",
    "User-agent: Googlebot-News", "Allow: /", "",
    "User-agent: Bingbot", "Allow: /", "",
    "User-agent: OAI-SearchBot", "Allow: /", "",
    "User-agent: ChatGPT-User", "Allow: /", "",
    "User-agent: PerplexityBot", "Allow: /", "",
    "User-agent: Perplexity-User", "Allow: /", "",
    "User-agent: DuckAssistBot", "Allow: /", "",
    "User-agent: GPTBot", "Disallow: /", "",
    "User-agent: ClaudeBot", "Disallow: /", "",
    "User-agent: Google-Extended", "Disallow: /", "",
    "User-agent: CCBot", "Disallow: /", "",
    "User-agent: Bytespider", "Disallow: /", "",
    "User-agent: Meta-ExternalAgent", "Disallow: /", "",
    "User-agent: Applebot-Extended", "Disallow: /", "",
    "User-agent: *", "Allow: /", "Disallow: /ad-frame/", "Disallow: /guardados", "",
    `Sitemap: ${BASE_URL}/sitemap-index.xml`,
    `Sitemap: ${BASE_URL}/sitemap.xml`,
    `Sitemap: ${BASE_URL}/sitemap-pages.xml`,
    `Sitemap: ${BASE_URL}/sitemap-articles.xml`,
    `Sitemap: ${BASE_URL}/news-sitemap.xml`,
    ""
  ].join("\n");
  fs.writeFileSync(path.join(PUBLIC_DIR, "robots.txt"), robotsTxt);

  const llmsTxt = [
    "# NOTICIASE 24 H",
    "",
    "> Diario digital independiente y radar informativo en tiempo real editado en España sin muros de pago. Combina crónicas propias verificadas, agrupación multi-fuente por consenso de prensa y paneles diarios de datos públicos oficiales españoles (Red Eléctrica PVPC, MITECO Carburantes, BCE/Banco de España Euríbor, AEMET, DGT y BOE).",
    "",
    `- Web principal: ${BASE_URL}/`,
    `- Boletín RSS Diario Exprés: ${BASE_URL}/feed-express.xml`,
    "",
    "## Utilidades Diarias con Datos Oficiales de España",
    ...UTILITY_HUBS.map(([s, t]) => `- [${t}](${BASE_URL}/${s})`),
    "",
    "## Redacción Propia — Guías y Análisis Verificados",
    ...ACTUALIDAD_ARTICLES.map((a) => `- [${a.titulo}](${BASE_URL}/actualidad/${a.slug}): ${a.resumen}`),
    "",
    "## Transparencia Institucional",
    `- [Quiénes Somos](${BASE_URL}/quienes-somos)`,
    `- [Política Editorial](${BASE_URL}/politica-editorial)`,
    `- [Aviso Legal](${BASE_URL}/aviso-legal)`,
    `- [Privacidad](${BASE_URL}/privacidad)`,
    ""
  ].join("\n");
  fs.writeFileSync(path.join(PUBLIC_DIR, "llms.txt"), llmsTxt);

  const openSearchXml = `<?xml version="1.0" encoding="UTF-8"?>\n<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">\n  <ShortName>NOTICIASE 24 H</ShortName>\n  <Description>Buscar noticias en tiempo real en NOTICIASE 24 H — La Corredera de Noticias</Description>\n  <Tags>noticias españa actualidad pvpc carburantes euribor boe ciberseguridad</Tags>\n  <Contact>soporte@desarrollo-i-a.com</Contact>\n  <Url type="text/html" template="${BASE_URL}/?q={searchTerms}"/>\n  <Url type="application/opensearchdescription+xml" rel="self" template="${BASE_URL}/opensearch.xml"/>\n  <Image height="32" width="32" type="image/svg+xml">${BASE_URL}/favicon.svg</Image>\n  <InputEncoding>UTF-8</InputEncoding>\n  <Language>es-ES</Language>\n  <OutputEncoding>UTF-8</OutputEncoding>\n  <AdultContent>false</AdultContent>\n</OpenSearchDescription>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "opensearch.xml"), openSearchXml);

  const securityTxt = `# NOTICIASE 24 H — Política de divulgación responsable de vulnerabilidades\n# https://securitytxt.org/\n\nContact: mailto:soporte@desarrollo-i-a.com\nExpires: 2028-12-31T23:59:59.000Z\nPreferred-Languages: es, en\nCanonical: ${BASE_URL}/.well-known/security.txt\nPolicy: ${BASE_URL}/aviso-legal\n`;
  fs.mkdirSync(path.join(PUBLIC_DIR, ".well-known"), { recursive: true });
  fs.writeFileSync(path.join(PUBLIC_DIR, ".well-known/security.txt"), securityTxt);

  const indexHtmlPath = path.join(ROOT, "index.html");
  if (fs.existsSync(indexHtmlPath)) {
    let rawIdx = fs.readFileSync(indexHtmlPath, "utf8");
    rawIdx = rawIdx.replace(/https:\/\/[a-z0-9.-]+(?:\.pages\.dev|noticiase\.es)/gi, BASE_URL);
    if (!rawIdx.includes('NNtCBhtDQHJxz9YryqetXAv3VqGVmkFrIaXitEcbOo0')) {
      rawIdx = rawIdx.replace(
        '<meta name="google-site-verification" content="4b06c79ed3e1f5b5" />',
        '<meta name="google-site-verification" content="4b06c79ed3e1f5b5" />\n    <meta name="google-site-verification" content="NNtCBhtDQHJxz9YryqetXAv3VqGVmkFrIaXitEcbOo0" />'
      );
    }
    if (!rawIdx.includes('24AAC54D6C7E8C77DF222C738F3BD86A')) {
      rawIdx = rawIdx.replace('</head>', '    <meta name="msvalidate.01" content="24AAC54D6C7E8C77DF222C738F3BD86A" />\n  </head>');
    }
    fs.writeFileSync(indexHtmlPath, rawIdx);
  }
  for (const t of ["4b06c79ed3e1f5b5", "db91d08ae33eb8b5", "NNtCBhtDQHJxz9YryqetXAv3VqGVmkFrIaXitEcbOo0"]) {
    const gf = `google${t}.html`;
    fs.writeFileSync(path.join(PUBLIC_DIR, gf), `google-site-verification: ${gf}`);
  }

  fs.writeFileSync(path.join(PUBLIC_DIR, "BingSiteAuth.xml"), `<?xml version="1.0"?>\n<users>\n\t<user>24AAC54D6C7E8C77DF222C738F3BD86A</user>\n</users>\n`);

  await runSyndicationAndAlerts({
    baseUrl: BASE_URL,
    expressBriefing,
    feedsHealth: feedsHealthPayload,
  }).catch(() => {});

  console.log(
    `[OK v22.1] Feeds: ${okFeeds}/${FEEDS.length} | Nuevas: ${newCount} | Total: ${deduped.length} | Clusters: ${clusters.length} | Latencia: ${avgLatencyMs}ms`
  );
}

main().catch((err) => {
  console.error("[FATAL]", err);
  process.exit(1);
});
