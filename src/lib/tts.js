/**
 * Motor TTS multiplataforma endurecido (v22):
 * - Prioriza voces locales del dispositivo (voice.localService === true) para evitar el corte de ~15 s de voces de red en Chrome Desktop y funcionar offline.
 * - Divide cualquier texto en frases breves (<150 caracteres) encadenadas por onend.
 * - Pausa/Reanudacion sin speechSynthesis.pause() nativo (inmune al bug de Chrome Android) e ignora eventos onerror 'interrupted'/'canceled' al pausar.
 */

let cachedVoices = [];

export function isTtsSupported() {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis === "object" &&
    window.speechSynthesis !== null &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

function loadVoices() {
  if (!isTtsSupported()) return [];
  try {
    const list = window.speechSynthesis.getVoices();
    if (Array.isArray(list) && list.length > 0) cachedVoices = list;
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
    if (loadVoices().length > 0 || polls >= 10) clearInterval(iv);
  }, 200);
}

export function detectTextLang(text, explicitLang) {
  if (explicitLang === "en" || explicitLang === "es") return explicitLang;
  const s = String(text || "");
  if (/[áéíóúñ¿¡]/i.test(s)) return "es";
  const enHits = (s.match(/\b(the|and|with|from|after|over|says|how|why|new|for|against|amid|that|will)\b/gi) || []).length;
  const esHits = (s.match(/\b(el|la|los|las|del|con|por|para|una|uno|que|como|pero|sus|tras|sobre)\b/gi) || []).length;
  return enHits >= 2 && enHits > esHits ? "en" : "es";
}

export function pickVoice(langCode) {
  const voices = loadVoices();
  if (!voices.length) return null;
  const prefix = langCode === "en" ? "en" : "es";
  const exact = langCode === "en" ? "en-us" : "es-es";
  return (
    voices.find((v) => v.localService && v.lang?.toLowerCase() === exact) ||
    voices.find((v) => v.localService && v.lang?.toLowerCase().startsWith(prefix)) ||
    voices.find((v) => v.lang?.toLowerCase() === exact) ||
    voices.find((v) => v.lang?.toLowerCase().startsWith(prefix)) ||
    null
  );
}

export function splitIntoChunks(text, maxChars = 150) {
  const clean = String(text || "")
    .replace(/[«»"'()\[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return [];

  const sentences = clean.split(/(?<=[.!?¿¡;:])\s+/).filter(Boolean);
  const chunks = [];
  for (const s of sentences) {
    if (s.length <= maxChars) {
      chunks.push(s);
    } else {
      const parts = s.split(/,\s+/);
      let buf = "";
      for (const p of parts) {
        if ((buf + ", " + p).length <= maxChars) {
          buf = buf ? `${buf}, ${p}` : p;
        } else {
          if (buf) chunks.push(buf);
          buf = p.length <= maxChars ? p : p.slice(0, maxChars);
        }
      }
      if (buf) chunks.push(buf);
    }
  }
  return chunks;
}

export function createChunkedSpeaker({ onStateChange } = {}) {
  let chunks = [];
  let index = 0;
  let lang = "es";
  let rate = 1.02;
  let state = "idle";

  function emit() {
    onStateChange?.({ state, index, total: chunks.length, lang });
  }

  function speakCurrent() {
    if (!isTtsSupported() || state !== "playing") return;
    if (index >= chunks.length) {
      state = "idle";
      index = 0;
      emit();
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch {}

    const utter = new window.SpeechSynthesisUtterance(chunks[index]);
    utter.lang = lang === "en" ? "en-US" : "es-ES";
    utter.rate = rate;
    const voice = pickVoice(lang);
    if (voice) utter.voice = voice;

    utter.onend = () => {
      if (state !== "playing") return;
      index += 1;
      if (index < chunks.length) {
        emit();
        speakCurrent();
      } else {
        state = "idle";
        index = 0;
        emit();
      }
    };

    utter.onerror = (ev) => {
      const errCode = String(ev?.error || "").toLowerCase();
      if (errCode === "interrupted" || errCode === "canceled") return;
      if (state !== "playing") return;
      state = "idle";
      emit();
    };

    emit();
    try {
      window.speechSynthesis.speak(utter);
    } catch {
      state = "idle";
      emit();
    }
  }

  return {
    start(text, opts = {}) {
      if (!isTtsSupported()) return;
      chunks = splitIntoChunks(text);
      if (!chunks.length) return;
      lang = detectTextLang(text, opts.lang);
      rate = opts.rate || 1.02;
      index = 0;
      state = "playing";
      speakCurrent();
    },
    pause() {
      if (state !== "playing") return;
      state = "paused";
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
      state = "idle";
      index = 0;
      try {
        window.speechSynthesis?.cancel();
      } catch {}
      emit();
    },
    setRate(nextRate) {
      rate = nextRate;
    },
  };
}
