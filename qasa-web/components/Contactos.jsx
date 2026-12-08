"use client";
import { useEffect, useState } from "react";
import Icono from "./Iconos";
import { contactos } from "../lib/datos";
import { NACIONALES } from "../lib/comunidad";
import { useT } from "./Idioma";

// Teléfonos de emergencia del distrito (los actualiza la municipalidad) y los nacionales.
export default function Contactos({ distrito, titulo = true }) {
  const t = useT();
  const [lista, setLista] = useState(null);
  useEffect(() => { let vivo = true; setLista(null); contactos(distrito).then((l) => vivo && setLista(l)).catch(() => vivo && setLista([])); return () => { vivo = false; }; }, [distrito]);
  const Fila = ({ tipo, nombre, telefono, nota }) => (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0 leading-tight">
        <div className="font-semibold">{tipo}</div>
        {(nombre || nota) && <div className="text-sm opacity-70">{[nombre, nota].filter(Boolean).join(" · ")}</div>}
      </div>
      <a href={`tel:${telefono.replace(/\s/g, "")}`} className="boton-suave shrink-0 whitespace-nowrap"><Icono nombre="telefono" size={18} /> {telefono}</a>
    </li>
  );
  return (
    <section aria-labelledby="t-contactos" className="ficha p-5">
      {titulo && <><p className="antetitulo">{t("Emergencias", "Emergencia")}</p><h2 id="t-contactos" className="mt-1 text-2xl font-extrabold">{t(<>A quién <em>llamar</em></>, <>¿Pitataq <em>qayakunki?</em></>)}</h2></>}
      <p className="mt-1 text-sm opacity-70">{t("En ", "")}{distrito}{t("", " markachaw")}{lista?.length ? `, actualizado por la municipalidad el ${new Date(Math.max(...lista.map((c) => +new Date(c.actualizado)))).toLocaleDateString("es-PE")}` : ""}.</p>
      <ul className="mt-2 divide-y divide-black/10">
        {lista === null && <li className="py-3"><div className="hueso" style={{ height: 14, width: "60%" }} /></li>}
        {lista?.map((c) => <Fila key={c.id} {...c} />)}
        {lista && !lista.length && <li className="py-2.5 text-sm opacity-70">{t("Tu municipalidad aún no registró teléfonos locales. Estos son los nacionales:", "Municipalidadnikiqa manaraq teléfonokunata churantsu. Kaykunam llapan Perúpaq:")}</li>}
        {NACIONALES.map((c) => <Fila key={c.tipo} {...c} />)}
      </ul>
    </section>
  );
}
