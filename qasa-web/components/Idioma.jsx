"use client";
import { createContext, useContext, useEffect, useState } from "react";

// Idiomas de Qasa: castellano y quechua de Áncash (runasimi).
// En la Cordillera Blanca el 30 % de Áncash aprendió a hablar en quechua (INEI, Censo 2017) y en Conchucos
// pasa del 85 %. Las frases en quechua deben revisarlas hablantes de la zona antes de usarse en campo.
export const IDIOMAS = [
  { id: "es", corto: "ES", nombre: "Castellano" },
  { id: "qu", corto: "QU", nombre: "Runasimi" },
];

const Ctx = createContext({ idioma: "es", cambiar: () => {} });

export function IdiomaProvider({ children }) {
  const [idioma, setIdioma] = useState("es");
  useEffect(() => {
    const g = localStorage.getItem("qasa_idioma");
    const q = new URLSearchParams(location.search).get("idioma");
    const v = [q, g].find((x) => IDIOMAS.some((i) => i.id === x));
    if (v) setIdioma(v);
  }, []);
  useEffect(() => { document.documentElement.lang = idioma === "qu" ? "qu" : "es"; }, [idioma]);
  const cambiar = (v) => { setIdioma(v); try { localStorage.setItem("qasa_idioma", v); } catch { /* */ } };
  return <Ctx.Provider value={{ idioma, cambiar }}>{children}</Ctx.Provider>;
}

export const useIdioma = () => useContext(Ctx);

// t("texto en castellano", "texto en quechua"): si no hay quechua, queda el castellano.
export function useT() {
  const { idioma } = useIdioma();
  return (es, qu) => (idioma === "qu" && qu ? qu : es);
}

// Selector compacto para las barras superiores.
export function SelectorIdioma({ claro = false }) {
  const { idioma, cambiar } = useIdioma();
  return (
    <div role="group" aria-label="Idioma / Simi" className={`flex shrink-0 items-center rounded-full p-0.5 text-[13px] font-bold ${claro ? "bg-puna/10" : "bg-white/10"}`}>
      {IDIOMAS.map((i) => (
        <button key={i.id} type="button" onClick={() => cambiar(i.id)} aria-pressed={idioma === i.id} title={i.nombre} lang={i.id}
          className={`rounded-full px-2.5 py-1 transition ${idioma === i.id ? (claro ? "bg-puna text-white" : "bg-white text-puna") : "opacity-80 hover:opacity-100"}`}>
          <span className="sm:hidden">{i.corto}</span><span className="hidden sm:inline">{i.nombre}</span>
        </button>
      ))}
    </div>
  );
}

// Lee en voz alta con la voz del navegador. No existe voz en quechua: siempre lee en castellano.
export function Escuchar({ texto, oscuro = false, compacto = false, className = "" }) {
  const t = useT();
  const [hablando, setHablando] = useState(false);
  const [puede, setPuede] = useState(false);
  useEffect(() => { setPuede(typeof window !== "undefined" && "speechSynthesis" in window); return () => { try { window.speechSynthesis?.cancel(); } catch { /* */ } }; }, []);
  if (!puede) return null;
  function alternar() {
    const s = window.speechSynthesis;
    if (hablando) { s.cancel(); setHablando(false); return; }
    const u = new SpeechSynthesisUtterance(paraVoz(typeof texto === "function" ? texto() : texto));
    const voces = s.getVoices();
    u.voice = voces.find((v) => v.lang === "es-PE") || voces.find((v) => /^es[-_](419|US|MX|CO|AR|CL)/.test(v.lang)) || voces.find((v) => v.lang.startsWith("es")) || null;
    u.lang = u.voice?.lang || "es-PE"; u.rate = 0.9;
    u.onend = u.onerror = () => setHablando(false);
    s.cancel(); s.speak(u); setHablando(true);
  }
  return (
    <button type="button" onClick={alternar} aria-pressed={hablando}
      className={compacto ? `inline-flex items-center gap-1.5 rounded-full border border-[#1d4d35]/30 bg-white px-2.5 py-0.5 text-[13px] font-semibold text-[#1d4d35] hover:bg-[#eef6e8] ${className}` : `inline-flex items-center gap-2 rounded-full border px-4 py-2 font-semibold ${oscuro ? "border-white/40 hover:bg-white/10" : "boton-suave"} ${className}`}>
      <svg viewBox="0 0 24 24" width={compacto ? 16 : 20} height={compacto ? 16 : 20} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fillOpacity=".2" />
        {hablando ? <path d="M16 9.5v5M19 9.5v5" /> : <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />}
      </svg>
      {hablando ? t("Detener", "Sayachiy") : t("Escuchar", "Wiyay")}
      {!hablando && <span className="sr-only">{t("(lee en voz alta)", "(castellanuchaw leyin)")}</span>}
    </button>
  );
}

// Texto apto para leer en voz alta: sin asteriscos de WhatsApp, "°C" como "grados", horas legibles.
export function paraVoz(s) {
  return String(s)
    .replace(/[*_]/g, "")
    .replace(/−/g, "menos ").replace(/(\d),(\d)/g, "$1 coma $2")
    .replace(/\s*°\s*C/g, " grados")
    .replace(/a\.\s*m\./g, "de la mañana").replace(/p\.\s*m\./g, "de la tarde")
    .replace(/(\d)\s+(\d{3})\s*m\b/g, "$1$2 metros").replace(/(\d)\s*m\b/g, "$1 metros")
    .replace(/https?:\S+/g, "")
    .replace(/\s+/g, " ").trim();
}
