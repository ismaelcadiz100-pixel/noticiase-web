import { useEffect, useRef, useState } from "react";
import { SITE_CONFIG } from "../config/site.js";

const SDK_SRC = "https://www.paypalobjects.com/donate/sdk/donate-sdk.js";

function loadSdk() {
  if (window.PayPal?.Donation?.Button) return Promise.resolve();
  const existing = document.getElementById("paypal-donate-sdk");
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", resolve, { once: true });
      existing.addEventListener("error", reject, { once: true });
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = "paypal-donate-sdk";
    script.src = SDK_SRC;
    script.charset = "UTF-8";
    script.async = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

/**
 * Botón oficial «Donar con PayPal» (importe fijo de 1 € configurado en el botón alojado de PayPal).
 * El SDK de PayPal solo se pide cuando el botón se acerca a la pantalla; si no carga, el enlace de respaldo sigue funcionando.
 * Llama a onReady cuando el botón oficial ya se ha pintado.
 */
export default function PayPalDonateButton({ onReady }) {
  const box = useRef(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !box.current) return undefined;
    let cancelled = false;
    loadSdk()
      .then(() => {
        if (cancelled || !box.current || box.current.childElementCount > 0) return;
        const target = document.createElement("div");
        target.id = "donate-button";
        box.current.appendChild(target);
        window.PayPal.Donation.Button({
          env: "production",
          hosted_button_id: SITE_CONFIG.paypalHostedButtonId,
          image: {
            src: "https://www.paypalobjects.com/es_ES/ES/i/btn/btn_donateCC_LG.gif",
            alt: "Botón Donar con PayPal",
            title: "PayPal - La forma más segura y fácil de pagar online",
          },
        }).render("#donate-button");
        onReady?.();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [near, onReady]);

  return <div ref={box} id="donate-button-container" className="min-h-[44px] flex items-center" />;
}
