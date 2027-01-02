import { useEffect, useState, useRef } from "react";
import { Link } from "react-router";
import {
  Zap, Clock, Volume2, Pause, Play, Square, Copy, Check, ExternalLink, Radio, ArrowRight,
} from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import AmazonBlock from "../components/AmazonBlock.jsx";
import { CoffeeDonateInline } from "../components/CoffeeDonate.jsx";
import { SpainUtilitiesStrip } from "../components/SpainUtilitiesStrip.jsx";
import { fetchExpressBriefing } from "../lib/newsApi.js";
import { applySectionSEO } from "../lib/seo.js";
import { safeUrl } from "../lib/textUtils.js";
import { createChunkedSpeaker, isTtsSupported } from "../lib/tts.js";
import { VoiceControls } from "../components/VoiceControls.jsx";
import { useUserPrefs } from "../context/UserPrefsContext.jsx";

export default function ResumenExpres() {
  const { notify } = useUserPrefs();
  const [briefing, setBriefing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedWa, setCopiedWa] = useState(false);
  const [ttsState, setTtsState] = useState("idle");
  const speakerRef = useRef(null);

  const briefingUpdatedAtMs = Date.parse(briefing?.updatedAt || "");
  const briefingAgeMs = Date.now() - briefingUpdatedAtMs;
  const checkedAtMs = Date.parse(briefing?.freshness?.lastCheckedAt || "");
  const checkedAgeMs = Date.now() - checkedAtMs;
  const briefingFresh = Number.isFinite(briefingUpdatedAtMs) && briefingAgeMs >= -5 * 60 * 1000 && briefingAgeMs <= 12 * 60 * 60 * 1000
    && Number.isFinite(checkedAtMs) && checkedAgeMs >= -5 * 60 * 1000 && checkedAgeMs <= 12 * 60 * 60 * 1000
    && briefing?.freshness?.stale === false && Number(briefing?.freshness?.freshArticlesCount) >= 5
    && Array.isArray(briefing?.stories) && briefing.stories.length >= 5;

  useEffect(() => {
    window.scrollTo(0, 0);
    applySectionSEO({
      title: "Resumen Diario Exprés en 3 Minutos — Consenso en Prensa y Fuentes Oficiales | NOTICIASE 24 H",
      description: "Las noticias de mayor consenso en la prensa española y un panel de indicadores oficiales que solo muestra cifras tras superar una comprobación automática reciente.",
      path: "/resumen-expres",
      section: "Resumen Diario Exprés",
      ogImage: "/og/resumen-expres.png",
    });

    speakerRef.current = createChunkedSpeaker({ onStateChange: ({ state }) => setTtsState(state) });
    const ctrl = new AbortController();
    fetchExpressBriefing({ signal: ctrl.signal })
      .then((d) => setBriefing(d))
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => {
      ctrl.abort();
      speakerRef.current?.stop();
    };
  }, []);

  function handleSpeak() {
    if (!briefing || !briefingFresh || !isTtsSupported()) return;
    if (ttsState === "playing") speakerRef.current?.pause();
    else if (ttsState === "paused") speakerRef.current?.resume();
    else {
      const kpis = briefing.kpis || {};
      const verifiedFigures = [
        kpis.pvpcAvg != null ? `Precio medio PVPC comprobado: ${kpis.pvpcAvg} euros por kilovatio hora` : null,
        kpis.g95Avg != null ? `Gasolina 95 comprobada: ${kpis.g95Avg} euros por litro` : null,
        kpis.euribor12m != null ? `Euríbor a doce meses comprobado: ${kpis.euribor12m} por ciento` : null,
      ].filter(Boolean).join(". ");
      const intro = `Resumen Diario Exprés de NOTICIASE 24 H. ${briefing.edition}. ${verifiedFigures || "Los indicadores oficiales están pendientes de comprobación automática y no se comunican cifras almacenadas."}.`;
      const body = (briefing.stories || [])
        .map((s) => `~ Tema ${s.rank}, confirmado por ${s.sourceCount} medios.\n# ${s.titulo}.\n${s.resumen}`)
        .join("\n");
      speakerRef.current?.start(`${intro}\n${body}`, { lang: "es" });
    }
  }

  async function handleCopyWhatsApp() {
    if (!briefingFresh || !briefing?.whatsappText) return;
    try {
      await navigator.clipboard.writeText(briefing.whatsappText);
      setCopiedWa(true);
      notify("Edición formateada copiada para WhatsApp / Telegram", "ok");
      setTimeout(() => setCopiedWa(false), 2600);
    } catch {}
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main id="contenido-principal" className="flex-1 max-w-4xl w-full mx-auto px-4 py-7 space-y-6">
        <div
          className="rounded-xl border p-5 sm:p-7 space-y-4"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            borderTop: "4px solid var(--brand-accent)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xs bg-brand text-white font-bold uppercase">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" /> Edición Curada Multi-Fuente
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
              <Clock className="w-3.5 h-3.5" aria-hidden="true" /> Lectura en {briefing?.readingTime || "3 min"}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl leading-none tracking-wide">
            NOTICIASE 24 H · RESUMEN DIARIO EXPRÉS
          </h1>
          <p className="text-sm sm:text-base" style={{ color: "var(--text-secondary)" }}>
            {briefingFresh ? briefing?.edition : "Edición caducada · pendiente de renovación"} · {briefing?.author || "Redacción NOTICIASE 24 H"}. Las historias con mayor consenso entre cabeceras españolas; los indicadores oficiales solo se incluyen cuando superan una comprobación automática reciente.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {isTtsSupported() && briefingFresh && (
              <>
                <button
                  type="button"
                  onClick={handleSpeak}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase cursor-pointer hover:opacity-90"
                >
                  {ttsState === "playing" ? (
                    <Pause className="w-4 h-4" />
                  ) : ttsState === "paused" ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  <span>
                    {ttsState === "playing"
                      ? "Pausar audio"
                      : ttsState === "paused"
                        ? "Reanudar audio"
                        : "Escuchar en 3 min"}
                  </span>
                </button>
                {ttsState !== "idle" && <VoiceControls onChange={() => speakerRef.current?.refresh()} />}
                {ttsState !== "idle" && (
                  <button
                    type="button"
                    onClick={() => speakerRef.current?.stop()}
                    aria-label="Detener audio"
                    className="p-2.5 rounded-md border cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <Square className="w-4 h-4" />
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={handleCopyWhatsApp}
              disabled={!briefingFresh}
              title={!briefingFresh ? "Edición caducada; espera una nueva actualización validada" : undefined}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-md border border-[#25D366] text-[#25D366] font-mono text-xs font-bold cursor-pointer hover:opacity-85"
            >
              {copiedWa ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedWa ? "¡Edición copiada!" : "Copiar para Canal WhatsApp"}</span>
            </button>

            <a
              href="/feed-express.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-md border font-mono text-xs font-bold hover:opacity-85"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <Radio className="w-3.5 h-3.5 text-[#f97316]" aria-hidden="true" />
              <span>RSS Boletín Diario</span>
            </a>
          </div>
        </div>

        <SpainUtilitiesStrip dailyKpis={briefing?.kpis} />

        {!loading && briefing && !briefingFresh && (
          <div role="status" className="rounded-xl border p-4 text-sm" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
            <strong>Edición no vigente.</strong> El último resumen guardado supera la ventana de seis horas o no contiene datos suficientes. No se muestran sus noticias, no se reproduce su audio ni se comparte su texto hasta generar una edición reciente y validada.
          </div>
        )}

        {loading ? (
          <div className="h-64 rounded-xl border animate-pulse" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }} />
        ) : (
          <div className="space-y-4">
            {(briefingFresh ? briefing?.stories || [] : []).map((st) => (
              <article
                key={st.clusterId}
                className="rounded-xl border p-5 space-y-3"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  borderLeft: "4px solid var(--brand-accent)",
                }}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="font-bold text-brand uppercase">
                    CLAVE 0{st.rank} · CONSENSO EN {st.sourceCount} MEDIOS
                  </span>
                  <Link to={`/noticia/${st.leadId}`} className="hover:underline inline-flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                    Ver ficha <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <h2 className="font-display text-2xl sm:text-3xl leading-tight tracking-wide">
                  {st.titulo}
                </h2>
                <p className="reader-prose" style={{ color: "var(--text-secondary)" }}>
                  {st.resumen}
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span style={{ color: "var(--text-muted)" }}>Fuentes contrastadas:</span>
                  {(st.sources || []).map((src) => (
                    <a
                      key={src.id}
                      href={safeUrl(src.enlace)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border hover:opacity-85"
                      style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                    >
                      <span>{src.fuente}</span>
                      <ExternalLink className="w-3 h-3 opacity-70" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}

        <section
          id="boletin"
          className="rounded-xl border p-5 space-y-2"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
            Boletín Diario Automático y Sindicación Abierta
          </h2>
          <p className="text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
            Puedes seguir esta edición matinal y vespertina en cualquier lector RSS o automatización de correo mediante nuestro canal dedicado{" "}
            <a href="/feed-express.xml" target="_blank" rel="noopener noreferrer" className="underline font-mono font-bold text-brand">
              /feed-express.xml
            </a>
            , así como consultar nuestras guías a fondo en{" "}
            <Link to="/actualidad" className="underline font-bold text-brand">
              Redacción Propia
            </Link>
            .
          </p>
        </section>

        <CoffeeDonateInline />
      <AmazonBlock promo="pruebaPrimero" />
      </main>

      <Footer />
    </div>
  );
}
