"use client";
import { useEffect, useState } from "react";

const ENLACES = [["problema", "El problema"], ["como", "Cómo funciona"], ["modelo", "El modelo"], ["equipo", "Equipo"]];

// Barra de la portada: transparente sobre la escena y, al bajar, una cinta fija verde oscuro con vidrio
// que marca la sección en la que estás.
export default function BarraInicio() {
  const [abajo, setAbajo] = useState(false);
  const [activa, setActiva] = useState("");

  useEffect(() => {
    const alBajar = () => setAbajo(window.scrollY > 24);
    alBajar();
    window.addEventListener("scroll", alBajar, { passive: true });
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) setActiva(e.target.id); }),
      { rootMargin: "-45% 0px -50% 0px" });
    ENLACES.forEach(([id]) => { const el = document.getElementById(id); if (el) obs.observe(el); });
    return () => { window.removeEventListener("scroll", alBajar); obs.disconnect(); };
  }, []);

  return (
    <header className={`fixed inset-x-0 z-[1100] transition-all duration-500 print:hidden ${abajo ? "top-3 px-3" : "top-0 px-0"}`}>
      <nav className={`mx-auto flex items-center justify-between gap-3 text-white transition-all duration-500 ${abajo
        ? "vidrio-barra max-w-[1100px] rounded-full py-2 pl-5 pr-2"
        : "contenedor max-w-[1200px] border border-transparent py-4"}`}>
        <a href="#" className={`flex items-center font-display text-2xl font-extrabold tracking-tight transition-all duration-300 ${abajo ? "gap-2" : "gap-0"}`}>
          <span className={`grid place-items-center rounded-full bg-brote font-display text-puna-900 transition-all duration-300 ${abajo ? "h-7 w-7 text-sm" : "h-0 w-0 text-[0px] opacity-0"}`}>Q</span>
          Qasa
        </a>
        <div className="flex items-center gap-1 text-[15px]">
          {ENLACES.map(([id, t]) => (
            <a key={id} href={`#${id}`} aria-current={activa === id ? "true" : undefined}
              className={`relative hidden rounded-full px-3 py-1.5 transition md:inline ${activa === id && abajo ? "bg-white/15 font-semibold" : "opacity-85 hover:bg-white/10 hover:opacity-100"}`}>
              {t}
              {activa === id && abajo && <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brote" />}
            </a>
          ))}
          <a href="/empezar" className="ml-2 rounded-full bg-brote px-4 py-2 font-semibold text-puna-900 shadow-sm transition hover:bg-[#9bd34f]">Ver la alerta</a>
        </div>
      </nav>
    </header>
  );
}
