import { CheckCircle2, Info, X } from "lucide-react";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";

export function ToastContainer() {
  const { toasts, dismissToast } = useUserPrefs();
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-4 z-[85] flex flex-col gap-2 max-w-[calc(100vw-5rem)] sm:max-w-sm pointer-events-none"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg border shadow-xl font-mono text-xs"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: t.tone === "ok" ? "#16a34a" : "var(--border-subtle)",
            color: "var(--text-primary)",
          }}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            {t.tone === "ok" ? (
              <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" aria-hidden="true" />
            ) : (
              <Info className="w-4 h-4 text-[#c8102e] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{t.message}</span>
          </span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="p-0.5 opacity-60 hover:opacity-100 cursor-pointer shrink-0"
            aria-label="Cerrar aviso"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
