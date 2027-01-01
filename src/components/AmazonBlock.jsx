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
  eternity: { etiqueta: "Perfumes", titulo: "Calvin Klein Eternity para hombre: eau de parfum", texto: "Fragancia masculina de Calvin Klein en varios tamaños. No la hemos probado: compara tamaño, vendedor y condiciones de envío en la página de Amazon antes de comprar.", boton: "Ver Eternity en Amazon" },
  eternityMujer: { etiqueta: "Perfumes", titulo: "Calvin Klein Eternity para mujer: eau de parfum", texto: "Fragancia femenina de Calvin Klein. No la hemos probado: la disponibilidad y el vendedor cambian, así que compara tamaño, vendedor y condiciones de envío en Amazon antes de comprar.", boton: "Ver Eternity mujer en Amazon" },
  everyone: { etiqueta: "Perfumes", titulo: "Calvin Klein Everyone para mujer: eau de parfum floral y especiada", texto: "Según la ficha, notas de bergamota, lirio blanco y sándalo, en varios tamaños. No la hemos probado: lee antes nuestra guía y compara tamaño y vendedor.", boton: "Ver Everyone en Amazon" },
  portatil: { etiqueta: "Informática", titulo: "Portátil de 15,6 pulgadas con 16 GB y 512 GB de SSD", texto: "Monta un procesador Core i5 de séptima generación: útil para tareas básicas. No lo hemos probado; revisa vendedor y garantía antes de comprar.", boton: "Ver el portátil en Amazon" },
  blackview: { etiqueta: "Móviles", titulo: "Blackview Wave 10: Android 16 y 256 GB de almacenamiento", texto: "Ojo con la cifra de RAM: parte es virtual. No lo hemos probado; lee antes nuestra guía y comprueba bandas 4G y garantía.", boton: "Ver el móvil en Amazon" },
  camara: { etiqueta: "Seguridad", titulo: "Tapo C210: cámara de vigilancia wifi visible para casa", texto: "Cámara 2K giratoria con visión nocturna y detección de movimiento, de marca reconocida. No la hemos probado: lee antes nuestra guía y recuerda poner el cartel de zona videovigilada si capta zonas comunes.", boton: "Ver la Tapo C210 en Amazon" },
  boligrafo: { etiqueta: "Tecnología", titulo: "Bolígrafo grabadora con IA y 64 GB", texto: "Graba clases y reuniones y las transcribe con una app. No lo hemos probado: lee antes nuestra guía y recuerda avisar siempre a quien vayas a grabar.", boton: "Ver el bolígrafo en Amazon" },
  fuenteMascotas: { etiqueta: "Mascotas", titulo: "Fuente de agua para gatos y perros", texto: "Bomba silenciosa y filtro para que tu mascota beba más. No la hemos probado: lee antes nuestra guía con lo que conviene comprobar.", boton: "Ver la fuente en Amazon" },
  condroprotector: { etiqueta: "Mascotas", titulo: "Condroprotector para perros en masticables", texto: "Un complemento para apoyar las articulaciones de tu perro. No es un medicamento ni lo hemos probado: consulta antes al veterinario y lee nuestra guía.", boton: "Ver el condroprotector en Amazon" },
  powerbank: { etiqueta: "Tecnología", titulo: "Batería externa mini de 10.000 mAh y 45 W", texto: "Tres puertos para cargar móvil, auriculares o un portátil pequeño. No la hemos probado: lee antes nuestra guía con lo que conviene comprobar.", boton: "Ver la batería en Amazon" },
  reloj: { etiqueta: "Relojes", titulo: "Casio F-91W: el reloj digital clásico", texto: "Cronómetro, alarma diaria y calendario automático en un reloj sencillo y ligero. No lo hemos probado: comprueba la referencia exacta, el vendedor y la garantía.", boton: "Ver el Casio en Amazon" },
  nacimiento: { etiqueta: "Listas", titulo: "La lista del bebé, con lo que de verdad necesitáis", texto: "Prepara la llegada con una lista de nacimiento que familia y amigos puedan consultar.", puntos: ["Mira ventajas y plazos en la página de Amazon", "Añade solo lo que vayáis a usar"], boton: "Crear o ver la lista de nacimiento" },
};
export const AMAZON_BLOCK_KEYS = Object.keys(BLOQUES);
// Suscripciones y listas de Amazon: van después de los productos en la rotación.
const SUSCRIPCIONES = ["prime", "pruebaPrimero", "audible", "musica", "kindle", "video", "estudiantes", "boda", "nacimiento"];

// Qué productos encajan con cada sección. Un producto sin entrada aquí cuenta como «general» (sale en
// cualquier página no sensible). Para que un producto nuevo se adapte, añádelo a las secciones que le van.
const TEMAS = {
  tecnologia: ["portatil", "blackview", "camara", "reloj", "boligrafo", "powerbank"],
  ciencia: ["portatil", "blackview", "kindle"],
  espacio: ["kindle", "portatil", "reloj"],
  criptomonedas: ["portatil", "blackview", "camara"],
  "ccn-cert": ["portatil", "camara", "blackview"],
  cni: ["portatil", "camara", "blackview"],
  moda: ["eternity", "eternityMujer", "everyone", "reloj"],
  horoscopo: ["eternity", "eternityMujer", "everyone"],
  cultura: ["kindle", "audible", "musica", "video", "eternity", "eternityMujer"],
  educacion: ["estudiantes", "portatil", "kindle", "audible", "boligrafo"],
  empleo: ["portatil", "estudiantes", "audible", "reloj", "boligrafo"],
  deportes: ["reloj", "musica", "blackview", "powerbank"],
  motor: ["blackview", "camara", "musica"],
  viajes: ["audible", "musica", "blackview", "reloj", "powerbank"],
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
export const promoSeq = (n, exclude = [], tema = "") => {
  const libres = AMAZON_BLOCK_KEYS.filter((k) => !exclude.includes(k));
  let orden;
  if (tema && Object.hasOwn(TEMAS, tema)) {
    const propios = TEMAS[tema].filter((k) => libres.includes(k));
    const etiquetados = new Set(Object.values(TEMAS).flat());
    const generales = libres.filter((k) => !propios.includes(k) && (SUSCRIPCIONES.includes(k) || !etiquetados.has(k)));
    orden = [...propios, ...generales];
  } else if (tema) {
    orden = libres.filter((k) => SUSCRIPCIONES.includes(k) || !new Set(Object.values(TEMAS).flat()).has(k));
  } else {
    orden = [...libres.filter((k) => !SUSCRIPCIONES.includes(k)), ...libres.filter((k) => SUSCRIPCIONES.includes(k))];
  }
  return orden[n] || "";
};
export const promoAt = (n) => AMAZON_BLOCK_KEYS[Math.abs(n) % AMAZON_BLOCK_KEYS.length];

// Bloque grande de afiliado a Amazon. Apagado (no pinta nada) si no hay identificador de afiliado.
// Altura fija por contenido (sin carga tardía), así no mueve la página. `promo` = clave de AMAZON_PROMOS.
export default function AmazonBlock({ promo = "prime", className = "" }) {
  const b = BLOQUES[promo];
  const href = amazonEnabled() && b ? amazonPromoUrl(promo) : "";
  if (!href) return null;
  return (
    <aside
      aria-label="Publicidad: enlace de afiliado a Amazon"
      className={`amazon-block rounded-xl border p-4 sm:p-5 my-6 flex flex-col sm:flex-row sm:items-center gap-4 ${className}`}
    >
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
    </aside>
  );
}
