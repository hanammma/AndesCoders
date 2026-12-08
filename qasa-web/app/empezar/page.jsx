"use client";
import { useState } from "react";
import { PUEBLOS } from "../../lib/motor";
import { usePueblo } from "../../components/usePronostico";
import { Barra, ElegirPueblo } from "../../components/Marco";

const ROLES = [
  { id: "municipalidad", t: "Municipalidad o Defensa Civil", d: "Qué pueblos helarán y qué apoyo dar", ico: "🏛️" },
  { id: "agricultor", t: "Agricultor", d: "Mi chacra y consejos por cultivo", ico: "🥔" },
  { id: "pastor", t: "Pastor", d: "Mis animales en la puna", ico: "🦙" },
];

export default function Empezar() {
  const [nombre, elegir] = usePueblo();
  const [rol, setRol] = useState("municipalidad");
  const [ubic, setUbic] = useState("");

  function miUbicacion() {
    if (!navigator.geolocation) return setUbic("Tu equipo no permite ver la ubicación.");
    setUbic("Buscando…");
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: la, longitude: lo } = pos.coords;
      const p = PUEBLOS.reduce((a, b) => (Math.hypot(b.lat - la, b.lon - lo) < Math.hypot(a.lat - la, a.lon - lo) ? b : a));
      const km = Math.hypot(p.lat - la, (p.lon - lo) * Math.cos((la * Math.PI) / 180)) * 111;
      elegir(p.n);
      setUbic(km > 60 ? `Estás lejos de la Cordillera Blanca; elegimos ${p.n}, el pueblo más cercano.` : `Elegimos ${p.n}, a unos ${Math.round(km)} km de ti.`);
    }, () => setUbic("No pudimos ver tu ubicación. Elige tu pueblo en la lista."));
  }

  return (
    <>
      <Barra actual="/empezar" />
      <main className="mx-auto max-w-[760px] px-4 py-10 sm:px-8">
        <h1 className="text-[clamp(32px,5vw,48px)] font-extrabold">¿Para quién es la alerta?</h1>
        <fieldset className="mt-6">
          <legend className="sr-only">Elige tu rol</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            {ROLES.map((r) => (
              <label key={r.id} className={`cursor-pointer rounded-2xl border-2 p-4 transition ${rol === r.id ? "border-puna bg-hielo-50 dark:bg-white/10" : "border-black/10 hover:border-puna/50 dark:border-white/15"}`}>
                <input type="radio" name="rol" value={r.id} checked={rol === r.id} onChange={() => setRol(r.id)} className="sr-only" />
                <div className="text-3xl" aria-hidden="true">{r.ico}</div>
                <div className="mt-2 font-bold">{r.t}</div>
                <div className="text-[15px] opacity-75">{r.d}</div>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-8">
          <label htmlFor="pueblo" className="block text-xl font-bold">{rol === "municipalidad" ? "¿Qué zona tienes a cargo?" : "¿Dónde está tu chacra?"}</label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <ElegirPueblo valor={nombre} onChange={elegir} />
            <button onClick={miUbicacion} className="rounded-full border border-current px-4 py-2.5 font-semibold hover:bg-black/5 dark:hover:bg-white/10">📍 Usar mi ubicación</button>
          </div>
          {ubic && <p className="mt-2 text-[15px] opacity-80" aria-live="polite">{ubic}</p>}
        </div>

        <a href={`/${rol}?pueblo=${encodeURIComponent(nombre)}`}
          className="mt-10 inline-block rounded-full bg-papa px-7 py-3.5 text-lg font-semibold text-white shadow-lg shadow-black/10 hover:bg-papa-600">
          Ver el clima y los avisos
        </a>
      </main>
    </>
  );
}
