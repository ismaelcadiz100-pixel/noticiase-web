import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Link } from "react-router";
import Home from "./pages/Home.jsx";
import { SECTIONS } from "./config/sections.js";
import { CookieConsent } from "./components/CookieConsent.jsx";
import { PersonalizeModal } from "./components/PersonalizeModal.jsx";
import { MobileBottomNav } from "./components/MobileBottomNav.jsx";
import { ReadingProgressBar } from "./components/ReadingProgressBar.jsx";
import { QuickViewModal } from "./components/QuickViewModal.jsx";
import { ToastContainer } from "./components/ToastContainer.jsx";
import { Header } from "./components/Header.jsx";
import { Footer } from "./components/Footer.jsx";
import { applySectionSEO } from "./lib/seo.js";

const SectionPage = lazy(() => import("./pages/SectionPage.jsx"));
const Noticia = lazy(() => import("./pages/Noticia.jsx"));
const Guardados = lazy(() => import("./pages/Guardados.jsx"));
const Estadisticas = lazy(() => import("./pages/Estadisticas.jsx"));
const Legal = lazy(() => import("./pages/Legal.jsx"));
const Actualidad = lazy(() => import("./pages/Actualidad.jsx"));

function Loader() {
  return (
    <div className="min-h-screen flex items-center justify-center" aria-busy="true" aria-label="Cargando">
      <div className="w-8 h-8 border-2 border-[#c8102e] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function NotFound() {
  useEffect(() => {
    applySectionSEO({
      title: "Página no encontrada (404) | NOTICIASE",
      description: "La ruta solicitada no existe en NOTICIASE.",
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
          <p className="font-display text-8xl text-[#c8102e]">404</p>
          <p className="mt-2 font-mono text-sm" style={{ color: "var(--text-secondary)" }}>
            Página no encontrada en NOTICIASE
          </p>
          <Link
            to="/"
            className="inline-block mt-5 px-5 py-2.5 rounded-md bg-[#c8102e] text-white font-mono text-xs font-bold uppercase"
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
  return (
    <>
      <ReadingProgressBar />
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/noticia/:id" element={<Noticia />} />
          <Route path="/guardados" element={<Guardados />} />
          <Route path="/estadisticas" element={<Estadisticas />} />
          <Route path="/actualidad" element={<Actualidad />} />
          <Route path="/actualidad/:slug" element={<Actualidad />} />
          <Route path="/aviso-legal" element={<Legal mode="aviso-legal" />} />
          <Route path="/privacidad" element={<Legal mode="privacidad" />} />
          <Route path="/cookies" element={<Legal mode="cookies" />} />
          <Route path="/quienes-somos" element={<Legal mode="quienes-somos" />} />
          <Route path="/politica-editorial" element={<Legal mode="politica-editorial" />} />
          {SECTIONS.map((sec) => (
            <Route key={sec.slug} path={`/${sec.slug}`} element={<SectionPage slug={sec.slug} />} />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <MobileBottomNav />
      <PersonalizeModal />
      <QuickViewModal />
      <ToastContainer />
      <CookieConsent />
    </>
  );
}
