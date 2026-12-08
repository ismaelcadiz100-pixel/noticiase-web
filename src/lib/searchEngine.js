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
