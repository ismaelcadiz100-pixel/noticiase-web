import { lazy, Suspense, useEffect } from "react";
import LiveUpdatesPill from "./components/LiveUpdatesPill.jsx";
import ActiveUsers from "./components/ActiveUsers.jsx";
import { Routes, Route, Link } from "react-router";
import Home from "./pages/Home.jsx";
import { SECTIONS } from "./config/sections.js";
import { CookieConsent } from "./components/CookieConsent.jsx";
import { MobileBottomNav } from "./components/MobileBottomNav.jsx";
import { BackToTop } from "./components/BackToTop.jsx";
import { ReadingProgressBar } from "./components/ReadingProgressBar.jsx";
import { ToastContainer } from "./components/ToastContainer.jsx";
import { Header } from "./components/Header.jsx";
import { Footer } from "./components/Footer.jsx";
import { useUserPrefs } from "./context/UserPrefsContext.jsx";
import { applySectionSEO } from "./lib/seo.js";

const SectionPage = lazy(() => import("./pages/SectionPage.jsx"));
const Noticia = lazy(() => import("./pages/Noticia.jsx"));
const Guardados = lazy(() => import("./pages/Guardados.jsx"));
const Estadisticas = lazy(() => import("./pages/Estadisticas.jsx"));
const Legal = lazy(() => import("./pages/Legal.jsx"));
const Actualidad = lazy(() => import("./pages/Actualidad.jsx"));
const ResumenExpres = lazy(() => import("./pages/ResumenExpres.jsx"));
const ServiciosEspana = lazy(() => import("./pages/ServiciosEspana.jsx"));
const Suscribirse = lazy(() => import("./pages/Suscribirse.jsx"));
const Archivo = lazy(() => import("./pages/Archivo.jsx"));

// Modales pesados diferidos con React.lazy (ahorra ~49 KB de parseo JS en el arranque movil)
const PersonalizeModal = lazy(() =>
  import("./components/PersonalizeModal.jsx").then((m) => ({ default: m.PersonalizeModal }))
);
const QuickViewModal = lazy(() =>
  import("./components/QuickViewModal.jsx").then((m) => ({ default: m.QuickViewModal }))
);

function Loader() {
  return (
    <div className="min-h-screen flex items-center justify-center" aria-busy="true" aria-label="Cargando">
      <div className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function NotFound() {
  useEffect(() => {
    applySectionSEO({
      title: "Página no encontrada (404) | NOTICIASE 24 H",
      description: "La ruta solicitada no existe en NOTICIASE 24 H.",
      path: "/",
      section: "404",
      noindex: true,
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main id="contenido-principal" className="flex-1 flex items-center justify-center p-6 text-center">
        <div>
          <p className="font-display text-8xl text-brand" aria-hidden="true">404</p>
          <h1 className="mt-2 font-mono text-sm" style={{ color: "var(--text-secondary)" }}>
            Página no encontrada en NOTICIASE 24 H
          </h1>
          <Link
            to="/"
            className="inline-block mt-5 px-5 py-2.5 rounded-md bg-brand text-white font-mono text-xs font-bold uppercase"
          >
            ← Volver a Portada
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const { personalizeOpen, quickViewArticle } = useUserPrefs();

  return (
    <>
      <ReadingProgressBar />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/resumen-expres" element={<ResumenExpres />} />
          <Route path="/servicios" element={<ServiciosEspana initialTab="all" />} />
          <Route path="/luz-hoy" element={<ServiciosEspana initialTab="luz" />} />
          <Route path="/carburantes" element={<ServiciosEspana initialTab="carburantes" />} />
          <Route path="/euribor-hoy" element={<ServiciosEspana initialTab="euribor" />} />
          <Route path="/boe-hoy" element={<ServiciosEspana initialTab="boe" />} />
          <Route path="/noticia/:id" element={<Noticia />} />
          <Route path="/guardados" element={<Guardados />} />
          <Route path="/suscribirse" element={<Suscribirse />} />
          <Route path="/archivo" element={<Archivo />} />
          <Route path="/archivo/:dia" element={<Archivo />} />
          <Route path="/estadisticas" element={<Estadisticas />} />
          <Route path="/actualidad" element={<Actualidad />} />
          <Route path="/actualidad/:slug" element={<Actualidad />} />
          <Route path="/aviso-legal" element={<Legal mode="aviso-legal" />} />
          <Route path="/privacidad" element={<Legal mode="privacidad" />} />
          <Route path="/cookies" element={<Legal mode="cookies" />} />
          <Route path="/quienes-somos" element={<Legal mode="quienes-somos" />} />
          <Route path="/contacto" element={<Legal mode="contacto" />} />
          <Route path="/politica-editorial" element={<Legal mode="politica-editorial" />} />
          <Route path="/boletin" element={<Legal mode="boletin" />} />
          {SECTIONS.map((sec) => (
            <Route key={sec.slug} path={`/${sec.slug}`} element={<SectionPage slug={sec.slug} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <BackToTop />
      <MobileBottomNav />
      {personalizeOpen && (
        <Suspense fallback={null}>
          <PersonalizeModal />
        </Suspense>
      )}
      {quickViewArticle && (
        <Suspense fallback={null}>
          <QuickViewModal />
        </Suspense>
      )}
      <ToastContainer />
      <LiveUpdatesPill />
      <ActiveUsers />
      <CookieConsent />
    </>
  );
}
