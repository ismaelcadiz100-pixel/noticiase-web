import { useEffect, useMemo, useState } from "react";
import { safeUrl } from "../lib/textUtils.js";
import { fetchInsightsModel } from "../lib/newsApi.js";
import {
  HEADS, describeOutcome, describeTarget, expectedResult, featureVector, likelyScenario,
  predictHeads, probabilityBand, readVotes, saveVote, solutionOptions, storyState, tallyByKind,
} from "../lib/insights.js";

const pct = (p) => (p == null ? "—" : `${Math.round(p * 100)} %`);
const fmtH = (h) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${h < 10 ? h.toFixed(1).replace(".", ",") : Math.round(h)} h`);

/**
 * Análisis estadístico automático de cada noticia. Se calcula en el navegador con el modelo que
 * la web reentrena sola en cada actualización (insights-model.json). Solo usa medio, hora y sección.
 */
export function NewsInsights({ article, members }) {
  const [model, setModel] = useState(undefined);
  useEffect(() => {
    let alive = true;
    fetchInsightsModel().then((m) => { if (alive) setModel(m); });
    return () => { alive = false; };
  }, []);

  const [votes, setVotes] = useState(() => readVotes());
  const data = useMemo(() => {
    if (!article) return null;
    const now = Date.now();
    const list = (members?.length ? members : [article]).map((m) => ({
      id: m.id, fuente: m.fuente, titulo: m.titulo, enlace: m.enlace, ms: Date.parse(m.fecha_publicacion),
    })).filter((m) => Number.isFinite(m.ms));
    if (!list.length) return null;
    const state = storyState(list, now);
    const heads = model ? predictHeads(model, featureVector(state, article.categoria, now), article.categoria) : null;
    const outcome = describeOutcome(list, now);
    return { heads, outcome, scenario: heads ? likelyScenario(heads, outcome) : null, target: describeTarget(article) };
  }, [article, members, model]);

  if (!data) return null;
  const { heads, outcome, scenario, target } = data;
  const options = solutionOptions(target.kindId);
  const chosen = votes[article.id]?.option || null;
  const { tally, total } = tallyByKind(votes, target.kindId);
  const result = chosen ? expectedResult(chosen, { scenario, outcome }) : null;
  const reliable = model && HEADS.some((h) => model.metrics?.[h.id]?.reliable);

  return (
    <section
      className="mb-5 p-4 rounded-lg border space-y-3"
      style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
      aria-label="Análisis estadístico de la noticia"
      data-testid="news-insights"
    >
      <h2 className="font-mono text-[11px] font-bold uppercase tracking-wider text-brand">
        Análisis estadístico automático
      </h2>

      {outcome && (
        <div className="text-xs space-y-1" style={{ color: "var(--text-secondary)" }}>
          <p className="font-bold" style={{ color: "var(--text-primary)" }}>Qué ha pasado hasta ahora</p>
          <p>
            La publicó primero <strong>{outcome.firstFuente}</strong>. La recogen {outcome.outlets}{" "}
            {outcome.outlets === 1 ? "medio" : "medios"} ({outcome.articles} {outcome.articles === 1 ? "titular" : "titulares"})
            {outcome.outlets > 1 ? `, repartidos en ${fmtH(outcome.spreadH)}` : ""}. Último titular hace {fmtH(outcome.sinceLastH)}.
          </p>
          <p><strong>Estado de la cobertura:</strong> {outcome.state}.</p>
          {outcome.timeline.length > 1 && (
            <p>Compara cómo la cuenta cada medio (enlaces a sus webs):</p>
          )}
          {outcome.timeline.length > 1 && (
            <ul className="list-disc pl-5">
              {outcome.timeline.map((t) => (
                <li key={`${t.fuente}-${t.offsetMin}`}>
                  <span className="font-mono">{t.fuente}</span> ({t.offsetMin === 0 ? "primer titular" : `+${fmtH(t.offsetMin / 60)}`})
                  {t.titulo && /^https?:\/\//.test(t.enlace || "") && (
                    <>: <a href={safeUrl(t.enlace)} target="_blank" rel="noopener noreferrer" className="underline">{t.titulo}</a></>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="text-xs space-y-1" style={{ color: "var(--text-secondary)" }}>
        <p className="font-bold" style={{ color: "var(--text-primary)" }}>Lo más probable (red neuronal)</p>
        {model === undefined && <p>Calculando…</p>}
        {model === null && <p>El modelo se está actualizando; vuelve a mirar en unos minutos.</p>}
        {heads && !scenario && (
          <p>Aún no hay historial suficiente para estimarlo con fiabilidad; se recalcula solo en cada actualización.</p>
        )}
        {heads && scenario && (
          <>
            <p>
              <strong>{scenario.text}</strong> · probabilidad estimada {pct(scenario.p)} ({probabilityBand(scenario.p)}).
            </p>
            <ul className="list-disc pl-5">
              {HEADS.map((h) => (
                <li key={h.id}>
                  Que se sume algún medio nuevo {h.label}:{" "}
                  {heads[h.id].p == null
                    ? <strong>aún sin historial suficiente</strong>
                    : <><strong>{pct(heads[h.id].p)}</strong>{heads[h.id].base != null && <> (media de su sección: {pct(heads[h.id].base)})</>}</>}
                </li>
              ))}
            </ul>
            <p style={{ color: "var(--text-muted)" }}>
              {reliable
                ? `Modelo reentrenado ${new Date(model.trainedAt).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })} con ${model.stories.toLocaleString("es-ES")} historias de los últimos ${model.windowDays || 7} días; acierto medido en datos que no vio al entrenar: ${model.metrics.h6?.auc != null ? `AUC ${model.metrics.h6.auc.toFixed(2).replace(".", ",")}${model.metrics.h24?.auc != null ? ` a 6 h y ${model.metrics.h24.auc.toFixed(2).replace(".", ",")} a 24 h` : ""} (0,5 sería azar)` : "n/d"}.`
                : "Con los datos actuales el modelo aún no mejora a la tasa histórica de la sección, así que se muestra esa tasa como referencia."}
            </p>
          </>
        )}
      </div>

      <div className="text-xs space-y-1" style={{ color: "var(--text-secondary)" }}>
        <p className="font-bold" style={{ color: "var(--text-primary)" }}>Objetivo y a quién va dirigida (orientativo)</p>
        <p><strong>Tipo:</strong> {target.kind}. <strong>Objetivo habitual:</strong> {target.goal}.</p>
        <p><strong>Para qué te sirve:</strong> {target.purpose}</p>
        <p><strong>Público probable:</strong> {target.audience}.</p>
      </div>

      <div className="text-xs space-y-2" style={{ color: "var(--text-secondary)" }} data-testid="manual-analysis">
        <p className="font-bold" style={{ color: "var(--text-primary)" }}>Análisis manual: tú eliges</p>
        <p><strong>Problema (orientativo):</strong> {target.problem}</p>
        <p id={`sol-${article.id}`}><strong>¿Qué prefieres que pase con esta noticia?</strong> Pulsa una opción:</p>
        <div role="group" aria-labelledby={`sol-${article.id}`} className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={chosen === o.id}
              onClick={() => setVotes(saveVote(article.id, o.id, target.kindId))}
              className="text-left px-3 py-2 min-h-[44px] rounded-md border text-xs"
              style={{
                borderColor: chosen === o.id ? "var(--brand-accent)" : "var(--border-subtle)",
                backgroundColor: chosen === o.id ? "var(--bg-card)" : "transparent",
                color: "var(--text-primary)",
                fontWeight: chosen === o.id ? 700 : 500,
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
        {result && (
          <div className="space-y-1" role="status" aria-live="polite">
            <p className="font-bold" style={{ color: "var(--text-primary)" }}>Resultado esperado con tu elección</p>
            {result.escenario && <p><strong>Escenario de cobertura más probable:</strong> {result.escenario}.</p>}
            <p>{result.cobertura}. {result.opcion}</p>
            <p>{result.auto}</p>
            <p style={{ color: "var(--text-muted)" }}>
              Tus votos en noticias de este tipo ({target.kindId}): {total}
              {total > 0 && ` · ${options.filter((o) => tally[o.id]).map((o) => `${o.label.split(" ").slice(0, 3).join(" ")}… ${tally[o.id]}`).join(" · ")}`}.
              Tu voto se guarda solo en este dispositivo; aún no hay recuento entre lectores.
            </p>
          </div>
        )}
      </div>

      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
        Estimación estadística automática basada solo en medio, hora y sección de los titulares. Mide cuánta cobertura
        puede tener una noticia, no predice hechos reales ni sustituye a la información verificada de la fuente original.
      </p>
    </section>
  );
}
