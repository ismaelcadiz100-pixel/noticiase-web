/**
 * Motor determinista de agrupacion multi-fuente (Story Clustering) en espanol sin APIs de pago.
 */
const STOP_WORDS = new Set([
  "para","como","sobre","entre","desde","hasta","contra","hacia","segun","tras","ante","bajo","este","esta","estos","estas",
  "todo","toda","todos","todas","pero","porque","cuando","donde","quien","cual","aunque","mientras","luego","solo","muy","mas",
  "menos","poco","mucho","cada","mismo","misma","haber","tener","hacer","poder","decir","deber","estar","sera","sido","estan",
  "tiene","tienen","hace","hacen","puede","pueden","dice","dicen","quiere","llega","sigue","pasa","deja","nuevo","nueva","nuevos",
  "nuevas","gran","grande","grandes","mejor","peor","primer","primera","primero","ultimo","ultima","anos","ano","dias","dia",
  "meses","horas","hora","semana","tiempo","vida","mundo","pais","espana","espanol","espanola","espanoles","parte","caso","forma",
  "punto","momento","lugar","vez","veces","tipo","nivel","medio","medios","noticia","noticias","millones","millon","euros","euro",
  "dolares","ciento","ahora","siempre","nunca","frente","lunes","martes","miercoles","jueves","viernes","sabado","domingo",
  "enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre","gobierno",
  "pasado","proximo","clave","claves","datos","muestra","asegura","anuncia","confirma","pide","vuelve","podria","deben","cuenta",
  "with","from","that","this","have","will","your","what","when","where","about","after","before","over","under","into","more",
  "most","than","they","them","their","been","were","would","could","should","news","report","says","amid","first","just"
]);

function foldStr(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function extractFeatures(item) {
  const titulo = String(item?.titulo || "");
  const desc = String(item?.descripcion || "").slice(0, 160);
  const feats = new Map();
  const entities = [];

  const cleanT = titulo.replace(/[«»"'()\[\]]/g, " ");
  const rawToks = cleanT
    .split(/\s+/)
    .map((w) => w.replace(/^[.,;:!?¿¡—–-]+|[.,;:!?¿¡—–-]+$/g, ""))
    .filter(Boolean);

  for (let idx = 0; idx < rawToks.length; idx++) {
    const tok = rawToks[idx];
    const fk = foldStr(tok);
    if (/^[A-ZÁÉÍÓÚÑ]{2,6}$/.test(tok) && !STOP_WORDS.has(fk)) {
      const ek = `ENT:${fk}`;
      feats.set(ek, (feats.get(ek) || 0) + 2.2);
      if (!entities.includes(tok)) entities.push(tok);
    } else if (idx > 0 && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}$/.test(tok) && !STOP_WORDS.has(fk)) {
      if (idx + 1 < rawToks.length && /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}$/.test(rawToks[idx + 1])) {
        const phrase = `${tok} ${rawToks[idx + 1]}`;
        const pk = `ENT:${foldStr(phrase)}`;
        feats.set(pk, (feats.get(pk) || 0) + 2.5);
        if (!entities.includes(phrase)) entities.push(phrase);
      } else {
        const ek = `ENT:${fk}`;
        feats.set(ek, (feats.get(ek) || 0) + 2.2);
        if (!entities.includes(tok)) entities.push(tok);
      }
    }
  }

  const titleWords = foldStr(titulo).match(/[a-z0-9]{3,}/g) || [];
  for (const w of titleWords) {
    if (!STOP_WORDS.has(w) && !/^\d+$/.test(w)) {
      feats.set(w, (feats.get(w) || 0) + 1.6);
    }
  }

  const descWords = foldStr(desc).match(/[a-z0-9]{4,}/g) || [];
  for (const w of descWords) {
    if (!STOP_WORDS.has(w) && !/^\d+$/.test(w)) {
      feats.set(w, (feats.get(w) || 0) + 0.7);
    }
  }

  return { feats, entities: entities.slice(0, 4) };
}

export function buildStoryClusters(articles, { maxItems = 600, threshold = 0.31 } = {}) {
  const pool = Array.isArray(articles) ? articles.slice(0, maxItems) : [];
  const N = pool.length;
  if (N < 2) return { clusters: [], articleClusterMap: new Map() };

  const docFeats = new Array(N);
  const docEntities = new Array(N);
  const docTs = new Array(N);
  const df = new Map();

  for (let i = 0; i < N; i++) {
    const { feats, entities } = extractFeatures(pool[i]);
    docFeats[i] = feats;
    docEntities[i] = entities;
    const ts = new Date(pool[i].fecha_publicacion).getTime();
    docTs[i] = Number.isNaN(ts) ? Date.now() : ts;
    for (const term of feats.keys()) df.set(term, (df.get(term) || 0) + 1);
  }

  const maxDf = Math.max(8, Math.floor(N * 0.12));
  const vecs = new Array(N);
  const invIdx = new Map();

  for (let i = 0; i < N; i++) {
    const v = new Map();
    let normSq = 0;
    for (const [term, tf] of docFeats[i].entries()) {
      const dfi = df.get(term) || 1;
      if (dfi > maxDf && !term.startsWith("ENT:")) continue;
      const idf = Math.log((N + 1) / (dfi + 0.5)) + 1;
      const w = tf * idf;
      v.set(term, w);
      normSq += w * w;
    }
    const norm = normSq > 0 ? Math.sqrt(normSq) : 1;
    for (const [term, w] of v.entries()) {
      v.set(term, w / norm);
      if ((df.get(term) || 1) <= maxDf) {
        let arr = invIdx.get(term);
        if (!arr) {
          arr = [];
          invIdx.set(term, arr);
        }
        arr.push(i);
      }
    }
    vecs[i] = v;
  }

  const parent = Array.from({ length: N }, (_, i) => i);
  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }
  function union(a, b) {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      if (ra < rb) parent[rb] = ra;
      else parent[ra] = rb;
    }
  }

  const LN2 = Math.LN2;
  for (let i = 0; i < N; i++) {
    const candDots = new Map();
    const vi = vecs[i];
    const tsi = docTs[i];

    for (const [term, wi] of vi.entries()) {
      const postings = invIdx.get(term);
      if (!postings) continue;
      for (let k = 0; k < postings.length; k++) {
        const j = postings[k];
        if (j <= i) continue;
        candDots.set(j, (candDots.get(j) || 0) + wi * (vecs[j].get(term) || 0));
      }
    }

    for (const [j, cosSim] of candDots.entries()) {
      if (cosSim < 0.24) continue;
      const dtHours = Math.abs(tsi - docTs[j]) / 3600000;
      if (dtHours > 48) continue;
      const decay = 0.65 + 0.35 * Math.exp(-(LN2 * dtHours) / 18);
      if (cosSim * decay >= threshold) union(i, j);
    }
  }

  const groups = new Map();
  for (let i = 0; i < N; i++) {
    const r = find(i);
    let g = groups.get(r);
    if (!g) {
      g = [];
      groups.set(r, g);
    }
    g.push(i);
  }

  const clusters = [];
  const articleClusterMap = new Map();

  for (const memberIndices of groups.values()) {
    const bySource = new Map();
    for (const idx of memberIndices) {
      const it = pool[idx];
      const src = it.fuente || "Medio";
      if (!bySource.has(src)) bySource.set(src, { idx, it });
    }
    if (bySource.size < 2) continue;

    const distinct = [...bySource.values()].sort(
      (a, b) =>
        Number((a.it.lang || "es") !== "es") - Number((b.it.lang || "es") !== "es") ||
        (b.it.descripcion || "").length - (a.it.descripcion || "").length
    );

    const leadItem = distinct[0].it;
    const entFreq = new Map();
    for (const { idx } of distinct) {
      for (const e of docEntities[idx]) entFreq.set(e, (entFreq.get(e) || 0) + 1);
    }
    const topEnts = [...entFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([e]) => e);

    const clusterId = `cl-${leadItem.id.slice(0, 10)}`;
    const sourcesList = distinct.slice(0, 8).map(({ it }) => ({
      id: it.id,
      fuente: it.fuente,
      titulo: it.titulo,
      enlace: it.enlace,
      categoria: it.categoria,
      lang: it.lang || "es",
      fecha_publicacion: it.fecha_publicacion,
    }));

    clusters.push({
      clusterId,
      sourceCount: bySource.size,
      leadId: leadItem.id,
      titulo: leadItem.titulo,
      resumen: leadItem.descripcion || leadItem.titulo,
      categoria: leadItem.categoria,
      imagen: leadItem.imagen || "",
      fecha_publicacion: leadItem.fecha_publicacion,
      entities: topEnts,
      sources: sourcesList,
    });

    for (const { it } of distinct) {
      articleClusterMap.set(it.id, { clusterId, sourceCount: bySource.size });
    }
  }

  clusters.sort(
    (a, b) =>
      b.sourceCount - a.sourceCount ||
      new Date(b.fecha_publicacion).getTime() - new Date(a.fecha_publicacion).getTime()
  );

  return { clusters, articleClusterMap };
}
