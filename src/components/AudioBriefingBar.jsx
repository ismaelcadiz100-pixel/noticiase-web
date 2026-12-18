import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router";
import { Volume2, Play, Pause, Square, ChevronLeft, ChevronRight, Radio } from "lucide-react";
import { isTtsSupported, detectTextLang, createChunkedSpeaker } from "../lib/tts.js";
import { VoiceControls } from "./VoiceControls.jsx";

const ORDINALS = ["Primer", "Segundo", "Tercer", "Cuarto", "Quinto"];

function headlineScript(item, index, total) {
  const lang = detectTextLang(item.titulo, item.lang);
  const source = item.fuente || "NOTICIASE";
  const headline = String(item.titulo || "").trim().replace(/[.\s]+$/, "");
  if (lang === "en") {
    return { lang, text: `~ Headline ${index + 1}, from ${source}.\n# ${headline}.` };
  }
  const intro = index === 0 ? "~ Estos son los titulares de NOTICIASE.\n" : "";
  const label = index === total - 1 && total > 1 ? "Y por último" : `${ORDINALS[index] || `Titular ${index + 1}`} titular`;
  return { lang, text: `${intro}~ ${label}, vía ${source}.\n# ${headline}.` };
}

export function AudioBriefingBar({ items = [] }) {
  const top5 = items.slice(0, 5);
  const [supported] = useState(isTtsSupported);
  const [ttsState, setTtsState] = useState("idle");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [queued, setQueued] = useState(false);
  const playing = ttsState === "playing" || queued;

  const idxRef = useRef(0);
  const itemsRef = useRef(top5);
  itemsRef.current = top5;
  const speakerRef = useRef(null);
  const continueRef = useRef(true);

  const speakAt = useCallback((index) => {
    const list = itemsRef.current;
    if (!supported || !list.length || !speakerRef.current) return;
    if (index < 0 || index >= list.length) {
      speakerRef.current.stop();
      idxRef.current = 0;
      setCurrentIdx(0);
      return;
    }
    idxRef.current = index;
    setCurrentIdx(index);
    setQueued(false);
    continueRef.current = true;
    const { text, lang } = headlineScript(list[index], index, list.length);
    speakerRef.current.start(text, { lang });
  }, [supported]);

  useEffect(() => {
    speakerRef.current = createChunkedSpeaker({
      onStateChange: ({ state }) => setTtsState(state),
      onFinish: () => {
        if (!continueRef.current) return;
        const next = idxRef.current + 1;
        if (next < itemsRef.current.length) {
          setQueued(true);
          setTimeout(() => {
            if (continueRef.current) speakAt(next);
          }, 450);
        }
        else {
          idxRef.current = 0;
          setCurrentIdx(0);
        }
      },
    });
    return () => {
      continueRef.current = false;
      speakerRef.current?.stop();
    };
  }, [speakAt]);

  const stopSpeech = useCallback(() => {
    continueRef.current = false;
    setQueued(false);
    speakerRef.current?.stop();
  }, []);

  if (!supported || top5.length === 0) return null;

  const activeItem = top5[currentIdx] || top5[0];

  function handleTogglePlay() {
    const sp = speakerRef.current;
    if (!sp) return;
    if (queued) stopSpeech();
    else if (ttsState === "playing") sp.pause();
    else if (ttsState === "paused") sp.resume();
    else speakAt(idxRef.current);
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

        <div className="flex flex-wrap items-center gap-1">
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
                <span>{ttsState === "paused" ? "Reanudar" : "Escuchar"}</span>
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

          {(ttsState !== "idle" || queued) && (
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

          <VoiceControls compact onChange={() => speakerRef.current?.refresh()} />
        </div>
      </div>
    </section>
  );
}
