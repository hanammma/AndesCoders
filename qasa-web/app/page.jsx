import HeroScene from "../components/HeroScene";
import Comparador from "../components/Comparador";
import { Insignia } from "../components/Iconos";
import BarraInicio from "../components/BarraInicio";

const DATOS = [
  { cifra: "18", texto: "heladas en Áncash entre enero y agosto de 2020", fuente: "COER Áncash, en Correo",
    url: "https://diariocorreo.pe/peru/ancash-dieciocho-heladas-en-lo-que-va-del-ano-han-afectado-a-mas-de-140-hectareas-de-cultivos-nnpp-noticia/" },
  { cifra: "6", texto: "de ellas en Carhuaz, la provincia más golpeada: 40,8 ha de cultivo", fuente: "COER Áncash, en Correo",
    url: "https://diariocorreo.pe/peru/ancash-dieciocho-heladas-en-lo-que-va-del-ano-han-afectado-a-mas-de-140-hectareas-de-cultivos-nnpp-noticia/" },
  { cifra: "1,94 M", texto: "personas en riesgo muy alto por heladas en 296 distritos del Perú", fuente: "CENEPRED, en ProActivo (2024)",
    url: "https://proactivo.com.pe/cenepred-mas-de-2-3-millones-de-personas-en-riesgo-muy-alto-por-heladas-y-friaje/" },
  { cifra: "30–40 %", texto: "de caída estimada en la papa de la sierra por las heladas de 2024", fuente: "Corpapa, en Gestión",
    url: "https://gestion.pe/economia/produccion-de-papa-peruana-caeria-por-las-heladas-en-la-sierra-a-cuanto-descenderia-corpapa-clima-bajas-temperaturas-noticia/" },
];

const PASOS = [
  { n: "01", ico: "luna", t: "Bajamos el GFS", d: "El GFS de cada 6 horas: humedad, temperatura y viento en celdas de 27 km." },
  { n: "02", ico: "montana", t: "La IA lo afina", d: "Una red entrenada con el modelo WRF y el relieve separa el valle de la puna." },
  { n: "03", ico: "campana", t: "Semáforo por pueblo", d: "La chacra más expuesta de cada pueblo, con consejos y listo para WhatsApp." },
];

const ROLES = [
  { ico: "municipalidad", t: "Municipalidades", d: "Pueblos ordenados por riesgo, mapa de 3 km y alerta lista para reenviar.", href: "/municipalidad" },
  { ico: "papa", t: "Agricultores", d: "El semáforo de su chacra y qué hacer según su cultivo y su etapa.", href: "/agricultor" },
  { ico: "alpaca", t: "Pastores", d: "El frío de la puna esta noche y cómo proteger a las crías.", href: "/pastor" },
];

function Celular() {
  return (
    <div className="w-[290px] rounded-[34px] border border-white/15 bg-[#0a1712] p-3 shadow-2xl shadow-black/40">
      <div className="overflow-hidden rounded-[26px] bg-[#e9efe7] text-[#13201b]">
        <div className="flex items-center gap-2 bg-puna px-4 py-3 text-white">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-hielo font-display text-sm font-extrabold text-puna">Q</div>
          <div className="leading-tight"><div className="font-semibold">Qasa · Carhuaz</div><div className="text-xs opacity-80">hoy, 5:00 p. m.</div></div>
        </div>
        <div className="space-y-2 p-3 text-[15px]">
          <div className="rounded-2xl rounded-tl-sm bg-white p-3 shadow-sm">
            <div className="flex items-center gap-2 font-bold"><span className="inline-block h-3.5 w-3.5 rounded-full bg-n1" /> Helada leve esta noche</div>
            <p className="mt-1">Chacras de papa cerca de Carhuaz, 3 849 m: mínima de <b>1,2 °C</b> a las <b>6:00 a. m.</b></p>
            <ul className="mt-2 list-disc space-y-0.5 pl-4">
              <li>Riega entre las 4 y las 6 p. m.</li>
              <li>Revisa tus plantas al amanecer.</li>
            </ul>
            <div className="mt-1 text-right text-xs opacity-60">5:00 p. m.</div>
          </div>
          <div className="rounded-2xl rounded-tl-sm bg-white p-3 shadow-sm">
            <p><span className="font-bold">Runasimi:</span> Pishi qasa kanqa. Chisyaqpa chakraykita qarpay.</p>
            <div className="mt-1 text-right text-xs opacity-60">5:00 p. m.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Encabezado({ ante, children, bajada, centro }) {
  return (
    <div className={centro ? "mx-auto max-w-[760px] text-center" : "max-w-[760px]"}>
      <p className="antetitulo">{ante}</p>
      <h2 className="titulo-seccion">{children}</h2>
      {bajada && <p className={`bajada ${centro ? "mx-auto" : ""}`}>{bajada}</p>}
    </div>
  );
}

export default function Inicio() {
  return (
    <main>
      <BarraInicio />

      {/* Portada */}
      <section className="tono-oscuro relative isolate overflow-hidden bg-puna-900 text-white">
        <HeroScene />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[70%] bg-gradient-to-b from-puna-900 via-puna-900/85 to-transparent lg:hidden" />
        <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-[62%] bg-gradient-to-r from-puna-900/90 via-puna-900/60 to-transparent lg:block" />
        <div className="contenedor relative grid gap-10 pb-40 pt-28 lg:min-h-[min(100svh,900px)] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:pb-56 lg:pt-36">
          <div className="max-w-[620px]">
            <p className="antetitulo">Alerta de heladas · Cordillera Blanca</p>
            <h1 className="mt-3 text-[clamp(42px,5.6vw,72px)] font-extrabold [text-shadow:0_2px_18px_rgba(12,29,23,.6)]">Sepa hoy qué comunidades <em>helarán esta noche.</em></h1>
            <p className="bajada text-white">Del pronóstico global de 27 km a un mapa de 3 km, con inteligencia artificial. Para municipalidades, agricultores y pastores.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/municipalidad" className="rounded-full bg-brote px-6 py-3 font-semibold text-puna-900 shadow-lg shadow-black/20 hover:bg-[#9bd34f]">Panel para municipalidades</a>
              <a href="/empezar" className="rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10">Soy agricultor o pastor</a>
            </div>
            <p className="mt-5 text-sm text-white/70">Qasa significa “helada” en quechua.</p>
          </div>
          <div className="justify-self-center lg:mt-4 lg:justify-self-end"><Celular /></div>
        </div>
      </section>

      {/* El problema */}
      <section id="problema" className="seccion">
        <div className="contenedor grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
          <div>
            <Encabezado ante="El problema">El pronóstico de siempre <em>no ve tu chacra.</em></Encabezado>
            <p className="mt-5">El pronóstico global da una sola cifra cada 27 km: valle, ladera y puna en el mismo bloque.</p>
            <p className="mt-4">En la noche fría del 1 al 2 de agosto de 2024 marcaba −3,5 °C en las chacras altas de Carhuaz. Qasa marcó 1,2 °C: helada leve, no fuerte.</p>
            <p className="mt-6 font-display text-xl font-extrabold">No exagera. No minimiza. <em className="font-serif font-normal italic text-[color:var(--acento)]">Da el valor de tu zona.</em></p>
          </div>
          <div className="ficha p-4 sm:p-5"><Comparador /></div>
        </div>
      </section>

      {/* Lo que está en juego */}
      <section className="tono-oscuro seccion bg-puna text-white">
        <div className="contenedor">
          <Encabezado ante="Lo que está en juego">Una sola noche <em>quema la campaña.</em></Encabezado>
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DATOS.map((x) => (
              <div key={x.cifra} className="vidrio flex flex-col rounded-3xl p-6">
                <div className="whitespace-nowrap font-display text-[clamp(36px,3.6vw,48px)] font-extrabold leading-none text-brote">{x.cifra}</div>
                <p className="mt-3 flex-1 text-white/90">{x.texto}</p>
                <a href={x.url} target="_blank" rel="noopener" className="mt-4 text-sm text-white/60 underline underline-offset-2 hover:text-white">{x.fuente}</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como" className="seccion">
        <div className="contenedor">
          <Encabezado ante="Cómo funciona" bajada="El pronóstico corre en tu celular, sin servidor y sin cuentas.">De 27 km a 3 km, <em>en tres pasos.</em></Encabezado>
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {PASOS.map((p) => (
              <li key={p.n} className="ficha flex flex-col p-7">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-5xl italic leading-none text-[color:var(--acento)]">{p.n}</span>
                  <Insignia nombre={p.ico} size={52} />
                </div>
                <h3 className="mt-6 text-2xl font-extrabold">{p.t}</h3>
                <p className="mt-2 opacity-80">{p.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Para quién */}
      <section className="seccion bg-salvia pt-0 dark:bg-transparent">
        <div className="contenedor">
          <Encabezado ante="Para quién es">Una alerta, <em>tres miradas.</em></Encabezado>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {ROLES.map((r) => (
              <a key={r.t} href={r.href} className="ficha group flex flex-col p-7 transition hover:-translate-y-0.5">
                <Insignia nombre={r.ico} size={60} />
                <h3 className="mt-6 text-2xl font-extrabold">{r.t}</h3>
                <p className="mt-2 flex-1 opacity-80">{r.d}</p>
                <span className="mt-5 font-semibold text-[color:var(--acento)]">Abrir <span aria-hidden="true" className="inline-block transition group-hover:translate-x-1">→</span></span>
              </a>
            ))}
          </div>
          <div className="tono-oscuro mt-4 grid gap-6 rounded-3xl bg-puna p-7 text-white md:grid-cols-[minmax(0,1fr)_auto] md:items-center sm:p-9">
            <div>
              <p className="antetitulo">La comunidad también avisa</p>
              <h3 className="mt-2 text-[clamp(26px,3vw,36px)] font-extrabold">Quien vive la helada <em>la reporta.</em></h3>
              <ul className="mt-5 grid gap-4 text-white/85 lg:grid-cols-3">
                {[["camara", "Agricultores y pastores reportan con foto y ubicación, sin correo ni contraseña. Sin señal, se envía después."],
                  ["municipalidad", "La municipalidad ve los casos de su distrito, llama a quien pide apoyo y actualiza los teléfonos de emergencia."],
                  ["termometro", "Cada reporte se compara con lo que Qasa pronosticó: así el modelo aprende de los Andes reales."]].map(([i, t]) => (
                  <li key={i} className="flex gap-3"><Insignia nombre={i} size={40} oscuro className="shrink-0" /><span>{t}</span></li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-3 md:flex-col">
              <a href="/reportar" className="rounded-full bg-brote px-5 py-2.5 text-center font-semibold text-puna-900 hover:bg-[#9bd34f]">Reportar</a>
              <a href="/panel" className="rounded-full border border-white/40 px-5 py-2.5 text-center font-semibold hover:bg-white/10">Panel municipal</a>
            </div>
          </div>
        </div>
      </section>

      {/* El modelo */}
      <section id="modelo" className="tono-oscuro seccion bg-puna-900 text-white">
        <div className="contenedor grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <Encabezado ante="El modelo">El mismo modelo <em>que compite en Kaggle.</em></Encabezado>
            <p className="mt-5 text-white/90">Una red convolucional corrige el GFS mirando el relieve y las 3 horas antes y después. Entrenada solo con la data oficial de la Hackathon IA PUCP 2026.</p>
            <p className="mt-4 text-white/65">Su punto débil es el viento, y lo decimos.</p>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            {[["0,499", "mejor score en Kaggle: 50 % menos error que la climatología"], ["3 km", "por celda, cada hora, 4 variables"], ["~10 s", "para toda la noche, en el navegador"], ["26 MB", "pesa el modelo; se descarga una vez"]].map(([a, b]) => (
              <div key={a} className="vidrio rounded-3xl p-6">
                <dt className="font-display text-[clamp(34px,3.6vw,48px)] font-extrabold leading-none text-brote">{a}</dt>
                <dd className="mt-3 text-white/85">{b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Equipo y cierre */}
      <section id="equipo" className="seccion">
        <div className="contenedor grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="ficha p-8">
            <p className="antetitulo">Quiénes somos</p>
            <h2 className="titulo-seccion">Andes <em>Coders</em></h2>
            <p className="mt-3 opacity-80">Estudiantes de la PUCP en la Hackathon IA PUCP 2026 (DSC PUCP × IA-PUCP).</p>
            <ul className="mt-6 grid grid-cols-2 gap-3 font-semibold">
              {["Lucia Gil", "Johana Mamani", "Ashley Lobaton", "Xiome Carbajal"].map((n) => (
                <li key={n} className="rounded-full bg-salvia px-4 py-2 dark:bg-white/10">{n}</li>
              ))}
            </ul>
          </div>
          <div className="tono-oscuro relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-puna-900 via-puna to-[#2f6b3f] p-8 text-white">
            <p className="antetitulo">Empieza aquí</p>
            <h2 className="titulo-seccion">Mira la alerta <em>de esta noche.</em></h2>
            <p className="mt-4 text-white/85">Elige tu rol y tu pueblo. Funciona en el celular.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="/empezar" className="rounded-full bg-brote px-6 py-3 font-semibold text-puna-900 hover:bg-[#9bd34f]">Abrir Qasa</a>
              <a href="/municipalidad?demo=1" className="rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10">Ver la noche de ejemplo</a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-black/10 py-8 text-sm opacity-75 dark:border-white/10">
        <div className="contenedor flex flex-wrap justify-between gap-3">
          <span>Qasa · Andes Coders · Hackathon IA PUCP 2026</span>
          <span>Datos: GFS vía Open-Meteo · entrenamiento y relieve: data oficial de la competencia en Kaggle · mapa: OpenTopoMap</span>
        </div>
      </footer>
    </main>
  );
}
