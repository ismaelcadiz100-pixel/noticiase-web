import { useState, useEffect } from "react";
import { Coffee, Heart, Star, Download, Radio, Share2, Check, X } from "lucide-react";
import { SITE_CONFIG, getPayPalDonateUrl } from "../config/site.js";

export function CoffeeDonateInline({ compact = false }) {
  const [pwaPrompt, setPwaPrompt] = useState(
    () => (typeof window !== "undefined" ? window.__noticiasePwaPrompt || null : null)
  );
  const [isInstalled, setIsInstalled] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(
      window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator?.standalone
    );
  });
  const [showFollowHelp, setShowFollowHelp] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);

  useEffect(() => {
    const syncPrompt = () => setPwaPrompt(window.__noticiasePwaPrompt || null);
    const onInstalled = () => {
      setPwaPrompt(null);
      setIsInstalled(true);
      setShowFollowHelp(false);
    };
    window.addEventListener("noticiase-pwa-ready", syncPrompt);
    window.addEventListener("noticiase-pwa-installed", onInstalled);
    return () => {
      window.removeEventListener("noticiase-pwa-ready", syncPrompt);
      window.removeEventListener("noticiase-pwa-installed", onInstalled);
    };
  }, []);

  async function handleInstallClick() {
    if (pwaPrompt) {
      try {
        await pwaPrompt.prompt();
        const choice = await pwaPrompt.userChoice;
        if (choice?.outcome === "accepted") {
          window.__noticiasePwaPrompt = null;
          setPwaPrompt(null);
        }
        return;
      } catch {}
    }
    setShowFollowHelp((v) => !v);
  }

  async function handleSharePortal() {
    const shareUrl = SITE_CONFIG.baseUrl || "https://noticiase.xyz";
    try {
      if (navigator.share) {
        await navigator.share({
          title: "NOTICIASE 24 H · La Corredera de Noticias",
          text: "Noticias en tiempo real de España y el mundo en 26 secciones sin muros de pago.",
          url: shareUrl,
        });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setSharedOk(true);
        setTimeout(() => setSharedOk(false), 2500);
      }
    } catch {}
  }

  const donateHref = getPayPalDonateUrl();
  const stripeHref = (SITE_CONFIG.stripeDonateUrl || "").trim();

  if (compact) {
    return (
      <a
        href={stripeHref || donateHref}
        target="_blank"
        rel="noopener noreferrer"
        data-paypal-hosted-button-id={SITE_CONFIG.paypalHostedButtonId}
        className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] shrink-0 whitespace-nowrap rounded-md font-mono text-[11px] font-bold uppercase tracking-wider bg-[#0070ba] text-white hover:brightness-105 transition-all shadow-xs"
        aria-label="Apoyar con un café"
      >
        <Coffee className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="sm:hidden">Café</span>
        <span className="hidden sm:inline">Donar Café</span>
      </a>
    );
  }

  return (
    <section
      id="donate-button-container"
      aria-label="Instalar aplicación, seguir en Google y donar para un café"
      className="rounded-xl border p-5 sm:p-6 my-6 space-y-4"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        borderLeft: "4px solid #0070ba",
      }}
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-lg bg-[#0070ba]/15 text-[#0070ba] flex items-center justify-center shrink-0">
            <Coffee className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest font-bold text-[#0070ba] flex items-center gap-1">
              <Heart className="w-3 h-3" aria-hidden="true" /> NOTICIASE 24 H · Lectura abierta, App y Café Voluntario
            </p>
            <h3 className="font-display text-2xl sm:text-3xl tracking-wide leading-tight mt-0.5">
              ¿Te resulta útil NOTICIASE 24 H? Apoya el proyecto o instala la App
            </h3>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              Portal gratuito sin muros de pago. Puedes apoyar voluntariamente el proyecto mediante PayPal; el importe disponible se mostrará en el propio servicio antes de confirmar la aportación.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-md bg-brand text-white font-mono text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Instalar App</span>
              </button>
            )}

            <div
              google-favorites-btn=""
              data-label="source"
              data-lang="es"
              className="inline-flex"
            >
              <a
                href={SITE_CONFIG.googleFavoritesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold hover:opacity-90 transition-all"
                style={{
                  borderColor: "var(--brand-accent)",
                  color: "var(--brand-accent)",
                  backgroundColor: "color-mix(in srgb, var(--brand-accent) 10%, transparent)",
                }}
              >
                <Star className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Favorito en Google</span>
              </a>
            </div>

            <a
              href="/feed-express.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold hover:opacity-85 transition-opacity"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
              aria-label="Suscribirse al Feed RSS de NOTICIASE"
            >
              <Radio className="w-3.5 h-3.5 text-[#f97316] shrink-0" aria-hidden="true" />
              <span>Boletín RSS</span>
            </a>

            <button
              type="button"
              onClick={handleSharePortal}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold hover:opacity-85 transition-opacity cursor-pointer"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
              aria-label="Compartir NOTICIASE"
            >
              {sharedOk ? (
                <>
                  <Check className="w-3.5 h-3.5 text-green-500 shrink-0" aria-hidden="true" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Compartir</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stripeHref && (
              <a
                href={stripeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md font-mono text-xs font-bold uppercase tracking-wider bg-[#635bff] text-white hover:brightness-105 active:scale-95 transition-all shadow-xs"
              >
                <Coffee className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Tarjeta / Bizum · aportar</span>
              </a>
            )}
            <a
              id="donate-button"
              href={donateHref}
              target="_blank"
              rel="noopener noreferrer"
              data-paypal-hosted-button-id={SITE_CONFIG.paypalHostedButtonId}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md font-mono text-xs font-bold uppercase tracking-wider bg-[#ffc439] text-[#003087] hover:brightness-95 active:scale-95 transition-all shadow-xs"
              title="PayPal - Forma segura de apoyar NOTICIASE"
              aria-label="Apoyar Noticiase mediante PayPal"
            >
              <Coffee className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Apoyar mediante PayPal</span>
            </a>
          </div>
        </div>
      </div>

      {showFollowHelp && (
        <div
          className="rounded-lg border p-3.5 text-xs flex items-start justify-between gap-3"
          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
        >
          <div className="space-y-1" style={{ color: "var(--text-secondary)" }}>
            <p className="font-mono font-bold" style={{ color: "var(--text-primary)" }}>
              Cómo añadir NOTICIASE 24 H a la pantalla de inicio de tu móvil:
            </p>
            <p>
              • <strong>Android (Chrome / Brave / Edge):</strong> toca el menú <strong>⋮</strong> arriba a la derecha y
              pulsa <strong>«Instalar aplicación»</strong> o <strong>«Añadir a pantalla de inicio»</strong>.
            </p>
            <p>
              • <strong>iPhone / iPad (Safari):</strong> toca el botón <strong>Compartir</strong> abajo y selecciona{" "}
              <strong>«Añadir a pantalla de inicio»</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFollowHelp(false)}
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
            aria-label="Cerrar ayuda de instalación"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </section>
  );
}
