"use client";
import { useEffect, useMemo, useState } from "react";
import { NIVELES, PUEBLOS, buscarPueblo, zonaPueblo, f1, miles, horaLima } from "../lib/motor";
import Icono, { Insignia } from "./Iconos";
import { usePronostico, usePueblo } from "./usePronostico";
import { Barra, Noche, Cargando, Semaforo, Leyenda, ElegirPueblo, Pie, Portada, Dato } from "./Marco";
import MapaRiesgo from "./MapaRiesgo";
import Asistente from "./Asistente";
import Contactos from "./Contactos";
import Vecinos from "./Vecinos";
import { SITIO } from "../lib/mensajes";
import { useT, Escuchar } from "./Idioma";
import { leerNoche, accionesTarde } from "../lib/asistente";
import { guardarPronostico } from "../lib/comunidad";

// Pantalla del agricultor (modo "cultivo") o del pastor (modo "animal").
export default function PantallaZona({ modo, ruta, titulo, banda }) {
  const { fase, R, error, ejemplo } = usePronostico();
  const [nombre, elegir] = usePueblo();
  const p = buscarPueblo(nombre);
  const zona = useMemo(() => (R ? zonaPueblo(R, p, banda) : null), [R, p, banda]);
  const nivel = zona ? Math.max(zona.nivel, 0) : 0;
  const puntos = useMemo(() => (R ? PUEBLOS.map((q) => {
    const k = zonaPueblo(R, q, banda); return { n: q.n, lat: q.lat, lon: q.lon, nivel: k ? Math.max(k.nivel, 0) : -1 };
  }) : []), [R, banda]);

  // lo que Qasa dijo para este pueblo se adjunta a los reportes de la comunidad (validación del modelo)
  useEffect(() => { if (zona) guardarPronostico({ pueblo: p.n, tmin: zona.tmin, nivel, ejemplo: !!R.ejemplo }); }, [zona, p.n, nivel, R]);

  const t = useT();
  // lo que lee el botón Escuchar (siempre en castellano: el navegador no trae voz en quechua)
  const enVoz = () => {
    const c = leerNoche(zona, R.horas);
    const tips = modo === "animal" ? ["Junta a las crías y a los animales débiles en un corral techado antes de que oscurezca, y dales agua y forraje en la tarde."] : (accionesTarde(c, nivel).lista || []).slice(0, 3);
    return `${p.n}. Esta noche: ${NIVELES[nivel].nombre}. La temperatura más baja será de ${f1(zona.tmin)} °C, hacia las ${horaLima(zona.hora)}. ${tips.join(" ")}`;
  };

  const [pdf, setPdf] = useState(false);
  async function descargar() {
    setPdf(true);
    try {
      const { descargarReporteZona } = await import("../lib/reporte");
      const url = `${SITIO}${ruta}?pueblo=${encodeURIComponent(p.n)}${R.ejemplo ? "&demo=1" : ""}`;
      await descargarReporteZona({ R, zona, pueblo: p.n, modo, puntos, url });
    } finally { setPdf(false); }
  }

  const lado = zona && (
    <div className="vidrio rounded-3xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[15px] text-white/80">{t(<>{modo === "animal" ? "Pastizales altos" : "Chacras"} cerca de <b className="text-white">{p.n}</b></>, <><b className="text-white">{p.n}</b> kuchun {modo === "animal" ? "hanan qachukuna" : "chakrakuna"}</>)} · {miles(zona.dem)}&nbsp;m</span>
        <span className="rounded-full bg-white px-1 py-0.5"><Semaforo nivel={nivel} /></span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Dato oscuro ico="termometro" etiqueta={t("Mínima", "Aswan chiri")} valor={`${f1(zona.tmin)} °C`} />
        <Dato oscuro ico="reloj" etiqueta={t("Hora más fría", "Aswan chiri hora")} valor={horaLima(zona.hora)} />
        <Dato oscuro ico="gota" etiqueta="Humedad" valor={`${Math.round(zona.rh)} %`} />
        <Dato oscuro ico="viento" etiqueta={t("Viento", "Wayra")} valor={`${f1(zona.viento)} m/s`} />
      </div>
      <Escuchar texto={enVoz} oscuro className="mt-3 w-full justify-center" />
      <button onClick={descargar} disabled={pdf}
        className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brote px-5 py-2.5 font-semibold text-puna-900 hover:bg-[#9bd34f] disabled:opacity-70">
        <Icono nombre="reporte" size={20} /> {pdf ? t("Preparando PDF…", "PDF-ta rurakaa…") : t("Descargar PDF de mi zona", "Markaapa PDF-ninta chaskiy")}
      </button>
    </div>
  );

  return (
    <>
      <Barra actual={ruta} ejemplo={ejemplo} />
      <main className="contenedor pt-6">
        <Portada antetitulo={modo === "animal" ? t("Qasa para pastores", "Qasa michiqkunapaq") : t("Qasa para agricultores", "Qasa chakrakuqkunapaq")} titulo={titulo} lado={lado}>
          <label htmlFor="pueblo" className="mb-2 block font-semibold text-white/85">{t("Mi pueblo", "Markaa")}</label>
          <ElegirPueblo valor={nombre} onChange={elegir} />
          <div className="mt-5"><Noche R={R} ejemplo={ejemplo} ruta={ruta} oscuro /></div>
        </Portada>
        {fase !== "listo" && <div className="mt-5"><Cargando fase={fase} error={error} forma="zona" /></div>}

        {zona && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className="space-y-6">
              <section aria-labelledby="t-zona" className="ficha p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="antetitulo">{t("Hora por hora", "Hora hora")}</p>
                    <h2 id="t-zona" className="mt-1 text-2xl font-extrabold">{t(<>¿Cuándo hará <em>más frío?</em></>, <>¿Ima horataq <em>aswan chirinqa?</em></>)}</h2>
                  </div>
                  <Insignia nombre="luna" size={46} />
                </div>
                <Curva k={zona} horas={R.horas} />
                {nivel >= 1 && zona.rh < 60 && zona.viento < 2 &&
                  <p className="mt-3 rounded-2xl bg-hielo-50 px-3 py-2 text-sm text-[#13201b]">{t("Cielo seco y sin viento: la helada en el suelo puede ser más fuerte que esta cifra.", "Wayra mana kaptin, pachachaw qasaqa aswan sinchim kanman.")}</p>}
              </section>
              <section aria-labelledby="t-mapa" className="ficha p-3">
                <div className="px-2 pb-3 pt-2"><p className="antetitulo">{t("Mapa de 3 km", "3 km mapa")}</p><h2 id="t-mapa" className="mt-1 text-2xl font-extrabold">{t(<>Tu zona <em>y las vecinas</em></>, <>Markayki <em>kuchunkunawan</em></>)}</h2></div>
                <MapaRiesgo R={R} puntos={puntos} seleccionado={p.n} onElegir={elegir} alto="340px" />
                <div className="px-2 pb-1 pt-3"><Leyenda /></div>
              </section>
            </div>
            <div className="lg:sticky lg:top-20 lg:self-start"><Asistente zona={zona} horas={R.horas} pueblo={p.n} modo={modo} ejemplo={R.ejemplo} /></div>
          </div>
        )}
        <div className="mt-6"><Vecinos distrito={p.n} /></div>
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <section aria-labelledby="t-reportar" className="tono-oscuro flex flex-col rounded-3xl bg-puna p-6 text-white sm:p-7">
            <p className="antetitulo">{t("Tu experiencia cuenta", "Yachayniki allim")}</p>
            <h2 id="t-reportar" className="mt-1 text-2xl font-extrabold">{t(<>¿Ya heló <em>o lo ves venir?</em></>, <>¿Qasarqanku? <em>Willakuy</em></>)}</h2>
            <p className="mt-2 flex-1 text-white/85">{t("Reporta con foto y ubicación. Tu municipalidad lo ve al momento, tus vecinos reciben la alerta y Qasa aprende a avisar mejor. Funciona aunque no tengas señal: se envía cuando vuelve.", "Fotowan, maychaw kanqekiwan willakuy. Municipalidadniki rikanqa, llaqtamasikikuna musyanqa, Qasa masta yachakunqa. Señal mana kaptinpis, kutimuptin kachakunqa.")}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href="/reportar" className="inline-flex items-center gap-2 rounded-full bg-brote px-5 py-2.5 font-semibold text-puna-900 hover:bg-[#9bd34f]"><Icono nombre="camara" size={20} /> {t("Reportar lo que veo", "Rikanqaata willakuy")}</a>
              <a href="/reportar" className="inline-flex items-center gap-2 rounded-full border border-white/40 px-5 py-2.5 font-semibold hover:bg-white/10">{t("Pedir apoyo", "Yanapakuy mañakuy")}</a>
            </div>
          </section>
          <Contactos distrito={p.n} />
        </div>
      </main>
      <Pie />
    </>
  );
}

// Temperatura de la noche: Qasa 3 km frente al GFS 27 km.
function Curva({ k, horas }) {
  const t = useT();
  const W = 360, H = 130, p = 28, a = k.curva, b = k.curvaGFS, n = a.length;
  const lo = Math.min(...a, ...b, 0) - 1, hi = Math.max(...a, ...b) + 1;
  const X = (i) => p + (i * (W - 2 * p)) / Math.max(n - 1, 1), Y = (v) => H - p - ((v - lo) * (H - 2 * p)) / (hi - lo);
  const linea = (s) => s.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={t("Temperatura hora por hora durante la noche", "Tsakaypa temperaturan sapa hora")}>
        <line x1={p} x2={W - p} y1={Y(0)} y2={Y(0)} stroke="#4f9fd8" strokeDasharray="4 3" />
        <text x={W - p + 3} y={Y(0) + 4} fontSize="11" fill="currentColor" opacity=".7">0°</text>
        <path d={linea(b)} fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" strokeDasharray="5 4" />
        <path d={linea(a)} fill="none" stroke="#3f8f3a" strokeWidth="3" />
        <text x={p} y={H - 8} fontSize="11" fill="currentColor" opacity=".7">{horaLima(horas[0])}</text>
        <text x={W - p} y={H - 8} fontSize="11" fill="currentColor" opacity=".7" textAnchor="end">{horaLima(horas[n - 1])}</text>
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-sm opacity-80">
        <span className="flex items-center gap-1.5"><span className="inline-block h-1 w-5 bg-hoja" /> Qasa 3 km</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-0 w-5 border-t-2 border-dashed border-current opacity-50" /> pronóstico global 27 km</span>
      </figcaption>
    </figure>
  );
}
