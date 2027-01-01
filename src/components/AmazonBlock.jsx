import { amazonEnabled, amazonPromoUrl, AMAZON_DISCLOSURE, AFFILIATE_REL } from "../lib/amazon.js";

// Textos propios de cada bloque. Sin precios ni imágenes de Amazon: solo texto y el botón.
const BLOQUES = {
  prime: { etiqueta: "Suscripción", titulo: "Amazon Prime: envíos y servicios en una sola cuota", texto: "Si compras a menudo en Amazon, Prime puede ahorrarte gastos de envío y suma servicios como Prime Video. Mira las condiciones y si hay prueba gratuita disponible antes de decidir.", boton: "Ver Amazon Prime" },
  pruebaPrimero: { etiqueta: "Prueba", titulo: "Prime: prueba primero, paga después", texto: "Una forma de probar el servicio con un pedido antes de hacer el primer pago. Revisa en la página de Amazon cómo funciona y qué condiciones tiene.", boton: "Ver la prueba" },
  audible: { etiqueta: "Audiolibros", titulo: "Audible: escucha libros en tus trayectos", texto: "Audiolibros para el coche, el paseo o las tareas de casa. Comprueba si hay prueba gratuita y cómo cancelar antes de contratar.", boton: "Ver Audible" },
  musica: { etiqueta: "Música", titulo: "Amazon Music Unlimited: música a la carta", texto: "Un servicio de música por suscripción. Compara con el que ya uses y mira las condiciones de cancelación.", boton: "Ver Amazon Music" },
  kindle: { etiqueta: "Lectura", titulo: "Kindle Unlimited: una biblioteca digital", texto: "Libros electrónicos por suscripción. Compensa si lees mucho y los títulos que te interesan están en el catálogo.", boton: "Ver Kindle Unlimited" },
  video: { etiqueta: "Series y cine", titulo: "Prime Video: series y películas", texto: "Parte del catálogo puede requerir pago aparte y cambia con el tiempo. Comprueba que lo que quieres ver está incluido.", boton: "Ver Prime Video" },
  estudiantes: { etiqueta: "Estudiantes", titulo: "Prime Student para quien estudia", texto: "Modalidad pensada para estudiantes que cumplan los requisitos de Amazon. Compara condiciones con Prime general.", boton: "Ver Prime Student" },
  boda: { etiqueta: "Listas", titulo: "Lista de bodas de Amazon", texto: "Para que familia y amigos te regalen lo que de verdad necesitas. Revisa qué admite y los plazos de Amazon.", boton: "Ver lista de bodas" },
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
  nacimiento: { etiqueta: "Listas", titulo: "Lista de nacimiento de Amazon", texto: "Una lista para la llegada del bebé, con lo que necesitas de verdad. Mira ventajas y plazos en la página de Amazon.", boton: "Ver lista de nacimiento" }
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
      style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)", borderLeft: "4px solid var(--brand-accent)" }}
    >
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--text-secondary)" }}>
          Publicidad · Enlace de afiliado · {b.etiqueta}
        </p>
        <h2 className="font-display text-xl sm:text-2xl leading-tight mt-1 break-words">{b.titulo}</h2>
        <p className="text-sm mt-1.5 leading-relaxed">{b.texto}</p>
        <p className="text-[11px] mt-2" style={{ color: "var(--text-secondary)" }}>{AMAZON_DISCLOSURE}</p>
      </div>
      <a
        href={href}
        target="_blank"
        rel={AFFILIATE_REL}
        className="shrink-0 inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-md bg-brand text-white font-bold text-sm text-center hover:opacity-90 w-full sm:w-auto"
      >
        {b.boton} →
      </a>
    </aside>
  );
}
