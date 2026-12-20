/**
 * Piezas automáticas largas (550 palabras o más) hechas SOLO con datos públicos oficiales.
 *  - BOE por secciones (I a V): cada pieza lista, organismo a organismo, los títulos literales del día.
 *  - Generación eléctrica del día anterior (Red Eléctrica, REData).
 * Ninguna se publica si la fuente no da datos completos o si el texto no llega a MIN_PALABRAS.
 */
export const MIN_PALABRAS = 550;

const TZ = "Europe/Madrid";
const AUTOR = "NOTICIASE Datos";
const CARGO = "Pieza automática con datos oficiales";
const IMAGEN = "/og/servicios-espana.png";

export function palabrasPieza(p) {
  return [p?.resumen, ...(p?.claves || []), ...(p?.parrafos || [])].join(" ").split(/\s+/).filter(Boolean).length;
}
export function tiempoLecturaMin(palabras) {
  return `${Math.max(2, Math.ceil(palabras / 200))} min`;
}

export function fechaLargaEs(ymd) {
  return new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" })
    .format(new Date(`${ymd}T12:00:00Z`))
    .replace(",", "");
}

const MINUSCULAS = new Set(["de", "del", "la", "las", "los", "el", "y", "e", "en", "para", "por", "a", "al", "con", "o"]);
export function nombreOrganismo(n) {
  return String(n || "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && MINUSCULAS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const recorta = (t, n) => {
  const limpio = String(t).replace(/\s+/g, " ").replace(/\.\s*$/, "");
  return limpio.length > n ? `${limpio.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : limpio;
};

// ---------------- BOE por secciones ----------------
export const SECCIONES_BOE = {
  I: {
    slug: "i",
    nombre: "Disposiciones generales",
    explica:
      "La sección I reúne las normas de alcance general: leyes, reales decretos-leyes, reales decretos, órdenes ministeriales y resoluciones con efectos para todos. Salvo que el propio texto diga otra cosa, las leyes entran en vigor a los veinte días de su completa publicación en el BOE, según el artículo 2 del Código Civil, y por eso conviene fijarse en la disposición final de cada norma, donde se concreta la fecha de entrada en vigor.",
  },
  II: {
    slug: "ii",
    nombre: "Autoridades y personal",
    explica:
      "La sección II se divide en dos apartados: el A recoge nombramientos, situaciones e incidencias del personal de las administraciones, y el B, las oposiciones y concursos, con sus convocatorias, listas de admitidos y tribunales. Es la sección que miran quienes preparan unas oposiciones, porque los plazos de solicitud empiezan a contar desde la publicación en el BOE.",
  },
  III: {
    slug: "iii",
    nombre: "Otras disposiciones",
    explica:
      "La sección III agrupa lo que no es una norma general ni una cuestión de personal: convenios entre administraciones, resoluciones de ayudas y subvenciones, premios, convenios colectivos, homologaciones, registros y correcciones de errores. Son textos de menor alcance general, pero a menudo muy concretos para quien los necesita, como las empresas incluidas en un convenio o los beneficiarios de una ayuda.",
  },
  IV: {
    slug: "iv",
    nombre: "Administración de Justicia",
    explica:
      "La sección IV publica los anuncios de la Administración de Justicia: edictos, citaciones, notificaciones por comparecencia y otros avisos de juzgados y tribunales. Su publicación en el BOE sirve para que lo acordado llegue a las personas que no han podido ser localizadas por otras vías.",
  },
  V: {
    slug: "v",
    nombre: "Anuncios",
    explica:
      "La sección V recoge los anuncios, en tres apartados: el A, de licitaciones y adjudicaciones de contratos públicos; el B, de otros anuncios oficiales, como subastas, información pública o expropiaciones, y el C, de anuncios particulares, como convocatorias de juntas o avisos mercantiles. Muchas empresas la consultan para saber qué contratos públicos se licitan.",
  },
};

export function claveSeccion(sec) {
  const m = String(sec?.nombre || "").trim().match(/^(I{1,3}|IV|V)\s*\./i);
  if (m) return m[1].toUpperCase();
  const cod = String(sec?.codigo || "").trim();
  if (/^1/.test(cod)) return "I";
  if (/^2/.test(cod)) return "II";
  if (/^3/.test(cod)) return "III";
  if (/^4/.test(cod)) return "IV";
  if (/^5/.test(cod)) return "V";
  return null;
}

const TIPOS = [
  ["reales decretos-leyes", /^Real Decreto-ley/i],
  ["reales decretos", /^Real Decreto(?!-ley)/i],
  ["leyes", /^Ley\b/i],
  ["órdenes", /^Orden\b/i],
  ["resoluciones", /^Resoluci[oó]n/i],
  ["convenios", /convenio/i],
  ["anuncios", /^Anuncio/i],
  ["edictos", /^(Edicto|Cédula|Cedula)/i],
];

export function contarTipos(items) {
  const out = [];
  for (const [nombre, re] of TIPOS) {
    const n = items.filter((it) => re.test(it.titulo)).length;
    if (n > 0) out.push([nombre, n]);
  }
  return out;
}

export function agruparPorOrganismo(items) {
  const m = new Map();
  for (const it of items) {
    const k = it.departamento || "Sin organismo indicado";
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(it);
  }
  return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "es"));
}

export function frasesPorOrganismo(items, { maxOrganismos = 9, maxTitulos = 4, maxLargo = 260 } = {}) {
  return agruparPorOrganismo(items)
    .slice(0, maxOrganismos)
    .map(([org, lista]) => {
      const titulos = lista.slice(0, maxTitulos).map((it) => `«${recorta(it.titulo, maxLargo)}»`);
      const resto = lista.length - titulos.length;
      return `${nombreOrganismo(org)} publica ${plural(lista.length, "texto", "textos")}: ${titulos.join("; ")}${resto > 0 ? `; y ${resto === 1 ? "otro más" : `${resto} más`}` : ""}.`;
    });
}

export function buildBoeSeccionPiece(ymd, boe, clave, { nowIso = new Date().toISOString() } = {}) {
  const meta = SECCIONES_BOE[clave];
  if (!meta) return null;
  const items = boe.secciones.filter((s) => claveSeccion(s) === clave).flatMap((s) => s.items);
  if (items.length < 6) return null;
  const dia = fechaLargaEs(ymd);
  const [y, m, d] = ymd.split("-");
  const num = boe.numero ? ` n.º ${boe.numero}` : "";
  const tipos = contarTipos(items);
  const orgs = agruparPorOrganismo(items);
  const frases = frasesPorOrganismo(items);
  const sumarioUrl = `https://www.boe.es/boe/dias/${y}/${m}/${d}/`;

  const parrafos = [
    `El Boletín Oficial del Estado${num} del ${dia} publica ${plural(items.length, "texto", "textos")} en la sección ${clave}, «${meta.nombre}», repartidos entre ${plural(orgs.length, "organismo", "organismos")}. ${orgs.length > 1 ? `Los que más firman son ${orgs.slice(0, 3).map(([n, l]) => `${nombreOrganismo(n)} (${l.length})`).join(", ")}.` : ""}`,
    meta.explica,
    ...(tipos.length
      ? [`Por tipo de texto, según el título oficial de cada publicación: ${tipos.map(([n, c]) => `${c} ${n}`).join(", ")}. Un mismo texto puede encajar en más de un tipo, por ejemplo una resolución que publica un convenio, de modo que las cifras no tienen por qué sumar el total.`]
      : []),
    "A continuación se reproducen, organismo por organismo, los títulos oficiales tal como los publica el BOE:",
    ...frases,
    "El texto completo y con validez oficial de cada publicación está en boe.es. La edición electrónica del BOE tiene carácter oficial y auténtico, según el Real Decreto 181/2008, y las fuentes de esta pieza enlazan al sumario del día y a los primeros textos.",
    "Esta pieza se genera automáticamente con la API de datos abiertos del BOE, sin redacción humana: no resume ni interpreta los textos, solo cuenta, agrupa y reproduce literalmente los títulos oficiales. Si el BOE no entrega datos completos del día, no se publica.",
  ];

  const clavesTxt = [
    `${plural(items.length, "texto publicado", "textos publicados")} en la sección ${clave} (${meta.nombre}).`,
    orgs.length > 1 ? `Organismos con más textos: ${orgs.slice(0, 3).map(([n, l]) => `${nombreOrganismo(n)} (${l.length})`).join(", ")}.` : `Organismo: ${nombreOrganismo(orgs[0][0])}.`,
    tipos.length ? `Tipos más frecuentes: ${[...tipos].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, c]) => `${c} ${n}`).join(", ")}.` : `Texto más destacado: ${recorta(items[0].titulo, 160)}.`,
  ];

  const piece = {
    slug: `boe-${SECCIONES_BOE[clave].slug}-${ymd}`,
    titulo: `BOE del ${dia}: ${plural(items.length, "publicación", "publicaciones")} en «${meta.nombre}»`,
    resumen: `El BOE${num} del ${dia} publica ${plural(items.length, "texto", "textos")} en la sección ${clave} («${meta.nombre}») de ${plural(orgs.length, "organismo", "organismos")}; el primero es «${recorta(items[0].titulo, 150)}».`,
    categoria: clave === "V" || clave === "III" ? "economia" : "politica",
    etiqueta: "Datos · BOE",
    autor: AUTOR,
    cargoAutor: CARGO,
    automatica: true,
    esNoticia: true,
    fechaPublicacion: nowIso,
    fechaActualizacion: nowIso,
    tiempoLectura: "3 min",
    imagen: IMAGEN,
    claves: clavesTxt,
    parrafos,
    tabla: {
      caption: `Publicaciones de la sección ${clave} del BOE del ${dia}, por organismo. Fuente: Agencia Estatal Boletín Oficial del Estado.`,
      headers: ["Organismo", "Textos"],
      rows: orgs.slice(0, 15).map(([n, l]) => [nombreOrganismo(n), String(l.length)]),
    },
    fuentes: [
      { nombre: `Sumario del BOE${num} (${dia})`, url: sumarioUrl },
      ...items.filter((it) => it.url).slice(0, 4).map((it) => ({ nombre: recorta(it.titulo, 90), url: it.url })),
    ],
    datos: { fecha: ymd, seccion: clave, total: items.length },
  };
  piece.tiempoLectura = tiempoLecturaMin(palabrasPieza(piece));
  return piece;
}

// ---------------- Generación eléctrica (REData) ----------------
const RENOVABLES = ["Eólica", "Hidráulica", "Solar fotovoltaica", "Solar térmica", "Hidroeólica", "Otras renovables", "Residuos renovables", "Biocombustibles", "Biogás", "Biomasa"];
const NO_RENOVABLES = ["Nuclear", "Ciclo combinado", "Carbón", "Cogeneración", "Motores diésel", "Turbina de gas", "Turbina de vapor", "Residuos no renovables", "Generación auxiliar", "Fuel + Gas"];
const DESCRIPCION = {
  "Eólica": "la que producen los aerogeneradores con el viento",
  "Hidráulica": "la de las centrales que aprovechan el agua de ríos y embalses",
  "Solar fotovoltaica": "la de los paneles solares, que solo produce con luz del día",
  "Solar térmica": "la de las centrales que concentran el calor del sol",
  "Nuclear": "la de las centrales nucleares, que funcionan de forma continua",
  "Ciclo combinado": "la de las centrales de gas natural, que entran cuando falta otra generación",
  "Carbón": "la de las centrales de carbón",
  "Cogeneración": "la de instalaciones industriales que producen a la vez electricidad y calor",
  "Biocombustibles": "la que se obtiene quemando biomasa y biogás de origen vegetal o de residuos orgánicos",
};

export function parseGeneracion(json, ymd) {
  const included = Array.isArray(json?.included) ? json.included : [];
  const techs = [];
  for (const s of included) {
    const titulo = String(s?.attributes?.title || s?.type || "").trim();
    const reno = RENOVABLES.includes(titulo);
    if (!reno && !NO_RENOVABLES.includes(titulo)) continue;
    const values = Array.isArray(s?.attributes?.values) ? s.attributes.values : [];
    const delDia = values.filter((v) => String(v?.datetime || "").startsWith(ymd) && Number.isFinite(Number(v?.value)));
    if (!delDia.length) continue;
    const mwh = delDia.reduce((a, v) => a + Number(v.value), 0);
    if (mwh < 0) continue;
    techs.push({ titulo, reno, mwh });
  }
  if (techs.length < 5) return null;
  const total = techs.reduce((a, t) => a + t.mwh, 0);
  // Un día completo de generación nacional ronda 400-800 GWh; fuera de 150 GWh a 1.200 GWh el dato no es creíble.
  if (!(total > 150000 && total < 1200000)) return null;
  const hay = (t) => techs.some((x) => x.titulo === t);
  if (!hay("Eólica") || !hay("Nuclear") || !hay("Solar fotovoltaica")) return null;
  return { techs, total };
}

const gwh = (mwh) => `${(mwh / 1000).toFixed(1).replace(".", ",")} GWh`;
const pc = (x) => `${(x * 100).toFixed(1).replace(".", ",")} %`;

export function buildGeneracionPiece(ymd, data, { previous = null, nowIso = new Date().toISOString() } = {}) {
  const { techs, total } = data;
  const orden = [...techs].sort((a, b) => b.mwh - a.mwh);
  const reno = techs.filter((t) => t.reno).reduce((a, t) => a + t.mwh, 0);
  const share = (n) => (techs.find((t) => t.titulo === n)?.mwh || 0) / total;
  const dia = fechaLargaEs(ymd);
  const top3 = orden.slice(0, 3);
  let comparacion = "";
  if (previous?.datos?.renovable > 0) {
    const d = (reno / total - previous.datos.renovable) * 100;
    comparacion = Math.abs(d) < 0.5
      ? `El peso de las renovables es prácticamente el mismo que el día anterior (${pc(previous.datos.renovable)}).`
      : `El peso de las renovables ${d > 0 ? "sube" : "baja"} ${Math.abs(d).toFixed(1).replace(".", ",")} puntos respecto al día anterior (${pc(previous.datos.renovable)}).`;
  }
  const lineas = orden
    .filter((t) => t.mwh > 0)
    .map((t) => `${t.titulo} aportó ${gwh(t.mwh)}, el ${pc(t.mwh / total)} del total${DESCRIPCION[t.titulo] ? `; es ${DESCRIPCION[t.titulo]}` : ""}.`);

  const parrafos = [
    `Red Eléctrica ha publicado la estructura de generación eléctrica del ${dia}. La producción total de las tecnologías de generación incluidas fue de ${gwh(total)}, de los que ${gwh(reno)} (${pc(reno / total)}) procedieron de fuentes renovables y ${gwh(total - reno)} (${pc(1 - reno / total)}) de fuentes no renovables.`,
    `La tecnología que más produjo fue ${top3[0].titulo} (${pc(top3[0].mwh / total)}), seguida de ${top3[1].titulo} (${pc(top3[1].mwh / total)}) y ${top3[2].titulo} (${pc(top3[2].mwh / total)}). ${comparacion}`,
    "Tecnología por tecnología, estas son las cifras del día:",
    ...lineas,
    `Para situar las cifras: la eólica y la solar fotovoltaica dependen del tiempo, así que su aportación cambia mucho de un día a otro; en un día de viento, la eólica puede ser la primera tecnología, y en uno sin viento y con nubes, el ciclo combinado, que quema gas natural, suele cubrir la diferencia. La nuclear, en cambio, aporta casi lo mismo cada día porque sus reactores funcionan de forma continua (${pc(share("Nuclear"))} ese día), y la hidráulica depende de las lluvias y de cuánta agua guarden los embalses.`,
    `Las renovables sumaron el ${pc(reno / total)} de la generación, con la eólica en el ${pc(share("Eólica"))} y la solar fotovoltaica en el ${pc(share("Solar fotovoltaica"))}. La generación de un día no es el consumo: parte de la electricidad se importa o se exporta por las interconexiones, se usa para bombear agua en las centrales reversibles o se pierde en las redes, de modo que estas cifras describen cómo se produjo la electricidad, no cuánta se consumió.`,
    `Conviene distinguir entre renovables y no renovables. Entre las renovables se cuentan la eólica, la hidráulica, la solar fotovoltaica y la solar térmica, que aprovechan recursos que se reponen de forma natural. Entre las no renovables, la nuclear, el ciclo combinado, el carbón y la cogeneración, que dependen de combustibles que se agotan o, en el caso de la nuclear, de uranio. Ese día la mayor tecnología renovable fue ${orden.find((t) => t.reno)?.titulo || "ninguna"} (${pc((orden.find((t) => t.reno)?.mwh || 0) / total)}) y la mayor no renovable, ${orden.find((t) => !t.reno)?.titulo || "ninguna"} (${pc((orden.find((t) => !t.reno)?.mwh || 0) / total)}).`,
    "La tabla de abajo ordena las tecnologías de mayor a menor aportación e indica, para cada una, si es renovable, cuántos gigavatios hora produjo y qué porcentaje del total supone. Un gigavatio hora equivale a mil megavatios hora, que es la unidad en la que Red Eléctrica publica los datos diarios; para hacerse una idea, un hogar medio español consume unos 3.000 kWh al año, es decir, 0,003 GWh.",
    "Esta pieza se genera automáticamente con los datos públicos de Red Eléctrica (REData, licencia CC BY 4.0), sin redacción humana. Solo cuenta las tecnologías de generación del sistema nacional y no se publica si la fuente no da datos completos.",
  ];

  const piece = {
    slug: `generacion-${ymd}`,
    titulo: `Generación eléctrica del ${dia}: las renovables aportaron el ${pc(reno / total)}`,
    resumen: `Según Red Eléctrica, la generación eléctrica del ${dia} fue de ${gwh(total)}, con un ${pc(reno / total)} de renovables. La primera tecnología fue ${top3[0].titulo} (${pc(top3[0].mwh / total)}), por delante de ${top3[1].titulo} (${pc(top3[1].mwh / total)}) y ${top3[2].titulo} (${pc(top3[2].mwh / total)}).`,
    categoria: "economia",
    etiqueta: "Datos · Generación eléctrica",
    autor: AUTOR,
    cargoAutor: CARGO,
    automatica: true,
    esNoticia: true,
    fechaPublicacion: nowIso,
    fechaActualizacion: nowIso,
    tiempoLectura: "3 min",
    imagen: IMAGEN,
    claves: [
      `Renovables: ${pc(reno / total)} de la generación (${gwh(reno)}).`,
      `Mayor aportación: ${top3[0].titulo} (${pc(top3[0].mwh / total)}); después, ${top3[1].titulo} y ${top3[2].titulo}.`,
      comparacion || `Eólica ${pc(share("Eólica"))}, solar fotovoltaica ${pc(share("Solar fotovoltaica"))}, nuclear ${pc(share("Nuclear"))}.`,
    ],
    parrafos,
    tabla: {
      caption: `Generación eléctrica por tecnología el ${dia}, en GWh y porcentaje del total. Fuente: Red Eléctrica.`,
      headers: ["Tecnología", "Origen", "GWh", "% del total"],
      rows: orden.map((t) => [t.titulo, t.reno ? "Renovable" : "No renovable", (t.mwh / 1000).toFixed(1).replace(".", ","), pc(t.mwh / total)]),
    },
    fuentes: [{ nombre: "Red Eléctrica — REData, estructura de la generación", url: "https://www.ree.es/es/datos/generacion/estructura-generacion" }],
    datos: { fecha: ymd, total: Math.round(total), renovable: Number((reno / total).toFixed(4)) },
  };
  piece.tiempoLectura = tiempoLecturaMin(palabrasPieza(piece));
  return piece;
}

export const GENERACION_URL = (ymd) =>
  `https://apidatos.ree.es/es/datos/generacion/estructura-generacion?start_date=${ymd}T00:00&end_date=${ymd}T23:59&time_trunc=day`;
