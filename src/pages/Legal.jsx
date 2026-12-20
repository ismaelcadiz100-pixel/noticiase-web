import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Header } from "../components/Header.jsx";
import { Footer } from "../components/Footer.jsx";
import { SITE_CONFIG } from "../config/site.js";
import { useConsent } from "../context/ConsentContext.jsx";
import { applySectionSEO } from "../lib/seo.js";
import { adsenseEnabled } from "../lib/adsense.js";

// NIF y domicilio del titular (LSSI art. 10). En Vercel llegan al compilar (VITE_TITULAR_*).
// En Cloudflare Pages se leen al visitar desde /api/titular, que devuelve las variables
// cifradas del panel de Cloudflare: así nunca pasan por GitHub.
function TitularDatos() {
  const [datos, setDatos] = useState({ nif: SITE_CONFIG.titularNif, domicilio: SITE_CONFIG.titularDomicilio });
  useEffect(() => {
    if (SITE_CONFIG.titularNif || SITE_CONFIG.titularDomicilio) return undefined;
    let vivo = true;
    fetch("/api/titular", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok && /json/i.test(r.headers.get("content-type") || "") ? r.json() : null))
      .then((d) => {
        if (!vivo || !d) return;
        const limpio = (v) => (typeof v === "string" ? v.trim().slice(0, 200) : "");
        setDatos({ nif: limpio(d.nif), domicilio: limpio(d.domicilio) });
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, []);
  return (
    <>
      {datos.nif ? <> NIF: {datos.nif}.</> : null}
      {datos.domicilio ? <> Domicilio: {datos.domicilio}.</> : null}
    </>
  );
}

const PAGE_META = {
  "aviso-legal": {
    title: "Aviso Legal (LSSI-CE) | NOTICIASE 24 H",
    h1: "AVISO LEGAL Y CONDICIONES DE USO",
    desc: "Datos identificativos obligatorios (LSSI-CE), propiedad intelectual y condiciones de uso de NOTICIASE.",
    path: "/aviso-legal",
  },
  privacidad: {
    title: "Política de Privacidad y RGPD | NOTICIASE 24 H",
    h1: "POLÍTICA DE PRIVACIDAD (RGPD / LOPDGDD)",
    desc: "Información sobre tratamiento de datos personales, derechos RGPD y transparencia en NOTICIASE.",
    path: "/privacidad",
  },
  cookies: {
    title: "Política de Cookies (AEPD) | NOTICIASE 24 H",
    h1: "POLÍTICA DE COOKIES Y ALMACENAMIENTO LOCAL",
    desc: "Uso de almacenamiento técnico local, analítica y publicidad sujetas a consentimiento previo AEPD.",
    path: "/cookies",
  },
  "quienes-somos": {
    title: "Quiénes Somos y Equipo Editorial | NOTICIASE 24 H",
    h1: "QUIÉNES SOMOS · EQUIPO Y MISIÓN EDITORIAL",
    desc: "Dirección editorial, transparencia, modelo de financiación abierta y contacto oficial de NOTICIASE.",
    path: "/quienes-somos",
  },
  contacto: {
    title: "Contacto | NOTICIASE 24 H",
    h1: "CONTACTO",
    desc: "Cómo escribir a NOTICIASE: rectificaciones, sugerencias, derechos de protección de datos y plazos de respuesta.",
    path: "/contacto",
  },
  boletin: {
    title: "Boletín por correo: privacidad, consentimiento y baja | NOTICIASE 24 H",
    h1: "BOLETÍN POR CORREO · PRIVACIDAD Y CONDICIONES",
    desc: "Condiciones del boletín de NOTICIASE por correo electrónico: qué datos se piden, consentimiento con doble confirmación, baja en un clic y derechos RGPD.",
    path: "/boletin",
  },
  "politica-editorial": {
    title: "Política Editorial, Verificación y Correcciones | NOTICIASE 24 H",
    h1: "POLÍTICA EDITORIAL, VERIFICACIÓN Y CORRECCIONES",
    desc: "Estándares periodísticos, fuentes verificables, transparencia en tecnología y correcciones en 48 horas.",
    path: "/politica-editorial",
  },
};

// Texto de la casilla configurada en Reader Revenue Manager (Google). Si se cambia allí, cambiarlo aquí.
export const BOLETIN_CONSENTIMIENTO = "Al suscribirte estarás en plena actualidad de Noticias.";

function BoletinLegal() {
  const box = { backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" };
  const sec = "rounded-xl border p-6 space-y-3 text-sm leading-relaxed";
  const h2 = "font-mono text-xs font-bold uppercase tracking-widest text-brand";
  const mail = <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-brand">{SITE_CONFIG.email}</a>;
  return (
    <>
      <section id="boletin-estado" className={sec} style={box}>
        <h2 className={h2}>Cómo funciona el boletín</h2>
        <p style={{ color: "var(--text-secondary)" }}>
          El boletín por correo de NOTICIASE es gratuito y se recibe solo si lo pides. El alta se hace con el formulario de
          <strong> Google</strong> (Reader Revenue Manager de Google News) que aparece al final de las piezas: puedes continuar con tu
          correo o con tu cuenta de Google. NOTICIASE no tiene un formulario propio ni guarda contraseñas. Si prefieres no dar ningún
          dato, puedes seguir las mismas noticias en los <Link to="/suscribirse" className="underline">canales RSS</Link>.
        </p>
      </section>

      <section id="boletin-privacidad" className={sec} style={box}>
        <h2 className={h2}>A. Información sobre protección de datos del boletín (arts. 13 RGPD y 11 LOPDGDD)</h2>
        <ul className="list-disc pl-5 space-y-2" style={{ color: "var(--text-secondary)" }}>
          <li><strong>Responsable:</strong> {SITE_CONFIG.owner}, titular de NOTICIASE ({SITE_CONFIG.location}). Contacto: {mail}. Los demás datos identificativos están en el apartado 1 de esta página.</li>
          <li><strong>Finalidad:</strong> enviarte el boletín de NOTICIASE (titulares y piezas propias, con sus enlaces) y gestionar tu alta y tu baja. Tu correo no se usa para nada más, no se elaboran perfiles y no se toman decisiones automatizadas sobre ti.</li>
          <li><strong>Datos que se tratan:</strong> tu dirección de correo electrónico, que Google facilita a NOTICIASE cuando te suscribes en su formulario, junto con la fecha del alta y tu aceptación. NOTICIASE no pide tu nombre. Los envíos de NOTICIASE no llevan píxeles de seguimiento de aperturas.</li>
          <li><strong>Base jurídica:</strong> tu consentimiento (art. 6.1.a RGPD), que das al marcar la casilla «Al suscribirte estarás en plena actualidad de Noticias» y pulsar «Continuar» en el formulario de Google. Puedes retirarlo cuando quieras, sin que afecte a los envíos anteriores. Si un boletín incluyera publicidad de terceros, iría rotulada como «Publicidad» y quedaría amparada por este mismo consentimiento expreso (art. 21 LSSI-CE).</li>
          <li><strong>Edad:</strong> el boletín es para mayores de 14 años (art. 7 LOPDGDD). Si tienes menos, necesitas el consentimiento de tu madre, padre o tutor.</li>
          <li><strong>Google:</strong> el formulario lo presta Google Ireland Limited a través de Reader Revenue Manager. Google trata tus datos para darte ese servicio según sus <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer" className="underline">Términos del Servicio</a> y su <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline">Política de Privacidad</a>, y puede tratar datos fuera del Espacio Económico Europeo con las garantías del RGPD. Lo que NOTICIASE haga con tu correo se rige por esta página.</li>
          <li><strong>Otros destinatarios:</strong> tu correo no se cede ni se vende a nadie. Si NOTICIASE usa un proveedor para enviar los correos, actuará como encargado del tratamiento con contrato (art. 28 RGPD) y se indicará aquí su nombre.</li>
          <li><strong>Conservación:</strong> mientras sigas suscrito. Cuando te das de baja, tu correo se elimina de la lista de envío; la prueba del consentimiento se guarda bloqueada solo el tiempo necesario para atender posibles reclamaciones (hasta 3 años) y después se suprime (art. 32 LOPDGDD).</li>
          <li><strong>Derechos:</strong> acceso, rectificación, supresión, oposición, limitación y portabilidad, escribiendo a {mail}. Si crees que no se han respetado, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer" className="underline">www.aepd.es</a>).</li>
        </ul>
      </section>

      <section id="boletin-consentimiento" className={sec} style={box}>
        <h2 className={h2}>B. Texto de consentimiento del formulario de alta</h2>
        <p style={{ color: "var(--text-secondary)" }}>
          La casilla del formulario de Google aparece sin marcar y es obligatorio marcarla para suscribirse. Este es su texto:
        </p>
        <blockquote className="border-l-4 pl-4 italic" style={{ borderColor: "var(--brand-accent)", color: "var(--text-primary)" }}>
          ☐ {BOLETIN_CONSENTIMIENTO}
        </blockquote>
        <p style={{ color: "var(--text-secondary)" }}>
          Debajo, el propio formulario indica que, al continuar, aceptas proporcionar tu dirección de correo a NOTICIASE mediante un servicio
          de Google, y enlaza a los términos y la política de privacidad de Google y a los de NOTICIASE: esta página y la{" "}
          <Link to="/privacidad" className="underline">política de privacidad</Link>.
        </p>
      </section>

      <section id="boletin-baja" className={sec} style={box}>
        <h2 className={h2}>C. Cómo darte de baja</h2>
        <ul className="list-disc pl-5 space-y-2" style={{ color: "var(--text-secondary)" }}>
          <li>Cada boletín lleva al pie un enlace para darte de baja, gratis y sin pedirte más datos (art. 22.1 LSSI-CE).</li>
          <li>También puedes pedir la baja respondiendo a cualquier boletín o escribiendo a {mail}. Se atiende en un máximo de 48 horas hábiles.</li>
          <li>Tras la baja no recibirás más boletines.</li>
        </ul>
      </section>

      <section id="boletin-condiciones" className={sec} style={box}>
        <h2 className={h2}>D. Condiciones del boletín</h2>
        <ul className="list-disc pl-5 space-y-2" style={{ color: "var(--text-secondary)" }}>
          <li><strong>Gratuito:</strong> el boletín no tiene coste ni da acceso a contenidos de pago. Aportar un café no cambia nada del boletín.</li>
          <li><strong>Contenido:</strong> una selección de titulares con enlace a la fuente original y de piezas de NOTICIASE, con los mismos criterios de la <Link to="/politica-editorial" className="underline">política editorial</Link>. Las piezas automáticas van marcadas como tales también en el correo.</li>
          <li><strong>Frecuencia:</strong> como máximo un envío al día. Si cambia la frecuencia, se avisa en el propio boletín.</li>
          <li><strong>Uso personal:</strong> el boletín es para tu uso personal. Los titulares y textos de otros medios pertenecen a sus autores; los textos propios de NOTICIASE pueden citarse con enlace a la fuente.</li>
          <li><strong>Cambios y cierre:</strong> NOTICIASE puede cambiar estas condiciones o dejar de enviar el boletín. Si un cambio afecta a tus datos, se te avisará por correo antes de aplicarlo y podrás darte de baja. Si el boletín se cierra, la lista de correos se borra.</li>
        </ul>
      </section>
    </>
  );
}

export default function Legal({ mode = "aviso-legal" }) {
  const { openPreferences } = useConsent();
  const info = PAGE_META[mode] || PAGE_META["aviso-legal"];

  useEffect(() => {
    window.scrollTo(0, 0);
    applySectionSEO({
      title: info.title,
      description: info.desc,
      path: info.path,
      section: info.h1,
    });
  }, [info]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main id="contenido-principal" className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap gap-2 font-mono text-xs">
          {Object.entries(PAGE_META).map(([key, item]) => (
            <Link
              key={key}
              to={item.path}
              className="px-3 py-1.5 rounded-md border transition-colors"
              style={{
                borderColor: mode === key ? "var(--brand-accent)" : "var(--border-subtle)",
                backgroundColor: mode === key ? "var(--brand-accent)" : "var(--bg-surface)",
                color: mode === key ? "var(--on-brand)" : "var(--text-secondary)",
                fontWeight: mode === key ? 700 : 500,
              }}
            >
              {key.replace("-", " ").toUpperCase()}
            </Link>
          ))}
        </div>

        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand mb-1 whitespace-nowrap">
            NOTICIASE 24 H · TRANSPARENCIA Y MARCO LEGAL
          </p>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide mb-2">{info.h1}</h1>
          <p className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>
            Actualizado el 19 de diciembre de 2026 · LSSI-CE (Ley 34/2002), LPI (arts. 32 y 129 bis), LOPDGDD y RGPD (UE)
          </p>
        </div>

        {mode === "contacto" && (
          <section id="contacto" className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
            <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">Escríbenos</h2>
            <p>
              El único canal de contacto de NOTICIASE es el correo electrónico{" "}
              <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-brand font-bold">{SITE_CONFIG.email}</a>. Lo atiende directamente el titular, {SITE_CONFIG.owner}.
            </p>
            <ul className="list-disc pl-5 space-y-2" style={{ color: "var(--text-secondary)" }}>
              <li><strong>Rectificaciones y errores:</strong> indica el enlace de la pieza y el dato que crees que está mal. Se revisa en un máximo de 48 horas hábiles y, si procede, se corrige con la nota «Corregido el…».</li>
              <li><strong>Medios y fuentes:</strong> si eres editor de un medio enlazado en la corredera y quieres que se retire tu fuente, escribe desde un correo de tu medio.</li>
              <li><strong>Protección de datos:</strong> para ejercer tus derechos de acceso, rectificación, supresión u oposición, explica qué pides; no hace falta adjuntar documentos salvo que haya dudas sobre tu identidad.</li>
              <li><strong>Sugerencias y publicidad:</strong> propuestas de fuentes, mejoras o anuncios inadecuados que hayas visto en la web.</li>
            </ul>
            <p style={{ color: "var(--text-secondary)" }}>
              Más información en <Link to="/quienes-somos" className="underline">Quiénes somos</Link> y en la <Link to="/politica-editorial" className="underline">Política editorial</Link>.
            </p>
          </section>
        )}

        {mode === "boletin" && <BoletinLegal />}

        <section className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
            1. Titularidad, dirección editorial y contacto (Art. 10 LSSI-CE)
          </h2>
          <p>
            Titular y dirección editorial: <strong>{SITE_CONFIG.owner}</strong> ({SITE_CONFIG.location}) · Correo electrónico de contacto y rectificaciones:{" "}
            <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-brand">{SITE_CONFIG.email}</a>.
            <TitularDatos />
          </p>
          <p style={{ color: "var(--text-secondary)" }}>
            <strong>NOTICIASE 24 H</strong> (La Corredera de Noticias) es un <strong>proyecto editorial individual con finalidad no lucrativa</strong>, impulsado y desarrollado por su titular en su propio nombre. No constituye por sí mismo una asociación, fundación ni otra entidad con personalidad jurídica propia. Combina una capa de redacción propia (<strong>/actualidad</strong>) con un radar informativo automatizado que enlaza de forma directa, visible y transparente hacia las publicaciones de origen.
          </p>
        </section>

        <section id="autor" className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
            2. Autor y responsable editorial
          </h2>
          <figure className="flex items-center gap-4">
            <img src="/ismael.jpg" alt={`Foto de ${SITE_CONFIG.owner}, titular de NOTICIASE`} width="120" height="164" loading="lazy" decoding="async" className="rounded-lg border object-cover w-24 h-auto" style={{ borderColor: "var(--border-subtle)" }} />
            <figcaption className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>{SITE_CONFIG.owner}, titular y director</figcaption>
          </figure>
          <blockquote id="bio" className="border-l-4 pl-4 italic" style={{ borderColor: "var(--brand-accent)", color: "var(--text-primary)" }}>
            «Soy desarrollador con IA, soy un apasionado de la televisión y los informativos y me encanta la veracidad de los datos en las noticias, me llamo Ismael Recio Romero y estoy encantado de hacer lo que hago.»
          </blockquote>
          <p>
            <strong>{SITE_CONFIG.owner}</strong> es el titular y director de NOTICIASE 24 H, decide qué se publica y responde de su contenido. Es desarrollador y trabaja con inteligencia artificial: por eso NOTICIASE usa la automatización de forma abierta y la señala siempre que interviene. Le interesan la ciberseguridad y las tendencias tecnológicas, le gusta poder ver la televisión y las noticias positivas, y por encima de todo que la información sea veraz: por eso cada dato enlaza a su fuente. NOTICIASE tiene tres tipos de contenido, y cada uno se identifica en la propia web:
          </p>
          <ul className="list-disc pl-5 space-y-2" style={{ color: "var(--text-secondary)" }}>
            <li><strong>Redacción Propia:</strong> crónicas y guías escritas, verificadas y firmadas por su titular, con fuentes primarias enlazadas.</li>
            <li><strong>Piezas automáticas:</strong> datos oficiales (luz, BOE, euríbor…) convertidos en texto por un programa del proyecto. Llevan la etiqueta «Automática», no van firmadas por una persona y explican su método en cada pieza.</li>
            <li><strong>Corredera de titulares:</strong> enlaces a medios externos, ordenados automáticamente; el contenido es del medio de origen.</li>
          </ul>
          <p>
            Cada pieza indica su fecha de publicación y, si cambia, la de actualización, y enlaza las fuentes consultadas. Quien quiera saber más del proyecto o proponer mejoras puede escribir por la página de <Link to="/contacto" className="underline text-brand">contacto</Link>.
          </p>
          <p>
            NOTICIASE no pertenece a ningún grupo de comunicación, partido político ni empresa, y no recibe dinero público. Los anunciantes no intervienen en la selección ni en la redacción de las noticias. Contacto directo con el autor, también para rectificaciones:{" "}
            <a href={`mailto:${SITE_CONFIG.email}`} className="underline text-brand">{SITE_CONFIG.email}</a>.
          </p>
        </section>

        <section className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
            3. Política editorial, transparencia tecnológica y correcciones (48 h)
          </h2>
          <ul className="list-disc pl-5 space-y-2" style={{ color: "var(--text-secondary)" }}>
            <li>
              <strong>Doble capa informativa:</strong> las piezas de <em>Redacción Propia</em> están firmadas y documentadas con fuentes primarias oficiales; las piezas automáticas se identifican como tales; las tarjetas de la corredera externa muestran titular, hora, medio de origen y enlace directo al editor original.
            </li>
            <li>
              <strong>Uso transparente de automatización:</strong> usamos procesos automáticos para ordenar feeds públicos, depurar duplicados, clasificar secciones y generar las piezas automáticas descritas abajo. Las crónicas y guías firmadas las escribe y revisa su titular.
            </li>
            <li id="piezas-automaticas">
              <strong>Piezas automáticas con datos oficiales:</strong> se publican solas, marcadas como «Automática»: cada día, el precio horario de la luz (PVPC) y la generación eléctrica del día anterior con los datos de Red Eléctrica, y el sumario del BOE con su API de datos abiertos, con una pieza por cada sección que tenga textos suficientes; cada lunes, el resumen de la luz de la semana anterior, y cada mes, el euríbor a 12 meses con la media oficial del Banco Central Europeo y una hipoteca de ejemplo. Se generan sin redacción humana, solo con cifras y títulos oficiales y cálculos explicados, tienen un mínimo de 550 palabras, enlazan siempre a la fuente y no se publican si la fuente no da datos completos o si no llegan a ese mínimo. Se conservan 90 días.
            </li>
            <li>
              <strong>Política de correcciones:</strong> cualquier error factual, rectificación o solicitud de retirada de fuente puede comunicarse a <a href={`mailto:${SITE_CONFIG.email}`} className="underline">{SITE_CONFIG.email}</a> y se revisa en un plazo máximo de <strong>48 horas hábiles</strong>. Cada noticia propia tiene un enlace «Solicitar rectificación», y las correcciones se señalan al pie de la pieza con la nota «Corregido el…» y la fecha de actualización, con la misma visibilidad que la información original.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
            4. Propiedad intelectual y derechos de editores (arts. 32.2 y 129 bis LPI)
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            NOTICIASE 24 H aplica una separación estricta de doble capa: la corredera externa solo muestra el <strong>titular, el nombre del medio, la hora y un enlace directo</strong> a la publicación original, sin reproducir resúmenes, textos ni fotografías de otros medios (artículos 32.2 y 129 bis del Texto Refundido de la Ley de Propiedad Intelectual), y sus fichas se marcan con noindex para que los buscadores solo indexen la Redacción Propia. Reserva expresamente los derechos de minería de textos y datos (TDM) conforme al artículo 4 de la Directiva (UE) 2019/790 sobre sus crónicas originales y respeta los derechos de editoriales de prensa y agencias. La lectura completa se hace siempre en el medio original. En las piezas propias, las citas de otros textos van entrecomilladas, con su autor y fuente (artículo 32.1 LPI). Cualquier titular de derechos puede solicitar la exclusión inmediata de su fuente escribiendo a{" "}
            <a href={`mailto:${SITE_CONFIG.email}`} className="underline">{SITE_CONFIG.email}</a>.
          </p>
        </section>

        <section id="privacidad" className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
            5. Privacidad, suscripción voluntaria y derechos RGPD
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            NOTICIASE no requiere registro ni crea perfiles comerciales propios. Las preferencias de lectura, las noticias guardadas, el progreso de «Tu día» (claves leídas y racha de días seguidos), tus votos de «Análisis manual» en cada noticia y la fecha de tu última visita se almacenan localmente en tu propio dispositivo (<code>localStorage</code> e <code>IndexedDB</code>); no se envían a ningún servidor y puedes borrarlos desde Personalizar o desde tu navegador. Puedes apoyar el proyecto con una aportación voluntaria mediante <strong>PayPal</strong>: el botón «Donar para un café» (importe fijo de 1 €) se muestra con el código oficial de PayPal, que se descarga de paypalobjects.com cuando el botón se acerca a tu pantalla, y abre PayPal para que revises las condiciones antes de confirmar. PayPal gestiona el pago según su propia política de privacidad y comunica al titular del proyecto los datos de la operación, como tu nombre y correo; NOTICIASE no recibe los datos de tu tarjeta. La aportación no da acceso a contenidos de pago. NOTICIASE no incorpora actualmente una suscripción de pago. El boletín gratuito por correo se suscribe con un formulario de Google (Reader Revenue Manager), que facilita tu correo a NOTICIASE si lo pides; sus condiciones de privacidad, consentimiento y baja están en la página del <Link to="/boletin" className="underline">boletín por correo</Link>.
          </p>
          <p style={{ color: "var(--text-secondary)" }}>
            <strong>Quién recibe datos y por qué:</strong> Cloudflare aloja la web y registra datos técnicos de conexión (como la dirección IP) por seguridad, con base en el interés legítimo. Solo si aceptas la categoría correspondiente: Google (Google Analytics 4) recibe métricas de uso y{adsenseEnabled() ? " Google (AdSense), la red de publicidad, recibe tu IP, los datos de tu navegador y la página visitada para mostrar anuncios" : ", si en el futuro hay una red de publicidad, esta recibiría tu IP, los datos de tu navegador y la página visitada para mostrar anuncios"}; la base es tu consentimiento previo (art. 6.1.a RGPD y art. 22.2 LSSI-CE), que puedes retirar en cualquier momento con la misma facilidad con la que lo diste, sin que ello afecte a lo tratado antes.{adsenseEnabled() ? " En el caso de AdSense, el código de Google se carga al entrar para mostrar su aviso de privacidad (plataforma certificada IAB TCF); si no das tu consentimiento, Google solo muestra anuncios no personalizados o limitados, que usan cookies o identificadores solo para fines como limitar la frecuencia, medir los anuncios o evitar el fraude." : " Sin tu consentimiento no se carga ningún script publicitario ni se hace ninguna petición a la red de anuncios."} PayPal trata los datos de quien hace una aportación. Si escribes por correo, tus datos se usan solo para responderte. Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo con las garantías que exige el RGPD (por ejemplo, cláusulas contractuales tipo); los detalles están en sus políticas de privacidad. NOTICIASE no vende datos ni crea perfiles propios.
          </p>
          <p style={{ color: "var(--text-secondary)" }}>
            Los anuncios los selecciona la red de publicidad, no NOTICIASE. Los menores no deben aceptar la publicidad personalizada; quien ejerza la patria potestad puede rechazarla en {adsenseEnabled() ? "el aviso de privacidad de Google («Cambiar mi elección de publicidad», en la política de cookies)" : "«Configurar cookies»"}. No se pide edad ni se crean perfiles propios. Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, portabilidad y limitación escribiendo a{" "}
            <a href={`mailto:${SITE_CONFIG.email}`} className="underline">{SITE_CONFIG.email}</a>, así como reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer" className="underline">www.aepd.es</a>).
          </p>
        </section>

        <section id="cookies" className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
            6. Política de cookies y consentimiento previo (Guía AEPD)
          </h2>
          <ul className="list-disc pl-5 space-y-2" style={{ color: "var(--text-secondary)" }}>
            <li>
              <strong>Almacenamiento técnico necesario (exento):</strong> conserva en tu dispositivo tema de lectura, tamaño de letra, secciones favoritas, medios silenciados y noticias guardadas offline.
            </li>
            <li>
              <strong>Analítica y rendimiento (Google Analytics 4 + RUM de primera parte):</strong> permanecen desactivados hasta que aceptas la categoría de analítica. Si la aceptas, se pueden enviar métricas LCP, INP, CLS y TTFB, una ruta de página, una clasificación de rendimiento y una atribución técnica limitada; el muestreo RUM del código es del 20 %. Google Analytics es un servicio de Google que puede implicar transferencias de datos fuera del Espacio Económico Europeo. Al retirar el consentimiento, el código deja de observar y enviar nuevas métricas.
            </li>
            {adsenseEnabled() ? (
              <li>
                <strong>Publicidad (Google AdSense):</strong> NOTICIASE muestra anuncios de Google AdSense, rotulados «Publicidad» y separados del contenido. Google, como proveedor externo, utiliza cookies para mostrar anuncios basados en las visitas anteriores de cada usuario a esta y a otras webs; Google y sus socios pueden mostrarte anuncios según esas visitas. En el Espacio Económico Europeo, el Reino Unido y Suiza, el consentimiento para la publicidad lo pide el aviso de privacidad de Google (plataforma certificada IAB TCF), que aparece al entrar; sin consentimiento solo se muestran anuncios no personalizados o limitados. Puedes desactivar la publicidad personalizada en la{" "}
                <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="underline">configuración de anuncios de Google</a>{" "}
                y saber cómo usa Google los datos en{" "}
                <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="underline">«Cómo utiliza Google los datos cuando usas sitios o aplicaciones de nuestros partners»</a>.{" "}
                <button type="button" onClick={() => window.googlefc?.showRevocationMessage?.()} className="underline cursor-pointer">
                  Cambiar mi elección de publicidad
                </button>
              </li>
            ) : (
              <li>
                <strong>Publicidad:</strong> Ahora mismo NOTICIASE no muestra publicidad. Si en el futuro trabaja con una red de anuncios, se indicará aquí su nombre y su política de privacidad, la publicidad irá rotulada «Publicidad» y separada del contenido, y sus scripts solo se cargarán si aceptas la categoría de publicidad.
              </li>
            )}
            <li>
              <strong>Suscribirse con Google (Reader Revenue Manager):</strong> en las páginas de artículo se carga el código oficial de Google (news.google.com) que muestra al final de las piezas el formulario para suscribirte al boletín por correo, si tú lo pides (más información en <Link to="/boletin" className="underline">boletín por correo</Link>). NOTICIASE no recibe datos de tu cuenta salvo los que aceptes compartir en ese paso. Google lo gestiona según su <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline">política de privacidad</a> y respeta tu elección del aviso de privacidad de Google.
            </li>
            <li>
              <strong>Qué se guarda en tu dispositivo:</strong> tus preferencias de lectura, las noticias leídas y guardadas, los temas que lees a menudo (para completar «Para ti») y la fecha de tu última visita (para marcar las noticias nuevas). No salen de tu dispositivo. Puedes verlo y borrarlo en «Personalizar», o vaciando los datos del sitio en tu navegador.
            </li>
            <li>
              <strong>Duración y revocación:</strong> tu elección sobre analítica y publicidad caduca automáticamente a los 24 meses como máximo y puedes modificarla o revocarla en cualquier momento con el botón de abajo.
            </li>
          </ul>
          <button
            type="button"
            onClick={openPreferences}
            className="mt-2 px-4 py-2.5 rounded-md bg-brand text-white font-mono text-xs font-bold uppercase cursor-pointer"
          >
            Configurar o revocar cookies ahora
          </button>
        </section>
        <section id="financiacion" className="rounded-xl border p-6 space-y-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
          <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-brand">
            7. Financiación, publicidad y aportaciones voluntarias
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            NOTICIASE 24 H es de acceso abierto y se sostiene con aportaciones voluntarias y{adsenseEnabled() ? " con publicidad de Google AdSense, identificada como anuncio y separada del contenido. La publicidad personalizada solo se muestra si la aceptas en el aviso de privacidad de Google; si la rechazas o la retiras, Google solo muestra anuncios no personalizados o limitados." : ", cuando la haya, con publicidad de terceros, rotulada como «Publicidad» y separada del contenido. Los anuncios se cargan solo si aceptas la categoría de publicidad; si la rechazas o la retiras, dejan de cargarse."} La selección de los anuncios corresponde a la red de publicidad; el titular no es responsable de los productos anunciados, y puedes comunicar un anuncio inadecuado a través del correo de contacto del apartado 1. La publicidad no condiciona la selección ni la redacción de las noticias, y los espacios publicitarios nunca se presentan como contenido editorial. Quien aporta un café no recibe contenidos ni ventajas.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
