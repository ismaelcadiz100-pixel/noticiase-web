import { useUserPrefs } from "../context/UserPrefsContext.jsx";

const ORDER = ["sm", "md", "lg", "xl"];

// Control rápido A− / A+ para leer cómodo; usa la misma preferencia que «Personalizar».
export function TextSizeControl() {
  const { prefs, setFontSize } = useUserPrefs();
  const idx = Math.max(0, ORDER.indexOf(prefs.fontSize));
  const change = (delta) => setFontSize(ORDER[Math.min(ORDER.length - 1, Math.max(0, idx + delta))]);
  const btn = "w-9 h-9 rounded-md border font-bold cursor-pointer disabled:opacity-40 disabled:cursor-default";
  return (
    <div role="group" aria-label="Tamaño del texto" className="inline-flex items-center gap-1">
      <button type="button" className={`${btn} text-xs`} disabled={idx === 0} onClick={() => change(-1)} aria-label="Reducir texto" style={{ borderColor: "var(--border-subtle)" }}>A−</button>
      <button type="button" className={`${btn} text-base`} disabled={idx === ORDER.length - 1} onClick={() => change(1)} aria-label="Aumentar texto" style={{ borderColor: "var(--border-subtle)" }}>A+</button>
    </div>
  );
}
