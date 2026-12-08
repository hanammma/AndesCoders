"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { NIVELES, f1, miles } from "../lib/motor";
import Icono from "./Iconos";
import { textoZona, SITIO } from "../lib/mensajes";
import Compartir from "./Compartir";
import { useT, useIdioma, Escuchar } from "./Idioma";
import { CULTIVOS, ETAPAS, ANIMALES } from "../lib/consejos";
import {
  leerNoche, resumenNoche, temporada, riesgoCultivo, accionesTarde, accionesMadrugada, DESPUES_HELADA,
  rancha, animales, entenderPregunta, responderTema,
} from "../lib/asistente";

// Nombres en runasimi para los botones de cultivos y animales.
const NOMBRE_QU = { papa: "Papa", oca: "Uqa", olluco: "Ulluku", haba: "Hawas", quinua: "Kinwa", maiz: "Sara",
  alpaca: "Paqukuna, llamakuna", oveja: "Uushakuna", vaca: "Waakakuna", cuy: "Quwikuna, wallpakuna" };

// Asistente guiado: responde con los datos de la noche de la zona (curva hora por hora, humedad, viento,
// mes) y una base de consejos agronómicos generales. Se puede tocar opciones o escribir una pregunta.
export default function Asistente({ zona, horas, pueblo, modo = "cultivo", ejemplo = false }) {
  const c = useMemo(() => leerNoche(zona, horas), [zona, horas]);
  const [msgs, setMsgs] = useState([]);
  const [opciones, setOpciones] = useState([]);
  const [ctx, setCtx] = useState({});
  const [texto, setTexto] = useState("");
  const caja = useRef(null);
  const t = useT();
  const { idioma } = useIdioma();

  const bot = (r) => setMsgs((m) => [...m, { de: "qasa", r }]);
  const yo = (t, ico) => setMsgs((m) => [...m, { de: "yo", t, ico }]);

  function inicio() {
    setCtx({});
    setMsgs([{ de: "qasa", r: { parrafos: idioma === "qu" ? [
      `¡Allillanmi! Qasapa yanapaqninmi kaa. Kanan tsakay ${pueblo} ${modo === "animal" ? "hanan qachukunachaw" : "chakrakunachaw"} (${miles(c.dem)} m) aswan chiri **${f1(c.tmin)} °C** kanqa, ${c.hora} horaman.`,
      (modo === "animal" ? "¿Ima uywayuqtaq kanki?" : "¿Ima chakrayuqtaq kanki?") + " Yachachikuykunaqa castellanuchawraqmi kaykan.",
    ] : [
      `¡Hola! Soy el asistente de Qasa. Esta noche en ${modo === "animal" ? "los pastizales" : "las chacras"} de ${pueblo} (${miles(c.dem)} m) la mínima será de **${f1(c.tmin)} °C**, hacia las ${c.hora}.`,
      modo === "animal" ? "¿Qué animales tienes? También puedes escribirme tu pregunta." : "¿Qué cultivo tienes? También puedes escribirme tu pregunta.",
    ] } }]);
    setOpciones(modo === "animal"
      ? Object.entries(ANIMALES).map(([id, a]) => ({ t: t(a.nombre, NOMBRE_QU[id]), ico: id, f: () => elegirAnimal(id) }))
      : Object.entries(CULTIVOS).map(([id, cu]) => ({ t: t(cu.nombre, NOMBRE_QU[id]), ico: id, f: () => elegirCultivo(id) })));
  }
  useEffect(inicio, [c, pueblo, modo, idioma]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = caja.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" }); }, [msgs]);

  function elegirCultivo(id, silencioso) {
    if (!silencioso) yo(CULTIVOS[id].nombre, id);
    bot({ parrafos: [`¿En qué etapa está tu ${CULTIVOS[id].nombre.toLowerCase()}?`] });
    setOpciones(ETAPAS.map((e) => ({ t: e.nombre, f: () => elegirEtapa(id, e.id) })));
  }

  function elegirEtapa(id, etapa) {
    yo(ETAPAS.find((e) => e.id === etapa).nombre);
    const r = riesgoCultivo(c, id, etapa);
    setCtx({ id, etapa, nivel: r.nivel });
    bot({ nivel: r.nivel, ...r });
    bot({ titulo: "Qué hacer esta tarde", ...accionesTarde(c, r.nivel) });
    menuCultivo(id, r.nivel);
  }

  function menuCultivo(id, nivel) {
    const cu = CULTIVOS[id];
    const pregunta = (t, r) => ({ t, f: () => { yo(t); bot(r()); } });
    setOpciones([
      pregunta("¿Y en la madrugada?", () => accionesMadrugada(c, nivel)),
      pregunta("¿Cómo será la noche?", () => resumenNoche(c)),
      pregunta("¿Y si ya heló?", () => DESPUES_HELADA),
      ...(id === "papa" ? [pregunta("¿Hay riesgo de rancha?", () => rancha(c))] : []),
      pregunta(`Más sobre la ${cu.nombre.toLowerCase()}`, () => ({ lista: cu.extra })),
      pregunta("¿Qué pasa en esta temporada?", () => temporada(c, modo)),
      { t: "Compartir", compartir: whatsapp(cu.nombre, nivel, accionesTarde(c, nivel).lista) },
      { t: "Otro cultivo", f: inicio },
    ]);
  }

  function elegirAnimal(id, silencioso) {
    if (!silencioso) yo(ANIMALES[id].nombre, id);
    const r = animales(c, id);
    setCtx({ animal: id, nivel: r.nivel });
    bot({ nivel: r.nivel, animal: true, ...r });
    const pregunta = (t, f) => ({ t, f: () => { yo(t); bot(f()); } });
    setOpciones([
      pregunta("¿Y en la mañana?", () => ({ lista: ["Suelta a los animales cuando salga el sol y el pasto ya no tenga escarcha.", "Rompe el hielo de los bebederos.", "Revisa a las crías: si alguna está débil, fría o con diarrea, abrígala y llama al promotor pecuario."] })),
      pregunta("¿Cómo será la noche?", () => resumenNoche(c)),
      pregunta("¿Qué pasa en esta temporada?", () => temporada(c, modo)),
      { t: "Compartir", compartir: whatsapp(ANIMALES[id].nombre, r.nivel, r.lista) },
      { t: "Otros animales", f: inicio },
    ]);
  }

  function preguntar(e) {
    e.preventDefault();
    const t = texto.trim(); if (!t) return;
    setTexto(""); yo(t);
    const q = entenderPregunta(t);
    if (q.animal && (!q.tema || q.tema === "animal")) return elegirAnimal(q.animal, true);
    if (q.cultivo && !q.tema) return elegirCultivo(q.cultivo, true);
    const r = q.tema && q.tema !== "animal" ? responderTema(q.tema, c, ctx) : null;
    if (r) return bot(r);
    bot({ parrafos: ["No te entendí del todo. Puedo ayudarte con: a qué hora hará más frío, si conviene regar, cubrir o hacer humo, qué hacer en la madrugada, qué hacer si ya heló, la rancha, el granizo, la siembra, el abono y el cuidado de tus animales."] });
  }

  function whatsapp(titulo, n, acciones) {
    const url = typeof window !== "undefined" ? `${SITIO}${window.location.pathname}?pueblo=${encodeURIComponent(pueblo)}${ejemplo ? "&demo=1" : ""}` : "";
    const madrugada = modo === "animal" ? [] : (accionesMadrugada(c, n).lista || []);
    const despues = modo === "animal" || n === 0 ? [] : DESPUES_HELADA.lista.slice(0, 3);
    return (textoZona({ pueblo, titulo: (modo === "animal" ? "tus " : "tu ") + titulo.toLowerCase(), nivel: n, tmin: c.tmin, hora: c.hora, R: { ejemplo, horas }, tarde: acciones, madrugada, despues, url, animal: modo === "animal", idioma }));
  }

  return (
    <section aria-label={t("Asistente Qasa", "Qasapa yanapaqnin")} className="flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-[#eef3ec] text-[#13201b] dark:border-white/15">
      <div className="flex items-center gap-3 bg-puna px-4 py-3 text-white">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-hielo font-display font-extrabold text-puna">Q</div>
        <div className="leading-tight"><div className="font-semibold">{t("Asistente Qasa", "Qasapa yanapaqnin")}</div><div className="text-xs opacity-80">{t("responde con el pronóstico de tu zona", "markaykipa pronósticonwan kutichin")}</div></div>
      </div>
      <div ref={caja} className="max-h-[480px] min-h-[280px] flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.de === "yo" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 shadow-sm ${m.de === "yo" ? "rounded-br-sm bg-[#d6ecd0]" : "rounded-bl-sm bg-white"}`}>
              {m.de === "yo" ? <p className="flex items-center gap-2">{m.ico && <Icono nombre={m.ico} size={22} />}{m.t}</p> : <Respuesta r={m.r} />}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-black/10 bg-white/70 p-3">
        {opciones.map((o) => o.compartir
          ? <Compartir key={o.t} texto={o.compartir} claro compacto />
          : <button key={o.t} onClick={o.f} className="inline-flex items-center gap-2 rounded-full border border-puna/40 bg-white px-4 py-2 text-[15px] font-semibold text-puna hover:bg-hielo-50">{o.ico && <Icono nombre={o.ico} size={24} />}{o.t}</button>)}
      </div>
      <form onSubmit={preguntar} className="flex gap-2 bg-white/70 px-3 pb-3">
        <label htmlFor="preg" className="sr-only">{t("Escribe tu pregunta", "Tapukuyta qillqay")}</label>
        <input id="preg" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={t("Escribe tu pregunta: ¿riego hoy?, ¿sirve el humo?…", "Tapukuyta qillqay (castellanuchaw)…")}
          className="min-w-0 flex-1 rounded-full border border-black/15 bg-white px-4 py-2 text-[15px]" />
        <button type="submit" className="rounded-full bg-puna px-4 py-2 font-semibold text-white hover:bg-puna-700">{t("Enviar", "Kachay")}</button>
      </form>
      <p className="bg-white/70 px-4 pb-3 text-xs opacity-70">{t("Consejos generales de manejo (SENAMHI, INIA, CIP, FAO) adaptados al pronóstico de tu zona. Valídalos con la Agencia Agraria de tu provincia.", "SENAMHI, INIA, CIP, FAO yachachikuyninkuna, markaykipa pronósticunman allichasqa. Provinciaykipa Agencia Agrarianwan tapukuy.")}</p>
    </section>
  );
}

// **negrita** -> <b>
function Txt({ s }) {
  s = s.replace(/m\.\./g, "m.");   // "a. m." al final de una frase
  return s.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p));
}

function Respuesta({ r }) {
  const tit = r.nivel != null
    ? (r.animal
      ? ["Noche tranquila para tus animales.", "Noche fría: cuida a las crías.", "Helada: guarda a tus animales.", "Helada fuerte: protege a todo el rebaño."]
      : ["No se espera daño en tu cultivo.", "Riesgo bajo, pero ten cuidado.", "Riesgo de daño: protege tu cultivo.", "Riesgo alto de daño: actúa hoy."])[r.nivel]
    : r.titulo;
  return (
    <>
      {tit && (
        <p className="flex items-center gap-2 font-bold">
          {r.nivel != null && <span className="inline-block h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: NIVELES[r.nivel].color }} />}{tit}
        </p>
      )}
      {(r.parrafos || []).map((s, i) => <p key={i} className={tit || i ? "mt-1.5" : ""}><Txt s={s} /></p>)}
      {r.lista?.length > 0 && <ul className="mt-1.5 list-disc space-y-1 pl-5">{r.lista.map((s) => <li key={s}><Txt s={s} /></li>)}</ul>}
      <Escuchar compacto className="mt-2" texto={() => [tit, ...(r.parrafos || []), ...(r.lista || [])].filter(Boolean).join(". ").replace(/\.\./g, ".")} />
    </>
  );
}
