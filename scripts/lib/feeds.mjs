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
  { url: "https://www.20minutos.es/rss/", fuente: "20minutos", categoria: "politica" },
  { url: "https://cadenaser.com/arc/outboundfeeds/rss/?outputType=xml", fuente: "Cadena SER", categoria: "politica" },
  { url: "https://www.ondacero.es/rss/8145.xml", fuente: "Onda Cero", categoria: "politica" },

  // ── Ciberseguridad ───────────────────────────────────────────────────────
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
  { url: "https://www.defensa.gob.es/comun/rssChannel/rssNotasPrensa.xml", fuente: "Ministerio de Defensa", categoria: "cni" },
  { url: "https://www.realinstitutoelcano.org/feed/", fuente: "Real Instituto Elcano", categoria: "cni" },
  { url: "https://www.infodefensa.com/feed/all", fuente: "Infodefensa", categoria: "cni" },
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
  { url: "https://www.infobae.com/arc/outboundfeeds/rss/", fuente: "Infobae", categoria: "internacional" },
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
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/cincodias.elpais.com/portada", fuente: "Cinco Días", categoria: "economia" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/economia/portada", fuente: "El País Economía", categoria: "economia" },
  { url: "https://www.elconfidencial.com/rss/economia.xml", fuente: "El Confidencial Economía", categoria: "economia" },
  { url: "https://www.elmundo.es/rss/economia.xml", fuente: "El Mundo Economía", categoria: "economia" },

  // ── Deportes ─────────────────────────────────────────────────────────────
  { url: "https://e00-marca.uecdn.es/rss/portada.xml", fuente: "Marca", categoria: "deportes" },
  { url: "https://feeds.as.com/mrss-s/pages/as/site/as.com/portada/", fuente: "AS", categoria: "deportes" },
  { url: "https://www.mundodeportivo.com/rss/home.xml", fuente: "Mundo Deportivo", categoria: "deportes" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/portada", fuente: "El País Deportes", categoria: "deportes" },
  { url: "https://feeds.bbci.co.uk/sport/rss.xml", fuente: "BBC Sport", categoria: "deportes" },

  // ── Ciencia ──────────────────────────────────────────────────────────────
  { url: "https://www.agenciasinc.es/feed/Noticias", fuente: "Agencia SINC", categoria: "ciencia" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/ciencia/portada", fuente: "El País Ciencia", categoria: "ciencia" },
  { url: "https://www.elmundo.es/rss/ciencia.xml", fuente: "El Mundo Ciencia", categoria: "ciencia" },
  { url: "https://www.lavanguardia.com/rss/ciencia.xml", fuente: "La Vanguardia Ciencia", categoria: "ciencia" },
  { url: "https://phys.org/rss-feed/", fuente: "Phys.org", categoria: "ciencia" },
  { url: "https://feeds.nature.com/nature/rss/current", fuente: "Nature", categoria: "ciencia" },

  // ── Salud ────────────────────────────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/salud-y-bienestar/portada", fuente: "El País Salud", categoria: "salud" },
  { url: "https://www.elmundo.es/rss/salud.xml", fuente: "El Mundo Salud", categoria: "salud" },
  { url: "https://www.lavanguardia.com/rss/vida/salud.xml", fuente: "La Vanguardia Salud", categoria: "salud" },
  { url: "https://www.infosalus.com/rss/rss.aspx", fuente: "Infosalus", categoria: "salud" },
  { url: "https://feeds.bbci.co.uk/news/health/rss.xml", fuente: "BBC Salud", categoria: "salud" },

  // ── Biomedicina ──────────────────────────────────────────────────────────
  { url: "https://www.sciencedaily.com/rss/health_medicine.xml", fuente: "ScienceDaily Medicine", categoria: "biomedicina" },
  { url: "https://feeds.nature.com/nature/rss/subject/biomedicine", fuente: "Nature Biomedicine", categoria: "biomedicina" },

  // ── Espacio ──────────────────────────────────────────────────────────────
  { url: "https://www.nasa.gov/rss/dyn/breaking_news.rss", fuente: "NASA", categoria: "espacio" },
  { url: "https://www.esa.int/rssfeed/Our_Activities/Space_Science", fuente: "ESA", categoria: "espacio" },
  { url: "https://www.space.com/feeds/all", fuente: "Space.com", categoria: "espacio" },
  { url: "https://spacenews.com/feed/", fuente: "SpaceNews", categoria: "espacio" },
  { url: "https://www.universetoday.com/feed/", fuente: "Universe Today", categoria: "espacio" },

  // ── Renovables ───────────────────────────────────────────────────────────
  { url: "https://www.pv-magazine.es/feed/", fuente: "PV Magazine España", categoria: "renovables" },
  { url: "https://electrek.co/feed/", fuente: "Electrek", categoria: "renovables" },
  { url: "https://www.evwind.com/feed/", fuente: "EVWind", categoria: "renovables" },

  // ── Ecosistema ───────────────────────────────────────────────────────────
  { url: "https://www.ecoticias.com/rss/", fuente: "Ecoticias", categoria: "ecosistema" },
  { url: "https://es.greenpeace.org/es/feed/", fuente: "Greenpeace España", categoria: "ecosistema" },
  { url: "https://www.lavanguardia.com/rss/natural.xml", fuente: "La Vanguardia Natural", categoria: "ecosistema" },

  // ── Cultura ──────────────────────────────────────────────────────────────
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/cultura/portada", fuente: "El País Cultura", categoria: "cultura" },
  { url: "https://www.elmundo.es/rss/cultura.xml", fuente: "El Mundo Cultura", categoria: "cultura" },
  { url: "https://www.lavanguardia.com/rss/cultura.xml", fuente: "La Vanguardia Cultura", categoria: "cultura" },
  { url: "https://vandal.elespanol.com/xml.cgi", fuente: "Vandal", categoria: "cultura" },

  // ── Motor ────────────────────────────────────────────────────────────────
  { url: "https://www.motorpasion.com/feedburner.xml", fuente: "Motorpasión", categoria: "motor" },
  { url: "https://www.motorsport.com/rss/f1/news/", fuente: "Motorsport F1", categoria: "motor" },
  { url: "https://www.autopista.es/uploads/feeds/feed_autopista_es.xml", fuente: "Autopista", categoria: "motor" },
  { url: "https://www.crash.net/rss/f1", fuente: "Crash.net F1", categoria: "motor" },

  // ── Sucesos ──────────────────────────────────────────────────────────────
  { url: "https://www.elmundo.es/rss/espana/sucesos.xml", fuente: "El Mundo Sucesos", categoria: "sucesos" },
  { url: "https://www.abc.es/rss/feeds/abc_Sucesos.xml", fuente: "ABC Sucesos", categoria: "sucesos" },
  { url: "https://www.lavanguardia.com/rss/sucesos.xml", fuente: "La Vanguardia Sucesos", categoria: "sucesos" },
  { url: "https://rss.elconfidencial.com/sucesos/", fuente: "El Confidencial Sucesos", categoria: "sucesos" },

  // ── Viajes ───────────────────────────────────────────────────────────────
  { url: "https://www.elmundo.es/rss/viajes.xml", fuente: "El Mundo Viajes", categoria: "viajes" },

  // ── Gastronomía ──────────────────────────────────────────────────────────
  { url: "https://www.directoalpaladar.com/feedburner.xml", fuente: "Directo al Paladar", categoria: "gastronomia" },
  { url: "https://www.lavanguardia.com/rss/comer.xml", fuente: "La Vanguardia Comer", categoria: "gastronomia" },
  { url: "https://www.gastronomiaycia.com/feed/", fuente: "Gastronomía & Cía", categoria: "gastronomia" },
  { url: "https://www.recetasderechupete.com/feed/", fuente: "Recetas de Rechupete", categoria: "gastronomia" },

  // ── Educación ────────────────────────────────────────────────────────────
  { url: "https://www.educaciontrespuntocero.com/feed/", fuente: "Educación 3.0", categoria: "educacion" },
  { url: "https://www.abc.es/rss/feeds/abc_Educacion.xml", fuente: "ABC Educación", categoria: "educacion" },
  { url: "https://www.eldiario.es/rss/sociedad/educacion/", fuente: "elDiario Educación", categoria: "educacion" },

  // ── Criptomonedas ────────────────────────────────────────────────────────
  { url: "https://www.criptonoticias.com/feed/", fuente: "CriptoNoticias", categoria: "criptomonedas" },
  { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", fuente: "CoinDesk", categoria: "criptomonedas" },
  { url: "https://decrypt.co/feed", fuente: "Decrypt", categoria: "criptomonedas" },
  { url: "https://es.beincrypto.com/feed/", fuente: "BeInCrypto ES", categoria: "criptomonedas" },

  // ── Moda ─────────────────────────────────────────────────────────────────
  { url: "https://www.vogue.es/feed/rss", fuente: "Vogue España", categoria: "moda" },
  { url: "https://www.trendencias.com/feedburner.xml", fuente: "Trendencias", categoria: "moda" },
  { url: "https://www.elle.com/es/rss/all.xml/", fuente: "ELLE España", categoria: "moda" },

  // ── Empleo ───────────────────────────────────────────────────────────────
  { url: "https://www.expansion.com/rss/empleo.xml", fuente: "Expansión Empleo", categoria: "empleo" },
  { url: "https://nosotros.infojobs.net/feed/", fuente: "InfoJobs Blog", categoria: "empleo" },

  // ── Inmobiliaria ─────────────────────────────────────────────────────────
  { url: "https://www.expansion.com/rss/inmobiliario.xml", fuente: "Expansión Inmobiliario", categoria: "inmobiliaria" },
  { url: "https://www.elconfidencial.com/rss/vivienda.xml", fuente: "El Confidencial Vivienda", categoria: "inmobiliaria" },

  // ── Agricultura ──────────────────────────────────────────────────────────
  { url: "https://agroinformacion.com/feed/", fuente: "Agroinformación", categoria: "agricultura" },
  { url: "https://www.agronewscastillayleon.com/feed/", fuente: "AgroNews CyL", categoria: "agricultura" },
  { url: "https://www.freshplaza.es/rss.xml", fuente: "FreshPlaza ES", categoria: "agricultura" },
  // Respaldo extra para verticales de baja cadencia
  { url: "https://www.eldiario.es/rss/economia/", fuente: "elDiario Economía", categoria: "economia" },
  { url: "https://www.20minutos.es/rss/vivienda/", fuente: "20minutos Vivienda", categoria: "inmobiliaria" },
  { url: "https://www.20minutos.es/rss/empleo/", fuente: "20minutos Empleo", categoria: "empleo" },
  { url: "https://www.20minutos.es/rss/viajes/", fuente: "20minutos Viajes", categoria: "viajes" },
  { url: "https://www.agenciasinc.es/feed/Salud", fuente: "Agencia SINC Salud", categoria: "biomedicina" },
  // ── Ampliación 18/12: más medios españoles (solo titular, medio, hora y enlace) ──
  { url: "https://www.europapress.es/rss/rss.aspx", fuente: "Europa Press", categoria: "politica" },
  { url: "https://www.europapress.es/rss/rss.aspx?ch=00069", fuente: "Europa Press Internacional", categoria: "internacional" },
  { url: "https://www.europapress.es/rss/rss.aspx?ch=00136", fuente: "Europa Press Economía", categoria: "economia" },
  { url: "https://www.europapress.es/rss/rss.aspx?ch=00067", fuente: "Europa Press Deportes", categoria: "deportes" },
  { url: "https://www.europapress.es/rss/rss.aspx?ch=00126", fuente: "Europa Press Cultura", categoria: "cultura" },
  { url: "https://www.europapress.es/rss/rss.aspx?ch=00073", fuente: "Europa Press Sociedad", categoria: "sucesos" },
  { url: "https://www.elindependiente.com/feed/", fuente: "El Independiente", categoria: "politica" },
  { url: "https://www.huffingtonpost.es/feeds/index.xml", fuente: "El HuffPost", categoria: "politica" },
  { url: "https://theobjective.com/feed/", fuente: "The Objective", categoria: "politica" },
  { url: "https://feeds2.feedburner.com/libertaddigital/portada", fuente: "Libertad Digital", categoria: "politica" },
  { url: "https://www.newtral.es/feed/", fuente: "Newtral", categoria: "politica" },
  { url: "https://maldita.es/feed/", fuente: "Maldita.es", categoria: "politica" },
  { url: "https://rss.elconfidencial.com/mundo/", fuente: "El Confidencial Mundo", categoria: "internacional" },
  { url: "https://rss.elconfidencial.com/tecnologia/", fuente: "El Confidencial Tecnología", categoria: "tecnologia" },
  { url: "https://rss.elconfidencial.com/deportes/", fuente: "El Confidencial Deportes", categoria: "deportes" },
  { url: "https://www.businessinsider.es/rss", fuente: "Business Insider España", categoria: "economia" },
  { url: "https://www.idealista.com/news/rss/v2/latest-news.xml", fuente: "idealista/news", categoria: "inmobiliaria" },
  { url: "https://hipertextual.com/feed", fuente: "Hipertextual", categoria: "tecnologia" },
  { url: "https://www.applesfera.com/feedburner.xml", fuente: "Applesfera", categoria: "tecnologia" },
  { url: "https://www.xatakamovil.com/feedburner.xml", fuente: "Xataka Móvil", categoria: "tecnologia" },
  { url: "https://www.xatakaciencia.com/feedburner.xml", fuente: "Xataka Ciencia", categoria: "ciencia" },
  { url: "https://www.muyinteresante.com/feed", fuente: "Muy Interesante", categoria: "ciencia" },
  { url: "https://www.espinof.com/feedburner.xml", fuente: "Espinof", categoria: "cultura" },
  { url: "https://www.fotogramas.es/rss/all.xml/", fuente: "Fotogramas", categoria: "cultura" },
  { url: "https://www.3djuegos.com/feedburner.xml", fuente: "3DJuegos", categoria: "cultura" },
  { url: "https://www.diariomotor.com/feed/", fuente: "Diario Motor", categoria: "motor" },
  { url: "https://www.diariodecadiz.es/rss/", fuente: "Diario de Cádiz", categoria: "politica" },
  { url: "https://www.diariodesevilla.es/rss/", fuente: "Diario de Sevilla", categoria: "politica" },
  { url: "https://www.diariodejerez.es/rss/", fuente: "Diario de Jerez", categoria: "politica" },
  { url: "https://www.diariosur.es/rss/2.0/portada", fuente: "Diario Sur", categoria: "politica" },
  { url: "https://www.ideal.es/rss/2.0/portada", fuente: "Ideal", categoria: "politica" },
  { url: "https://www.elcorreo.com/rss/2.0/portada", fuente: "El Correo", categoria: "politica" },
  { url: "https://www.lasprovincias.es/rss/2.0/portada", fuente: "Las Provincias", categoria: "politica" },
  { url: "https://www.elnortedecastilla.es/rss/2.0/portada", fuente: "El Norte de Castilla", categoria: "politica" },

  // ── 18/12 (2): más medios españoles y en español ─────────────────────────
  // Nacionales y radio/TV
  { url: "https://www.lasexta.com/rss/351410.xml", fuente: "laSexta", categoria: "politica" },
  { url: "https://www.antena3.com/noticias/rss/4013050.xml", fuente: "Antena 3 Noticias", categoria: "politica" },
  { url: "https://www.eldebate.com/rss/home.xml", fuente: "El Debate", categoria: "politica" },
  { url: "https://okdiario.com/feed", fuente: "OKDIARIO", categoria: "politica" },
  { url: "https://www.elplural.com/rss", fuente: "El Plural", categoria: "politica" },
  { url: "https://www.infolibre.es/rss", fuente: "infoLibre", categoria: "politica" },
  { url: "https://www.elsaltodiario.com/general/feed", fuente: "El Salto", categoria: "politica" },
  { url: "https://www.periodistadigital.com/feed/", fuente: "Periodista Digital", categoria: "politica" },
  { url: "https://www.elnacional.cat/es/rss", fuente: "El Nacional", categoria: "politica" },
  { url: "https://www.lainformacion.com/rss/", fuente: "La Información", categoria: "economia" },
  // Regionales (Vocento, Joly, Prensa Ibérica y otros)
  { url: "https://www.diariovasco.com/rss/2.0/portada", fuente: "Diario Vasco", categoria: "politica" },
  { url: "https://www.eldiariomontanes.es/rss/2.0/portada", fuente: "El Diario Montañés", categoria: "politica" },
  { url: "https://www.laverdad.es/rss/2.0/portada", fuente: "La Verdad", categoria: "politica" },
  { url: "https://www.hoy.es/rss/2.0/portada", fuente: "Hoy", categoria: "politica" },
  { url: "https://www.larioja.com/rss/2.0/portada", fuente: "La Rioja", categoria: "politica" },
  { url: "https://www.elcomercio.es/rss/2.0/portada", fuente: "El Comercio", categoria: "politica" },
  { url: "https://www.canarias7.es/rss/2.0/portada", fuente: "Canarias7", categoria: "politica" },
  { url: "https://www.lavozdigital.es/rss/2.0/portada", fuente: "La Voz de Cádiz", categoria: "politica" },
  { url: "https://www.europasur.es/rss/", fuente: "Europa Sur", categoria: "politica" },
  { url: "https://www.huelvainformacion.es/rss/", fuente: "Huelva Información", categoria: "politica" },
  { url: "https://www.granadahoy.com/rss/", fuente: "Granada Hoy", categoria: "politica" },
  { url: "https://www.malagahoy.es/rss/", fuente: "Málaga Hoy", categoria: "politica" },
  { url: "https://www.diariodealmeria.es/rss/", fuente: "Diario de Almería", categoria: "politica" },
  { url: "https://www.diariocordoba.com/rss/section/1", fuente: "Diario Córdoba", categoria: "politica" },
  { url: "https://www.lne.es/rss/section/1", fuente: "La Nueva España", categoria: "politica" },
  { url: "https://www.levante-emv.com/rss/section/1", fuente: "Levante-EMV", categoria: "politica" },
  { url: "https://www.farodevigo.es/rss/section/1", fuente: "Faro de Vigo", categoria: "politica" },
  { url: "https://www.diariodemallorca.es/rss/section/1", fuente: "Diario de Mallorca", categoria: "politica" },
  { url: "https://www.informacion.es/rss/section/1", fuente: "Información", categoria: "politica" },
  { url: "https://www.laprovincia.es/rss/section/1", fuente: "La Provincia", categoria: "politica" },
  { url: "https://www.diariodenavarra.es/rss/portada.xml", fuente: "Diario de Navarra", categoria: "politica" },
  { url: "https://www.lavozdelsur.es/rss", fuente: "La Voz del Sur", categoria: "politica" },
  // Internacional en español
  { url: "https://feeds.bbci.co.uk/mundo/rss.xml", fuente: "BBC Mundo", categoria: "internacional" },
  { url: "https://rss.dw.com/rdf/rss-sp-all", fuente: "DW Español", categoria: "internacional" },
  { url: "https://www.france24.com/es/rss", fuente: "France 24 Español", categoria: "internacional" },
  { url: "https://www.rfi.fr/es/rss", fuente: "RFI Español", categoria: "internacional" },
  { url: "https://cnnespanol.cnn.com/feed/", fuente: "CNN Español", categoria: "internacional" },
  { url: "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/america/portada", fuente: "El País América", categoria: "internacional" },
  // Economía
  { url: "https://www.merca2.es/feed/", fuente: "Merca2", categoria: "economia" },
  { url: "https://www.bolsamania.com/rss/rss_bolsamania.xml", fuente: "Bolsamanía", categoria: "economia" },
  // Tecnología
  { url: "https://www.muycomputer.com/feed/", fuente: "MuyComputer", categoria: "tecnologia" },
  { url: "https://computerhoy.20minutos.es/feed", fuente: "Computer Hoy", categoria: "tecnologia" },
  { url: "https://andro4all.com/feed", fuente: "Andro4all", categoria: "tecnologia" },
  { url: "https://www.microsiervos.com/index.xml", fuente: "Microsiervos", categoria: "tecnologia" },
  // Deportes y motor
  { url: "https://www.eurosport.es/rss.xml", fuente: "Eurosport", categoria: "deportes" },
  { url: "https://www.superdeporte.es/rss/section/1", fuente: "Superdeporte", categoria: "deportes" },
  { url: "https://www.eldesmarque.com/rss", fuente: "ElDesmarque", categoria: "deportes" },
  { url: "https://soymotor.com/rss.xml", fuente: "SoyMotor", categoria: "motor" },
  { url: "https://www.autobild.es/feed", fuente: "Autobild", categoria: "motor" },
  // Ciencia, salud y educación
  { url: "https://theconversation.com/es/articles.atom", fuente: "The Conversation España", categoria: "ciencia" },
  { url: "https://naukas.com/feed/", fuente: "Naukas", categoria: "ciencia" },
  { url: "https://www.redaccionmedica.com/rss/ultima-hora", fuente: "Redacción Médica", categoria: "salud" },
  { url: "https://www.consalud.es/rss", fuente: "ConSalud", categoria: "salud" },
  { url: "https://www.magisnet.com/feed/", fuente: "Magisterio", categoria: "educacion" },
  { url: "https://eldiariodelaeducacion.com/feed/", fuente: "El Diario de la Educación", categoria: "educacion" },
  // Cultura y ocio
  { url: "https://www.jotdown.es/feed/", fuente: "Jot Down", categoria: "cultura" },
  { url: "https://www.mondosonoro.com/feed/", fuente: "Mondo Sonoro", categoria: "cultura" },
  { url: "https://www.vidaextra.com/feedburner.xml", fuente: "Vida Extra", categoria: "cultura" },
  { url: "https://www.hobbyconsolas.com/feed", fuente: "Hobby Consolas", categoria: "cultura" },
  // Energía, campo, cripto, moda, viajes
  { url: "https://elperiodicodelaenergia.com/feed/", fuente: "El Periódico de la Energía", categoria: "renovables" },
  { url: "https://www.energynews.es/feed/", fuente: "Energy News", categoria: "renovables" },
  { url: "https://www.agrodigital.com/feed/", fuente: "Agrodigital", categoria: "agricultura" },
  { url: "https://es.cointelegraph.com/rss", fuente: "Cointelegraph ES", categoria: "criptomonedas" },
  { url: "https://www.diariobitcoin.com/feed/", fuente: "DiarioBitcoin", categoria: "criptomonedas" },
  { url: "https://www.harpersbazaar.com/es/rss/all.xml/", fuente: "Harper's Bazaar España", categoria: "moda" },
  { url: "https://www.traveler.es/feed/rss", fuente: "Condé Nast Traveler", categoria: "viajes" },
  { url: "https://www.xatakahome.com/feedburner.xml", fuente: "Xataka Home", categoria: "tecnologia" },
];
