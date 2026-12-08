"use client";
import { useMemo, useState } from "react";
import { NIVELES, PROVINCIAS, PUEBLOS, zonaPueblo, f1, miles, horaLima, fechaLima } from "../../lib/motor";
import { APOYO_MUNICIPAL } from "../../lib/consejos";
import { usePronostico } from "../../components/usePronostico";
import { Barra, Noche, Cargando, Semaforo, Leyenda, Pie } from "../../components/Marco";
import MapaRiesgo from "../../components/MapaRiesgo";
import Buscador from "../../components/Buscador";

const EMOJI = ["🟢", "🟡", "🟠", "🔴"];

export default function Municipalidad() {
  const { fase, R, error, ejemplo } = usePronostico();
  const [prov, setProv] = useState("");
  const [sel, setSel] = useState(null);

  const filas = useMemo(() => {
    if (!R) return [];
    return PUEBLOS.filter((p) => !prov || p.prov === prov)
      .map((p) => ({ ...p, k: zonaPueblo(R, p) }))
      .filter((p) => p.k)
      .map((p) => ({ ...p, nivel: Math.max(p.k.nivel, 0) }))
      .sort((a, b) => a.k.tmin - b.k.tmin);
  }, [R, prov]);

  const cuenta = [3, 2, 1, 0].map((n) => filas.filter((f) => f.nivel === n).length);
  const ambito = prov ? `provincia ${prov}` : "la Cordillera Blanca";

  function mensajeWhatsApp() {
    const fecha = R.ejemplo ? "noche del 1 al 2 de agosto de 2024" : `noche del ${fechaLima(R.horas[0])}`;
    const lineas = filas.filter((f) => f.nivel >= 1).map((f) => `${EMOJI[f.nivel]} ${f.n}: ${f1(f.k.tmin)} °C a las ${horaLima(f.k.hora)}`);
    const txt = `❄️ Qasa · Alerta de helada · ${fecha}\n` +
      (lineas.length ? lineas.join("\n") : "Sin helada en las zonas de cultivo.") +
      `\n\nRiegue por la tarde, cubra los cultivos y abrigue a niños, mayores y crías.`;
    return "https://wa.me/?text=" + encodeURIComponent(txt);
  }

  return (
    <>
      <Barra actual="/municipalidad" ejemplo={ejemplo} />
      <main className="mx-auto max-w-[1240px] px-4 pt-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-semibold text-papa dark:text-[#e3a6d8]">Panel para municipalidades y Defensa Civil</p>
            <h1 className="mt-1 text-[clamp(30px,4vw,44px)] font-extrabold">Riesgo de helada esta noche</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <label htmlFor="prov" className="sr-only">Provincia</label>
            <Buscador id="prov" ancho="sm:w-[260px]" valor={prov} onChange={setProv} placeholder="Busca una provincia…" vacio="No hay esa provincia"
              opciones={[{ valor: "", etiqueta: "Todas las provincias" }, ...PROVINCIAS.map((p) => ({ valor: p, etiqueta: p, detalle: ((k) => `${k} pueblo${k > 1 ? "s" : ""}`)(PUEBLOS.filter((x) => x.prov === p).length) }))]} />
            {R && <a href={mensajeWhatsApp()} target="_blank" rel="noopener"
              className="rounded-full bg-[#1f8a4c] px-5 py-2.5 font-semibold text-white hover:bg-[#19733f]">Enviar alerta por WhatsApp</a>}
            {R && <button onClick={() => window.print()}
              className="rounded-full border border-current px-5 py-2.5 font-semibold hover:bg-black/5 dark:hover:bg-white/10">Descargar reporte</button>}
          </div>
        </div>

        <div className="mt-5"><Noche R={R} ejemplo={ejemplo} ruta="/municipalidad" /></div>
        {fase !== "listo" && <div className="mt-5"><Cargando fase={fase} error={error} /></div>}

        {R && (
          <>
            <section aria-label="Resumen" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[3, 2, 1, 0].map((n, i) => (
                <div key={n} className="rounded-2xl border border-black/10 p-4 dark:border-white/15" style={{ borderTop: `6px solid ${NIVELES[n].color}` }}>
                  <div className="font-display text-[44px] font-extrabold leading-none">{cuenta[i]}</div>
                  <div className="mt-1 font-semibold">{cuenta[i] === 1 ? "pueblo" : "pueblos"} · {NIVELES[n].nombre.toLowerCase()}</div>
                  <div className="text-sm opacity-70">mínima {NIVELES[n].rango}</div>
                </div>
              ))}
            </section>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <section aria-labelledby="t-lista">
                <h2 id="t-lista" className="text-2xl font-extrabold">Pueblos de {ambito}, del más frío al menos frío</h2>
                <p className="mt-1 text-[15px] opacity-75">Para cada pueblo se toma la chacra más expuesta (3 300 a 3 900 m) en unos 8 km a la redonda.</p>
                {[3, 2, 1, 0].filter((n) => filas.some((f) => f.nivel === n)).map((n) => (
                  <div key={n} className="mt-5 overflow-hidden rounded-2xl border border-black/10 bg-white text-[#13201b] print:break-inside-avoid dark:border-white/15">
                    <div className="px-4 py-3" style={{ background: NIVELES[n].color + "22", borderLeft: `8px solid ${NIVELES[n].color}` }}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Semaforo nivel={n} />
                        <span className="text-sm font-semibold opacity-70">{filas.filter((f) => f.nivel === n).length} {filas.filter((f) => f.nivel === n).length === 1 ? "pueblo" : "pueblos"} · mínima {NIVELES[n].rango}</span>
                      </div>
                      <p className="mt-2 text-[15px]"><b>Apoyo:</b> {APOYO_MUNICIPAL[n]}</p>
                    </div>
                    <ul className="divide-y divide-black/5">
                      {filas.filter((f) => f.nivel === n).map((f) => (
                        <li key={f.n}>
                          <button onClick={() => setSel(f.n)} aria-pressed={sel === f.n}
                            className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 px-4 py-2.5 text-left hover:bg-hielo-50 ${sel === f.n ? "bg-hielo-50" : ""}`}>
                            <span><b className="text-[17px]">{f.n}</b> <span className="text-sm opacity-60">· {f.prov} · {miles(f.k.dem)}&nbsp;m</span></span>
                            <span className="whitespace-nowrap"><b>{f1(f.k.tmin)}&nbsp;°C</b> <span className="text-sm opacity-70">{horaLima(f.k.hora)}</span></span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>

              <section aria-labelledby="t-mapa" className="lg:sticky lg:top-20 lg:self-start">
                <h2 id="t-mapa" className="text-2xl font-extrabold">Mapa de 3 km</h2>
                <div className="mt-3"><MapaRiesgo R={R} puntos={filas.map((f) => ({ n: f.n, lat: f.lat, lon: f.lon, nivel: f.nivel }))} seleccionado={sel} onElegir={setSel} /></div>
                <div className="mt-3"><Leyenda /></div>
                <div className="mt-6 rounded-2xl bg-puna p-5 text-white print:hidden">
                  <h3 className="text-xl font-extrabold">Cómo apoyar</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">
                    <li>Reenvíe la alerta a los presidentes de comunidad y a la radio local antes de las 5&nbsp;p.&nbsp;m.</li>
                    <li>Los agricultores pueden ver su chacra y pedir consejos por cultivo en <a href={`/agricultor${ejemplo ? "?demo=1" : ""}`} className="underline">Qasa Agricultor</a>.</li>
                    <li>Con helada fuerte, coordine con el centro de salud: suben las infecciones respiratorias.</li>
                  </ul>
                </div>
              </section>
            </div>
            <p className="mt-6 text-sm opacity-70">Pronóstico calculado en tu equipo en {R.segundos.toFixed(1)}&nbsp;s con el modelo de IA de Andes Coders (GFS 27 km → 3 km).</p>
          </>
        )}
      </main>
      <Pie />
    </>
  );
}
