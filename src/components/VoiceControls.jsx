import { useSyncExternalStore } from "react";
import {
  RATE_OPTIONS,
  getVoiceSettings,
  setVoiceSettings,
  subscribeVoiceSettings,
  getSpanishVoicesSnapshot,
  voiceLabel,
} from "../lib/tts.js";

const EMPTY = [];

function useVoiceState() {
  const settings = useSyncExternalStore(subscribeVoiceSettings, getVoiceSettings, getVoiceSettings);
  const voices = useSyncExternalStore(subscribeVoiceSettings, getSpanishVoicesSnapshot, () => EMPTY);
  return { settings, voices };
}

function rateLabel(r) {
  return `${String(r).replace(".", ",")}×`;
}

/**
 * Ajustes del lector: velocidad y voz. Se guardan en el navegador y se
 * aplican a todos los reproductores de la web.
 * `onChange` permite al reproductor aplicar el cambio sin esperar a la frase siguiente.
 */
export function VoiceControls({ onChange, compact = false }) {
  const { settings, voices } = useVoiceState();
  const selectStyle = {
    borderColor: "var(--border-subtle)",
    backgroundColor: "var(--bg-elevated)",
    color: "var(--text-secondary)",
  };
  const cls = `rounded-md border font-mono text-[11px] font-bold cursor-pointer ${compact ? "px-1.5 py-1.5" : "px-2 py-1.5"}`;

  return (
    <span className="inline-flex items-center gap-1">
      <select
        aria-label="Velocidad de lectura"
        title="Velocidad de lectura"
        value={settings.rate}
        onChange={(e) => {
          setVoiceSettings({ rate: Number(e.target.value) });
          onChange?.();
        }}
        className={cls}
        style={selectStyle}
      >
        {RATE_OPTIONS.map((r) => (
          <option key={r} value={r}>
            {rateLabel(r)}
          </option>
        ))}
      </select>
      {voices.length > 1 && (
        <select
          aria-label="Voz del lector"
          title="Voz del lector"
          value={settings.voiceURI || ""}
          onChange={(e) => {
            setVoiceSettings({ voiceURI: e.target.value });
            onChange?.();
          }}
          className={`${cls} max-w-[9.5rem] truncate`}
          style={selectStyle}
        >
          <option value="">Voz: la más natural</option>
          {voices.map((v) => (
            <option key={v.voiceURI || v.name} value={v.voiceURI || v.name}>
              {voiceLabel(v)}
            </option>
          ))}
        </select>
      )}
    </span>
  );
}
