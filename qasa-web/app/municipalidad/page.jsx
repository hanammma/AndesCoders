"use client";
import { useMemo, useState } from "react";
import { NIVELES, PROVINCIAS, PUEBLOS, zonaPueblo, f1, miles, horaLima, fechaLima } from "../../lib/motor";
import { APOYO_MUNICIPAL } from "../../lib/consejos";
import { usePronostico } from "../../components/usePronostico";
import { Barra, Noche, Cargando, Semaforo, Leyenda, Pie, Portada } from "../../components/Marco";
import Icono, { Insignia } from "../../components/Iconos";
import MapaRiesgo from "../../components/MapaRiesgo";
import Buscador from "../../components/Buscador";
import { enlaceWhatsApp, textoMunicipal } from "../../lib/mensajes";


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

  const ambito = prov ? `provincia ${prov}` : "Cordillera Blanca";
  const enlace = () => (typeof window !== "undefined" ? `${window.location.origin}/municipalidad${R?.ejemplo ? "?demo=1" : ""}` : "");
  const mensajeWhatsApp = () => enlaceWhatsApp(textoMunicipal(R, filas, ambito, enlace()));
  const [pdf, setPdf] = useState(false);
  async function descargar() {
    setPdf(true);
    try { const { descargarReporte } = await import("../../lib/reporte"); await descargarReporte({ R, filas, ambito, url: enlace() }); }
    finally { setPdf(false); }
  }

  return (
    <>
      <Barra actual="/municipalidad" ejemplo={ejemplo} />
      <main className="contenedor pt-6">
        <Portada antetitulo="Municipalidades y Defensa Civil" titulo={<>Riesgo de helada <em>esta noche</em></>}>
          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            <label htmlFor="prov" className="sr-only">Provincia</label>
            <Buscador id="prov" ancho="sm:w-[280px]" valor={prov} onChange={setProv} placeholder="Busca una provincia…" vacio="No hay esa provincia"
              opciones={[{ valor: "", etiqueta: "Todas las provincias" }, ...PROVINCIAS.map((p) => ({ valor: p, etiqueta: p, detalle: ((k) => `${k} pueblo${k > 1 ? "s" : ""}`)(PUEBLOS.filter((x) => x.prov === p).length) }))]} />
            {R && <a href={mensajeWhatsApp()} target="_blank" rel="noopener"
              className="inline-flex items-center gap-2 rounded-full bg-brote px-5 py-2.5 font-semibold text-puna-900 hover:bg-[#9bd34f]"><Icono nombre="whatsapp" size={22} /> Enviar alerta por WhatsApp</a>}
            {R && <button onClick={descargar} disabled={pdf}
              className="inline-flex items-center gap-2 rounded-full border border-white/40 px-5 py-2.5 font-semibold hover:bg-white/10"><Icono nombre="reporte" size={20} /> {pdf ? "Preparando PDF…" : "Descargar reporte PDF"}</button>}
          </div>
          <div className="mt-5"><Noche R={R} ejemplo={ejemplo} ruta="/municipalidad" oscuro /></div>
        </Portada>
        {fase !== "listo" && <div className="mt-5"><Cargando fase={fase} error={error} forma="municipal" /></div>}

        {R && (
          <>
            <section aria-label="Resumen" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[3, 2, 1, 0].map((n, i) => (
                <div key={n} className="ficha p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-display text-[44px] font-extrabold leading-none">{cuenta[i]}</div>
                    <Insignia nombre={["montana", "termometro", "escarcha", "campana"][n]} size={46} fondo={NIVELES[n].color + "33"} />
                  </div>
                  <div className="mt-1 font-semibold">{cuenta[i] === 1 ? "pueblo" : "pueblos"} · {NIVELES[n].nombre.toLowerCase()}</div>
                  <div className="text-sm opacity-70">mínima {NIVELES[n].rango}</div>
                </div>
              ))}
            </section>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <section aria-labelledby="t-lista">
                <p className="antetitulo">Pueblos por riesgo</p>
                <h2 id="t-lista" className="mt-1 text-[clamp(26px,3vw,34px)] font-extrabold">{prov ? `Provincia ${prov}` : "Cordillera Blanca"}, <em>del más frío al menos frío</em></h2>
                <p className="mt-1 text-[15px] opacity-75">Para cada pueblo se toma la chacra más expuesta (3 300 a 3 900 m) en unos 8 km a la redonda.</p>
                {[3, 2, 1, 0].filter((n) => filas.some((f) => f.nivel === n)).map((n) => (
                  <div key={n} className="ficha mt-5 overflow-hidden print:break-inside-avoid">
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
                            className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 px-4 py-2.5 text-left hover:bg-salvia ${sel === f.n ? "bg-salvia" : ""}`}>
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
                <p className="antetitulo">Mapa de 3 km</p>
                <h2 id="t-mapa" className="mt-1 text-[clamp(26px,3vw,34px)] font-extrabold">Dónde cae <em>la helada</em></h2>
                <div className="ficha mt-3 p-3"><MapaRiesgo R={R} puntos={filas.map((f) => ({ n: f.n, lat: f.lat, lon: f.lon, nivel: f.nivel }))} seleccionado={sel} onElegir={setSel} /></div>
                <div className="mt-3"><Leyenda /></div>
                <div className="tono-oscuro mt-6 rounded-3xl bg-gradient-to-br from-puna to-[#2f6b3f] p-6 text-white print:hidden">
                  <p className="antetitulo">Coordinación</p>
                  <h3 className="mt-1 text-2xl font-extrabold">Cómo <em>apoyar</em></h3>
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
