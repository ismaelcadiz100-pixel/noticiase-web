// Análisis estadístico por noticia (19/12). Todo se calcula con datos reales de la corredera:
// quién publicó, cuándo y en cuántos medios. No se inventa ni se lee texto de otros medios.
// La parte «neuronal» es un perceptrón multicapa pequeño entrenado en cada actualización con
// los últimos 7 días de titulares (ver scripts/lib/insights-train.mjs). Predice cobertura
// periodística (¿se sumarán más medios?), nunca hechos del mundo real.

export const INSIGHT_CATS = [
  "politica", "internacional", "economia", "tecnologia", "ciencia", "deportes",
  "sucesos", "cultura", "ccn-cert", "criptomonedas", "espacio", "motor",
];
export const HEADS = [
  { id: "h6", label: "en las próximas 6 h", hours: 6 },
  { id: "h24", label: "en las próximas 24 h", hours: 24 },
];
export const FEATURE_COUNT = 7 + INSIGHT_CATS.length + 1;
const HOUR = 3600e3;

export function madridHour(ms) {
  try {
    const h = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Madrid" })
      .formatToParts(new Date(ms)).find((p) => p.type === "hour")?.value;
    const n = Number(h) % 24;
    return Number.isFinite(n) ? n : 12;
  } catch {
    return new Date(ms).getUTCHours();
  }
}

/**
 * Estado de una historia en el instante t0, a partir de sus titulares (id, fuente, ms).
 * Cuenta como máximo 8 medios, igual que clusters.json, para que entrenamiento y uso coincidan.
 */
export function storyState(members, t0) {
  const seen = new Set();
  let articles = 0;
  let recent3 = 0;
  let first = Infinity;
  for (const m of members) if (m.ms < first) first = m.ms;
  for (const m of members) {
    if (m.ms > t0) continue;
    articles += 1;
    seen.add(m.fuente);
    if (t0 - m.ms <= 3 * HOUR) recent3 += 1;
  }
  return {
    ageH: Math.max(0, (t0 - first) / HOUR),
    outlets: Math.min(seen.size, 8),
    articles: Math.min(articles, 8),
    recent3: Math.min(recent3, 4),
    seen,
    first,
  };
}

export function featureVector(state, categoria, t0) {
  const hr = madridHour(t0);
  const cat = INSIGHT_CATS.indexOf(categoria);
  const x = new Array(FEATURE_COUNT).fill(0);
  x[0] = Math.log1p(state.ageH) / Math.log1p(168);
  x[1] = state.outlets / 8;
  x[2] = state.articles / 8;
  x[3] = state.recent3 / 4;
  x[4] = Math.sin((2 * Math.PI * hr) / 24);
  x[5] = Math.cos((2 * Math.PI * hr) / 24);
  x[6] = state.outlets <= 1 ? 1 : 0;
  x[7 + (cat >= 0 ? cat : INSIGHT_CATS.length)] = 1;
  return x;
}

const sigmoid = (z) => 1 / (1 + Math.exp(-z));

/** Perceptrón de una capa oculta (tanh) con salida sigmoide. w = { W1, b1, W2, b2 }. */
export function mlpForward(w, x) {
  const h = w.b1.map((b, j) => {
    let s = b;
    for (let i = 0; i < x.length; i++) s += w.W1[j][i] * x[i];
    return Math.tanh(s);
  });
  let z = w.b2;
  for (let j = 0; j < h.length; j++) z += w.W2[j] * h[j];
  return { p: sigmoid(z), h };
}

export function predictHeads(model, x, categoria) {
  const out = {};
  for (const head of HEADS) {
    const w = model?.heads?.[head.id];
    const base = model?.baseline?.[categoria]?.[head.id] ?? model?.baseRate?.[head.id] ?? null;
    if (!w) {
      // Sin historial suficiente para esta ventana: no se inventa una cifra.
      const noData = model?.metrics?.[head.id]?.reason || !(base > 0);
      out[head.id] = { p: noData ? null : base, base: noData ? null : base, usedModel: false };
      continue;
    }
    const p = mlpForward(w, x).p;
    const reliable = model.metrics?.[head.id]?.reliable === true;
    // Si el modelo no mejora al azar en datos reales, se muestra la tasa histórica de la sección.
    out[head.id] = { p: reliable ? p : (base ?? p), base, usedModel: reliable, raw: p };
  }
  return out;
}

const AUDIENCE = {
  politica: "Ciudadanía y votantes interesados en la actualidad política española",
  internacional: "Lectores que siguen la actualidad internacional y la política exterior",
  economia: "Ahorradores, autónomos, empresas e inversores",
  tecnologia: "Personas usuarias de tecnología, profesionales del sector y curiosos",
  ciencia: "Público curioso por la ciencia y la divulgación",
  deportes: "Aficionados al deporte",
  sucesos: "Público general: seguridad, tribunales y emergencias",
  cultura: "Público de cultura, ocio y espectáculos",
  "ccn-cert": "Responsables de seguridad informática y empresas",
  cni: "Público interesado en seguridad nacional y defensa",
  criptomonedas: "Inversores y aficionados a las criptomonedas",
  espacio: "Aficionados a la astronomía y al sector espacial",
  motor: "Conductores y aficionados al motor",
  salud: "Pacientes, familias y profesionales sanitarios",
  biomedicina: "Profesionales e interesados en investigación biomédica",
  renovables: "Hogares y empresas interesados en energía y sostenibilidad",
  ecosistema: "Interesados en medio ambiente y clima",
  gastronomia: "Aficionados a la cocina y la restauración",
  horoscopo: "Aficionados a la astrología y las predicciones",
  moda: "Público de moda, tendencias y consumo",
  viajes: "Viajeros y personas que planifican escapadas",
  educacion: "Familias, estudiantes y docentes",
  empleo: "Personas que buscan o cambian de trabajo",
  inmobiliaria: "Compradores, inquilinos y propietarios",
  agricultura: "Profesionales del campo y del sector agroalimentario",
};

const KINDS = [
  { re: /\b(detenid|muere|mueren|fallec|asesin|accidente|incendio|herid|desaparec|agresi|robo)/i, kind: "Suceso", goal: "Informar de un hecho puntual y de sus consecuencias inmediatas" },
  { re: /\b(aprueba|aprobar|boe|decreto|ley|gobierno|ministerio|congreso|sentencia|tribunal|multa|sancion)/i, kind: "Decisión institucional", goal: "Dar a conocer una decisión oficial y a quién afecta" },
  { re: /\b(vulnerabilidad|ransomware|ciberataque|malware|brecha|phishing|cve-)/i, kind: "Aviso de seguridad", goal: "Alertar de un riesgo y animar a protegerse" },
  { re: /\b(precio|bolsa|ibex|inflaci|euríbor|euribor|tipos de inter|hipoteca|salario|subida|bajada|\d+ ?%)/i, kind: "Dato económico", goal: "Informar de una cifra o tendencia que afecta al bolsillo" },
  { re: /\b(gana|vence|derrota|empate|gol|fichaje|final|campeon|liga|champions|entrenador|banquillo|seleccionador|jugador|partido de|clasifica)/i, kind: "Resultado o novedad deportiva", goal: "Contar un resultado, un fichaje o una competición" },
  { re: /\b(estudio|investigaci|descubr|cient[ií]fic|revela un|hallazgo)/i, kind: "Estudio o hallazgo", goal: "Divulgar un resultado de investigación" },
  { re: /\b(lanza|presenta|estrena|anuncia|nuevo|nueva)/i, kind: "Anuncio o novedad", goal: "Dar a conocer un lanzamiento o anuncio" },
];

// «Para qué te sirve»: el objetivo de la noticia contado al lector, según su tipo. Orientativo.
const PURPOSE = {
  "Suceso": "saber qué ha pasado, dónde y a quién afecta, y seguir cómo se aclara",
  "Decisión institucional": "saber qué se ha decidido, desde cuándo se aplica y si te afecta",
  "Aviso de seguridad": "comprobar si estás expuesto y qué hacer para protegerte",
  "Dato económico": "entender una cifra que puede afectar a tu bolsillo, tu ahorro o tu trabajo",
  "Resultado o novedad deportiva": "conocer el resultado, el fichaje o el cambio y cómo queda la competición",
  "Estudio o hallazgo": "conocer un resultado de investigación y en qué punto está",
  "Anuncio o novedad": "conocer un lanzamiento o anuncio y valorar si te interesa",
  default: "estar al día de un hecho de actualidad y saber dónde leerlo completo",
};

/** Orientación deducida de la sección, el idioma y palabras del titular. No es información verificada. */
export function describeTarget({ categoria, lang, titulo }) {
  const k = KINDS.find((x) => x.re.test(String(titulo || "")));
  const kindId = k?.kind || "Información de actualidad";
  const base = AUDIENCE[categoria] || "Público general interesado en la actualidad";
  return {
    audience: lang && lang !== "es" ? `${base} (cobertura en otro idioma: lector con dominio de «${lang}»)` : base,
    kind: k?.kind || "Información de actualidad",
    goal: k?.goal || "Informar de un hecho de actualidad",
    problem: PROBLEMS[kindId] || PROBLEMS.default,
    purpose: `Te sirve para ${PURPOSE[kindId] || PURPOSE.default}.`,
    kindId,
  };
}

/** Lo que ya ha ocurrido con la cobertura: hechos medibles, sin interpretar el contenido. */
export function describeOutcome(members, nowMs) {
  if (!members.length) return null;
  const sorted = [...members].sort((a, b) => a.ms - b.ms);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const outlets = new Set(sorted.map((m) => m.fuente)).size;
  const spreadH = (last.ms - first.ms) / HOUR;
  const sinceLastH = (nowMs - last.ms) / HOUR;
  const timeline = sorted.slice(0, 8).map((m) => ({
    fuente: m.fuente, offsetMin: Math.round((m.ms - first.ms) / 60000), titulo: m.titulo, enlace: m.enlace,
  }));
  let state = "Sin ampliar: de momento solo la recoge un medio";
  if (outlets >= 2) {
    state = sinceLastH <= 3 ? "En expansión: se han sumado medios hace poco"
      : sinceLastH <= 12 ? "Estable: la cobertura se mantiene"
      : "Apagándose: lleva horas sin nuevos titulares";
  } else if (sinceLastH > 24) {
    state = "Sin ampliar tras más de un día";
  }
  return { firstFuente: first.fuente, firstMs: first.ms, outlets, articles: sorted.length, spreadH, sinceLastH, state, timeline };
}

export function probabilityBand(p) {
  if (p == null) return "sin datos";
  if (p >= 0.6) return "alta";
  if (p >= 0.3) return "media";
  if (p >= 0.1) return "baja";
  return "muy baja";
}

/** Escenario de cobertura más probable en las próximas 24 h (nunca un hecho del mundo real). */
export function likelyScenario(heads, outcome) {
  // Con poco historial solo hay datos a 6 h: se usa como referencia (más prudente: sube el umbral de «más medios»).
  const p24 = heads?.h24?.p ?? (heads?.h6?.p != null ? Math.min(0.99, heads.h6.p * 1.5) : null);
  if (p24 == null) return null;
  const outlets = outcome?.outlets ?? 1;
  const sinceLastH = outcome?.sinceLastH ?? 0;
  if (p24 >= 0.5) return { text: "Se sumarán más medios a contar esta noticia", p: p24 };
  if (outlets >= 2 && sinceLastH <= 12) return { text: "La cobertura se mantiene sin crecer mucho", p: 1 - p24 };
  if (outlets >= 2) return { text: "La cobertura se apaga: es poco probable que haya titulares nuevos", p: 1 - p24 };
  return { text: "Se queda en un solo medio, sin que otros la recojan", p: 1 - p24 };
}

// ---------- Análisis manual: problema, soluciones y preferencia del lector ----------
// Todo orientativo y deducido del tipo de noticia; no son hechos verificados de cada caso.
const PROBLEMS = {
  "Suceso": "Hay personas afectadas y faltan por aclarar las causas y las responsabilidades.",
  "Decisión institucional": "Una decisión pública afecta a personas y puede dejar dudas sobre su alcance.",
  "Aviso de seguridad": "Existe un riesgo para usuarios o empresas hasta que se corrija.",
  "Dato económico": "Una cifra o tendencia puede afectar al bolsillo y a decisiones de ahorro o gasto.",
  "Resultado o novedad deportiva": "Un resultado o novedad condiciona la competición y a su afición.",
  "Estudio o hallazgo": "Un hallazgo necesita contraste y réplica antes de darse por firme.",
  "Anuncio o novedad": "Una novedad que todavía tiene que demostrar su utilidad real.",
  default: "Una situación de actualidad con puntos todavía por aclarar.",
};

const MEASURES = {
  "Suceso": "Atención a las personas afectadas y una investigación con plazos",
  "Decisión institucional": "Explicar la decisión y revisar su efecto con plazos",
  "Aviso de seguridad": "Corregir el fallo y avisar a quien esté expuesto",
  "Dato económico": "Medidas que protejan al ciudadano y a las empresas",
  "Resultado o novedad deportiva": "Que la competición se decida con juego limpio y claridad",
  "Estudio o hallazgo": "Que otros equipos lo repitan y lo confirmen",
  "Anuncio o novedad": "Pruebas reales y garantías antes de adoptarlo",
  default: "Medidas concretas con plazos claros",
};

export const SOLUTION_IDS = ["info", "responsables", "medidas", "esperar"];

const ACCOUNTABILITY = {
  "Suceso": "Que se aclaren las causas y las responsabilidades",
  "Decisión institucional": "Que quien decide lo explique y rinda cuentas",
  "Aviso de seguridad": "Que el fabricante o la empresa responda",
  "Dato económico": "Que las instituciones expliquen la cifra",
  "Resultado o novedad deportiva": "Que el club o la federación lo explique",
  "Estudio o hallazgo": "Que los autores publiquen los datos completos",
  "Anuncio o novedad": "Que la empresa aclare precio, plazos y garantías",
  default: "Que se asuman responsabilidades",
};

export function solutionOptions(kindId) {
  return [
    { id: "info", label: "Más información clara y verificada" },
    { id: "responsables", label: ACCOUNTABILITY[kindId] || ACCOUNTABILITY.default },
    { id: "medidas", label: MEASURES[kindId] || MEASURES.default },
    { id: "esperar", label: "Esperar a ver cómo evoluciona" },
  ];
}

/** Resultado esperado de la opción elegida, combinado con el estado real de la cobertura. */
export function expectedResult(optionId, { scenario, outcome } = {}) {
  const outlets = outcome?.outlets ?? 1;
  const cobertura = outlets >= 3
    ? `Ya la recogen ${outlets} medios, así que hay base para contrastarla`
    : outlets === 2
      ? "La recogen 2 medios: conviene que se sumen más para contrastarla"
      : "Hoy la recoge un solo medio: lo primero es que otros la contrasten";
  const porOpcion = {
    info: "Es la vía con más opciones de cumplir el objetivo de la noticia: sin datos contrastados no se puede decidir bien.",
    responsables: "Cumple el objetivo si hay decisiones o hechos comprobables detrás; sin ellos se queda en debate.",
    medidas: "Cumple el objetivo cuando las medidas llevan plazos y alguien las revisa; por eso conviene seguir la noticia en los próximos días.",
    esperar: "Es lo prudente si aún faltan datos; el seguimiento automático avisa de cambios en la cobertura.",
  };
  return {
    escenario: scenario?.text || null,
    cobertura,
    opcion: porOpcion[optionId] || porOpcion.info,
    auto: "Seguimiento automático: el análisis se recalcula solo en cada actualización (cada 2 h) mientras la noticia siga en la web.",
  };
}

const VOTES_KEY = "noticiase-votos-v1";
export function readVotes(storage = globalThis.localStorage) {
  try {
    const v = JSON.parse(storage?.getItem(VOTES_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch { return {}; }
}
export function saveVote(articleId, optionId, kindId, storage = globalThis.localStorage) {
  if (!SOLUTION_IDS.includes(optionId) || !articleId) return readVotes(storage);
  const votes = readVotes(storage);
  votes[articleId] = { option: optionId, kind: kindId, at: Date.now() };
  // Se conservan solo los 200 votos más recientes.
  const trimmed = Object.fromEntries(Object.entries(votes).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 200));
  try { storage?.setItem(VOTES_KEY, JSON.stringify(trimmed)); } catch { /* sin almacenamiento */ }
  return trimmed;
}
export function tallyByKind(votes, kindId) {
  const tally = {};
  let total = 0;
  for (const v of Object.values(votes || {})) {
    if (v?.kind !== kindId || !SOLUTION_IDS.includes(v.option)) continue;
    tally[v.option] = (tally[v.option] || 0) + 1;
    total += 1;
  }
  return { tally, total };
}
