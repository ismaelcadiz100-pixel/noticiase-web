import { useEffect } from "react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { SITE_CONFIG } from "../config/site.js";
import { useConsent } from "../context/ConsentContext.jsx";
import { applySectionSEO } from "../lib/seo.js";

export default function Legal() {
  const { openPreferences } = useConsent();

  useEffect(() => {
    window.scrollTo(0, 0);
    applySectionSEO({
      title: "Aviso Legal, Política Editorial y Cookies | NOTICIASE",
      description: "Aviso legal (LSSICE), política editorial, transparencia técnica, correcciones, propiedad intelectual y cookies (AEPD) de NOTICIASE.",
      path: "/aviso-legal",
      section: "Aviso Legal",
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main id="contenido-principal" className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide mb-2">
            AVISO LEGAL, POLÍTICA EDITORIAL Y PRIVACIDAD
          </h1>
          <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
            Última actualización: diciembre de 2026 · LSSICE (Ley 34/2002), LPI, LOPDGDD y RGPD (UE)
          </p>
        </div>

        <section
          id="quienes-somos"
          className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#c8102e]">
            1. Quiénes somos, titularidad e independencia editorial
          </h2>
          <p>
            Responsable y dirección editorial: <strong>{SITE_CONFIG.owner}</strong> · Contacto oficial:{" "}
            <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-[#c8102e]">
              {SITE_CONFIG.email}
            </a>
            .
          </p>
          <p style={{ color: "var(--text-secondary)" }}>
            <strong>NOTICIASE</strong> (La Corredera de Noticias) es una plataforma informativa independiente en tiempo
            real operada desde España. No pertenece, no representa ni mantiene afiliación institucional con el Centro
            Criptológico Nacional (CCN-CERT), el Centro Nacional de Inteligencia (CNI) ni con los medios enlazados.
          </p>
        </section>

        <section
          id="politica-editorial"
          className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#c8102e]">
            2. Política editorial, transparencia de automatización y correcciones (48 h)
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            La selección de fuentes públicas se rige por criterios de pluralidad, relevancia informativa y verificación
            técnica. El motor autónomo clasifica temáticamente y deduplica titulares cada 30 minutos mediante reglas
            algorítmicas deterministas sin inventar ni alterar hechos mediante IA generativa no supervisada.
          </p>
          <p style={{ color: "var(--text-secondary)" }}>
            <strong>Compromiso de rectificación y retirada:</strong> Cualquier lector o editor que detecte un enlace
            erróneo, desactualizado o desea solicitar su exclusión puede escribir a{" "}
            <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-[#c8102e]">
              {SITE_CONFIG.email}
            </a>
            , con revisión y respuesta garantizadas en menos de <strong>48 horas hábiles</strong>.
          </p>
        </section>

        <section
          id="propiedad-intelectual"
          className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#c8102e]">
            3. Propiedad intelectual y enlace directo al medio original
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            Conforme a los artículos 32 y 129 bis del Texto Refundido de la Ley de Propiedad Intelectual (RDL 24/2021),
            NOTICIASE muestra exclusivamente el titular identificativo, un extracto muy breve (máximo 280 caracteres),
            la atribución clara al medio de origen y un hiperenlace directo a la publicación original para su lectura
            íntegra. No copia ni reproduce artículos completos.
          </p>
        </section>

        <section
          id="cookies"
          className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#c8102e]">
            4. Almacenamiento local y cookies (RGPD / Guía AEPD)
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            En cumplimiento del art. 22.2 de la LSSICE y la Guía de Cookies de la AEPD, NOTICIASE{" "}
            <strong>bloquea cualquier script analítico o publicitario hasta obtener tu consentimiento previo</strong>:
          </p>
          <ul className="list-disc pl-5 space-y-1.5" style={{ color: "var(--text-secondary)" }}>
            <li>
              <strong>Almacenamiento técnico local (exento):</strong> guarda solo en tu navegador tu tema de lectura,
              tamaño tipográfico, secciones favoritas, medios silenciados y noticias guardadas.
            </li>
            <li>
              <strong>Analítica y patrocinios opcionales:</strong> únicamente se cargan si pulsas «Aceptar» o los
              activas expresamente en el panel de configuración.
            </li>
          </ul>
          <button
            type="button"
            onClick={openPreferences}
            className="mt-2 px-4 py-2 rounded-md bg-[#c8102e] text-white font-mono text-xs font-bold uppercase cursor-pointer"
          >
            Configurar mis preferencias de cookies
          </button>
        </section>

        <section
          className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#c8102e]">
            5. Apoyo voluntario y ejercicio de derechos RGPD
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            Las aportaciones voluntarias («Invítame a un café») se procesan externamente en la pasarela cifrada de{" "}
            <strong>PayPal</strong> sin que NOTICIASE almacene datos financieros. Puedes ejercer tus derechos de acceso,
            rectificación, supresión y oposición en{" "}
            <a href={`mailto:${SITE_CONFIG.email}`} className="underline">
              {SITE_CONFIG.email}
            </a>{" "}
            o ante la Agencia Española de Protección de Datos (www.aepd.es).
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
