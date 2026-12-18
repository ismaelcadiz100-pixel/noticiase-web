import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router";
import { Volume2, Play, Pause, Square, ChevronLeft, ChevronRight, Radio } from "lucide-react";
import { isTtsSupported, detectTextLang, pickVoice } from "../lib/tts.js";

export function AudioBriefingBar({ items = [] }) {
  const top5 = items.slice(0, 5);
  const [supported] = useState(isTtsSupported);
  const [playing, setPlaying] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [fastRate, setFastRate] = useState(false);

  const playingRef = useRef(false);
  const idxRef = useRef(0);
  const rateRef = useRef(1.02);
  const itemsRef = useRef(top5);
  itemsRef.current = top5;
  rateRef.current = fastRate ? 1.22 : 1.02;

  const stopSpeech = useCallback(() => {
    playingRef.current = false;
    setPlaying(false);
    try {
      window.speechSynthesis?.cancel();
    } catch {}
  }, []);

  const speakAt = useCallback((index) => {
    const list = itemsRef.current;
    if (!supported || !list.length) return;
    if (index < 0 || index >= list.length) {
      playingRef.current = false;
      setPlaying(false);
      idxRef.current = 0;
      setCurrentIdx(0);
      return;
    }

    idxRef.current = index;
    setCurrentIdx(index);
    playingRef.current = true;
    setPlaying(true);

    try {
      window.speechSynthesis.cancel();
    } catch {}

    const item = list[index];
    const lang = detectTextLang(item.titulo, item.lang);
    const cleanHeadline = String(item.titulo || "").replace(/[«»"']/g, "");
    const text =
      lang === "en"
        ? `Headline ${index + 1}, via ${item.fuente || "NOTICIASE"}. ${cleanHeadline}.`
        : `Titular ${index + 1}, vía ${item.fuente || "NOTICIASE"}. ${cleanHeadline}.`;

    const utter = new window.SpeechSynthesisUtterance(text);
    utter.lang = lang === "en" ? "en-US" : "es-ES";
    utter.rate = rateRef.current;
    const voice = pickVoice(lang);
    if (voice) utter.voice = voice;

    utter.onend = () => {
      if (!playingRef.current) return;
      if (idxRef.current + 1 < itemsRef.current.length) {
        speakAt(idxRef.current + 1);
      } else {
        playingRef.current = false;
        setPlaying(false);
        idxRef.current = 0;
        setCurrentIdx(0);
      }
    };

    utter.onerror = () => {
      if (!playingRef.current) return;
      playingRef.current = false;
      setPlaying(false);
    };

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      playingRef.current = false;
      setPlaying(false);
    }
  }, [supported]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      try {
        window.speechSynthesis?.cancel();
      } catch {}
    };
  }, []);

  if (!supported || top5.length === 0) return null;

  const activeItem = top5[currentIdx] || top5[0];

  function handleTogglePlay() {
    if (playing) {
      playingRef.current = false;
      setPlaying(false);
      try {
        window.speechSynthesis?.cancel();
      } catch {}
    } else {
      speakAt(idxRef.current);
    }
  }

  return (
    <section
      aria-label="Boletín de audio con los 5 principales titulares"
      className="mb-5 rounded-xl border px-3 sm:px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        borderLeft: "4px solid var(--brand-accent)",
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="w-8 h-8 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
          {playing ? (
            <Radio className="w-4 h-4 animate-pulse" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider flex-wrap">
            <span className="font-bold text-brand whitespace-nowrap">NOTICIASE 24 H · Audio Top 5</span>
            <span className="truncate" style={{ color: "var(--text-muted)" }}>
              · {currentIdx + 1}/{top5.length} · {activeItem.fuente}
            </span>
          </div>
          <Link
            to={`/noticia/${activeItem.id}`}
            className="block font-editorial text-xs sm:text-sm font-semibold truncate hover-text-brand transition-colors"
          >
            {activeItem.titulo}
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 shrink-0">
        <div className="flex items-center gap-1">
          {top5.map((it, i) => (
            <button
              key={it.id}
              type="button"
              onClick={() => speakAt(i)}
              aria-label={`Escuchar titular ${i + 1}`}
              className="w-7 h-7 rounded-xs font-mono text-[10px] font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: i === currentIdx ? "var(--brand-accent)" : "var(--bg-elevated)",
                color: i === currentIdx ? "var(--on-brand)" : "var(--text-secondary)",
              }}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => speakAt(Math.max(0, currentIdx - 1))}
            disabled={currentIdx === 0 && !playing}
            aria-label="Titular anterior"
            className="p-2 rounded-md border disabled:opacity-40 cursor-pointer"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-md bg-brand text-white font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-white" aria-hidden="true" />
                <span>Escuchar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => speakAt((currentIdx + 1) % top5.length)}
            aria-label="Siguiente titular"
            className="p-2 rounded-md border cursor-pointer"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {playing && (
            <button
              type="button"
              onClick={stopSpeech}
              aria-label="Detener boletín"
              className="p-2 rounded-md border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setFastRate((v) => !v)}
            className="px-2 py-2 rounded-md border font-mono text-[10px] font-bold cursor-pointer"
            style={{
              borderColor: fastRate ? "var(--brand-accent)" : "var(--border-subtle)",
              color: fastRate ? "var(--brand-accent)" : "var(--text-secondary)",
            }}
            title="Velocidad de voz"
          >
            {fastRate ? "1.2x" : "1x"}
          </button>
        </div>
      </div>
    </section>
  );
}
