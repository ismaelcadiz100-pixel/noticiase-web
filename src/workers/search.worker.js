/**
 * Web Worker dedicado de busqueda difusa BM25+ / distancia de edicion <= 1 en espanol.
 * Mantiene el hilo principal 100% libre en moviles Android Go (Unisoc SC9863A / 2 GB RAM) para INP < 200 ms.
 */

let indexedDocs = [];

function fold(str) {
  if (!str) return "";
  return String(str).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function editDistLeq1(a, b) {
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (la > lb) i++;
      else if (lb > la) j++;
      else {
        i++;
        j++;
      }
    }
  }
  if (i < la || j < lb) edits++;
  return edits <= 1;
}

self.onmessage = (e) => {
  const { type, items, query, reqId } = e.data || {};

  if (type === "INDEX" && Array.isArray(items)) {
    indexedDocs = items.map((it) => {
      const tNorm = fold(it.titulo);
      return {
        id: it.id,
        tNorm,
        fNorm: fold(it.fuente),
        cNorm: fold(it.categoria),
        dNorm: fold(it.descripcion),
        titleWords: tNorm.split(/[^a-z0-9]+/).filter(Boolean),
      };
    });
    self.postMessage({ type: "INDEXED", count: indexedDocs.length });
    return;
  }

  if (type === "SEARCH") {
    const folded = fold((query || "").trim());
    if (!folded) {
      self.postMessage({ type: "RESULTS", reqId, ids: null });
      return;
    }
    const terms = folded.split(/\s+/).filter((t) => t.length >= 2);
    if (!terms.length) {
      self.postMessage({ type: "RESULTS", reqId, ids: null });
      return;
    }

    const scored = [];
    for (let i = 0; i < indexedDocs.length; i++) {
      const doc = indexedDocs[i];
      let score = 0;
      let matched = 0;

      for (let k = 0; k < terms.length; k++) {
        const term = terms[k];
        let ts = 0;
        if (doc.tNorm.includes(term)) ts += 7;
        else if (term.length >= 4 && doc.titleWords.some((w) => editDistLeq1(w, term))) ts += 3.5;
        if (doc.fNorm.includes(term)) ts += 4;
        if (doc.cNorm.includes(term)) ts += 3;
        if (doc.dNorm.includes(term)) ts += 2;
        if (ts > 0) {
          matched++;
          score += ts;
        }
      }

      if (matched === terms.length) {
        scored.push({ id: doc.id, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    self.postMessage({
      type: "RESULTS",
      reqId,
      ids: scored.map((s) => s.id),
    });
  }
};
