import { useEffect, useState } from "react";
import AmazonBlock from "../components/AmazonBlock.jsx";
import { Link } from "react-router";
import { Rss, Copy, Check, Download, Star } from "lucide-react";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { SECTIONS } from "../config/sections.js";
import { SITE_CONFIG } from "../config/site.js";
import { applySectionSEO } from "../lib/seo.js";
import { GENERAL_FEEDS, OPML_PATH, sectionFeedPath, feedlyUrl, inoreaderUrl } from "../lib/feedLinks.js";

function FeedRow({ title, desc, path }) {
  const [copied, setCopied] = useState(false);
  const absolute = `${SITE_CONFIG.baseUrl}${path}`;
  const btn = "inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-md border text-xs font-mono hover:underline";
  const btnStyle = { borderColor: "var(--border-subtle)", color: "var(--text-primary)" };

  async function copy() {
    try {
      await navigator.clipboard.writeText(absolute);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <li
      className="p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
      style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
    >
      <div className="min-w-0">
        <p className="font-bold text-sm" style={{ color: "var(--text-primary)" }}>{title}</p>
        {desc && <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{desc}</p>}
        <p className="font-mono text-[11px] break-all" style={{ color: "var(--text-muted)" }}>{absolute}</p>
      </div>
      <div className="flex flex-wrap gap-1.5 shrink-0">
        <a href={path} target="_blank" rel="noopener noreferrer" className={btn} style={btnStyle}>
          <Rss className="w-3.5 h-3.5 text-[#f97316]" aria-hidden="true" /> RSS
        </a>
        <a href={feedlyUrl(absolute)} target="_blank" rel="noopener noreferrer" className={btn} style={btnStyle}>Feedly</a>
        <a href={inoreaderUrl(absolute)} target="_blank" rel="noopener noreferrer" className={btn} style={btnStyle}>Inoreader</a>
        <button type="button" onClick={copy} className={`${btn} cursor-pointer`} style={btnStyle} aria-label={`Copiar el enlace de ${title}`}>
          {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
          {copied ? "Copiado" : "Copiar"}
        </button>
      </div>
    </li>
  );
}

export default function Suscribirse() {
  useEffect(() => {
    applySectionSEO({
      title: "Suscríbete por RSS a NOTICIASE 24 H: todas las secciones",
      description: "Canales RSS de NOTICIASE 24 H: todas las noticias, redacción propia, resumen diario y un canal por cada sección. Compatible con Feedly, Inoreader y cualquier lector.",
      path: "/suscribirse",
      section: "Suscribirse",
      count: GENERAL_FEEDS.length + SECTIONS.length,
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main id="contenido-principal" className="flex-1 layout-shell py-6 max-w-3xl">
        <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
          Suscríbete a NOTICIASE por RSS
        </h1>
        <p className="text-sm mb-4" style={{ color: "var(--text-secondary)" }}>
          Recibe los titulares en tu lector de noticias en cuanto se publican. Hay un canal general, uno de redacción propia,
          el resumen diario y un canal para cada sección. Cada titular enlaza a su ficha en NOTICIASE y al medio original.
        </p>
        <div className="flex flex-wrap gap-2 mb-6">
          <a
            href={OPML_PATH}
            download="noticiase.opml"
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md bg-brand text-white font-mono text-xs font-bold uppercase"
          >
            <Download className="w-4 h-4" aria-hidden="true" /> Todos los canales (OPML)
          </a>
          <a
            href={SITE_CONFIG.googleFavoritesUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-md border font-mono text-xs font-bold uppercase"
            style={{ borderColor: "var(--border-subtle)", color: "var(--text-primary)" }}
          >
            <Star className="w-4 h-4" aria-hidden="true" /> Favorito en Google
          </a>
        </div>

        <h2 className="text-lg font-bold mb-2" style={{ color: "var(--text-primary)" }}>Canales generales</h2>
        <ul className="flex flex-col gap-2 mb-6">
          {GENERAL_FEEDS.map((f) => <FeedRow key={f.path} title={f.title} desc={f.desc} path={f.path} />)}
        </ul>

        <h2 className="text-lg font-bold mb-2" style={{ color: "var(--text-primary)" }}>Un canal por sección</h2>
        <ul className="flex flex-col gap-2 mb-6">
          {SECTIONS.map((s) => (
            <FeedRow key={s.slug} title={`NOTICIASE — ${s.label}`} desc={s.subtitle} path={sectionFeedPath(s.slug)} />
          ))}
        </ul>

        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          ¿Qué es un lector RSS? Una aplicación gratuita (Feedly, Inoreader, NetNewsWire…) que junta en un solo sitio las
          novedades de las webs que sigues. Pulsa «Feedly» o «Inoreader» y confirma, o copia el enlace en tu lector. Las fuentes
          de cada titular están en la <Link to="/politica-editorial" className="underline">política editorial</Link>.
        </p>
        <AmazonBlock promo="estudiantes" />
      </main>
      <Footer />
    </div>
  );
}
