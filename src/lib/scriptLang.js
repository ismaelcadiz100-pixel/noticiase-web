// Detecta titulares escritos en alfabetos que esta edición en español no ofrece (coreano, chino,
// japonés, cirílico, árabe, hebreo, tailandés, devanágari…). Google News a veces los devuelve en
// una edición en español y se etiquetaban «es», colándose como portada o en el audio.
const NON_LATIN = /[\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u1100-\u11FF\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]/g;
const LETTER = /\p{L}/gu;

export function isForeignScript(text) {
  const s = String(text || "");
  const letters = s.match(LETTER)?.length || 0;
  if (letters < 4) return false;
  const foreign = s.match(NON_LATIN)?.length || 0;
  return foreign / letters >= 0.3;
}

// Etiqueta de idioma efectiva: «xx» = alfabeto no ofrecido en esta edición.
export function effectiveLang(item) {
  if (item?.lang === "xx" || isForeignScript(item?.titulo)) return "xx";
  return item?.lang || "es";
}
