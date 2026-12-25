// Valoración automática del MEDIO de cada titular (no de cada noticia: ningún programa puede garantizar que una noticia sea cierta).
// Criterios públicos y sin sesgo ideológico; cada exclusión lleva su motivo y queda registrada en /data/fuentes-fiabilidad.json.
//  A  Agencias, organismos oficiales y medios de referencia con trayectoria y responsables identificables.
//  B  Medios de las listas que mantiene NOTICIASE (RSS directos revisados).
//  C  Medio desconocido llegado por Google News: se muestra en su sección, pero no entra en portada ni en «última hora»
//     hasta que al menos otro medio publique la misma historia.
//  X  Excluido: sátira presentada como noticia, medios sancionados por la UE por desinformación, suplantaciones de dominio o granjas de contenido.
export const CRITERIOS = [
  "A: agencias, organismos oficiales y medios de referencia con responsables identificables.",
  "B: medios revisados por NOTICIASE y leídos directamente de su RSS.",
  "C: medio desconocido que llega por Google News; fuera de portada hasta que otro medio cuente lo mismo.",
  "X: excluido por sátira presentada como noticia, sanción de la UE por desinformación, suplantación de dominio o granja de contenido.",
  "Ninguna valoración garantiza que una noticia concreta sea cierta: los titulares enlazan siempre al medio original.",
];

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

export const EXCLUIDOS = [
  { patron: /^(el mundo today|the onion|el jueves|the babylon bee|hay noticia|el deforma|the daily mash|el mundo today)\b/, motivo: "Sátira o humor presentado con formato de noticia." },
  { patron: /^(rt|rt en espanol|actualidad rt|russia today|sputnik|sputnik mundo|sputnik news)\b/, motivo: "Difusión suspendida en la UE por desinformación (Reglamento (UE) 2022/350 y sucesivos)." },
  { patron: /^(pravda|tass|ria novosti|cgtn|global times)\b/, motivo: "Medio de propaganda estatal sin independencia editorial." },
  { patron: /^(patria y libertad|el correo de espana|periodista digital falso|noticias falsas)\b/, motivo: "Suplantación de marca o granja de contenido detectada." },
  { patron: /^(.*\b(clickbait|viral news|trending news|noticias virales)\b.*)$/, motivo: "Granja de contenido viral." },
];

const A_PATRONES = [
  /\b(efe|europa press|reuters|associated press|ap news|afp|ep)\b/, /\b(rtve|rne|tve|canal 24 horas)\b/,
  /^(el pais|el mundo|abc|la vanguardia|el confidencial|eldiario es|el espanol|20minutos|20 minutos|la razon|el periodico|cadena ser|cope|onda cero|la sexta|antena 3|telecinco|cuatro|the objective|el debate|publico|expansion|cinco dias|el economista|marca|as|mundo deportivo|sport|la voz de galicia|heraldo de aragon|el correo|las provincias|el norte de castilla|diario de sevilla|diario de cadiz|diario de jerez|ideal|sur|la opinion|faro de vigo|levante emv|informacion|el diario vasco|diario vasco|deia|el periodico de aragon|la nueva espana|nius|newtral|maldita es|maldita|bbc|bbc news|bbc mundo|cnn|cnn en espanol|dw|dw espanol|france 24|rfi|euronews|the guardian|the new york times|the washington post|financial times|bloomberg|the economist|le monde|der spiegel|el tiempo|infobae|clarin|la nacion|el universal|el comercio|el espectador|la tercera|el mercurio|folha de s paulo|o globo|al jazeera|npr|nature|science|the lancet|new scientist|scientific american|wired|the verge|techcrunch|xataka|genbeta|hipertextual|incibe|ccn cert|osi)\b/,
  /\b(ministerio|gobierno|junta de|generalitat|xunta|comunidad de madrid|ayuntamiento|diputacion|parlamento|congreso|senado|boe|aemet|dgt|policia nacional|guardia civil|guardia civil|banco de espana|banco central europeo|bce|fmi|ocde|onu|oms|unesco|fao|nasa|esa|comision europea|consejo de la ue|csic|ine|cnmv|sepe|inclusion|moncloa|casa real|tribunal supremo|tribunal constitucional|audiencia nacional|poder judicial)\b/,
];

export function nivelMedio(nombre, { directo = false } = {}) {
  const n = norm(nombre);
  if (!n) return { nivel: "C" };
  for (const e of EXCLUIDOS) if (e.patron.test(n)) return { nivel: "X", motivo: e.motivo };
  if (A_PATRONES.some((p) => p.test(n))) return { nivel: "A" };
  return { nivel: directo ? "B" : "C" };
}

// Portada y «última hora»: se admite si el medio es A o B, o si otro medio ya publica la misma historia.
export const apareceEnPortada = (nivel, clusterCount) => nivel !== "C" || (clusterCount || 0) >= 2;

export function registroFiabilidad({ nowIso, excluidas, porNivel }) {
  return {
    version: 1,
    updatedAt: nowIso,
    criterios: CRITERIOS,
    ultimaLectura: { porNivel, excluidas },
    excluidosPorMotivo: EXCLUIDOS.map((e) => e.motivo).filter((m, i, a) => a.indexOf(m) === i),
  };
}
