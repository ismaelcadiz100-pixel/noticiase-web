import { foldAccents } from "./textUtils.js";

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

export function searchNewsFuzzy(items, rawQuery) {
  const folded = foldAccents((rawQuery || "").trim());
  if (!folded) return items;

  const terms = folded.split(/\s+/).filter((t) => t.length >= 2);
  if (!terms.length) return items;

  const scored = [];
  for (const item of items) {
    const tNorm = foldAccents(item.titulo || "");
    const fNorm = foldAccents(item.fuente || "");
    const cNorm = foldAccents(item.categoria || "");
    const dNorm = foldAccents(item.descripcion || "");
    const titleWords = tNorm.split(/[^a-z0-9]+/).filter(Boolean);

    let score = 0;
    let matchedTerms = 0;

    for (const term of terms) {
      let termScore = 0;
      if (tNorm.includes(term)) termScore += 6;
      else if (term.length >= 4 && titleWords.some((w) => editDistLeq1(w, term))) termScore += 3;

      if (fNorm.includes(term)) termScore += 4;
      if (cNorm.includes(term)) termScore += 3;
      if (dNorm.includes(term)) termScore += 2;

      if (termScore > 0) {
        matchedTerms++;
        score += termScore;
      }
    }

    if (matchedTerms === terms.length) {
      scored.push({ item, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).map((x) => x.item);
}

let workerInstance = null;
let lastIndexedLength = -1;
let lastFirstId = "";
let seqReqId = 0;
const pendingResolvers = new Map();

function getSearchWorker() {
  if (typeof window === "undefined" || typeof Worker === "undefined") return null;
  if (!workerInstance) {
    try {
      workerInstance = new Worker(new URL("../workers/search.worker.js", import.meta.url), {
        type: "module",
      });
      workerInstance.onmessage = (e) => {
        const { type, reqId, ids } = e.data || {};
        if (type === "RESULTS" && pendingResolvers.has(reqId)) {
          const resolve = pendingResolvers.get(reqId);
          pendingResolvers.delete(reqId);
          resolve(ids);
        }
      };
      workerInstance.onerror = () => {
        workerInstance = null;
      };
    } catch {
      workerInstance = null;
    }
  }
  return workerInstance;
}

export function indexNewsInWorker(items) {
  if (!Array.isArray(items) || items.length === 0) return;
  const firstId = items[0]?.id || "";
  if (items.length === lastIndexedLength && firstId === lastFirstId) return;
  const w = getSearchWorker();
  if (!w) return;
  lastIndexedLength = items.length;
  lastFirstId = firstId;
  w.postMessage({
    type: "INDEX",
    items: items.map((i) => ({
      id: i.id,
      titulo: i.titulo,
      fuente: i.fuente,
      categoria: i.categoria,
      descripcion: i.descripcion,
    })),
  });
}

export async function searchNewsWorkerIds(items, rawQuery) {
  const q = (rawQuery || "").trim();
  if (!q) return null;
  const w = getSearchWorker();
  if (!w) {
    return searchNewsFuzzy(items, q).map((i) => i.id);
  }
  indexNewsInWorker(items);
  const reqId = ++seqReqId;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      if (pendingResolvers.has(reqId)) {
        pendingResolvers.delete(reqId);
        resolve(searchNewsFuzzy(items, q).map((i) => i.id));
      }
    }, 350);
    pendingResolvers.set(reqId, (ids) => {
      clearTimeout(timer);
      resolve(ids);
    });
    w.postMessage({ type: "SEARCH", query: q, reqId });
  });
}
