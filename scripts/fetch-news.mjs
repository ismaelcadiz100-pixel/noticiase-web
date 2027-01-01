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

import { trainInsightsModel } from "./lib/insights-train.mjs";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { buildStoryClusters } from "./lib/cluster-engine.mjs";
import { FEEDS } from "./lib/feeds.mjs";
import { loadPublishedAuto, emptyAuto, anotarMedios, anotarTemas, planificar, sondearDominio, registrarSondeo, feedsDeAuto, feedsDeTemas, aplicarResultados, resumenAuto } from "./lib/autofuentes.mjs";
import { nivelMedio, apareceEnPortada, registroFiabilidad } from "./lib/fiabilidad.mjs";
import { loadPublishedFeedStats, planCycle, applyResults, emptyStats } from "./lib/feed-stats.mjs";
import { decodeFeedBytes, hasBrokenText, resolveFeedLink } from "./lib/decode-feed.mjs";
import { refreshSpainUtilities } from "./fetch-spain-utilities.mjs";
import { extractYouTubeVideoId } from "./lib/youtube.mjs";
import { ensureOgCards } from "./generate-og.mjs";
import { esIndexable } from "../src/data/actualidad.js";
import { ALL_ARTICLES as ACTUALIDAD_ARTICLES } from "./lib/all-articles.mjs";
import { getSpainUtilityFreshness } from "../src/lib/sourceFreshness.js";
import { filterFreshClusters } from "../src/lib/newsFreshness.js";
import { SECTIONS } from "../src/config/sections.js";
import { isForeignScript } from "../src/lib/scriptLang.js";
import { buildSectionFeeds, buildJsonFeed } from "./lib/section-feeds.mjs";
import { esHostNoPublico, leerLimitado } from "./lib/safe-fetch.mjs";
import { ARCHIVE_MAX_ARTICLES, ARCHIVE_WINDOW_DAYS, buildArchive, loadPublishedArchive, writeArchive } from "./lib/archive.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = path.join(PUBLIC_DIR, "data");
const SECTIONS_DIR = path.join(DATA_DIR, "sections");

const BASE_URL = (process.env.SITE_URL || "https://noticiase.xyz").replace(/\/+$/, "");
if (!BASE_URL.startsWith("https://") && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(BASE_URL)) throw new Error(`SITE_URL debe usar HTTPS (excepto localhost): ${BASE_URL}`);
// Ismael (19/12): en toda la web, noticias desde 3 meses atrás (90 días) hasta lo más reciente.
// news.json (portada) lleva solo la última semana para que cargue rápido en móviles;
// el resto está en /data/archivo/ (un archivo por día) y en las secciones.
const MAX_AGE_DAYS = ARCHIVE_WINDOW_DAYS;
const MAX_TOTAL_ARTICLES = ARCHIVE_MAX_ARTICLES;
const RECENT_DAYS = 7;
const MAX_RECENT_ARTICLES = 9000;
// De dónde se recupera el historial ya publicado (por defecto, la web en producción).
const ARCHIVE_SOURCE_URL = (process.env.ARCHIVE_SOURCE_URL || "https://noticiase.xyz").replace(/\/+$/, "");
const MAX_PER_FEED = 22;
const CONCURRENCY = 6; // todo sale de Google News: ritmo moderado para evitar 429
const FETCH_TIMEOUT_MS = 8000;

const ALL_SECTION_SLUGS = [
  "ultima-hora", "mas-leidas", "ccn-cert", "cni",
  "politica", "internacional", "economia", "tecnologia", "deportes", "ciencia",
  "salud", "biomedicina", "espacio", "renovables", "ecosistema", "cultura",
  "motor", "sucesos", "viajes", "gastronomia", "educacion", "criptomonedas",
  "moda", "empleo", "inmobiliaria", "agricultura", "horoscopo",
];

const TOPIC_RULES = {
  "ccn-cert": ["ransomware", "ciberataque", "malware", "phishing", "zero-day", "cve-", "vulnerabilidad crítica", "incibe", "cisa", "brecha de datos"],
  cni: ["ciberespionaje", "otan", "defensa nacional", "armada española", "fuerzas armadas", "geopolítica", "contrainteligencia"],
  tecnologia: ["inteligencia artificial", "openai", "chatgpt", "nvidia", "smartphone", "iphone", "android", "semiconductores", "computación cuántica"],
  economia: ["ibex 35", "inflación", "tipos de interés", "banco central europeo", "reserva federal", "bolsa española", "aranceles", "déficit"],
  deportes: ["champions league", "laliga", "real madrid", "fc barcelona", "atlético de madrid", "baloncesto", "nba", "wimbledon", "roland garros", "entrenador", "seleccionador", "futbolista", "fútbol", "euroliga", "liga endesa", "balonmano", "ciclismo", "tenista", "fichaje", "goleada", "jornada de liga"],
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
  horoscopo: ["horóscopo", "horoscopo", "zodiaco", "astrología", "signo de aries", "signo de tauro"],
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

// Punto de código seguro: fuera de rango, sustitutos sueltos y controles se descartan (un RSS hostil no debe lanzar errores).
function safeCodePoint(cp) {
  if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff) return "";
  if ((cp >= 0xd800 && cp <= 0xdfff) || cp === 0 || (cp < 0x20 && cp !== 9 && cp !== 10 && cp !== 13)) return "";
  return String.fromCodePoint(cp);
}

// Controles, sustitutos sueltos y marcas de dirección (U+202E y similares) que sirven para falsear titulares.
const CARACTERES_PELIGROSOS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF\uFFF9-\uFFFB]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

function decodeEntities(str) {
  if (!str) return "";
  let entityCounter = 0;
  const MAX_ENTITIES = 2048;
  return String(str).slice(0, 120_000)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      if (++entityCounter > MAX_ENTITIES) return ""; const cp = parseInt(hex, 16);
      return safeCodePoint(cp);
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      if (++entityCounter > MAX_ENTITIES) return ""; const cp = parseInt(dec, 10);
      return safeCodePoint(cp);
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
  stripped = stripped.replace(CARACTERES_PELIGROSOS, "").replace(/\s+/g, " ").trim();
  return truncateSmart(stripped, maxLen);
}

function normalizeUrl(raw) {
  if (!raw) return "";
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    if (u.username || u.password) return ""; // https://medio.es@sitio-malicioso.com
    // Google News: solo se admiten los enlaces de artículo (redirigen al medio original).
    if (u.hostname === "news.google.com" && !/^\/(rss\/)?(articles|read)\//.test(u.pathname)) return "";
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

const GENERALIST_BASES = new Set(["politica", "internacional"]);
const THEMATIC_CATS = new Set(["deportes", "motor", "tecnologia", "ciencia", "espacio", "cultura", "gastronomia", "moda", "horoscopo", "criptomonedas", "ccn-cert", "biomedicina", "renovables"]);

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

  // Los feeds generalistas (portadas) entran como «política» o «internacional». Si el titular y el
  // resumen apuntan con claridad a otra sección temática, la noticia pasa a esa sección (así un
  // fichaje de baloncesto no aparece en Política ni se analiza como noticia política).
  let categoria = baseCategoria;
  if (GENERALIST_BASES.has(baseCategoria)) {
    const [best, bestScore] = [...scores.entries()].filter(([c]) => c !== baseCategoria).sort((a, b) => b[1] - a[1])[0] || [];
    if (best && (bestScore >= 4 || (bestScore >= 2 && THEMATIC_CATS.has(best)))) categoria = best;
  }

  return {
    categoria,
    categorias: categoria === baseCategoria ? ranked : [categoria, ...ranked.filter((c) => c !== categoria)].slice(0, 2),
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

// Excluye piezas publicitarias y páginas de cupones tanto en español como en inglés.
// Se usan patrones concretos para no descartar noticias que mencionen descuentos como contexto.
const PROMO_URL_RE = /\/(cupones?|descuentos?|ofertas?|shopping|bazares|deals?|promo(?:tion)?-?codes?|coupon-?codes?|chollos|afiliados|patrocinado)(\/|$|[?#])/i;
const PROMO_TITLE_RE = /(?:\b(?:coupon|promo|promotion)\s*(?:code|codes)\b|\b(?:coupons?|vouchers?)\b.{0,35}\b(?:discount|deal|off|save|savings)\b|\b\d{1,3}%\s*(?:off|discount)\b|\b(?:up to|save)\s+\d{1,3}%\s*(?:off)?\b|\b(?:discount|deal|promo)\s+codes?\b|c[oó]digos?\s+(?:promocionales?|de descuento)|cupones?\s+(?:de descuento|promocionales?)|chollos?|la ganga de hoy|el flechazo de hoy|mejor precio en amazon|patrocinado|oferta flash|descuento exclusivo|por menos de \d+ euros)/i;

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

function detectArticleLang(fuente, titulo, descripcion = "", feedLang = "") {
  if (isForeignScript(titulo)) return "xx"; // alfabeto que esta edición no ofrece: no entra en portada ni audio
  if (feedLang === "en" || feedLang === "es") return feedLang;
  if (EN_SOURCES_GLOBAL.has(fuente)) return "en";
  const text = `${titulo || ""} ${descripcion || ""}`;
  if (/[áéíóúñ¿¡]/i.test(text)) return "es";
  const enHits = (text.match(/\b(the|and|with|from|after|over|says|how|why|new|for|against|amid|that|this|will|have|what|where)\b/gi) || []).length;
  const esHits = (text.match(/\b(el|la|los|las|del|con|por|para|una|uno|que|como|pero|sus|tras|entre|sobre)\b/gi) || []).length;
  if (enHits >= 2 && enHits > esHits) return "en";
  return "es";
}

const OUTLET_DOMAINS = new Map(); // medio -> URL de su web, tal como la da Google News en <source url="…">

function parseFeedXml(rawXml, feed) {
  const xml = String(rawXml || "").slice(0, 5_000_000).replace(/<!DOCTYPE[\s\S]*?>/gi, "").replace(/<!ENTITY[\s\S]*?>/gi, "");
  const items = [];
  const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);
  const blockRe = isAtom
    ? /<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi
    : /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;

  // Los feeds de última hora (agencias, portadas) publican más de 22 piezas entre dos lecturas:
  // pueden pedir hasta 60 con `max`.
  const perFeedLimit = Math.min(60, Math.max(1, Number(feed.max) || MAX_PER_FEED));
  let m;
  while ((m = blockRe.exec(xml)) !== null && items.length < perFeedLimit) {
    const block = m[1];
    let titulo = cleanText(extractTag(block, "title"), 220);
    // Google News: el medio real va en <source> y como sufijo " - Medio" del titular.
    let fuenteItem = feed.fuente;
    if (feed.google) {
      const medio = cleanText(extractTag(block, "source"), 80);
      if (medio) {
        const srcUrl = block.match(/<source[^>]*\burl=["']([^"']+)["']/i)?.[1];
        if (srcUrl && !OUTLET_DOMAINS.has(medio)) OUTLET_DOMAINS.set(medio, srcUrl);
        fuenteItem = medio;
        const suf = ` - ${medio}`;
        if (titulo.endsWith(suf)) titulo = titulo.slice(0, -suf.length).trim();
      }
    }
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

    const enlace = normalizeUrl(resolveFeedLink(decodeEntities(rawLink), feed.url));
    if (!enlace) continue;
    if (isPromoOrCoupon(enlace, titulo)) continue;

    const rawDesc = feed.google ? "" : (extractTag(block, "description") || extractTag(block, "summary") || "");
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
    const cls = classifyArticle(titulo, descripcion, feed.categoria);

    const lang = detectArticleLang(fuenteItem, titulo, descripcion, feed.lang);
    // Art. 32.2 y 129 bis LPI: de los medios externos solo se publica titular, medio, hora y enlace.
    // El resumen y la imagen del feed se usan para clasificar, pero no se guardan ni se muestran.
    items.push({
      id: makeId(enlace),
      titulo,
      descripcion: "",
      enlace,
      imagen: "",
      video: extractYouTubeVideoId(block),
      fuente: fuenteItem,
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

const ACCEPT_RSS = "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.1";

async function fetchWithRetry(url, retries = 1, { timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  let lastErr;
  let accept = ACCEPT_RSS;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: ctrl.signal,
        headers: {
          "User-Agent": `NoticiaseBot/5.0 (+${BASE_URL}/aviso-legal)`,
          Accept: accept,
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.7",
        },
      });
      if (!res.ok) {
        // 415/406: el servidor no acepta la cabecera Accept de RSS; se reintenta con una genérica.
        if ((res.status === 415 || res.status === 406) && accept !== "*/*" && attempt < retries) { accept = "*/*"; continue; }
        if ((res.status === 429 || res.status >= 500) && attempt < retries) {
          // Google limita con 429 si se leen muchos feeds seguidos: espera creciente.
          await new Promise((r) => setTimeout(r, (res.status === 429 ? 2500 : 700) * (attempt + 1)));
          continue;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      if (esHostNoPublico(res.url || url)) throw new Error("Redirección a un destino no público");
      return decodeFeedBytes(await leerLimitado(res), res.headers.get("content-type") || "");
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

  // Historial: archivo ya publicado en la web (90 días) + news.json local como respaldo.
  const seedLists = [];
  if (process.env.ARCHIVE_SOURCE_URL !== "off") {
    const published = await loadPublishedArchive({
      baseUrl: ARCHIVE_SOURCE_URL,
      // En Vercel (y en el despliegue a Cloudflare, NOTICIASE_ARCHIVO_ESTRICTO=1), si el archivo existe pero no se puede descargar entero, se aborta la compilación
      // y sigue en línea el despliegue anterior: así nunca se pierde historial en silencio.
      strict: process.env.VERCEL === "1" || process.env.NOTICIASE_ARCHIVO_ESTRICTO === "1",
    });
    console.log(`[archivo] historial recuperado de ${published.source}: ${published.items.length} titulares, ${published.daysLoaded} días`);
    seedLists.push(published.items);
  }
  if (fs.existsSync(newsPath)) {
    try { seedLists.push(JSON.parse(fs.readFileSync(newsPath, "utf8"))); } catch {}
  }
  {
    try {
      for (const prev of seedLists) {
      if (Array.isArray(prev)) {
        for (const item of prev) {
          if (existingMap.has(item?.id)) continue;
          if (hasBrokenText(item)) continue; // se vuelve a descargar bien
          if (!item?.id || !item?.enlace || item.id.startsWith("demo") || isPromoOrCoupon(item.enlace, item.titulo)) continue;
          if (!item.lang) item.lang = detectArticleLang(item.fuente, item.titulo, item.descripcion);
          // Datos antiguos: se retiran resúmenes e imágenes de terceros (art. 32.2 LPI).
          item.descripcion = "";
          item.imagen = "";
          const ts = new Date(item.fecha_publicacion).getTime();
          if (Number.isNaN(ts) || ts < minAllowedTs) continue;
          existingMap.set(item.id, item);
        }
      }
      }
    } catch {}
  }

  let okFeeds = 0;
  let failedFeeds = 0;
  let newCount = 0;
  const feedHealth = [];

  // Descarte automático: se salta lo que lleva días sin aportar noticias (con pruebas periódicas para reactivarlo).
  const feedStats = process.env.ARCHIVE_SOURCE_URL !== "off" ? await loadPublishedFeedStats({ baseUrl: ARCHIVE_SOURCE_URL }) : emptyStats();
  const plan = planCycle(FEEDS, feedStats);
  console.log(`[descarte] ciclo ${plan.cycle}: ${plan.skipped.size} feeds descartados sin leer, ${plan.probes.size} pruebas de reactivación`);

  // Entrada automática de fuentes: sondeo de medios candidatos, fuentes a prueba y búsquedas por temas del momento.
  let auto = emptyAuto();
  let feedsAuto = [];
  try {
    auto = process.env.ARCHIVE_SOURCE_URL !== "off" ? await loadPublishedAuto({ baseUrl: ARCHIVE_SOURCE_URL }) : emptyAuto();
    const leidosDominios = new Set(FEEDS.filter((f) => !f.google).map((f) => { try { return new URL(f.url).hostname.replace(/^www\./, ""); } catch { return ""; } }));
    const autoPlan = planificar(auto, plan.cycle, { yaLeidos: leidosDominios });
    const sondeados = [];
    await runPool(autoPlan.porSondear.map((dom) => async () => {
      if (nivelMedio(auto.dominios[dom]?.medio).nivel === "X") { registrarSondeo(auto, dom, "", plan.cycle); return; }
      const url = await sondearDominio(dom).catch(() => "");
      registrarSondeo(auto, dom, url, plan.cycle);
      if (url) sondeados.push(dom);
    }), 5);
    feedsAuto = [...feedsDeAuto(auto, [...autoPlan.aceptados, ...sondeados]), ...feedsDeTemas(auto)];
    console.log(`[auto] ciclo ${plan.cycle}: ${autoPlan.porSondear.length} dominios sondeados (${sondeados.length} con RSS), ${feedsAuto.length} fuentes automáticas en lectura`);
  } catch (err) {
    // Las fuentes automáticas nunca deben impedir la actualización normal.
    console.warn(`[auto] desactivadas en este ciclo: ${err.message}`);
    feedsAuto = [];
  }
  const feedsRun = [...FEEDS, ...feedsAuto];

  const tasks = feedsRun.map((feed) => async () => {
    const t0 = Date.now();
    if (plan.skipped.has(feed.fuente)) {
      feedHealth.push({ fuente: feed.fuente, categoria: feed.categoria, ok: true, items: 0, latencyMs: 0, descartado: true });
      okFeeds++;
      return [];
    }
    try {
      const xml = await fetchWithRetry(feed.url, 4);
      const parsed = parseFeedXml(xml, feed);
      const latencyMs = Date.now() - t0;
      if (!feed.auto) okFeeds++;
      feedHealth.push({ fuente: feed.clave || feed.fuente, categoria: feed.categoria, ok: true, items: parsed.length, latencyMs, auto: feed.auto === true });
      return parsed;
    } catch (err) {
      const latencyMs = Date.now() - t0;
      if (!feed.auto) failedFeeds++;
      feedHealth.push({ fuente: feed.clave || feed.fuente, categoria: feed.categoria, ok: false, items: 0, latencyMs, error: String(err.message).slice(0, 60), auto: feed.auto === true });
      return [];
    }
  });

  const batches = await runPool(tasks, CONCURRENCY);

  // Segunda vuelta: las fuentes directas que fallaron (tiempo agotado, red) se reintentan una vez, con más margen y sin prisa.
  const segunda = [];
  feedsRun.forEach((feed, i) => {
    if (feed.google || feed.auto) return;
    const h = feedHealth.find((x) => x.fuente === (feed.clave || feed.fuente));
    if (h && !h.ok && !h.descartado) segunda.push({ feed, i, h });
  });
  if (segunda.length) {
    let rescatadas = 0;
    await runPool(segunda.map(({ feed, i, h }) => async () => {
      const t0 = Date.now();
      try {
        const xml = await fetchWithRetry(feed.url, 1, { timeoutMs: 20000 });
        const parsed = parseFeedXml(xml, feed);
        batches[i] = parsed;
        Object.assign(h, { ok: true, items: parsed.length, latencyMs: Date.now() - t0 });
        delete h.error;
        failedFeeds--; okFeeds++; rescatadas++;
      } catch { /* sigue caída: queda como fallo */ }
    }), 3);
    console.log(`[feeds] segunda vuelta: ${rescatadas} de ${segunda.length} fuentes caídas recuperadas`);
  }
  if (okFeeds === 0) {
    throw new Error("Ninguna fuente RSS respondió correctamente; se conserva el último conjunto válido y se aborta la publicación de datos nuevos.");
  }
  const porNivel = {};
  const excluidas = {};
  const resultadosFeed = new Map();
  const saludPorFuente = new Map(feedHealth.map((x) => [x.fuente, x]));
  const mediosVistos = new Map();
  feedsRun.forEach((feed) => {
    const h = saludPorFuente.get(feed.clave || feed.fuente);
    if (h && !h.descartado) resultadosFeed.set(feed.clave || feed.fuente, { ok: h.ok, nuevas: 0, google: feed.google === true, latencyMs: h.latencyMs });
  });
  for (let bi = 0; bi < batches.length; bi++) {
    const parsed = batches[bi];
    const rf = resultadosFeed.get(feedsRun[bi].clave || feedsRun[bi].fuente);
    for (const item of parsed) {
      const ts = new Date(item.fecha_publicacion).getTime();
      if (!Number.isFinite(ts) || ts < minAllowedTs) continue;
      const val = nivelMedio(item.fuente, { directo: feedsRun[bi].google !== true && !feedsRun[bi].auto });
      if (feedsRun[bi].google) mediosVistos.set(item.fuente, (mediosVistos.get(item.fuente) || 0) + 1);
      porNivel[val.nivel] = (porNivel[val.nivel] || 0) + 1;
      if (val.nivel === "X") {
        const k = item.fuente;
        excluidas[k] = excluidas[k] || { motivo: val.motivo, titulares: 0 };
        excluidas[k].titulares++;
        continue;
      }
      if (!existingMap.has(item.id)) {
        newCount++;
        if (rf) rf.nuevas++;
        existingMap.set(item.id, item);
      } else {
        const old = existingMap.get(item.id);
        if (!old.imagen && item.imagen) old.imagen = item.imagen;
        if (!old.video && item.video) old.video = item.video;
        if (!old.descripcion && item.descripcion) old.descripcion = item.descripcion;
        if (!old.categorias?.length && item.categorias?.length) old.categorias = item.categorias;
      }
    }
  }

  // Lo ya archivado de un medio que ahora se excluye también se retira.
  for (const [id, it] of existingMap) if (nivelMedio(it.fuente, { directo: false }).nivel === "X") existingMap.delete(id);

  const sortedRaw = [...existingMap.values()].sort(
    (a, b) => new Date(b.fecha_publicacion).getTime() - new Date(a.fecha_publicacion).getTime()
  );

  const deduped = [];
  const recentTokenWindow = [];
  for (const item of sortedRaw) {
    const tokens = titleTokens(item.titulo);
    let isDup = false;
    for (let i = 0; i < recentTokenWindow.length; i++) {
      // Horóscopo: los titulares de cada medio son casi iguales entre sí; solo se descartan los casi idénticos.
      const umbral = item.categoria === "horoscopo" ? 0.97 : 0.72;
      if (jaccardSimilarity(tokens, recentTokenWindow[i].tokens) >= umbral) {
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

  // Archivo de 90 días (un JSON por día + índice id → día). Lo sirve la web y lo recupera
  // la siguiente compilación, de modo que el historial crece aunque los RSS solo den lo reciente.
  const archive = buildArchive(deduped, { nowMs: Date.now() });
  writeArchive(archive, path.join(DATA_DIR, "archivo"));
  console.log(`[archivo] ${archive.index.total} titulares en ${archive.index.days.length} días (${archive.index.oldestDay} → ${archive.index.newestDay})`);

  // Portada y análisis: solo la última semana (rendimiento en móviles).
  const recentCutoffTs = Date.now() - RECENT_DAYS * 86400000;
  const recentFiltered = deduped
    .filter((item) => new Date(item.fecha_publicacion).getTime() >= recentCutoffTs)
    .slice(0, MAX_RECENT_ARTICLES);
  const recent = recentFiltered.length ? recentFiltered : deduped.slice(0, 600);
  const allArticles = deduped;

  const { clusters, articleClusterMap } = buildStoryClusters(recent, { maxItems: 9000, threshold: 0.31 });
  for (const item of recent) {
    const cmeta = articleClusterMap.get(item.id);
    if (cmeta) {
      item.clusterCount = cmeta.sourceCount;
      item.clusterId = cmeta.clusterId;
    }
  }

  fs.writeFileSync(newsPath, JSON.stringify(recent));

  // Análisis estadístico por noticia: el modelo se reentrena solo en cada actualización
  // con los titulares de los últimos 7 días del archivo (si falla, se conserva el modelo anterior).
  try {
    const insightsModel = trainInsightsModel(deduped, { nowMs: Date.now() });
    fs.writeFileSync(path.join(DATA_DIR, "insights-model.json"), JSON.stringify(insightsModel));
    console.log(`[insights] ${insightsModel.stories} historias, ${insightsModel.samples} muestras, métricas`, JSON.stringify(insightsModel.metrics));
  } catch (err) {
    console.warn("[insights] no se pudo reentrenar:", err.message);
  }
  const enPortada = (it) => apareceEnPortada(nivelMedio(it.fuente, { directo: false }).nivel, it.clusterCount);
  fs.writeFileSync(path.join(DATA_DIR, "latest.json"), JSON.stringify(recent.filter(enPortada).slice(0, 180)));
  fs.writeFileSync(path.join(DATA_DIR, "fuentes-fiabilidad.json"), JSON.stringify(registroFiabilidad({ nowIso: new Date().toISOString(), excluidas, porNivel }), null, 1));

  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);
  const topClusters = clusters.slice(0, 24);
  fs.writeFileSync(
    path.join(DATA_DIR, "clusters.json"),
    JSON.stringify({ version: "22.1.2", updatedAt: nowIso, totalClusters: topClusters.length, clusters: topClusters }, null, 2)
  );

  const utilities = await refreshSpainUtilities().catch(() => ({}));
  const utilityFreshness = getSpainUtilityFreshness(utilities?.sourceStatus);

  const byCategory = {};
  const bySource = {};
  for (const item of allArticles) {
    const cats = Array.isArray(item.categorias) && item.categorias.length ? item.categorias : [item.categoria];
    for (const c of cats) (byCategory[c] ||= []).push(item);
    bySource[item.fuente] = (bySource[item.fuente] || 0) + 1;
  }

  for (const slug of ALL_SECTION_SLUGS) {
    let subset;
    if (slug === "ultima-hora") {
      subset = allArticles.slice(0, 400);
    } else if (slug === "mas-leidas") {
      const seenSources = new Map();
      subset = recent
        .filter((item) => {
          const count = seenSources.get(item.fuente) || 0;
          if (count >= 3) return false;
          seenSources.set(item.fuente, count + 1);
          return true;
        })
        .sort((a, b) => Number(Boolean(b.imagen)) - Number(Boolean(a.imagen)))
        .slice(0, 120);
    } else {
      subset = (byCategory[slug] || []).slice(0, 500);
    }
    fs.writeFileSync(path.join(SECTIONS_DIR, `${slug}.json`), JSON.stringify(subset));
  }

  const trendingTopics = extractTrendingTopics(recent);
  const avgLatencyMs = okFeeds > 0
    ? Math.round(feedHealth.filter((f) => f.ok).reduce((acc, f) => acc + f.latencyMs, 0) / okFeeds)
    : 0;

  const categoryCounts = {
    "ultima-hora": Math.min(150, allArticles.length),
    "mas-leidas": Math.min(120, recent.length),
    ...Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, v.length])),
  };

  const topSources = Object.entries(bySource)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .map(([fuente, count]) => ({ fuente, count }));

  const sortedHealth = feedHealth.filter((x) => !x.auto).sort((a, b) => Number(b.ok) - Number(a.ok) || b.items - a.items);
  const failureRatio = FEEDS.length > 0 ? Number((1 - okFeeds / FEEDS.length).toFixed(4)) : 0;
  const freshnessCutoff = Date.now() - 48 * 60 * 60 * 1000;
  const freshArticles = recent.filter((item) => {
    const published = new Date(item.fecha_publicacion).getTime();
    return Number.isFinite(published) && published <= Date.now() + 10 * 60 * 1000 && published >= freshnessCutoff;
  });
  const freshness = {
    windowHours: 48,
    freshArticlesCount: freshArticles.length,
    latestFreshArticleAt: freshArticles[0]?.fecha_publicacion || null,
    stale: freshArticles.length < 5,
    lastCheckedAt: nowIso,
  };

  const nuevoStats = applyResults(feedStats, FEEDS, resultadosFeed, { cycle: plan.cycle, nowIso });
  try {
    anotarMedios(auto, mediosVistos, OUTLET_DOMAINS);
    anotarTemas(auto, (trendingTopics || []).slice(0, 12).map((t) => t.query || t.term), plan.cycle, { excluir: new Set(FEEDS.map((f) => f.fuente.toLowerCase())) });
    aplicarResultados(auto, resultadosFeed, plan.cycle, nowIso);
    fs.writeFileSync(path.join(DATA_DIR, "fuentes-auto.json"), JSON.stringify(auto));
    console.log(`[auto] estado tras el ciclo: ${JSON.stringify(resumenAuto(auto))}`);
  } catch (err) {
    console.warn(`[auto] no se pudo guardar el estado: ${err.message}`);
  }
  fs.writeFileSync(path.join(DATA_DIR, "feeds-stats.json"), JSON.stringify(nuevoStats));
  const feedsDescartados = Object.values(nuevoStats.feeds).filter((x) => x.discarded).length;
  console.log(`[descarte] feeds descartados tras este ciclo: ${feedsDescartados}`);

  const feedsHealthPayload = {
    feedsDescartados,
    version: "22.1.2",
    checkedAt: nowIso,
    feedsOk: okFeeds,
    feedsFailed: failedFeeds,
    feedsTotal: FEEDS.length,
    failureRatio,
    alertTriggered: failureRatio > 0.2,
    avgLatencyMs,
    feeds: sortedHealth,
  };
  fs.writeFileSync(path.join(DATA_DIR, "feeds-health.json"), JSON.stringify(feedsHealthPayload, null, 2));

  const meta = {
    version: "22.1.2",
    updatedAt: nowIso,
    totalArticles: allArticles.length,
    recentArticles: recent.length,
    archive: { windowDays: archive.index.windowDays, total: archive.index.total, days: archive.index.days.length, oldestDay: archive.index.oldestDay, newestDay: archive.index.newestDay },
    totalClusters: topClusters.length,
    newInLastRun: newCount,
    feedsOk: okFeeds,
    feedsFailed: failedFeeds,
    feedsTotal: FEEDS.length,
    avgLatencyMs,
    trendingTopics,
    categoryCounts,
    topSources,
    feedHealth: sortedHealth,
    freshness,
  };
  fs.writeFileSync(path.join(DATA_DIR, "meta.json"), JSON.stringify(meta, null, 2));

  // Nunca reutilizar cifras almacenadas como si fueran actuales: cada KPI requiere
  // una comprobación automática satisfactoria dentro de su ventana de vigencia.
  const dailyKpis = {
    pvpcAvg: utilityFreshness.pvpc ? utilities?.pvpc?.avgEurKwh ?? null : null,
    pvpcMinHour: utilityFreshness.pvpc ? utilities?.pvpc?.minHour ?? null : null,
    pvpcMin: utilityFreshness.pvpc ? utilities?.pvpc?.minEurKwh ?? null : null,
    g95Avg: utilityFreshness.carburantes ? utilities?.carburantes?.nationalAvgG95 ?? null : null,
    dieselAvg: utilityFreshness.carburantes ? utilities?.carburantes?.nationalAvgDieselA ?? null : null,
    euribor12m: utilityFreshness.euribor ? utilities?.euriborFx?.euribor12m ?? null : null,
    usd: utilityFreshness.fxBce ? utilities?.euriborFx?.fx?.USD ?? null : null,
    boeIssue: utilityFreshness.boe ? utilities?.boe?.issueNumber ?? null : null,
    verified: { ...utilityFreshness },
  };

  const freshArticleIds = new Set(freshArticles.map((item) => item.id));
  const freshClusters = freshness.stale ? [] : filterFreshClusters(topClusters, freshArticleIds);
  const expressStories = freshClusters.slice(0, 6).map((cl, idx) => ({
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
  const verifiedKpiLines = [];
  if (dailyKpis.pvpcAvg != null) verifiedKpiLines.push(`⚡ *Luz PVPC comprobada:* media ${dailyKpis.pvpcAvg} €/kWh${dailyKpis.pvpcMin != null ? ` (mín. ${dailyKpis.pvpcMinHour || "—"} h: ${dailyKpis.pvpcMin} €/kWh)` : ""}`);
  if (dailyKpis.g95Avg != null || dailyKpis.dieselAvg != null) verifiedKpiLines.push(`⛽ *Carburantes comprobados:* ${dailyKpis.g95Avg != null ? `G95 ${dailyKpis.g95Avg} €/L` : "G95 pendiente"} · ${dailyKpis.dieselAvg != null ? `Diésel ${dailyKpis.dieselAvg} €/L` : "Diésel pendiente"}`);
  if (dailyKpis.euribor12m != null || dailyKpis.usd != null) verifiedKpiLines.push(`🏦 *Indicadores comprobados:* ${dailyKpis.euribor12m != null ? `Euríbor 12M ${dailyKpis.euribor12m}%` : "Euríbor pendiente"} · ${dailyKpis.usd != null ? `1 € = ${dailyKpis.usd} $` : "divisa USD pendiente"}`);
  if (dailyKpis.boeIssue != null) verifiedKpiLines.push(`📜 *BOE comprobado:* edición n.º ${dailyKpis.boeIssue}`);
  const waLines = [
    "📰 *NOTICIASE 24 H · RESUMEN EXPRÉS (3 MIN)*",
    `📅 ${editionLabel}`,
    "",
    ...(verifiedKpiLines.length ? verifiedKpiLines : ["ℹ️ Indicadores oficiales: pendientes de comprobación automática; no se muestran cifras guardadas."]),
    "",
    "🔥 *CONSENSO EN PRENSA ESPAÑOLA:*",
    ...expressStories.slice(0, 5).map((s) => `${s.rank}. ${s.titulo} _(${s.sourceCount} medios)_`),
    "",
    `👉 Lectura abierta: ${BASE_URL}/resumen-expres`,
  ];

  const expressBriefing = {
    version: "22.1.2",
    edition: editionLabel,
    updatedAt: nowIso,
    readingTime: "3 min",
    author: "Ismael Recio Romero · Redacción NOTICIASE 24 H",
    kpis: dailyKpis,
    freshness,
    stories: expressStories,
    whatsappText: waLines.join("\n"),
  };
  fs.writeFileSync(path.join(DATA_DIR, "express-briefing.json"), JSON.stringify(expressBriefing, null, 2));

  const esLeadPool = recent.filter((i) => (i.lang || "es") === "es" && enPortada(i));
  const homeItems = (esLeadPool.length >= 40 ? esLeadPool : recent).slice(0, 42);
  fs.writeFileSync(
    path.join(DATA_DIR, "home.json"),
    JSON.stringify({
      version: "22.1.2",
      updatedAt: nowIso,
      totalArticles: allArticles.length,
      trendingTopics,
      categoryCounts,
      topSources: topSources.slice(0, 20),
      dailyKpis,
      freshness,
      topClusters: freshClusters.slice(0, 6),
      items: homeItems,
    })
  );

  fs.writeFileSync(
    path.join(DATA_DIR, "manifest.json"),
    JSON.stringify({
      version: "22.1.2",
      updatedAt: nowIso,
      // totalArticles describe news.json (última semana); el archivo de 90 días va aparte.
      totalArticles: recent.length,
      archiveTotal: allArticles.length,
      totalClusters: topClusters.length,
      latestIds: recent.slice(0, 10).map((i) => i.id),
      categoryCounts,
    })
  );

  ensureOgCards([
    { slug: "portada", badge: "PORTADA", title: "NOTICIASE 24 H", subtitle: "España en directo" },
    { slug: "resumen-expres", badge: "RESUMEN 3 MIN", title: "Resumen Diario Exprés", subtitle: editionLabel },
    { slug: "servicios-espana", badge: "DATOS ESPAÑA", title: "Luz PVPC, Carburantes y BOE", subtitle: "Datos oficiales" },
    // Las piezas automáticas usan una imagen fija (/og/servicios-espana.png): no se genera una por pieza.
    ...ACTUALIDAD_ARTICLES.filter((a) => !a.automatica).map((a) => ({ slug: a.slug, badge: a.etiqueta, title: a.titulo, subtitle: a.resumen })),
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
    if (!esIndexable(art, ACTUALIDAD_ARTICLES)) return false;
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
  for (const art of ACTUALIDAD_ARTICLES.filter((a) => esIndexable(a, ACTUALIDAD_ARTICLES))) {
    const imgPath = art.imagen || `/og/${art.slug}.png`;
    const articleLastmod = toW3cSec(art.fechaActualizacion || art.fechaPublicacion).slice(0, 10) || todayStr;
    articlesXml += `  <url>\n    <loc>${BASE_URL}/actualidad/${escXml(art.slug)}</loc>\n    <lastmod>${articleLastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n    <image:image>\n      <image:loc>${BASE_URL}${escXml(imgPath)}</image:loc>\n      <image:title>${escXml(cleanNewsTitle(art.titulo))}</image:title>\n    </image:image>\n  </url>\n`;
  }
  articlesXml += `</urlset>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap-articles.xml"), articlesXml);

  let rssItems = "";
  const rssEligibleArticles = freshness.stale ? [] : recent
    .filter((item) => !isPromoOrCoupon(item.enlace, item.titulo))
    .filter((item) => {
      const published = new Date(item.fecha_publicacion || "").getTime();
      return Number.isFinite(published) && published >= freshnessCutoff && published <= Date.now() + 10 * 60 * 1000;
    })
    .slice(0, 120);
  for (const item of rssEligibleArticles) {
    const loc = `${BASE_URL}/noticia/${item.id}`;
    const rfcDate = new Date(item.fecha_publicacion).toUTCString();
    const safeCdata = `${item.descripcion || item.titulo} — Fuente: ${item.fuente}`.replace(/\]\]>/g, "]]]]><![CDATA[>");
    rssItems += `    <item>\n      <title>${escXml(item.titulo)}</title>\n      <link>${escXml(loc)}</link>\n      <guid isPermaLink="true">${escXml(loc)}</guid>\n      <pubDate>${rfcDate}</pubDate>\n      <category>${escXml(item.categoria)}</category>\n      <description><![CDATA[${safeCdata}]]></description>\n    </item>\n`;
  }
  const rss = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>NOTICIASE 24 H — La Corredera de Noticias</title>\n    <link>${BASE_URL}/</link>\n    <description>Selección de titulares externos con fecha de publicación y enlaces a sus fuentes originales. La disponibilidad depende de la última actualización verificada.</description>\n    <language>es-es</language>\n    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n    <ttl>60</ttl>\n    <atom:link href="${BASE_URL}/feed.xml" rel="self" type="application/rss+xml" />\n${rssItems}  </channel>\n</rss>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "feed.xml"), rss);
  // Mismo canal en JSON Feed 1.1 (lectores modernos y scripts).
  fs.writeFileSync(path.join(PUBLIC_DIR, "feed.json"), buildJsonFeed({
    title: "NOTICIASE 24 H — La Corredera de Noticias",
    homeUrl: `${BASE_URL}/`,
    feedUrl: `${BASE_URL}/feed.json`,
    description: "Selección de titulares externos con fecha de publicación y enlaces a sus fuentes originales.",
    items: rssEligibleArticles,
    baseUrl: BASE_URL,
    now: new Date(),
    isExcluded: () => false,
    cutoffMs: freshnessCutoff,
    max: 120
  }));

  // RSS por sección (/feeds/<sección>.xml) y OPML con todos. Solo titular, medio, hora y enlace;
  // nunca resúmenes ni fotos de otros medios. Vacíos si la actualidad no supera los controles.
  const sectionFeedFiles = buildSectionFeeds({
    sections: SECTIONS,
    itemsBySlug: (slug) => {
      if (freshness.stale) return [];
      const file = path.join(SECTIONS_DIR, `${slug}.json`);
      try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return []; }
    },
    baseUrl: BASE_URL,
    now: new Date(),
    isExcluded: (item) => isPromoOrCoupon(item.enlace, item.titulo),
    cutoffMs: Date.now() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
  });
  const FEEDS_OUT_DIR = path.join(PUBLIC_DIR, "feeds");
  fs.mkdirSync(FEEDS_OUT_DIR, { recursive: true });
  for (const [name, body] of Object.entries(sectionFeedFiles)) {
    fs.writeFileSync(path.join(FEEDS_OUT_DIR, name), body);
  }

  const rfcNow = new Date().toUTCString();
  const rssKpiSummary = [
    dailyKpis.pvpcAvg != null ? `Luz PVPC comprobada: ${dailyKpis.pvpcAvg} €/kWh` : null,
    dailyKpis.g95Avg != null ? `Gasolina 95 comprobada: ${dailyKpis.g95Avg} €/L` : null,
    dailyKpis.euribor12m != null ? `Euríbor comprobado: ${dailyKpis.euribor12m}%` : null,
  ].filter(Boolean).join(" · ");
  const rssExpressDescription = [rssKpiSummary, `Incluye los ${expressStories.length} temas de mayor consenso en prensa española.`, "Los indicadores no verificados se omiten."].filter(Boolean).join(" ").replace(/\]\]>/g, "]]]]><![CDATA[>");
  let expRssItems = "";
  if (!freshness.stale && expressStories.length >= 5) {
    expRssItems += `    <item>\n      <title>${escXml(`Resumen Diario Exprés (3 min) — ${editionLabel}`)}</title>\n      <link>${BASE_URL}/resumen-expres</link>\n      <guid isPermaLink="false">noticiase-expres-${todayStr}</guid>\n      <pubDate>${rfcNow}</pubDate>\n      <category>Resumen Diario</category>\n      <description><![CDATA[${rssExpressDescription}]]></description>\n    </item>\n`;
  }
  for (const art of ACTUALIDAD_ARTICLES) {
    if (art.esNoticia !== true) continue;
    const publishedAt = new Date(art.fechaPublicacion || "").getTime();
    if (!Number.isFinite(publishedAt) || publishedAt < newsCutoff || publishedAt > Date.now() + 10 * 60 * 1000) continue;
    expRssItems += `    <item>\n      <title>${escXml(art.titulo)}</title>\n      <link>${BASE_URL}/actualidad/${escXml(art.slug)}</link>\n      <guid isPermaLink="true">${BASE_URL}/actualidad/${escXml(art.slug)}</guid>\n      <pubDate>${new Date(publishedAt).toUTCString()}</pubDate>\n      <category>Redacción Propia</category>\n      <description><![CDATA[${art.resumen}]]></description>\n    </item>\n`;
  }
  const feedExpress = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>NOTICIASE 24 H — Boletín Diario Exprés y Redacción Propia</title>\n    <link>${BASE_URL}/resumen-expres</link>\n    <description>Edición curada que solo se distribuye cuando las noticias y los indicadores superan los controles de frescura y verificación.</description>\n    <language>es-es</language>\n    <lastBuildDate>${rfcNow}</lastBuildDate>\n    <ttl>120</ttl>\n    <atom:link href="${BASE_URL}/feed-express.xml" rel="self" type="application/rss+xml" />\n${expRssItems}  </channel>\n</rss>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "feed-express.xml"), feedExpress);

  // El sitemap de Google News solo se anuncia cuando tiene noticias propias de las últimas 48 h;
  // vacío, Search Console lo marca como error.
  const newsSitemapEntry = eligibleNewsArticles.length > 0
    ? `  <sitemap>\n    <loc>${BASE_URL}/news-sitemap.xml</loc>\n    <lastmod>${todayStr}</lastmod>\n  </sitemap>\n`
    : "";
  const sitemapIndex = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap>\n    <loc>${BASE_URL}/sitemap-pages.xml</loc>\n    <lastmod>${todayStr}</lastmod>\n  </sitemap>\n  <sitemap>\n    <loc>${BASE_URL}/sitemap-articles.xml</loc>\n    <lastmod>${todayStr}</lastmod>\n  </sitemap>\n${newsSitemapEntry}</sitemapindex>\n`;
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap-index.xml"), sitemapIndex);
  fs.writeFileSync(path.join(PUBLIC_DIR, "sitemap.xml"), sitemapIndex);

  let pagesXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`;
  const lastmodFromSnapshot = freshness.stale ? null : toW3cSec(nowIso)?.slice(0, 10);
  const addPageUrl = (route, lastmod = null) => {
    pagesXml += `  <url><loc>${BASE_URL}${route}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>\n`;
  };
  // Editorial/institutional routes remain indexable independently from the RSS snapshot.
  addPageUrl("/actualidad");
  addPageUrl("/archivo", lastmodFromSnapshot);
  addPageUrl("/suscribirse");
  for (const route of ["/quienes-somos", "/contacto", "/politica-editorial", "/aviso-legal", "/privacidad", "/cookies", "/boletin"]) addPageUrl(route);
  if (!freshness.stale && lastmodFromSnapshot) {
    addPageUrl("/", lastmodFromSnapshot);
    addPageUrl("/resumen-expres", lastmodFromSnapshot);
    // Solo paneles indexables: prerender.mjs marca noindex los que no tienen datos verificados,
    // y Search Console da error si el sitemap envía una URL con noindex.
    const hubIndexable = {
      servicios: Object.values(utilityFreshness).some(Boolean),
      "luz-hoy": Boolean(utilityFreshness.pvpc),
      carburantes: Boolean(utilityFreshness.carburantes),
      "euribor-hoy": Boolean(utilityFreshness.euribor),
      "boe-hoy": Boolean(utilityFreshness.boe),
    };
    for (const [hSlug] of UTILITY_HUBS.slice(1)) {
      if (hubIndexable[hSlug]) addPageUrl(`/${hSlug}`, lastmodFromSnapshot);
    }
    for (const slug of ALL_SECTION_SLUGS) {
      if ((categoryCounts[slug] || 0) >= 3) addPageUrl(`/${slug}`, lastmodFromSnapshot);
    }
    addPageUrl("/estadisticas", lastmodFromSnapshot);
  }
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
    "User-agent: *", "Allow: /", "Disallow: /guardados", "",
    `Sitemap: ${BASE_URL}/sitemap-index.xml`,
    ""
  ].join("\n");
  fs.writeFileSync(path.join(PUBLIC_DIR, "robots.txt"), robotsTxt);

  const llmsTxt = [
    "# NOTICIASE 24 H",
    "",
    "> Proyecto editorial individual de acceso abierto. Publica crónicas propias con autoría identificada, agrega titulares externos enlazados a sus medios originales y ofrece paneles de fuentes públicas. Los titulares agregados y los indicadores se muestran como actuales solo cuando superan los controles de frescura y verificación; de lo contrario, se ocultan o se marcan como pendientes.",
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

  const openSearchXml = `<?xml version="1.0" encoding="UTF-8"?>\n<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">\n  <ShortName>NOTICIASE 24 H</ShortName>\n  <Description>Buscar noticias y crónicas publicadas en NOTICIASE 24 H — La Corredera de Noticias</Description>\n  <Tags>noticias españa actualidad pvpc carburantes euribor boe ciberseguridad</Tags>\n  <Contact>soporte@desarrollo-i-a.com</Contact>\n  <Url type="text/html" template="${BASE_URL}/?q={searchTerms}"/>\n  <Url type="application/opensearchdescription+xml" rel="self" template="${BASE_URL}/opensearch.xml"/>\n  <Image height="32" width="32" type="image/svg+xml">${BASE_URL}/favicon.svg</Image>\n  <InputEncoding>UTF-8</InputEncoding>\n  <Language>es-ES</Language>\n  <OutputEncoding>UTF-8</OutputEncoding>\n  <AdultContent>false</AdultContent>\n</OpenSearchDescription>\n`;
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

  // La ingesta editorial no publica ni envía alertas externas. La difusión
  // social vive en `npm run syndicate` y queda fuera de los workflows automáticos.

  console.log(
    `[OK v22.1.2] Feeds: ${okFeeds}/${FEEDS.length} | Nuevas: ${newCount} | Total: ${deduped.length} | Clusters detectados: ${clusters.length} | publicados en datos: ${topClusters.length} | Latencia: ${avgLatencyMs}ms`
  );
}

main().catch((err) => {
  console.error("[FATAL]", err);
  process.exit(1);
});
