"use client";
import { useEffect, useRef, useState } from "react";
import { NIVELES, f1, miles, horaLima } from "../lib/motor";
import { CULTIVOS, ETAPAS, riesgoCultivo, ACCIONES_TARDE, ACCIONES_MADRUGADA, DESPUES, ANIMALES } from "../lib/consejos";

// Asistente guiado (sin IA generativa): el usuario elige opciones y Qasa responde
// con recomendaciones según el pronóstico de su zona. modo: "cultivo" | "animal".
export default function Asistente({ zona, pueblo, modo = "cultivo" }) {
  const [msgs, setMsgs] = useState([]);
  const [opciones, setOpciones] = useState([]);
  const [ctx, setCtx] = useState({});
  const caja = useRef(null);

  const tmin = zona.tmin, hora = horaLima(zona.hora), nivelZona = Math.max(zona.nivel, 0);
  const saludo = `Esta noche en ${modo === "animal" ? "los pastizales" : "las chacras"} de ${pueblo} (${miles(zona.dem)} m) la mínima será de ${f1(tmin)} °C, hacia las ${hora}`;

  function bot(contenido) { setMsgs((m) => [...m, { de: "qasa", contenido }]); }
  function yo(texto) { setMsgs((m) => [...m, { de: "yo", contenido: texto }]); }

  function inicio() {
    setMsgs([{ de: "qasa", contenido: <>
      <p>¡Hola! Soy el asistente de Qasa. {saludo}</p>
      <p className="mt-1">{modo === "animal" ? "¿Qué animales tienes?" : "¿Qué cultivo tienes?"}</p></> }]);
    setCtx({});
    setOpciones(modo === "animal"
      ? Object.entries(ANIMALES).map(([id, a]) => ({ t: `${a.emoji} ${a.nombre}`, f: () => elegirAnimal(id) }))
      : Object.entries(CULTIVOS).map(([id, c]) => ({ t: `${c.emoji} ${c.nombre}`, f: () => elegirCultivo(id) })));
  }
  useEffect(inicio, [zona, pueblo, modo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = caja.current; if (c) c.scrollTo({ top: c.scrollHeight, behavior: "smooth" }); }, [msgs]);   // solo dentro del chat, sin mover la página

  function elegirCultivo(id) {
    yo(`${CULTIVOS[id].emoji} ${CULTIVOS[id].nombre}`);
    bot(`¿En qué etapa está tu ${CULTIVOS[id].nombre.toLowerCase()}?`);
    setOpciones(ETAPAS.map((e) => ({ t: e.nombre, f: () => elegirEtapa(id, e.id) })));
  }

  function elegirEtapa(id, etapa) {
    const c = CULTIVOS[id], n = riesgoCultivo(tmin, id, etapa);
    yo(ETAPAS.find((e) => e.id === etapa).nombre);
    setCtx({ id, etapa, n });
    bot(<>
      <Nivel n={n} />
      <p className="mt-2">Tu {c.nombre.toLowerCase()} {ETAPAS.find((e) => e.id === etapa).nombre.toLowerCase()} se daña desde unos <b>{f1(c.umbral[etapa])} °C</b>. {c.nota}</p>
      <p className="mt-2 font-semibold">Esta tarde:</p>
      <Lista items={ACCIONES_TARDE[n]} />
    </>);
    menu(id, etapa, n);
  }

  function menu(id, etapa, n) {
    const c = CULTIVOS[id];
    setOpciones([
      { t: "¿Y en la madrugada?", f: () => { yo("¿Y en la madrugada?"); bot(<><p>Lo más frío llega hacia las <b>{hora}</b></p><Lista items={ACCIONES_MADRUGADA[n]} /></>); } },
      { t: "¿Y si ya heló?", f: () => { yo("¿Y si ya heló?"); bot(<Lista items={DESPUES} />); } },
      { t: `Más sobre la ${c.nombre.toLowerCase()}`, f: () => { yo(`Más sobre la ${c.nombre.toLowerCase()}`); bot(<Lista items={c.extra} />); } },
      { t: "Compartir por WhatsApp", href: whatsapp(`${c.emoji} ${c.nombre}`, n, ACCIONES_TARDE[n]) },
      { t: "Otro cultivo", f: inicio },
    ]);
  }

  function elegirAnimal(id) {
    const a = ANIMALES[id];
    yo(`${a.emoji} ${a.nombre}`);
    bot(<>
      <Nivel n={nivelZona} animal />
      <p className="mt-2 font-semibold">Qué hacer esta tarde y noche:</p>
      <Lista items={a.acciones[nivelZona]} />
    </>);
    setOpciones([
      { t: "¿Y en la mañana?", f: () => { yo("¿Y en la mañana?"); bot(<Lista items={["Suelta a los animales cuando salga el sol y el pasto ya no tenga escarcha.", "Rompe el hielo de los bebederos.", "Revisa a las crías: si alguna está débil o fría, abrígala y avisa al promotor pecuario."]} />); } },
      { t: "Compartir por WhatsApp", href: whatsapp(`${a.emoji} ${a.nombre}`, nivelZona, a.acciones[nivelZona]) },
      { t: "Otros animales", f: inicio },
    ]);
  }

  function whatsapp(titulo, n, acciones) {
    const emo = ["🟢", "🟡", "🟠", "🔴"][n];
    const txt = `${emo} Qasa · ${pueblo} · ${titulo}\n${NIVELES[n].nombre}: mínima de ${f1(tmin)} °C hacia las ${hora}\n` + acciones.map((s) => `• ${s}`).join("\n");
    return "https://wa.me/?text=" + encodeURIComponent(txt);
  }

  return (
    <section aria-label="Asistente Qasa" className="flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-[#eef3ec] text-[#13201b] dark:border-white/15">
      <div className="flex items-center gap-3 bg-puna px-4 py-3 text-white">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-hielo font-display font-extrabold text-puna">Q</div>
        <div className="leading-tight"><div className="font-semibold">Asistente Qasa</div><div className="text-xs opacity-80">consejos según el pronóstico de tu zona</div></div>
      </div>
      <div ref={caja} className="max-h-[520px] min-h-[300px] flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.de === "yo" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 shadow-sm ${m.de === "yo" ? "rounded-br-sm bg-[#d6ecd0]" : "rounded-bl-sm bg-white"}`}>
              {typeof m.contenido === "string" ? <p>{m.contenido}</p> : m.contenido}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 border-t border-black/10 bg-white/70 p-3">
        {opciones.map((o) => o.href
          ? <a key={o.t} href={o.href} target="_blank" rel="noopener" className="rounded-full bg-[#1f8a4c] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#19733f]">{o.t}</a>
          : <button key={o.t} onClick={o.f} className="rounded-full border border-puna/40 bg-white px-4 py-2 text-[15px] font-semibold text-puna hover:bg-hielo-50">{o.t}</button>)}
      </div>
      <p className="bg-white/70 px-4 pb-3 text-xs opacity-70">Consejos generales de manejo de heladas (SENAMHI, INIA, FAO). Valídalos con la Agencia Agraria de tu provincia.</p>
    </section>
  );
}

function Nivel({ n, animal = false }) {
  const t = (animal
    ? ["Noche tranquila para tus animales.", "Noche fría: cuida a las crías.", "Helada: guarda a tus animales.", "Helada fuerte: protege a todo el rebaño."]
    : ["No se espera daño en tu cultivo.", "Riesgo bajo, pero ten cuidado.", "Riesgo de daño: protege tu cultivo.", "Riesgo alto de daño: actúa hoy."])[n];
  return (
    <p className="flex items-center gap-2 font-bold">
      <span className="inline-block h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: NIVELES[n].color }} />{t}
    </p>
  );
}
function Lista({ items }) {
  return <ul className="mt-1 list-disc space-y-1 pl-5">{items.map((s) => <li key={s}>{s}</li>)}</ul>;
}
