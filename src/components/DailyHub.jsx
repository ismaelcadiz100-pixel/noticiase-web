import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { CheckCircle2, Circle, Flame, Trophy } from "lucide-react";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";
import { dailyProgress, touchStreak } from "../lib/readingStreak.js";

/**
 * «Tu día en NOTICIASE»: las 5 claves del día con su progreso de lectura y la racha
 * de días seguidos. Todo se guarda solo en el navegador del lector (sin cookies ni servidor).
 */
export default function DailyHub({ clusters }) {
  const { prefs } = useUserPrefs();
  const [streak, setStreak] = useState(null);

  useEffect(() => {
    setStreak(touchStreak());
  }, []);

  const { items, done, total } = useMemo(() => dailyProgress(clusters, prefs.readIds), [clusters, prefs.readIds]);
  if (total < 3) return null;
  const complete = done === total;
  const pct = Math.round((done / total) * 100);

  return (
    <section
      aria-labelledby="tu-dia-titulo"
      className="mb-7 rounded-xl border p-4 sm:p-5"
      style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", borderTop: "3px solid var(--brand-accent)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 id="tu-dia-titulo" className="font-display text-xl sm:text-2xl leading-tight" style={{ color: "var(--text-primary)" }}>
          Tu día: las {total} claves de hoy
        </h2>
        {streak && (
          <p
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase rounded-md border px-2.5 py-1"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
            title={`Tu mejor racha: ${streak.best} ${streak.best === 1 ? "día" : "días"}`}
          >
            <Flame className="w-3.5 h-3.5 text-[#f97316]" aria-hidden="true" />
            Racha: {streak.count} {streak.count === 1 ? "día" : "días seguidos"}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3 mb-3">
        <div
          className="flex-1 h-2 rounded-full overflow-hidden"
          style={{ backgroundColor: "var(--bg-elevated)" }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-label={`Has leído ${done} de ${total} claves de hoy`}
        >
          <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </div>
        <span className="font-mono text-xs font-bold shrink-0" style={{ color: "var(--text-secondary)" }}>
          {done}/{total} leídas
        </span>
      </div>

      <ol className="space-y-1.5">
        {items.map((c, idx) => (
          <li key={c.clusterId || c.leadId || idx}>
            <Link
              to={`/noticia/${c.leadId}`}
              className="flex items-start gap-2.5 rounded-md px-2 py-2 min-h-[44px] hover:opacity-85"
              style={{ color: c.read ? "var(--text-muted)" : "var(--text-primary)" }}
            >
              {c.read ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-brand mt-0.5" aria-hidden="true" />
              ) : (
                <Circle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
              )}
              <span className="text-[15px] leading-snug">
                <span className="sr-only">{c.read ? "Leída: " : "Pendiente: "}</span>
                {c.titulo}
                {Number(c.sourceCount) > 1 && (
                  <span className="font-mono text-[11px] ml-1.5" style={{ color: "var(--text-secondary)" }}>
                    · {c.sourceCount} medios
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <p className="mt-3 text-sm flex items-start gap-2" style={{ color: "var(--text-secondary)" }} role="status">
        {complete ? (
          <>
            <Trophy className="w-4 h-4 shrink-0 mt-0.5 text-[#f59e0b]" aria-hidden="true" />
            <span>
              <strong style={{ color: "var(--text-primary)" }}>¡Estás al día!</strong> Sigue con el{" "}
              <Link to="/resumen-expres" className="underline font-bold">Resumen en 3 minutos</Link> o con la{" "}
              <Link to="/ultima-hora" className="underline font-bold">Última hora</Link>.
            </span>
          </>
        ) : (
          <span>
            Te {total - done === 1 ? "falta 1 clave" : `faltan ${total - done} claves`} para estar al día. Tu progreso y tu racha se guardan solo en este navegador.
          </span>
        )}
      </p>
    </section>
  );
}
