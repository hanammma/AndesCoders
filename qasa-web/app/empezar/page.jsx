"use client";
import { useState } from "react";
import { PUEBLOS } from "../../lib/motor";
import { usePueblo } from "../../components/usePronostico";
import { Barra, ElegirPueblo, Portada } from "../../components/Marco";
import Icono, { Insignia } from "../../components/Iconos";
import { useT } from "../../components/Idioma";

const ROLES = [
  { id: "municipalidad", t: "Municipalidad o Defensa Civil", d: "Qué pueblos helarán y qué apoyo dar", ico: "municipalidad",
    tq: "Municipalidad o Defensa Civil", dq: "Ima markakuna qasanqa, imanuy yanapakuy" },
  { id: "agricultor", t: "Agricultor", d: "Mi chacra y consejos por cultivo", ico: "papa", tq: "Chakrakuq", dq: "Chakraa, tarpuypaq yachachikuykuna" },
  { id: "pastor", t: "Pastor", d: "Mis animales en la puna", ico: "alpaca", tq: "Michiq", dq: "Uywaakuna punachaw" },
];

export default function Empezar() {
  const [nombre, elegir] = usePueblo();
  const [rol, setRol] = useState("municipalidad");
  const [ubic, setUbic] = useState("");
  const t = useT();

  function miUbicacion() {
    if (!navigator.geolocation) return setUbic(t("Tu equipo no permite ver la ubicación.", "Equipoyki manam maychaw kaykanqaykita rikachintsu."));
    setUbic(t("Buscando…", "Ashiykan…"));
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude: la, longitude: lo } = pos.coords;
      const p = PUEBLOS.reduce((a, b) => (Math.hypot(b.lat - la, b.lon - lo) < Math.hypot(a.lat - la, a.lon - lo) ? b : a));
      const km = Math.hypot(p.lat - la, (p.lon - lo) * Math.cos((la * Math.PI) / 180)) * 111;
      elegir(p.n);
      setUbic(km > 60 ? t(`Estás lejos de la Cordillera Blanca; elegimos ${p.n}, el pueblo más cercano.`, `Cordillera Blancapita karuchaw kaykanki; ${p.n}-ta akrarqaa, aswan kuchun marka.`) : t(`Elegimos ${p.n}, a unos ${Math.round(km)} km de ti.`, `${p.n}-ta akrarqaa, ${Math.round(km)} km-chaw kaypita.`));
    }, () => setUbic(t("No pudimos ver tu ubicación. Elige tu pueblo en la lista.", "Manam maychaw kaykanqaykita rikayta atirqaatsu. Listapita markaykita akray.")));
  }

  return (
    <>
      <Barra actual="/empezar" />
      <main className="contenedor pt-6">
        <Portada antetitulo={t("Empecemos", "Qallarishun")} titulo={t(<>¿Para quién es <em>la alerta?</em></>, <>¿Pipaqtaq <em>willakuy?</em></>)}>
          <fieldset>
            <legend className="sr-only">{t("Elige tu rol", "Ima kanqaykita akray")}</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {ROLES.map((r) => (
                <label key={r.id} className={`cursor-pointer rounded-3xl p-4 transition ${rol === r.id ? "bg-white text-[#13201b] shadow-lg ring-4 ring-brote" : "vidrio hover:bg-white/15"}`}>
                  <input type="radio" name="rol" value={r.id} checked={rol === r.id} onChange={() => setRol(r.id)} className="sr-only" />
                  <Insignia nombre={r.ico} size={60} oscuro={rol !== r.id} />
                  <div className="mt-3 text-[17px] font-bold">{t(r.t, r.tq)}</div>
                  <div className={`text-[15px] ${rol === r.id ? "opacity-75" : "text-white/75"}`}>{t(r.d, r.dq)}</div>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-8">
            <label htmlFor="pueblo" className="block text-xl font-bold">{rol === "municipalidad" ? t("¿Qué zona tienes a cargo?", "¿Ima markatataq rikanki?") : rol === "pastor" ? t("¿Dónde pastan tus animales?", "¿Maychawtaq uywaykikuna mikuyan?") : t("¿Dónde está tu chacra?", "¿Maychawtaq chakrayki?")}</label>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <ElegirPueblo valor={nombre} onChange={elegir} />
              <button onClick={miUbicacion} className="inline-flex items-center gap-2 rounded-full border border-white/40 px-4 py-2.5 font-semibold hover:bg-white/10"><Icono nombre="ubicacion" size={20} /> {t("Usar mi ubicación", "Maychaw kaykanqaata usay")}</button>
            </div>
            {ubic && <p className="mt-2 text-[15px] text-white/80" aria-live="polite">{ubic}</p>}
          </div>

          <a href={`/${rol}?pueblo=${encodeURIComponent(nombre)}`}
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-brote px-7 py-3.5 text-lg font-bold text-puna-900 shadow-lg shadow-black/20 hover:bg-[#9bd34f]">
            {t("Ver el clima y los avisos", "Pachata, willakuykunata rikay")} <span aria-hidden="true">›››</span>
          </a>
        </Portada>
      </main>
    </>
  );
}
