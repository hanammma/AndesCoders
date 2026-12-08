"use client";
import { useT } from "./Idioma";
import { useEffect, useState } from "react";
import Icono from "./Iconos";
import { enlaceWhatsApp, textoLimpio, esCelular } from "../lib/mensajes";

// Enviar por WhatsApp (en el celular usa el menú de compartir del sistema) y copiar el mensaje tal cual.
export default function Compartir({ texto, claro = false, compacto = false }) {
  const t = useT();
  const [copiado, setCopiado] = useState(false);
  const movil = typeof navigator !== "undefined" && /Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.share;
  const [cel, setCel] = useState(true);
  useEffect(() => setCel(esCelular()), []);
  async function enviar(e) {
    if (!movil) return;               // en computadora sigue el enlace normal
    e.preventDefault();
    try { await navigator.share({ text: textoLimpio(texto) }); } catch { window.open(enlaceWhatsApp(texto), "_blank"); }
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(textoLimpio(texto)); setCopiado(true); setTimeout(() => setCopiado(false), 2200); } catch { /* sin permiso */ }
  }
  const base = compacto ? "px-4 py-2 text-[15px]" : "px-5 py-2.5";
  return (
    <>
      <a href={enlaceWhatsApp(texto, { emojis: cel })} onClick={enviar} target="_blank" rel="noopener"
        className={`inline-flex items-center gap-2 rounded-full bg-brote font-semibold text-puna-900 hover:bg-[#9bd34f] ${base}`}>
        <Icono nombre="whatsapp" size={22} /> {compacto ? "WhatsApp" : t("Enviar alerta por WhatsApp", "WhatsAppwan willakuyta kachay")}
      </a>
      <button type="button" onClick={copiar} aria-live="polite" title={cel ? undefined : t("Copia el mensaje con sus colores y pégalo en WhatsApp", "Willakuyta colornintin copiay, WhatsAppman churay")}
        className={`inline-flex items-center gap-2 rounded-full border font-semibold ${base} ${claro ? "border-puna/40 bg-white text-puna hover:bg-salvia" : "border-white/40 hover:bg-white/10"}`}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {copiado ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>}
        </svg>
        {copiado ? t("¡Copiado!", "¡Copiakurqanmi!") : t("Copiar mensaje", "Willakuyta copiay")}
      </button>
    </>
  );
}
