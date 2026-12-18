/**
 * Motor de locución de NOTICIASE (v23, «voz natural»).
 *
 * - Elige la voz más natural de cada dispositivo: voces neuronales/«Natural»
 *   (Edge, Windows 11), voces «mejoradas/premium» de Apple, voces de Google;
 *   descarta voces robóticas (compactas, eSpeak, Eloquence).
 * - Prepara el texto para el oído: siglas, símbolos, fechas, unidades,
 *   cifras con unidades y signos que la voz leería mal.
 * - Lee frase a frase con pausas naturales (breve entre frases, más larga
 *   entre titular y cuerpo o entre párrafos).
 * - Si una voz falla (voces de red), reintenta con la siguiente mejor.
 * - Ajustes del lector (velocidad y voz) guardados en el navegador.
 * - Pausa/Reanudación sin speechSynthesis.pause() nativo (bug de Chrome Android).
 *
 * Todo ocurre en el navegador: sin servicios de pago ni claves.
 */

const SETTINGS_KEY = "noticiase-voz-v1";
export const RATE_OPTIONS = [0.85, 1, 1.15, 1.3];
const DEFAULT_RATE = 1;

let cachedVoices = [];
const failedVoices = new Set();
const listeners = new Set();

export function isTtsSupported() {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis === "object" &&
    window.speechSynthesis !== null &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

function notify() {
  for (const fn of listeners) {
    try {
      fn();
    } catch {}
  }
}

function loadVoices() {
  if (!isTtsSupported()) return [];
  try {
    const list = window.speechSynthesis.getVoices();
    if (Array.isArray(list) && list.length > 0 && list.length !== cachedVoices.length) {
      cachedVoices = list;
      voiceSnapshot = null;
      notify();
    } else if (Array.isArray(list) && list.length > 0) {
      cachedVoices = list;
    }
  } catch {}
  return cachedVoices;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  loadVoices();
  try {
    window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
  } catch {}
  let polls = 0;
  const iv = setInterval(() => {
    polls++;
    if (loadVoices().length > 0 || polls >= 15) clearInterval(iv);
  }, 200);
}

/* ---------------------------- Ajustes del lector ---------------------------- */

let settings = readSettings();

function readSettings() {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(SETTINGS_KEY) : null;
    const parsed = raw ? JSON.parse(raw) : {};
    const rate = RATE_OPTIONS.includes(parsed.rate) ? parsed.rate : DEFAULT_RATE;
    return { rate, voiceURI: typeof parsed.voiceURI === "string" ? parsed.voiceURI : "" };
  } catch {
    return { rate: DEFAULT_RATE, voiceURI: "" };
  }
}

export function getVoiceSettings() {
  return settings;
}

export function setVoiceSettings(patch) {
  settings = { ...settings, ...patch };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
  notify();
}

export function subscribeVoiceSettings(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/* ------------------------------ Elección de voz ----------------------------- */

export function detectTextLang(text, explicitLang) {
  if (explicitLang === "en" || explicitLang === "es") return explicitLang;
  const s = String(text || "");
  if (/[áéíóúñ¿¡]/i.test(s)) return "es";
  const enHits = (s.match(/\b(the|and|with|from|after|over|says|how|why|new|for|against|amid|that|will)\b/gi) || []).length;
  const esHits = (s.match(/\b(el|la|los|las|del|con|por|para|una|uno|que|como|pero|sus|tras|sobre)\b/gi) || []).length;
  return enHits >= 2 && enHits > esHits ? "en" : "es";
}

const ROBOTIC = /(espeak|eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|abuela|abuelo)\b|novelty|bad news|bahh|bells|boing|bubbles|cellos|jester|organ|trinoids|whisper|wobble|zarvox|superstar|albert)/i;

/** Puntuación de naturalidad de una voz para un idioma ("es" | "en"). */
export function scoreVoice(voice, langCode = "es") {
  if (!voice) return -Infinity;
  const lang = String(voice.lang || "").toLowerCase().replace("_", "-");
  const prefix = langCode === "en" ? "en" : "es";
  if (!lang.startsWith(prefix)) return -Infinity;
  const id = `${voice.name || ""} ${voice.voiceURI || ""}`;
  let score = 0;
  const preferred = langCode === "en" ? ["en-gb", "en-us"] : ["es-es"];
  if (preferred.includes(lang)) score += 30;
  else if (langCode === "es" && /^es-(mx|us|419)/.test(lang)) score += 18;
  else score += 10;
  if (/natural|neural|wavenet|journey|studio/i.test(id)) score += 70;
  if (/premium/i.test(id)) score += 60;
  if (/enhanced|mejorada|siri/i.test(id)) score += 50;
  if (/google/i.test(id)) score += 35;
  if (/-network\b|network/i.test(id)) score += 20;
  if (/\b(m[oó]nica|paulina|jorge|marisol|elvira|[aá]lvaro|alvaro|dalia|jorge|lucia|luc[ií]a|sergio|ximena|helena|laura|pablo)\b/i.test(id)) score += 8;
  if (/compact/i.test(id)) score -= 20;
  if (ROBOTIC.test(id)) score -= 80;
  if (voice.localService) score += 4;
  if (voice.default) score += 2;
  if (failedVoices.has(voice.voiceURI || voice.name)) score -= 200;
  return score;
}

let voiceSnapshot = null;

/** Voces disponibles para un idioma, de la más natural a la menos. */
export function listVoices(langCode = "es") {
  const voices = loadVoices();
  return voices
    .map((v) => ({ v, s: scoreVoice(v, langCode) }))
    .filter((x) => Number.isFinite(x.s))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.v);
}

/** Versión estable para React (useSyncExternalStore). */
export function getSpanishVoicesSnapshot() {
  if (!voiceSnapshot) voiceSnapshot = listVoices("es");
  return voiceSnapshot;
}

export function pickVoice(langCode = "es") {
  const list = listVoices(langCode);
  if (!list.length) return null;
  if (langCode === "es" && settings.voiceURI) {
    const chosen = list.find((v) => (v.voiceURI || v.name) === settings.voiceURI);
    if (chosen && !failedVoices.has(chosen.voiceURI || chosen.name)) return chosen;
  }
  return list[0];
}

/** Nombre corto y legible de una voz para el selector. */
export function voiceLabel(voice) {
  if (!voice) return "";
  let name = String(voice.name || "")
    .replace(/^Microsoft\s+/i, "")
    .replace(/\s+Online\s*\(Natural\)/i, " (natural)")
    .replace(/\s*-\s*(Spanish|Español|English).*$/i, "")
    .trim();
  if (/^google\s+espa/i.test(name)) name = "Google";
  const region = String(voice.lang || "").split(/[-_]/)[1]?.toUpperCase() || "";
  const country = { ES: "España", MX: "México", US: "EE. UU.", AR: "Argentina", CO: "Colombia", CL: "Chile", "419": "Latinoamérica" }[region] || region;
  return country ? `${name} · ${country}` : name;
}

/* --------------------------- Preparación del texto -------------------------- */

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// Siglas que se leen como palabra o con una forma concreta.
const ES_ACRONYMS = {
  "EE. UU.": "Estados Unidos",
  "EE.UU.": "Estados Unidos",
  "EEUU": "Estados Unidos",
  "EE UU": "Estados Unidos",
  "UE": "Unión Europea",
  "PP": "pepé",
  "OMS": "o eme ese",
  "FMI": "efe eme i",
  "BCE": "be ce e",
  "IPC": "i pe ce",
  "IBEX": "íbex",
  "Ibex": "íbex",
  "BBVA": "be be uve a",
  "CNMV": "ce ene eme uve",
  "CNMC": "ce ene eme ce",
  "CGPJ": "ce ge pe jota",
  "TC": "Tribunal Constitucional",
  "TS": "Tribunal Supremo",
  "IA": "inteligencia artificial",
  "EH Bildu": "e hache Bildu",
  "UGT": "u ge te",
  "CCOO": "comisiones obreras",
  "IRPF": "i erre pe efe",
  "SMI": "salario mínimo",
  "DGT": "de ge te",
  "AEMET": "aemet",
  "Aemet": "aemet",
  "RTVE": "erre te uve e",
  "TVE": "te uve e",
  "OTAN": "otán",
  "ERC": "e erre ce",
  "PNV": "pe ene uve",
  "JxCat": "Junts",
  "UCO": "uco",
  "CEO": "ceo",
  "VTC": "uve te ce",
  "AVE": "ave",
  "FC": "efe ce",
  "UEFA": "uefa",
  "FIFA": "fifa",
  "NBA": "ene be a",
  "F1": "fórmula uno",
};

const LETTER_NAMES = {
  A: "a", B: "be", C: "ce", D: "de", E: "e", F: "efe", G: "ge", H: "hache", I: "i", J: "jota",
  K: "ka", L: "ele", M: "eme", N: "ene", Ñ: "eñe", O: "o", P: "pe", Q: "cu", R: "erre", S: "ese",
  T: "te", U: "u", V: "uve", W: "uve doble", X: "equis", Y: "i griega", Z: "zeta",
};

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const ACRONYM_RE = new RegExp(
  `(?<![\\p{L}\\d])(${Object.keys(ES_ACRONYMS).sort((a, b) => b.length - a.length).map(escapeRe).join("|")})(?![\\p{L}\\d])`,
  "gu",
);

function spellAcronym(word) {
  return word.split("").map((c) => LETTER_NAMES[c] || c).join(" ");
}

/** Convierte texto escrito en texto para ser escuchado (español). */
export function normalizeForSpeech(input, langCode = "es") {
  let t = String(input || "");

  // Restos web: enlaces, menciones, etiquetas, emojis.
  t = t.replace(/https?:\/\/\S+|www\.\S+/gi, " ");
  t = t.replace(/(^|\s)@(\w+)/g, "$1$2");
  t = t.replace(/(^|\s)#(\w+)/g, "$1$2");
  t = t.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu, " ");

  // Separadores típicos de titulares: «Titular | Medio», «EN DIRECTO — ...».
  t = t.replace(/\s+[|·•]\s+/g, ". ");
  t = t.replace(/\s+[—–]\s+/g, ", ");
  t = t.replace(/[«»"“”„]/g, "");
  t = t.replace(/[‘’]/g, "'");
  t = t.replace(/\s*\(([^)]{1,80})\)/g, ", $1,");
  t = t.replace(/[[\]{}]/g, " ");
  t = t.replace(/\.{3}|…/g, ". ");

  if (langCode === "en") {
    t = t.replace(/(\d)\s?%/g, "$1 percent");
    t = t.replace(/&/g, " and ");
    return tidy(t);
  }

  // Titulares en mayúsculas sostenidas: pasarlos a frase para que no se deletreen.
  t = t.replace(/\b([A-ZÁÉÍÓÚÑÜ]{4,}(?:\s+[A-ZÁÉÍÓÚÑÜ]{2,}){2,})\b/g, (m) => m.toLowerCase());

  // Fechas y horas.
  t = t.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/g, (m, d, mo, y) => {
    const month = MONTHS[Number(mo) - 1];
    if (!month || Number(d) > 31) return m;
    const year = y.length === 2 ? `20${y}` : y;
    return `${Number(d)} de ${month} de ${year}`;
  });
  t = t.replace(/\b(\d{1,2})[.:](\d{2})\s?h(?:oras|rs?)?\b\.?/g, (m, h, mi) => (mi === "00" ? `${Number(h)} horas` : `${Number(h)}:${mi}`));
  t = t.replace(/\b(\d{1,2})\s?h\b\.?/g, "$1 horas");
  t = t.replace(/\b((?:19|20)\d{2})\s?[-–]\s?((?:19|20)\d{2})\b/g, "$1 a $2");

  // Dinero, porcentajes y unidades.
  t = t.replace(/(\d)\s?(?:M€|mill\.?\s?€|millones de €)/gi, "$1 millones de euros");
  t = t.replace(/(\d)\s?(?:mil millones de €|MM€)/gi, "$1 mil millones de euros");
  t = t.replace(/€\s?(\d[\d.,]*)/g, "$1 euros");
  t = t.replace(/(\d)\s?€/g, "$1 euros");
  t = t.replace(/\$\s?(\d[\d.,]*)/g, "$1 dólares");
  t = t.replace(/(\d)\s?\$/g, "$1 dólares");
  t = t.replace(/£\s?(\d[\d.,]*)/g, "$1 libras");
  t = t.replace(/(\d)\s?%/g, "$1 por ciento");
  t = t.replace(/(\d)\s?[º°]\s?C\b/g, "$1 grados");
  t = t.replace(/(\d)\s?°(?!\w)/g, "$1 grados");
  t = t.replace(/(\d)\s?km\/h\b/gi, "$1 kilómetros por hora");
  t = t.replace(/(\d)\s?km²/gi, "$1 kilómetros cuadrados");
  t = t.replace(/(\d)\s?m²/gi, "$1 metros cuadrados");
  t = t.replace(/(\d)\s?km\b/gi, "$1 kilómetros");
  t = t.replace(/(\d)\s?kWh\b/gi, "$1 kilovatios hora");
  t = t.replace(/(\d)\s?MW\b/g, "$1 megavatios");
  t = t.replace(/(\d)\s?kg\b/gi, "$1 kilos");
  t = t.replace(/(\d)\s?l\/m²/gi, "$1 litros por metro cuadrado");
  t = t.replace(/\bn\.?º\s?(\d)/gi, "número $1");
  t = t.replace(/\bvs\.?\s/gi, " contra ");
  t = t.replace(/\bSr\.\s/g, "señor ");
  t = t.replace(/\bSra\.\s/g, "señora ");
  t = t.replace(/\bDr\.\s/g, "doctor ");
  t = t.replace(/\bDra\.\s/g, "doctora ");
  t = t.replace(/\bpág\.\s/gi, "página ");
  t = t.replace(/\s&\s/g, " y ");
  t = t.replace(/(\d)\s?\+\s?(\d)/g, "$1 más $2");
  t = t.replace(/\+(\d)/g, "más de $1");
  t = t.replace(/(\d)\s?\/\s?(\d)/g, "$1 $2");

  // Siglas conocidas y siglas impronunciables (sin vocales) deletreadas.
  t = t.replace(ACRONYM_RE, (m) => ES_ACRONYMS[m] || m);
  t = t.replace(/(?<![\p{L}\d])([B-DF-HJ-NP-TV-ZÑ]{2,5})(?![\p{L}\d])/gu, (m) => (/^[IVXLCDM]+$/.test(m) ? m : spellAcronym(m)));

  return tidy(t);
}

function tidy(t) {
  return t
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/,\s*,/g, ",")
    .replace(/([.!?])\s*[.,]/g, "$1")
    .replace(/,\s*\./g, ".")
    .replace(/ *\n */g, "\n")
    .trim();
}

/* ------------------------- División en frases y pausas ------------------------ */

const PAUSE_SENTENCE = 220; // ms entre frases
const PAUSE_PARAGRAPH = 600; // ms entre titular y cuerpo o entre párrafos

/**
 * Divide el texto en trozos breves para que la voz no se corte.
 * Devuelve [{ text, pauseAfter }]. Un salto de línea marca párrafo.
 */
export function splitIntoChunks(text, maxChars = 180) {
  const paragraphs = String(text || "")
    .split(/\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const out = [];
  for (const rawPara of paragraphs) {
    // Marcas de entonación: «# » titular (más pausado y con énfasis), «~ » rótulo (más ligero).
    const role = rawPara.startsWith("# ") ? "headline" : rawPara.startsWith("~ ") ? "label" : "body";
    const para = role === "body" ? rawPara : rawPara.slice(2).trim();
    if (!para) continue;
    const firstOfPara = out.length;
    const sentences = para.split(/(?<=[.!?;:])\s+(?=[\p{Lu}¿¡\d"'])/u).filter(Boolean);
    for (const s of sentences) {
      if (s.length <= maxChars) {
        out.push({ text: s, pauseAfter: PAUSE_SENTENCE });
        continue;
      }
      const parts = s.split(/(?<=,)\s+|\s+(?=(?:y|pero|aunque|mientras|porque|que|tras|según)\s)/);
      let buf = "";
      for (const p of parts) {
        const next = buf ? `${buf} ${p}` : p;
        if (next.length <= maxChars) {
          buf = next;
        } else {
          if (buf) out.push({ text: buf, pauseAfter: 90 });
          if (p.length <= maxChars) buf = p;
          else {
            // Corte de seguridad por palabras.
            const words = p.split(" ");
            buf = "";
            for (const w of words) {
              if ((buf + " " + w).length > maxChars && buf) {
                out.push({ text: buf, pauseAfter: 60 });
                buf = w;
              } else buf = buf ? `${buf} ${w}` : w;
            }
          }
        }
      }
      if (buf) out.push({ text: buf, pauseAfter: PAUSE_SENTENCE });
    }
    for (let i = firstOfPara; i < out.length; i++) {
      out[i].role = role;
      out[i].first = i === firstOfPara;
    }
    if (out.length) out[out.length - 1].pauseAfter = role === "headline" ? PAUSE_PARAGRAPH + 250 : PAUSE_PARAGRAPH;
  }
  if (out.length) out[out.length - 1].pauseAfter = 0;
  return out;
}

/**
 * Entonación de locutor: el titular, más pausado y con algo más de tono;
 * los rótulos, más ligeros; preguntas y exclamaciones, con su subida;
 * en el cuerpo, una ligera variación entre frases para evitar la monotonía.
 */
export function prosodyFor(chunk, n = 0) {
  const text = chunk?.text || "";
  let rate = 1;
  let pitch = 1;
  if (chunk?.role === "headline") {
    rate = 0.93;
    pitch = 1.04;
  } else if (chunk?.role === "label") {
    rate = 1.03;
    pitch = 0.97;
  } else {
    const wave = [1, 0.98, 1.02, 0.99];
    pitch = wave[n % wave.length];
    if (chunk?.first) rate = 0.97; // arranque de párrafo algo más asentado
  }
  if (/[?¿]/.test(text)) pitch += 0.05;
  else if (/[!¡]/.test(text)) pitch += 0.04;
  return { rate, pitch: Math.min(Math.max(pitch, 0.8), 1.2) };
}

/* --------------------------------- Locutor --------------------------------- */

/**
 * Locutor por frases. `start(text, { lang })` acepta saltos de línea como
 * pausas de párrafo. `onFinish` se llama solo cuando termina de leer todo.
 */
export function createChunkedSpeaker({ onStateChange, onFinish } = {}) {
  let chunks = [];
  let index = 0;
  let lang = "es";
  let state = "idle";
  let timer = null;
  let watchdog = null;
  let current = null; // referencia viva: evita que Chrome pierda el onend
  let token = 0;
  let retries = 0;

  function emit() {
    onStateChange?.({ state, index, total: chunks.length, lang });
  }

  function clearTimers() {
    if (timer) clearTimeout(timer);
    if (watchdog) clearTimeout(watchdog);
    timer = null;
    watchdog = null;
  }

  function finish() {
    clearTimers();
    state = "idle";
    index = 0;
    current = null;
    emit();
    onFinish?.();
  }

  function advance(myToken) {
    if (myToken !== token || state !== "playing") return;
    clearTimers();
    const pause = chunks[index]?.pauseAfter ?? 0;
    index += 1;
    retries = 0;
    if (index >= chunks.length) {
      finish();
      return;
    }
    emit();
    const rate = getVoiceSettings().rate || 1;
    timer = setTimeout(() => speakCurrent(), Math.round(pause / Math.max(rate, 0.5)));
  }

  function speakCurrent() {
    if (!isTtsSupported() || state !== "playing") return;
    if (index >= chunks.length) {
      finish();
      return;
    }
    clearTimers();
    const myToken = ++token;
    const synth = window.speechSynthesis;
    try {
      if (synth.speaking || synth.pending) synth.cancel();
    } catch {}

    const { text } = chunks[index];
    const utter = new window.SpeechSynthesisUtterance(text);
    const voice = pickVoice(lang);
    utter.lang = voice?.lang || (lang === "en" ? "en-GB" : "es-ES");
    if (voice) utter.voice = voice;
    const tone = prosodyFor(chunks[index], index);
    const rate = (getVoiceSettings().rate || 1) * tone.rate;
    utter.rate = Math.round(rate * 100) / 100;
    utter.pitch = tone.pitch;
    utter.volume = 1;
    current = utter;

    utter.onend = () => advance(myToken);
    utter.onerror = (ev) => {
      if (myToken !== token) return;
      const code = String(ev?.error || "").toLowerCase();
      if (code === "interrupted" || code === "canceled") return;
      if (state !== "playing") return;
      // Voz de red caída o no válida: probar con la siguiente mejor.
      if (voice && retries < 2) {
        failedVoices.add(voice.voiceURI || voice.name);
        voiceSnapshot = null;
        retries += 1;
        timer = setTimeout(() => speakCurrent(), 120);
        return;
      }
      advance(myToken);
    };

    // Vigilante: algunos navegadores no disparan onend.
    const expected = 6000 + (text.length * 110) / Math.max(rate, 0.5);
    watchdog = setTimeout(() => {
      try {
        if (window.speechSynthesis.speaking) {
          watchdog = setTimeout(() => advance(myToken), 4000);
          return;
        }
      } catch {}
      advance(myToken);
    }, expected);

    emit();
    try {
      synth.speak(utter);
      // Chrome Android a veces se queda «en pausa» tras cancel().
      if (synth.paused) synth.resume();
    } catch {
      state = "idle";
      emit();
    }
  }

  return {
    start(text, opts = {}) {
      if (!isTtsSupported()) return;
      lang = detectTextLang(text, opts.lang);
      chunks = splitIntoChunks(normalizeForSpeech(text, lang));
      if (!chunks.length) return;
      clearTimers();
      index = 0;
      retries = 0;
      state = "playing";
      speakCurrent();
    },
    pause() {
      if (state !== "playing") return;
      state = "paused";
      token++;
      clearTimers();
      try {
        window.speechSynthesis?.cancel();
      } catch {}
      emit();
    },
    resume() {
      if (state !== "paused" || !chunks.length) return;
      state = "playing";
      speakCurrent();
    },
    stop() {
      const wasActive = state !== "idle";
      state = "idle";
      index = 0;
      token++;
      clearTimers();
      current = null;
      if (wasActive) {
        try {
          window.speechSynthesis?.cancel();
        } catch {}
      }
      emit();
    },
    /** Aplica la nueva velocidad/voz desde la frase actual. */
    refresh() {
      if (state !== "playing") return;
      token++;
      speakCurrent();
    },
    get state() {
      return state;
    },
  };
}
