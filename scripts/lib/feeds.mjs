/** Canonical RSS/Atom registry shared by ingestion and release validation. */
export const FEEDS = [
  // ── Política / España / Portada ──────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/espana/portada", fuente: "El País", categoria: "politica" },
  { url: "https://www.elmundo.es/rss/espana.xml", fuente: "El Mundo", categoria: "politica" },
  { url: "https://www.abc.es/rss/feeds/abc_EspanaEspana.xml", fuente: "ABC", categoria: "politica" },
  { url: "https://www.lavanguardia.com/rss/home.xml", fuente: "La Vanguardia", categoria: "politica" },
  { url: "https://www.elconfidencial.com/rss/espana.xml", fuente: "El Confidencial", categoria: "politica" },
  { url: "https://www.eldiario.es/rss/", fuente: "elDiario.es", categoria: "politica" },
  { url: "https://www.elespanol.com/rss/", fuente: "El Español", categoria: "politica" },
  { url: "https://www.publico.es/rss/publico/politica", fuente: "Público", categoria: "politica" },
  { url: "https://www.rtve.es/api/noticias.rss", fuente: "RTVE", categoria: "politica" },
  { url: "https://www.20minutos.es/rss/ultima-hora/", fuente: "20minutos", categoria: "politica" },
  { url: "https://cadenaser.com/rss/portada/", fuente: "Cadena SER", categoria: "politica" },
  { url: "https://www.ondacero.es/rss/noticias.xml", fuente: "Onda Cero", categoria: "politica" },
  { url: "https://www.elperiodico.com/es/rss/rss_portada.xml", fuente: "El Periódico", categoria: "politica" },

  // ── Ciberseguridad ───────────────────────────────────────────────────────
  { url: "https://www.incibe.es/rss/alertas-avisos.xml", fuente: "INCIBE", categoria: "ccn-cert" },
  { url: "https://www.cisa.gov/cybersecurity-advisories/all.xml", fuente: "CISA", categoria: "ccn-cert" },
  { url: "https://www.bleepingcomputer.com/feed/", fuente: "BleepingComputer", categoria: "ccn-cert" },
  { url: "https://feeds.feedburner.com/TheHackersNews", fuente: "The Hacker News", categoria: "ccn-cert" },
  { url: "https://krebsonsecurity.com/feed/", fuente: "Krebs on Security", categoria: "ccn-cert" },
  { url: "https://www.helpnetsecurity.com/feed/", fuente: "Help Net Security", categoria: "ccn-cert" },
  { url: "https://securelist.com/feed/", fuente: "Kaspersky Securelist", categoria: "ccn-cert" },
  { url: "https://www.darkreading.com/rss.xml", fuente: "Dark Reading", categoria: "ccn-cert" },
  { url: "https://www.redeszone.net/feed/", fuente: "RedesZone", categoria: "ccn-cert" },
  { url: "https://www.muyseguridad.net/feed/", fuente: "MuySeguridad", categoria: "ccn-cert" },

  // ── Inteligencia y Defensa ───────────────────────────────────────────────
  { url: "https://www.defensa.gob.es/Galerias/rss/gabinete-comunicacion-noticias.xml", fuente: "Ministerio de Defensa", categoria: "cni" },
  { url: "https://www.ieee.es/rss/publicaciones.xml", fuente: "IEEE España", categoria: "cni" },
  { url: "https://www.realinstitutoelcano.org/feed/", fuente: "Real Instituto Elcano", categoria: "cni" },
  { url: "https://www.lisainstitute.com/blogs/blog/rss.xml", fuente: "LISA Institute", categoria: "cni" },
  { url: "https://www.infodefensa.com/rss", fuente: "Infodefensa", categoria: "cni" },
  { url: "https://www.defensa.com/rss", fuente: "Defensa.com", categoria: "cni" },

  // ── Internacional ────────────────────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/internacional/portada", fuente: "El País Internacional", categoria: "internacional" },
  { url: "https://www.elmundo.es/rss/internacional.xml", fuente: "El Mundo Internacional", categoria: "internacional" },
  { url: "https://www.lavanguardia.com/rss/internacional.xml", fuente: "La Vanguardia Internacional", categoria: "internacional" },
  { url: "https://feeds.bbci.co.uk/news/world/rss.xml", fuente: "BBC News", categoria: "internacional" },
  { url: "https://www.aljazeera.com/xml/rss/all.xml", fuente: "Al Jazeera", categoria: "internacional" },
  { url: "https://www.theguardian.com/world/rss", fuente: "The Guardian", categoria: "internacional" },
  { url: "https://www.euronews.com/rss?format=mrss&level=theme&name=news", fuente: "Euronews", categoria: "internacional" },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml", fuente: "The New York Times", categoria: "internacional" },
  { url: "https://www.infobae.com/feeds/rss/", fuente: "Infobae", categoria: "internacional" },
  { url: "https://www.politico.eu/feed/", fuente: "Politico Europe", categoria: "internacional" },

  // ── Tecnología ───────────────────────────────────────────────────────────
  { url: "https://www.xataka.com/feedburner.xml", fuente: "Xataka", categoria: "tecnologia" },
  { url: "https://www.genbeta.com/feedburner.xml", fuente: "Genbeta", categoria: "tecnologia" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/tecnologia/portada", fuente: "El País Tecnología", categoria: "tecnologia" },
  { url: "https://www.elmundo.es/rss/tecnologia.xml", fuente: "El Mundo Tecnología", categoria: "tecnologia" },
  { url: "https://www.lavanguardia.com/rss/tecnologia.xml", fuente: "La Vanguardia Tecnología", categoria: "tecnologia" },
  { url: "https://www.theverge.com/rss/index.xml", fuente: "The Verge", categoria: "tecnologia" },
  { url: "https://techcrunch.com/feed/", fuente: "TechCrunch", categoria: "tecnologia" },
  { url: "https://feeds.arstechnica.com/arstechnica/technology-lab", fuente: "Ars Technica", categoria: "tecnologia" },
  { url: "https://www.wired.com/feed/rss", fuente: "Wired", categoria: "tecnologia" },

  // ── Economía ─────────────────────────────────────────────────────────────
  { url: "https://www.expansion.com/rss/portada.xml", fuente: "Expansión", categoria: "economia" },
  { url: "https://www.eleconomista.es/rss/rss-seleccion-ee.php", fuente: "elEconomista", categoria: "economia" },
  { url: "https://cincodias.elpais.com/seccion/rss/economia/", fuente: "Cinco Días", categoria: "economia" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/economia/portada", fuente: "El País Economía", categoria: "economia" },
  { url: "https://www.elconfidencial.com/rss/economia.xml", fuente: "El Confidencial Economía", categoria: "economia" },
  { url: "https://www.elmundo.es/rss/economia.xml", fuente: "El Mundo Economía", categoria: "economia" },
  { url: "https://www.bolsamania.com/noticias/rss/", fuente: "Bolsamanía", categoria: "economia" },

  // ── Deportes ─────────────────────────────────────────────────────────────
  { url: "https://e00-marca.uecdn.es/rss/portada.xml", fuente: "Marca", categoria: "deportes" },
  { url: "https://www.as.com/rss/tags/ultimas_noticias.xml", fuente: "AS", categoria: "deportes" },
  { url: "https://www.mundodeportivo.com/rss/home.xml", fuente: "Mundo Deportivo", categoria: "deportes" },
  { url: "https://www.sport.es/rss/portada.xml", fuente: "Sport", categoria: "deportes" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/portada", fuente: "El País Deportes", categoria: "deportes" },
  { url: "https://feeds.bbci.co.uk/sport/rss.xml", fuente: "BBC Sport", categoria: "deportes" },

  // ── Ciencia ──────────────────────────────────────────────────────────────
  { url: "https://www.agenciasinc.es/rss/Noticias", fuente: "Agencia SINC", categoria: "ciencia" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/ciencia/portada", fuente: "El País Ciencia", categoria: "ciencia" },
  { url: "https://www.elmundo.es/rss/ciencia.xml", fuente: "El Mundo Ciencia", categoria: "ciencia" },
  { url: "https://www.lavanguardia.com/rss/ciencia.xml", fuente: "La Vanguardia Ciencia", categoria: "ciencia" },
  { url: "https://www.nationalgeographic.com.es/rss/ciencia", fuente: "National Geographic", categoria: "ciencia" },
  { url: "https://phys.org/rss-feed/", fuente: "Phys.org", categoria: "ciencia" },
  { url: "https://feeds.nature.com/nature/rss/current", fuente: "Nature", categoria: "ciencia" },

  // ── Salud ────────────────────────────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/salud/portada", fuente: "El País Salud", categoria: "salud" },
  { url: "https://www.elmundo.es/rss/salud.xml", fuente: "El Mundo Salud", categoria: "salud" },
  { url: "https://www.lavanguardia.com/rss/vida/salud.xml", fuente: "La Vanguardia Salud", categoria: "salud" },
  { url: "https://www.infosalus.com/rss/", fuente: "Infosalus", categoria: "salud" },
  { url: "https://feeds.bbci.co.uk/news/health/rss.xml", fuente: "BBC Salud", categoria: "salud" },

  // ── Biomedicina ──────────────────────────────────────────────────────────
  { url: "https://www.sciencedaily.com/rss/health_medicine.xml", fuente: "ScienceDaily Medicine", categoria: "biomedicina" },
  { url: "https://feeds.nature.com/nature/rss/subject/biomedicine", fuente: "Nature Biomedicine", categoria: "biomedicina" },
  { url: "https://www.medicalnewstoday.com/rss/news", fuente: "Medical News Today", categoria: "biomedicina" },
  { url: "https://www.csic.es/es/actualidad/noticias/rss", fuente: "CSIC", categoria: "biomedicina" },

  // ── Espacio ──────────────────────────────────────────────────────────────
  { url: "https://www.nasa.gov/rss/dyn/breaking_news.rss", fuente: "NASA", categoria: "espacio" },
  { url: "https://www.esa.int/rssfeed/Our_Activities/Space_Science", fuente: "ESA", categoria: "espacio" },
  { url: "https://www.space.com/feeds/all", fuente: "Space.com", categoria: "espacio" },
  { url: "https://spacenews.com/feed/", fuente: "SpaceNews", categoria: "espacio" },
  { url: "https://www.universetoday.com/feed/", fuente: "Universe Today", categoria: "espacio" },

  // ── Renovables ───────────────────────────────────────────────────────────
  { url: "https://www.energias-renovables.com/feed/", fuente: "Energías Renovables", categoria: "renovables" },
  { url: "https://www.pv-magazine.es/feed/", fuente: "PV Magazine España", categoria: "renovables" },
  { url: "https://electrek.co/feed/", fuente: "Electrek", categoria: "renovables" },
  { url: "https://www.evwind.com/feed/", fuente: "EVWind", categoria: "renovables" },

  // ── Ecosistema ───────────────────────────────────────────────────────────
  { url: "https://www.ecoticias.com/rss/", fuente: "Ecoticias", categoria: "ecosistema" },
  { url: "https://www.ambientum.com/feed/", fuente: "Ambientum", categoria: "ecosistema" },
  { url: "https://www.eldiario.es/rss/medioambiente/", fuente: "elDiario Medio Ambiente", categoria: "ecosistema" },
  { url: "https://www.greenpeace.org/spain/feed/", fuente: "Greenpeace España", categoria: "ecosistema" },
  { url: "https://www.lavanguardia.com/rss/natural.xml", fuente: "La Vanguardia Natural", categoria: "ecosistema" },

  // ── Cultura ──────────────────────────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/cultura/portada", fuente: "El País Cultura", categoria: "cultura" },
  { url: "https://www.elmundo.es/rss/cultura.xml", fuente: "El Mundo Cultura", categoria: "cultura" },
  { url: "https://www.lavanguardia.com/rss/cultura.xml", fuente: "La Vanguardia Cultura", categoria: "cultura" },
  { url: "https://www.ecartelera.com/rss/", fuente: "eCartelera", categoria: "cultura" },
  { url: "https://vandal.elespanol.com/rss/noticias/", fuente: "Vandal", categoria: "cultura" },

  // ── Motor ────────────────────────────────────────────────────────────────
  { url: "https://www.motorpasion.com/feedburner.xml", fuente: "Motorpasión", categoria: "motor" },
  { url: "https://www.motorsport.com/rss/f1/news/", fuente: "Motorsport F1", categoria: "motor" },
  { url: "https://www.autopista.es/rss/", fuente: "Autopista", categoria: "motor" },
  { url: "https://www.crash.net/rss/f1", fuente: "Crash.net F1", categoria: "motor" },

  // ── Sucesos ──────────────────────────────────────────────────────────────
  { url: "https://www.elmundo.es/rss/espana/sucesos.xml", fuente: "El Mundo Sucesos", categoria: "sucesos" },
  { url: "https://www.abc.es/rss/feeds/abc_Sucesos.xml", fuente: "ABC Sucesos", categoria: "sucesos" },
  { url: "https://www.lavanguardia.com/rss/sucesos.xml", fuente: "La Vanguardia Sucesos", categoria: "sucesos" },
  { url: "https://www.elconfidencial.com/rss/espana/sucesos.xml", fuente: "El Confidencial Sucesos", categoria: "sucesos" },

  // ── Viajes ───────────────────────────────────────────────────────────────
  { url: "https://www.nationalgeographic.com.es/rss/viajes", fuente: "Nat Geo Viajes", categoria: "viajes" },
  { url: "https://www.lavanguardia.com/rss/viajes.xml", fuente: "La Vanguardia Viajes", categoria: "viajes" },
  { url: "https://www.elmundo.es/rss/viajes.xml", fuente: "El Mundo Viajes", categoria: "viajes" },
  { url: "https://www.viajejet.com/feed/", fuente: "Viajejet", categoria: "viajes" },

  // ── Gastronomía ──────────────────────────────────────────────────────────
  { url: "https://www.directoalpaladar.com/feedburner.xml", fuente: "Directo al Paladar", categoria: "gastronomia" },
  { url: "https://www.lavanguardia.com/rss/comer.xml", fuente: "La Vanguardia Comer", categoria: "gastronomia" },
  { url: "https://www.gastronomiaycia.com/feed/", fuente: "Gastronomía & Cía", categoria: "gastronomia" },
  { url: "https://www.recetasderechupete.com/feed/", fuente: "Recetas de Rechupete", categoria: "gastronomia" },

  // ── Educación ────────────────────────────────────────────────────────────
  { url: "https://www.educaciontrespuntocero.com/feed/", fuente: "Educación 3.0", categoria: "educacion" },
  { url: "https://www.lavanguardia.com/rss/vida/educacion.xml", fuente: "La Vanguardia Educación", categoria: "educacion" },
  { url: "https://www.abc.es/rss/feeds/abc_Educacion.xml", fuente: "ABC Educación", categoria: "educacion" },
  { url: "https://www.eldiario.es/rss/educacion/", fuente: "elDiario Educación", categoria: "educacion" },

  // ── Criptomonedas ────────────────────────────────────────────────────────
  { url: "https://es.cointelegraph.com/rss", fuente: "Cointelegraph ES", categoria: "criptomonedas" },
  { url: "https://www.criptonoticias.com/feed/", fuente: "CriptoNoticias", categoria: "criptomonedas" },
  { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", fuente: "CoinDesk", categoria: "criptomonedas" },
  { url: "https://decrypt.co/feed", fuente: "Decrypt", categoria: "criptomonedas" },
  { url: "https://beincrypto.es/feed/", fuente: "BeInCrypto ES", categoria: "criptomonedas" },

  // ── Moda ─────────────────────────────────────────────────────────────────
  { url: "https://www.vogue.es/rss", fuente: "Vogue España", categoria: "moda" },
  { url: "https://www.trendencias.com/feedburner.xml", fuente: "Trendencias", categoria: "moda" },
  { url: "https://www.elle.com/es/rss/all.xml/", fuente: "ELLE España", categoria: "moda" },
  { url: "https://fashionunited.es/rss", fuente: "FashionUnited ES", categoria: "moda" },

  // ── Empleo ───────────────────────────────────────────────────────────────
  { url: "https://www.expansion.com/rss/empleo.xml", fuente: "Expansión Empleo", categoria: "empleo" },
  { url: "https://www.eleconomista.es/rss/rss-empleo.php", fuente: "elEconomista Empleo", categoria: "empleo" },
  { url: "https://www.elconfidencial.com/rss/economia/laboral.xml", fuente: "El Confidencial Laboral", categoria: "empleo" },
  { url: "https://blog.infojobs.net/feed", fuente: "InfoJobs Blog", categoria: "empleo" },

  // ── Inmobiliaria ─────────────────────────────────────────────────────────
  { url: "https://www.idealista.com/news/feed", fuente: "idealista/news", categoria: "inmobiliaria" },
  { url: "https://www.expansion.com/rss/inmobiliario.xml", fuente: "Expansión Inmobiliario", categoria: "inmobiliaria" },
  { url: "https://www.eleconomista.es/rss/rss-inmobiliario.php", fuente: "elEconomista Inmobiliario", categoria: "inmobiliaria" },
  { url: "https://www.elconfidencial.com/rss/vivienda.xml", fuente: "El Confidencial Vivienda", categoria: "inmobiliaria" },

  // ── Agricultura ──────────────────────────────────────────────────────────
  { url: "https://www.agronegocios.es/feed/", fuente: "Agronegocios", categoria: "agricultura" },
  { url: "https://www.agrodigital.com/feed/", fuente: "AgroDigital", categoria: "agricultura" },
  { url: "https://www.agronewscastillayleon.com/feed/", fuente: "AgroNews CyL", categoria: "agricultura" },
  { url: "https://www.freshplaza.es/rss/", fuente: "FreshPlaza ES", categoria: "agricultura" },
  // Respaldo extra para verticales de baja cadencia
  { url: "https://www.eldiario.es/rss/economia/", fuente: "elDiario Economía", categoria: "economia" },
  { url: "https://www.20minutos.es/rss/vivienda/", fuente: "20minutos Vivienda", categoria: "inmobiliaria" },
  { url: "https://www.20minutos.es/rss/empleo/", fuente: "20minutos Empleo", categoria: "empleo" },
  { url: "https://www.20minutos.es/rss/viajes/", fuente: "20minutos Viajes", categoria: "viajes" },
  { url: "https://www.agenciasinc.es/rss/Noticias/Salud", fuente: "Agencia SINC Salud", categoria: "biomedicina" },
];
