// Lista completa para los scripts de Node: noticias propias, piezas automáticas y guías fijas.
import fs from "node:fs";
import { mergeArticles } from "../../src/data/actualidad.js";

const FILE = new URL("../../src/data/piezas-automaticas.json", import.meta.url);

export function readAutomaticPieces() {
  try {
    const list = JSON.parse(fs.readFileSync(FILE, "utf8"));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export const AUTOMATIC_PIECES = readAutomaticPieces();
export const ALL_ARTICLES = mergeArticles(AUTOMATIC_PIECES);
