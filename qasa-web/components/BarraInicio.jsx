"use client";
import { useEffect, useState } from "react";
import { SelectorIdioma, useT } from "./Idioma";

const ENLACES = [["problema", "El problema", "Sasachakuy"], ["como", "Cómo funciona", "Imanuy llamkan"], ["modelo", "El modelo", "Modelo"], ["equipo", "Equipo", "Equipo"]];

// Barra de la portada: transparente sobre la escena y, al bajar, una cinta fija verde oscuro con vidrio
// que marca la sección en la que estás.
export default function BarraInicio() {
  const t = useT();
  const [abajo, setAbajo] = useState(false);
  const [activa, setActiva] = useState("");
  const [claro, setClaro] = useState(false);     // ¿hay una sección clara debajo de la barra?
  const [oculta, setOculta] = useState(false);   // se esconde al bajar y vuelve al subir

  useEffect(() => {
    let previo = window.scrollY, pendiente = false;
    const alBajar = () => {
      if (pendiente) return; pendiente = true;
      requestAnimationFrame(() => {
        pendiente = false;
        const yy = window.scrollY, d = yy - previo;
        setAbajo(yy > 24);
        if (Math.abs(d) > 6) { setOculta(d > 0 && yy > 480); previo = yy; }
        // tono de lo que está justo debajo de la barra
        const oscuras = [...document.querySelectorAll("section.tono-oscuro")];
        setClaro(!oscuras.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 44 && r.bottom >= 44; }));
      });
    };
    alBajar();
    window.addEventListener("scroll", alBajar, { passive: true });
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) setActiva(e.target.id); }),
      { rootMargin: "-45% 0px -50% 0px" });
    ENLACES.forEach(([id]) => { const el = document.getElementById(id); if (el) obs.observe(el); });
    return () => { window.removeEventListener("scroll", alBajar); obs.disconnect(); };
  }, []);

  return (
    <header className={`fixed inset-x-0 z-[1100] transition-all duration-500 print:hidden ${abajo ? "top-3 px-3" : "top-0 px-0"} ${oculta ? "-translate-y-[140%]" : "translate-y-0"}`}
      onFocusCapture={() => setOculta(false)}>
      <nav className={`mx-auto flex items-center justify-between gap-3 transition-all duration-500 ${abajo
        ? `${claro ? "vidrio-claro text-[#13201b]" : "vidrio-barra text-white"} max-w-[1100px] rounded-full py-2 pl-5 pr-2`
        : "contenedor border border-transparent py-4 text-white"}`}>
        <a href="#" className={`flex items-center font-display text-2xl font-extrabold tracking-tight transition-all duration-300 ${abajo ? "gap-2" : "gap-0"}`}>
          <span className={`grid place-items-center rounded-full font-display ${claro && abajo ? "bg-puna text-brote" : "bg-brote text-puna-900"} transition-all duration-300 ${abajo ? "h-7 w-7 text-sm" : "h-0 w-0 text-[0px] opacity-0"}`}>Q</span>
          Qasa
        </a>
        <div className="flex items-center gap-1 text-[15px]">
          {ENLACES.map(([id, es, qu]) => (
            <a key={id} href={`#${id}`} aria-current={activa === id ? "true" : undefined}
              className={`relative hidden rounded-full px-3 py-1.5 transition md:inline ${activa === id && abajo ? (claro ? "bg-puna/10 font-semibold text-puna" : "bg-white/15 font-semibold") : (claro && abajo ? "opacity-80 hover:bg-puna/5 hover:opacity-100" : "opacity-85 hover:bg-white/10 hover:opacity-100")}`}>
              {t(es, qu)}
              {activa === id && abajo && <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brote" />}
            </a>
          ))}
          <a href="/reportar" className={`hidden rounded-full px-3 py-1.5 transition sm:inline ${claro && abajo ? "opacity-80 hover:bg-puna/5 hover:opacity-100" : "opacity-85 hover:bg-white/10 hover:opacity-100"}`}>{t("Reportar", "Willakuy")}</a>
          <SelectorIdioma claro={claro && abajo} />
          <a href="/empezar" className="ml-2 rounded-full bg-brote px-4 py-2 font-semibold text-puna-900 shadow-sm transition hover:bg-[#9bd34f]">{t("Ver la alerta", "Willakuyta rikay")}</a>
        </div>
      </nav>
    </header>
  );
}
