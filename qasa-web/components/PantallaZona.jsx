"use client";
import { useMemo } from "react";
import { PUEBLOS, buscarPueblo, zonaPueblo, f1, miles, horaLima } from "../lib/motor";
import { usePronostico, usePueblo } from "./usePronostico";
import { Barra, Noche, Cargando, Semaforo, Leyenda, ElegirPueblo, Pie } from "./Marco";
import MapaRiesgo from "./MapaRiesgo";
import Asistente from "./Asistente";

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

  return (
    <>
      <Barra actual={ruta} ejemplo={ejemplo} />
      <main className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-8">
        <h1 className="text-[clamp(30px,4vw,44px)] font-extrabold">{titulo}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label htmlFor="pueblo" className="font-semibold">Mi pueblo:</label>
          <ElegirPueblo valor={nombre} onChange={elegir} />
        </div>
        <div className="mt-4"><Noche R={R} ejemplo={ejemplo} ruta={ruta} /></div>
        {fase !== "listo" && <div className="mt-5"><Cargando fase={fase} error={error} /></div>}

        {zona && (
          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className="space-y-6">
              <section aria-labelledby="t-zona" className="rounded-2xl border border-black/10 p-5 dark:border-white/15"
                style={{ borderTop: `8px solid var(--color-n${nivel})` }}>
                <h2 id="t-zona" className="text-xl font-bold">
                  {modo === "animal" ? "Pastizales altos" : "Chacras"} cerca de {p.n} · {miles(zona.dem)}&nbsp;m
                </h2>
                <div className="mt-3"><Semaforo nivel={nivel} grande /></div>
                <p className="mt-3 text-lg">Mínima de <b className="font-display text-3xl font-extrabold">{f1(zona.tmin)}&nbsp;°C</b> hacia las <b>{horaLima(zona.hora)}</b></p>
                <Curva k={zona} horas={R.horas} />
                <p className="mt-2 text-sm opacity-75">Humedad {Math.round(zona.rh)}&nbsp;% · viento {zona.viento.toFixed(1)}&nbsp;m/s a la hora más fría.
                  {nivel >= 1 && zona.rh < 60 && zona.viento < 2 && " Cielo seco y sin viento: la helada en el suelo puede ser más fuerte que esta cifra."}</p>
              </section>
              <section aria-label="Mapa">
                <MapaRiesgo R={R} puntos={puntos} seleccionado={p.n} onElegir={elegir} alto="340px" />
                <div className="mt-2"><Leyenda /></div>
              </section>
            </div>
            <div className="lg:sticky lg:top-20 lg:self-start"><Asistente zona={zona} horas={R.horas} pueblo={p.n} modo={modo} /></div>
          </div>
        )}
      </main>
      <Pie />
    </>
  );
}

// Temperatura de la noche: Qasa 3 km frente al GFS 27 km.
function Curva({ k, horas }) {
  const W = 360, H = 130, p = 28, a = k.curva, b = k.curvaGFS, n = a.length;
  const lo = Math.min(...a, ...b, 0) - 1, hi = Math.max(...a, ...b) + 1;
  const X = (i) => p + (i * (W - 2 * p)) / Math.max(n - 1, 1), Y = (v) => H - p - ((v - lo) * (H - 2 * p)) / (hi - lo);
  const linea = (s) => s.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Temperatura hora por hora durante la noche">
        <line x1={p} x2={W - p} y1={Y(0)} y2={Y(0)} stroke="#4f9fd8" strokeDasharray="4 3" />
        <text x={W - p + 3} y={Y(0) + 4} fontSize="11" fill="currentColor" opacity=".7">0°</text>
        <path d={linea(b)} fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="2" strokeDasharray="5 4" />
        <path d={linea(a)} fill="none" stroke="#7a2e6e" strokeWidth="3" />
        <text x={p} y={H - 8} fontSize="11" fill="currentColor" opacity=".7">{horaLima(horas[0])}</text>
        <text x={W - p} y={H - 8} fontSize="11" fill="currentColor" opacity=".7" textAnchor="end">{horaLima(horas[n - 1])}</text>
      </svg>
      <figcaption className="flex flex-wrap gap-4 text-sm opacity-80">
        <span className="flex items-center gap-1.5"><span className="inline-block h-1 w-5 bg-papa" /> Qasa 3 km</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-0 w-5 border-t-2 border-dashed border-current opacity-50" /> pronóstico global 27 km</span>
      </figcaption>
    </figure>
  );
}
