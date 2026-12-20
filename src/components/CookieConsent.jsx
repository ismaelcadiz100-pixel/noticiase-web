import { useState, useEffect, useRef } from "react";
import { Link } from "react-router";
import { ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { useConsent } from "../context/ConsentContext.jsx";
import { adsenseEnabled } from "../lib/adsense.js";

// Con AdSense activo, el consentimiento de publicidad lo pide el aviso de Google (CMP certificada TCF).
const GOOGLE_ADS_CMP = adsenseEnabled();

export function CookieConsent() {
  const { consent, acceptAll, rejectAll, saveCustom, showModal, setShowModal } = useConsent();
  const [analytics, setAnalytics] = useState(false);
  const [ads, setAds] = useState(false);
  const dialogRef = useRef(null);
  const rejectRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (consent) {
      setAnalytics(Boolean(consent.analytics));
      setAds(Boolean(consent.ads));
    }
  }, [consent, showModal]);

  const visible = consent === null || showModal;

  useEffect(() => {
    if (!visible) {
      previousFocusRef.current?.focus?.();
      previousFocusRef.current = null;
      return;
    }
    if (!previousFocusRef.current) previousFocusRef.current = document.activeElement;
    // Solo se mueve el foco cuando el panel se abre a propósito; en la primera visita se deja leer la página.
    if (consent !== null) {
      const focusTarget = rejectRef.current || dialogRef.current;
      focusTarget?.focus?.();
    }

    const onKey = (event) => {
      // En la primera visita el aviso no bloquea la página: no se atrapa el teclado.
      if (consent === null) return;
      if (event.key === "Escape") {
        if (consent !== null && showModal) setShowModal(false);
        event.preventDefault();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...(dialogRef.current?.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ) || [])].filter((el) => el.getAttribute("aria-hidden") !== "true");
      if (!focusable.length) {
        event.preventDefault();
        dialogRef.current?.focus?.();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [visible, consent, showModal, setShowModal]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal={consent === null ? "false" : "true"}
      aria-label="Configuración de privacidad y cookies"
      aria-describedby="cookie-consent-description"
      tabIndex={-1}
      ref={dialogRef}
      className={
        consent === null
          ? "fixed inset-x-0 bottom-0 z-[80] flex items-end justify-center p-3 sm:p-5 pb-safe pointer-events-none"
          : "fixed inset-0 z-[80] flex items-end justify-center p-3 sm:p-5 pb-safe bg-black/55 backdrop-blur-xs"
      }
    >
      <div
        className="pointer-events-auto max-w-3xl max-h-[88dvh] overflow-y-auto mx-auto rounded-xl border shadow-2xl p-3.5 sm:p-5"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
          color: "var(--text-primary)",
        }}
      >
        <div className="flex items-start justify-between gap-3 mb-2 sm:mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand shrink-0" aria-hidden="true" />
            <h2 className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider">
              Privacidad y Cookies (RGPD / AEPD)
            </h2>
          </div>
          {consent !== null && (
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Cerrar configuración"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <p id="cookie-consent-description" className="text-xs sm:text-sm leading-relaxed mb-3 sm:mb-4" style={{ color: "var(--text-secondary)" }}>
          Las cookies técnicas permiten las funciones esenciales y no requieren esta elección. Solo activaremos
          {GOOGLE_ADS_CMP ? (
            <><strong> analítica</strong> si la aceptas; la publicidad de Google te la pregunta su propio aviso. Puedes</>
          ) : (
            <><strong> analítica</strong> y <strong>publicidad</strong> si las aceptas. Puedes rechazar ambas o elegirlas
          por separado; </>
          )}cambiar tu decisión después es posible desde la configuración de cookies.{" "}
          <Link to="/cookies" className="underline text-brand">
            Ver política de cookies
          </Link>
          .
        </p>

        {showModal && (
          <div
            className="mb-4 p-3 rounded-lg border space-y-3 text-xs"
            style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
          >
            <label className="flex items-center justify-between gap-3 cursor-not-allowed opacity-80">
              <span>
                <strong>Técnicas esenciales</strong> — Siempre activas (tema, Mi Corredera, noticias guardadas).
              </span>
              <input type="checkbox" checked disabled className="accent-[var(--brand-accent)]" />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span>
                <strong>Analítica y rendimiento (Google Analytics 4 + Web Vitals)</strong> — Medición de audiencia y métricas técnicas de rendimiento; solo se activa con tu elección expresa.
              </span>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                className="accent-[var(--brand-accent)] w-4 h-4"
              />
            </label>
            {GOOGLE_ADS_CMP ? (
              <p>
                <strong>Publicidad</strong> — Los anuncios de Google AdSense, rotulados como publicidad, piden tu consentimiento en el aviso de privacidad de Google, que aparece aparte.
              </p>
            ) : (
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span>
                  <strong>Publicidad</strong> — La web puede mostrar anuncios de terceros, rotulados como publicidad. Solo se cargan si aceptas esta categoría.
                </span>
                <input
                  type="checkbox"
                  checked={ads}
                  onChange={(e) => setAds(e.target.checked)}
                  className="accent-[var(--brand-accent)] w-4 h-4"
                />
              </label>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center justify-end gap-2">
          <button
            ref={rejectRef}
            type="button"
            onClick={rejectAll}
            className="flex-1 px-4 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider transition-opacity hover:opacity-85 cursor-pointer"
            style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)", backgroundColor: "color-mix(in srgb, var(--brand-accent) 9%, transparent)" }}
          >
            Rechazar todo
          </button>
          {showModal ? (
            <button
              type="button"
              onClick={() => saveCustom(analytics, ads)}
              className="flex-1 px-4 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider transition-opacity hover:opacity-85 cursor-pointer"
              style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)", backgroundColor: "color-mix(in srgb, var(--brand-accent) 9%, transparent)" }}
            >
              Guardar selección
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="col-span-2 order-last sm:order-none px-4 py-2 sm:py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-85 cursor-pointer"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Configurar
            </button>
          )}
          <button
            type="button"
            onClick={acceptAll}
            className="flex-1 px-5 py-2.5 min-h-[44px] rounded-md border font-mono text-xs font-bold uppercase tracking-wider transition-opacity hover:opacity-90 cursor-pointer"
            style={{ borderColor: "var(--brand-accent)", color: "var(--brand-accent)", backgroundColor: "color-mix(in srgb, var(--brand-accent) 9%, transparent)" }}
          >
            Aceptar todo
          </button>
        </div>
      </div>
    </div>
  );
}
