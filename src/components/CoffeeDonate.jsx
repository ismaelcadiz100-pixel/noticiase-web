import { useState, useEffect, useId } from "react";
import { Coffee, Heart, Star, Download, Radio, Share2, Check, X } from "lucide-react";
import { SITE_CONFIG, getPayPalDonateUrl } from "../config/site.js";
import PayPalDonateButton from "./PayPalDonateButton.jsx";

export function CoffeeDonateInline({ compact = false }) {
  const reactId = useId().replace(/:/g, "");
  const donateContainerId = `donate-button-container-${reactId}`;
  const donateButtonId = `donate-button-${reactId}`;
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
  const [paypalSdkReady, setPaypalSdkReady] = useState(false);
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
          text: "Noticias de España y el mundo mediante fuentes identificadas, acceso abierto.",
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

  const donationsEnabled = SITE_CONFIG.paypalDonationsEnabled === true;
  const donateHref = donationsEnabled ? getPayPalDonateUrl() : null;

  if (compact) {
    return (
      <>
        {donationsEnabled ? (
          <a
            href={donateHref}
            target="_blank"
            rel="noopener noreferrer"
            data-paypal-hosted-button-id={SITE_CONFIG.paypalHostedButtonId}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] shrink-0 whitespace-nowrap rounded-md font-mono text-[11px] font-bold uppercase tracking-wider bg-[#0070ba] text-white hover:brightness-105 transition-all shadow-xs"
            aria-label="Donar para un café con PayPal; eliges el importe en PayPal antes de confirmar"
          >
            <Coffee className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Donar para un café</span>
          </a>
        ) : (
          <span
            role="status"
            aria-disabled="true"
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] shrink-0 whitespace-nowrap rounded-md border font-mono text-[11px] font-bold uppercase tracking-wider"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
          >
            <Coffee className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Apoyo temporalmente pausado</span>
          </span>
        )}
      </>
    );
  }

  return (
    <section
      id={donateContainerId}
      data-donate-container="true"
      aria-label="Instalar aplicación, seguir y compartir NOTICIASE"
      className="@container rounded-xl border p-5 sm:p-6 my-6 space-y-4"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-subtle)",
        borderLeft: "4px solid #0070ba",
      }}
    >
      <div className="flex flex-col @4xl:flex-row @4xl:items-center @4xl:justify-between gap-5">
        <div className="flex items-start gap-3 min-w-0 @4xl:max-w-md">
          <div className="w-11 h-11 rounded-lg bg-[#0070ba]/15 text-[#0070ba] flex items-center justify-center shrink-0">
            <Coffee className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest font-bold text-[#0070ba] flex items-center gap-1">
              <Heart className="w-3 h-3" aria-hidden="true" /> NOTICIASE 24 H · Lectura abierta y proyecto independiente
            </p>
            <h2 className="font-display text-2xl sm:text-3xl tracking-wide leading-tight mt-0.5">
              ¿Te resulta útil NOTICIASE 24 H? Instala la App y comparte el proyecto
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              {donationsEnabled
                ? "Portal gratuito sin muros de pago. Si te resulta útil, puedes invitarnos a un café con una aportación voluntaria por PayPal."
                : "Portal gratuito sin muros de pago. La opción de aportaciones está temporalmente pausada; puedes seguir leyendo, suscribirte al RSS y compartir el proyecto."}
            </p>
          </div>
        </div>

        <div className="flex flex-col @xl:flex-row @xl:flex-wrap gap-2.5 @4xl:shrink-0">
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
              aria-label="Boletín RSS: suscribirse al feed de NOTICIASE"
            >
              <Radio className="w-3.5 h-3.5 text-[#f97316] shrink-0" aria-hidden="true" />
              <span>Boletín RSS</span>
            </a>

            {[
              ["Telegram", SITE_CONFIG.telegramChannelUrl],
              ["WhatsApp", SITE_CONFIG.whatsappChannelUrl],
              ["Bluesky", SITE_CONFIG.blueskyProfileUrl],
            ]
              .filter(([, url]) => url)
              .map(([name, url]) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold hover:opacity-85 transition-opacity"
                  style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
                  aria-label={`Seguir NOTICIASE en ${name}`}
                >
                  <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{name}</span>
                </a>
              ))}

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
            {donationsEnabled ? (
              <>
              <PayPalDonateButton onReady={() => setPaypalSdkReady(true)} />
              <a
                id={donateButtonId}
                href={donateHref}
                target="_blank"
                rel="noopener noreferrer"
                data-paypal-hosted-button-id={SITE_CONFIG.paypalHostedButtonId}
                hidden={paypalSdkReady}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md font-mono text-xs font-bold uppercase tracking-wider bg-[#ffc439] text-[#003087] hover:brightness-95 active:scale-95 transition-all shadow-xs"
                title="PayPal - Forma segura de apoyar NOTICIASE"
                aria-label="Donar para un café a Noticiase con PayPal; eliges el importe en PayPal antes de confirmar"
              >
                <Coffee className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Donar para un café</span>
              </a>
              </>
            ) : (
              <span
                id={donateButtonId}
                role="status"
                aria-disabled="true"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider"
                style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
              >
                <Coffee className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Aportaciones temporalmente pausadas</span>
              </span>
            )}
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
