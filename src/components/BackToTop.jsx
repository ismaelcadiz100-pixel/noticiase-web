import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

// Botón «Volver arriba»: la portada tiene miles de píxeles en móvil.
// Aparece al pasar 1.200 px de scroll y se coloca encima de la barra inferior móvil.
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        setVisible(window.scrollY > 1200);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  const goTop = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <button
      type="button"
      onClick={goTop}
      aria-label="Volver arriba"
      className="fixed right-4 bottom-[76px] lg:bottom-6 z-40 w-12 h-12 rounded-full border shadow-lg flex items-center justify-center cursor-pointer bg-brand text-white"
      style={{ borderColor: "var(--border-subtle)" }}
    >
      <ArrowUp className="w-5 h-5" aria-hidden="true" />
    </button>
  );
}
