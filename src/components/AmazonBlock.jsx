import { useEffect, useState } from "react";
import { amazonEnabled, amazonPromoUrl, AMAZON_DISCLOSURE, AFFILIATE_REL } from "../lib/amazon.js";

// Textos propios de cada bloque. Sin precios ni imágenes de Amazon: solo texto y el botón.
const BLOQUES = {
  prime: { etiqueta: "Suscripción", titulo: "¿Compras en Amazon cada semana? Mira si Prime te sale a cuenta", texto: "Envíos más rápidos en productos que lo admiten y servicios como Prime Video, todo en una cuota.", puntos: ["Haz la cuenta: cuántos pedidos al año te ahorrarían gastos de envío", "Comprueba si hay prueba gratuita y cómo cancelar antes de pagar"], boton: "Ver si Prime me compensa" },
  pruebaPrimero: { etiqueta: "Prueba", titulo: "Prueba Prime con un pedido antes de pagar", texto: "Una forma de probar el servicio antes del primer cobro.", puntos: ["Revisa en Amazon cómo funciona y qué condiciones tiene", "Decide con tu propia experiencia, sin compromiso inmediato"], boton: "Ver cómo funciona la prueba" },
  audible: { etiqueta: "Audiolibros", titulo: "Convierte tus trayectos en tiempo de lectura", texto: "Audiolibros para el coche, el paseo o las tareas de casa, sin tener que sentarte a leer.", puntos: ["Mira si hay prueba gratuita disponible ahora", "Cancela desde tu cuenta; confirma las condiciones en Audible"], boton: "Escuchar con Audible" },
  musica: { etiqueta: "Música", titulo: "Toda la música que quieras, a un toque", texto: "Amazon Music Unlimited: catálogo a la carta, sin anuncios de audio.", puntos: ["Compara con el servicio que ya pagas antes de cambiar", "Mira planes y condiciones de cancelación en Amazon"], boton: "Explorar Amazon Music" },
  kindle: { etiqueta: "Lectura", titulo: "Lee sin comprar cada libro", texto: "Kindle Unlimited funciona como una biblioteca digital por suscripción.", puntos: ["Compensa si lees mucho y tus títulos están en el catálogo", "Busca ahí tus autores antes de suscribirte"], boton: "Ver el catálogo Kindle Unlimited" },
  video: { etiqueta: "Series y cine", titulo: "Tu próxima serie puede estar en Prime Video", texto: "Series y películas en streaming, incluidas en Prime o en canales aparte.", puntos: ["Parte del catálogo puede costar extra y cambia con el tiempo", "Comprueba que lo que quieres ver está incluido"], boton: "Ver qué hay en Prime Video" },
  estudiantes: { etiqueta: "Estudiantes", titulo: "Si estudias, Prime puede costarte menos", texto: "Prime Student es una modalidad para estudiantes que cumplan los requisitos de Amazon.", puntos: ["Comprueba si cumples los requisitos", "Compara con Prime general antes de decidir"], boton: "Ver Prime Student" },
  boda: { etiqueta: "Listas", titulo: "Que os regalen justo lo que necesitáis", texto: "La lista de bodas de Amazon reúne vuestros deseos para que familia y amigos elijan.", puntos: ["Revisa qué artículos admite y los plazos de Amazon", "Comparte la lista con quien quiera regalaros algo"], boton: "Crear o ver mi lista de bodas" },
  eternity: { etiqueta: "Perfumes", titulo: "Un clásico de Calvin Klein para hombre, en eau de parfum", texto: "Fragancia masculina disponible en varios tamaños. No la hemos probado.", puntos: ["Compara tamaño y vendedor antes de elegir", "Comprueba las condiciones de envío en la ficha"], boton: "Ver Eternity en Amazon" },
  eternityMujer: { etiqueta: "Perfumes", titulo: "Eternity de Calvin Klein para mujer: encuentra tu tamaño", texto: "Fragancia femenina de la marca. La disponibilidad cambia según el vendedor. No la hemos probado.", puntos: ["Busca el formato y el vendedor que mejor te encajen", "Confirma los plazos de envío en la ficha"], boton: "Buscar Eternity mujer" },
  everyone: { etiqueta: "Perfumes", titulo: "Everyone, de Calvin Klein: un eau de parfum floral y especiado", texto: "Según la ficha, con notas de bergamota, lirio blanco y sándalo. No lo hemos probado.", puntos: ["Disponible en varios tamaños", "Lee antes nuestra guía y compara vendedor"], boton: "Ver Everyone en Amazon" },
  portatil: { etiqueta: "Informática", titulo: "Un portátil de 15,6 pulgadas para lo básico, con 512 GB de SSD", texto: "Procesador Core i5 de séptima generación y 16 GB de RAM según la ficha. No lo hemos probado.", puntos: ["Útil para tareas sencillas: ofimática y navegación", "Revisa vendedor y garantía antes de comprar"], boton: "Ver el portátil en Amazon" },
  blackview: { etiqueta: "Móviles", titulo: "Blackview Wave 10: 256 GB y Android 16 por un móvil de gama básica", texto: "Ojo con la cifra de memoria: parte de la RAM es virtual. No lo hemos probado.", puntos: ["Según la ficha, 8 GB reales más RAM virtual", "Comprueba las bandas 4G y la garantía"], boton: "Ver el móvil en Amazon" },
  camara: { etiqueta: "Seguridad", titulo: "Vigila tu casa desde el móvil con una cámara visible y giratoria", texto: "La Tapo C210 es de una marca reconocida. No la hemos probado.", puntos: ["Visión nocturna y detección de movimiento, según la ficha", "Pon el cartel de zona videovigilada si capta zonas comunes"], boton: "Ver la Tapo C210 en Amazon" },
  boligrafo: { etiqueta: "Tecnología", titulo: "Un bolígrafo que graba la clase y la pasa a texto", texto: "Grabadora de 64 GB con transcripción por IA mediante una app. No la hemos probado.", puntos: ["Hasta 20 horas de grabación por carga, según la ficha", "Avisa siempre a quien vayas a grabar"], boton: "Ver el bolígrafo en Amazon" },
  fuenteMascotas: { etiqueta: "Mascotas", titulo: "Que tu gato o tu perro beba más con agua siempre en movimiento", texto: "Fuente de 1,8 litros con bomba inalámbrica y filtro. No la hemos probado.", puntos: ["Menos de 25 dB de ruido, según la ficha", "Requiere limpieza y cambio de filtro periódicos"], boton: "Ver la fuente en Amazon" },
  condroprotector: { etiqueta: "Mascotas", titulo: "Cuida las articulaciones de tu perro con un masticable diario", texto: "Complemento con glucosamina, condroitina y probióticos. No es un medicamento ni lo hemos probado.", puntos: ["Dosis según el peso: un masticable por cada 10 kg", "Consulta antes al veterinario si cojea o está medicado"], boton: "Ver el condroprotector en Amazon" },
  powerbank: { etiqueta: "Tecnología", titulo: "Lleva el enchufe en el bolsillo: batería de 10.000 mAh y 45 W", texto: "Tres puertos (dos USB-C y uno USB-A) para móvil, auriculares o un portátil pequeño. No la hemos probado.", puntos: ["Pesa unos 160 g, según la ficha", "Comprueba que tu dispositivo admite los 45 W"], boton: "Ver la batería en Amazon" },
  grabadora: { etiqueta: "Tecnología", titulo: "Una grabadora de voz para clases y reuniones, sin gastar batería del móvil", texto: "La Philips VoiceTracer 1160 es una grabadora visible de marca conocida. No la hemos probado.", puntos: ["Según la ficha, hasta 44 horas con 2 pilas AAA y activación por voz", "Avisa siempre a quien vayas a grabar"], boton: "Ver la grabadora en Amazon" },
  cargador: { etiqueta: "Tecnología", titulo: "Un solo cargador de 65 W para móvil, tableta y portátil pequeño", texto: "El Anker Nano II es un cargador USB-C de marca conocida. No lo hemos probado.", puntos: ["Tres puertos y compatibilidad PPS, según la ficha", "Comprueba que tu dispositivo y tu cable admiten esos vatios"], boton: "Ver el cargador en Amazon" },
  antiespia: { etiqueta: "Seguridad", titulo: "¿Te preocupa una cámara oculta en un alojamiento? Aprende a buscarla", texto: "El K19 es un detector antiespía de radiofrecuencia y lentes. No lo hemos probado.", puntos: ["Detecta emisiones de radio y lentes, según la ficha", "No garantiza encontrarlo todo: lee antes nuestra guía"], boton: "Ver el detector en Amazon" },
  espias: { etiqueta: "Lectura", titulo: "¿Cómo se libró la guerra secreta entre el Este y el Oeste?", texto: "«Espías», de Calder Walton: historia del espionaje en 542 páginas. No lo hemos leído.", puntos: ["Edición en español, Ediciones Salamina, 2024", "Libro de no ficción sobre inteligencia y relaciones internacionales"], boton: "Ver el libro en Amazon" },
  manualEspia: { etiqueta: "Lectura", titulo: "¿Te atrae el mundo del espionaje? Mira esto antes de elegir libro", texto: "«Manual del Espía», edición independiente de 240 páginas. No lo hemos leído.", puntos: ["Tapa blanda en español, publicado en 2024", "Autopublicado: lee la sinopsis y compara antes de comprar"], boton: "Ver el libro en Amazon" },
  reloj: { etiqueta: "Relojes", titulo: "El Casio F-91W: el reloj digital de siempre", texto: "Cronómetro, alarma diaria y calendario automático en un reloj ligero. No lo hemos probado.", puntos: ["Sin cargador ni app: es de cuarzo", "Comprueba la referencia exacta, el vendedor y la garantía"], boton: "Ver el Casio en Amazon" },
  nacimiento: { etiqueta: "Listas", titulo: "La lista del bebé, con lo que de verdad necesitáis", texto: "Prepara la llegada con una lista de nacimiento que familia y amigos puedan consultar.", puntos: ["Mira ventajas y plazos en la página de Amazon", "Añade solo lo que vayáis a usar"], boton: "Crear o ver la lista de nacimiento" },
};
export const AMAZON_BLOCK_KEYS = Object.keys(BLOQUES);
// Suscripciones y listas de Amazon: van después de los productos en la rotación.
const SUSCRIPCIONES = ["prime", "pruebaPrimero", "audible", "musica", "kindle", "video", "estudiantes", "boda", "nacimiento"];

// Qué productos encajan con cada sección. Un producto sin entrada aquí cuenta como «general» (sale en
// cualquier página no sensible). Para que un producto nuevo se adapte, añádelo a las secciones que le van.
const TEMAS = {
  tecnologia: ["portatil", "blackview", "camara", "reloj", "boligrafo", "powerbank", "grabadora", "cargador", "antiespia"],
  ciencia: ["portatil", "blackview", "kindle"],
  espacio: ["kindle", "portatil", "reloj"],
  criptomonedas: ["portatil", "blackview", "camara"],
  "ccn-cert": ["portatil", "camara", "blackview"],
  cni: ["portatil", "camara", "blackview"],
  moda: ["eternity", "eternityMujer", "everyone", "reloj"],
  horoscopo: ["eternity", "eternityMujer", "everyone"],
  cultura: ["kindle", "audible", "musica", "video", "eternity", "eternityMujer", "espias", "manualEspia"],
  educacion: ["estudiantes", "portatil", "kindle", "audible", "boligrafo", "grabadora", "espias", "manualEspia"],
  empleo: ["portatil", "estudiantes", "audible", "reloj", "boligrafo", "grabadora"],
  deportes: ["reloj", "musica", "blackview", "powerbank"],
  motor: ["blackview", "camara", "musica"],
  viajes: ["audible", "musica", "blackview", "reloj", "powerbank", "cargador", "antiespia"],
  gastronomia: ["kindle", "video"],
  inmobiliaria: ["camara", "portatil"],
  economia: ["portatil", "kindle", "reloj"],
  salud: ["audible", "reloj"],
  biomedicina: ["kindle", "audible"],
  renovables: ["camara", "portatil"],
  ecosistema: ["kindle", "audible"],
  agricultura: ["kindle", "reloj"],
};
// Secciones y titulares donde no se ponen anuncios (sucesos, muertes, tragedias, violencia): de mal gusto.
const SECCIONES_SENSIBLES = ["sucesos"];
const TITULAR_SENSIBLE = /muert|fallec|asesin|tragedi|v[ií]ctim|atentado|homicid|cad[aá]ver|suicid|herid|violaci|agresi[oó]n|apu[ñn]al|tiroteo|masacre|guerra|bombard|ataque|terror|naufrag|incendi|accidente|desaparecid|secuestr|crimen|luto|desgracia/i;
export const esSensible = (seccion = "", titular = "") => SECCIONES_SENSIBLES.includes(seccion) || TITULAR_SENSIBLE.test(titular);

// Programa para el n-ésimo hueco de una página (rotación fija, sin azar). Sin tope de productos: cada
// producto que se añada a BLOQUES entra solo. Nunca repite: pasado el último devuelve "" y el hueco queda
// vacío. `exclude` son los bloques que esa página ya pone en otro sitio. `tema` es la sección de la página:
// primero los productos que encajan con ella y después solo los generales (suscripciones y productos sin
// etiquetar), nunca uno de otro tema. Sin `tema` (portada mezclada), entran todos.
const ordenar = (exclude = [], tema = "") => {
  const libres = AMAZON_BLOCK_KEYS.filter((k) => !exclude.includes(k));
  const etiquetados = new Set(Object.values(TEMAS).flat());
  if (tema && Object.hasOwn(TEMAS, tema)) {
    const propios = TEMAS[tema].filter((k) => libres.includes(k));
    const generales = libres.filter((k) => !propios.includes(k) && (SUSCRIPCIONES.includes(k) || !etiquetados.has(k)));
    return [...propios, ...generales];
  }
  if (tema) return libres.filter((k) => SUSCRIPCIONES.includes(k) || !etiquetados.has(k));
  return [...libres.filter((k) => !SUSCRIPCIONES.includes(k)), ...libres.filter((k) => SUSCRIPCIONES.includes(k))];
};
export const promoSeq = (n, exclude = [], tema = "") => ordenar(exclude, tema)[n] || "";
// Los `per` productos del hueco número `slot` (huecos distintos nunca comparten producto en una página).
export const promoList = (slot, per = 3, exclude = [], tema = "") => ordenar(exclude, tema).slice(slot * per, slot * per + per);
export const promoAt = (n) => AMAZON_BLOCK_KEYS[Math.abs(n) % AMAZON_BLOCK_KEYS.length];

// Bloque grande de afiliado a Amazon. Apagado (no pinta nada) si no hay identificador de afiliado.
// Altura fija por contenido (sin carga tardía), así no mueve la página. `promo` = clave de AMAZON_PROMOS.
function tarjeta(promo) {
  const b = BLOQUES[promo];
  const href = amazonEnabled() && b ? amazonPromoUrl(promo) : "";
  return href ? { b, href } : null;
}

function Contenido({ b, href }) {
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
          <span className="amazon-chip px-2 py-0.5 rounded-xs">Publicidad</span>
          <span>Enlace de afiliado · {b.etiqueta}</span>
        </p>
        <h2 className="font-display text-xl sm:text-2xl leading-tight mt-2 break-words">{b.titulo}</h2>
        <p className="text-sm mt-1.5 leading-relaxed">{b.texto}</p>
        {b.puntos?.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm">
            {b.puntos.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <span aria-hidden="true" className="text-brand font-bold leading-snug">✓</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] mt-2.5" style={{ color: "var(--text-secondary)" }}>{AMAZON_DISCLOSURE}</p>
      </div>
      <a
        href={href}
        target="_blank"
        rel={AFFILIATE_REL}
        className="amazon-cta shrink-0 inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-md bg-brand font-bold text-sm text-center w-full sm:w-auto sm:max-w-[15rem]"
      >
        <span>{b.boton}</span>
        <span aria-hidden="true" className="amazon-cta-arrow">→</span>
      </a>
    </>
  );
}

export default function AmazonBlock({ promo = "prime", className = "" }) {
  const t = tarjeta(promo);
  if (!t) return null;
  return (
    <aside
      aria-label="Publicidad: enlace de afiliado a Amazon"
      className={`amazon-block rounded-xl border p-4 sm:p-5 my-6 flex flex-col sm:flex-row sm:items-center gap-4 ${className}`}
    >
      <Contenido {...t} />
    </aside>
  );
}

// Hueco rotativo: cambia solo de producto cada `ms` con un giro, se para al pasar el ratón o el foco por
// encima, con la pestaña oculta y si el sistema pide menos movimiento (entonces solo cambia a mano con los
// puntos). Todas las tarjetas ocupan la misma celda, así el hueco mide lo que la más alta y no mueve la página.
export function AmazonRotator({ slot = 0, per = 2, exclude = [], tema = "", ms = 12000, className = "" }) {
  const claves = promoList(slot, per, exclude, tema);
  const tarjetas = claves.map((k) => ({ k, t: tarjeta(k) })).filter((x) => x.t);
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [oculta, setOculta] = useState(false);
  const [menosMovimiento, setMenosMovimiento] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const act = () => setMenosMovimiento(mq.matches);
    act();
    mq.addEventListener("change", act);
    const vis = () => setOculta(document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => { mq.removeEventListener("change", act); document.removeEventListener("visibilitychange", vis); };
  }, []);
  const n = tarjetas.length;
  const [x0, setX0] = useState(null);
  const auto = n > 1 && !menosMovimiento;
  useEffect(() => {
    if (n < 2 || pausa || oculta || menosMovimiento) return undefined;
    const id = setInterval(() => setI((v) => (v + 1) % n), ms);
    return () => clearInterval(id);
  }, [n, pausa, oculta, menosMovimiento, ms]);
  if (n === 0) return null;
  if (n === 1) return <AmazonBlock promo={tarjetas[0].k} className={className} />;
  return (
    <section
      aria-label="Publicidad: enlaces de afiliado a Amazon (se van alternando)"
      className={`amazon-rotor my-6 ${className}`}
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
      onFocus={() => setPausa(true)}
      onBlur={() => setPausa(false)}
      onTouchStart={(e) => setX0(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        setX0(null);
        if (Math.abs(dx) > 50) setI((v) => (v + (dx < 0 ? 1 : n - 1)) % n);
      }}
    >
      <div className="amazon-rotor-stage">
        {tarjetas.map(({ k, t }, idx) => (
          <div key={k} className="amazon-rotor-face" data-activa={idx === i ? "1" : "0"} aria-hidden={idx === i ? undefined : "true"}>
            <div className="amazon-block rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 h-full">
              <Contenido {...t} />
            </div>
          </div>
        ))}
      </div>
      {auto && (
        <div className="amazon-progress-track" aria-hidden="true">
          <span key={i} className="amazon-progress" style={{ animationDuration: `${ms}ms`, animationPlayState: pausa || oculta ? "paused" : "running" }} />
        </div>
      )}
      <div className="flex items-center justify-center gap-1 mt-1" role="group" aria-label="Elegir anuncio (también puedes deslizar)">
        {tarjetas.map(({ k }, idx) => (
          <button
            key={k}
            type="button"
            onClick={() => setI(idx)}
            aria-label={`Anuncio ${idx + 1} de ${n}`}
            aria-current={idx === i ? "true" : undefined}
            className="amazon-dot"
          ><span aria-hidden="true" /></button>
        ))}
      </div>
    </section>
  );
}
