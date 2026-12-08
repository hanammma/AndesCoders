import HeroScene from "../components/HeroScene";
import Comparador from "../components/Comparador";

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
  { t: "Bajamos el pronóstico global", d: "El GFS, gratis y cada 6 horas, con celdas de 27 km: humedad, temperatura y viento, hora por hora.", icono: "gfs" },
  { t: "Nuestra IA lo lleva a 3 km", d: "Una red neuronal entrenada con el modelo físico WRF y el relieve real convierte esos bloques en un mapa que distingue el valle de la puna.", icono: "ia" },
  { t: "Avisamos a las 5 p. m.", d: "Para cada pueblo buscamos la chacra de papa más expuesta (3 300 a 3 900 m) y mandamos un semáforo por WhatsApp, en español y quechua.", icono: "wa" },
];

function Icono({ tipo }) {
  const c = "h-16 w-16";
  if (tipo === "gfs")
    return (<svg viewBox="0 0 64 64" className={c} aria-hidden="true">
      {[0, 1, 2].map((i) => [0, 1, 2].map((j) => (
        <rect key={`${i}${j}`} x={6 + j * 18} y={6 + i * 18} width="16" height="16" rx="2" fill={["#bfe3f5", "#4f9fd8", "#2f4ea3"][(i + j) % 3]} />)))}
    </svg>);
  if (tipo === "ia")
    return (<svg viewBox="0 0 64 64" className={c} aria-hidden="true">
      {Array.from({ length: 49 }, (_, k) => {
        const i = Math.floor(k / 7), j = k % 7, v = Math.sin(i * 0.9 + j * 0.6) + Math.cos(j * 0.8 - i * 0.3);
        return <rect key={k} x={4 + j * 8} y={4 + i * 8} width="7.4" height="7.4" fill={v > 1 ? "#2f4ea3" : v > 0 ? "#4f9fd8" : v > -1 ? "#bfe3f5" : "#f3efe2"} />;
      })}
    </svg>);
  return (<svg viewBox="0 0 64 64" className={c} aria-hidden="true">
    <rect x="16" y="4" width="32" height="56" rx="6" fill="#1d4d35" />
    <rect x="19" y="10" width="26" height="40" rx="2" fill="#f1f8fc" />
    <circle cx="25" cy="18" r="3.5" fill="#f2c230" />
    <rect x="31" y="15.5" width="11" height="5" rx="2" fill="#1d4d35" />
    <rect x="22" y="26" width="20" height="3" rx="1.5" fill="#9fb8ab" />
    <rect x="22" y="32" width="16" height="3" rx="1.5" fill="#9fb8ab" />
    <rect x="22" y="38" width="18" height="3" rx="1.5" fill="#9fb8ab" />
  </svg>);
}

function Celular() {
  return (
    <div className="w-[290px] rounded-[34px] border border-white/15 bg-[#0a1712] p-3 shadow-2xl shadow-black/40">
      <div className="overflow-hidden rounded-[26px] bg-[#e9efe7] text-[#13201b]">
        <div className="flex items-center gap-2 bg-puna px-4 py-3 text-white">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-hielo font-display text-sm font-extrabold text-puna">Q</div>
          <div className="leading-tight"><div className="font-semibold">Qasa · Carhuaz</div><div className="text-xs opacity-80">hoy, 5:00 p. m.</div></div>
        </div>
        <div className="space-y-2 p-3 text-[15px]">
          <div className="rounded-xl rounded-tl-sm bg-white p-3 shadow-sm">
            <div className="flex items-center gap-2 font-bold"><span className="inline-block h-3.5 w-3.5 rounded-full bg-n1" /> Helada leve esta noche</div>
            <p className="mt-1">Chacras de papa cerca de Carhuaz, 3 849 m: mínima de <b>1,2 °C</b> a las <b>6:00 a. m.</b></p>
            <ul className="mt-2 list-disc space-y-0.5 pl-4">
              <li>Riega entre las 4 y las 6 p. m.</li>
              <li>Revisa tus plantas al amanecer.</li>
            </ul>
            <div className="mt-1 text-right text-xs opacity-60">5:00 p. m.</div>
          </div>
          <div className="rounded-xl rounded-tl-sm bg-white p-3 shadow-sm">
            <p><span className="font-bold">Runasimi:</span> Pishi qasa kanqa. Chisyaqpa chakraykita qarpay.</p>
            <div className="mt-1 text-right text-xs opacity-60">5:00 p. m.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Inicio() {
  return (
    <main>
      {/* Navegación */}
      <header className="absolute inset-x-0 top-0 z-20">
        <nav className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-white sm:px-8">
          <a href="#" className="font-display text-2xl font-extrabold tracking-tight">Qasa</a>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
            <a href="#problema" className="hidden opacity-85 hover:opacity-100 md:inline">El problema</a>
            <a href="#como" className="hidden opacity-85 hover:opacity-100 md:inline">Cómo funciona</a>
            <a href="#modelo" className="hidden opacity-85 hover:opacity-100 md:inline">El modelo</a>
            <a href="#equipo" className="hidden opacity-85 hover:opacity-100 md:inline">Equipo</a>
            <a href="/empezar" className="rounded-full bg-white px-4 py-2 font-semibold text-puna hover:bg-hielo">Ver la alerta</a>
          </div>
        </nav>
      </header>

      {/* Portada: noche en la cordillera */}
      <section className="relative isolate overflow-hidden bg-puna-900 text-white">
        <HeroScene />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[70%] bg-gradient-to-b from-puna-900 via-puna-900/85 to-transparent lg:hidden" />
        <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-[62%] bg-gradient-to-r from-puna-900/90 via-puna-900/60 to-transparent lg:block" />
        <div className="relative mx-auto grid max-w-[1240px] gap-10 px-4 pb-40 pt-28 sm:px-8 lg:min-h-[min(100svh,900px)] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:pb-56 lg:pt-36">
          <div className="max-w-[620px]">
            <p className="font-semibold text-hielo">Para municipalidades, Defensa Civil y agricultores</p>
            <h1 className="mt-2 text-[clamp(40px,5.4vw,68px)] font-extrabold [text-shadow:0_2px_18px_rgba(12,29,23,.6)]">Sepa hoy qué comunidades helarán esta noche</h1>
            <p className="mt-5 max-w-[540px] text-lg text-white/90">
              Qasa lleva el pronóstico global de 27 km a un mapa de 3 km con inteligencia artificial. La municipalidad ve qué pueblos de la Cordillera Blanca tendrán helada y qué apoyo dar; el agricultor y el pastor reciben consejos para su cultivo y sus animales, por WhatsApp y en quechua.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/municipalidad" className="rounded-full bg-papa px-6 py-3 font-semibold text-white shadow-lg shadow-black/20 hover:bg-papa-600">Panel para municipalidades</a>
              <a href="/agricultor" className="rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10">Soy agricultor o pastor</a>
            </div>
            <p className="mt-4 text-sm text-white/70">Qasa significa “helada” en quechua.</p>
          </div>
          <div className="justify-self-center lg:mt-4 lg:justify-self-end"><Celular /></div>
        </div>
      </section>

      {/* El problema, con el mapa real */}
      <section id="problema" className="bg-hielo-50 px-4 py-16 sm:px-8 dark:bg-[#10241d]">
        <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
          <div>
            <h2 className="text-[clamp(32px,4vw,48px)] font-extrabold">El pronóstico de siempre no ve tu chacra</h2>
            <p className="mt-5">El pronóstico global da una sola cifra cada 27 km: el fondo del valle, la ladera y la puna quedan en el mismo bloque. En la Cordillera Blanca, a la misma hora, puede haber más de 30 °C de diferencia entre la costa y un nevado.</p>
            <p className="mt-4">Qasa usa el mismo pronóstico, pero nuestro modelo de IA lo lleva a celdas de 3 km mirando el relieve real. Esta es una noche fría real, del 1 al 2 de agosto de 2024: en las chacras altas de Carhuaz el pronóstico global marcaba −3,5 °C y Qasa 1,2 °C, una helada leve y no una fuerte.</p>
            <p className="mt-4 font-semibold">No exagera ni minimiza: da el valor de tu zona.</p>
          </div>
          <Comparador />
        </div>
      </section>

      {/* Datos */}
      <section className="bg-puna px-4 py-16 text-white sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <h2 className="max-w-[760px] text-[clamp(32px,4vw,48px)] font-extrabold">Una sola noche de helada puede quemar la campaña</h2>
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {DATOS.map((x) => (
              <div key={x.cifra} className="border-t border-white/25 pt-4">
                <div className="font-display text-[clamp(44px,5vw,60px)] font-extrabold leading-none text-hielo">{x.cifra}</div>
                <p className="mt-3">{x.texto}</p>
                <a href={x.url} target="_blank" rel="noopener" className="mt-2 inline-block text-sm text-white/70 underline underline-offset-2 hover:text-white">{x.fuente}</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como" className="px-4 py-16 sm:px-8">
        <div className="mx-auto max-w-[1240px]">
          <h2 className="text-[clamp(32px,4vw,48px)] font-extrabold">Cómo funciona</h2>
          <ol className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
            {PASOS.map((p) => (
              <li key={p.t} className="grid grid-cols-[auto_minmax(0,1fr)] gap-5">
                <Icono tipo={p.icono} />
                <div>
                  <h3 className="text-2xl font-extrabold">{p.t}</h3>
                  <p className="mt-2 opacity-90">{p.d}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-12 rounded-2xl bg-hielo-50 p-6 sm:p-8 dark:bg-[#10241d]">
            <h3 className="text-2xl font-extrabold">Para quién es</h3>
            <div className="mt-4 grid gap-6 md:grid-cols-3">
              <p><b>Municipalidades y Defensa Civil</b> de las provincias de la Cordillera Blanca: un panel con los pueblos ordenados por riesgo, el mapa de 3 km, el apoyo sugerido y la alerta lista para reenviar o imprimir.</p>
              <p><b>Agricultores de papa, oca, olluco, haba, quinua y maíz:</b> el semáforo de su chacra y un asistente que les dice qué hacer según su cultivo y su etapa.</p>
              <p><b>Pastores de alpacas, ovejas y vacas:</b> el frío de la puna y cómo proteger a las crías. Todo llega por WhatsApp a las 5 p. m., y la radio local puede leerlo en quechua.</p>
            </div>
          </div>
        </div>
      </section>

      {/* El modelo */}
      <section id="modelo" className="bg-puna-900 px-4 py-16 text-white sm:px-8">
        <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <h2 className="text-[clamp(32px,4vw,48px)] font-extrabold">El mismo modelo que compite en Kaggle</h2>
            <p className="mt-5 text-white/90">Parte del GFS llevado a 3 km y una red convolucional corrige ese mapa mirando el relieve y el pronóstico de 3 horas antes y después. Se entrenó solo con la data oficial de la Hackathon IA PUCP 2026. En Qasa corre el modelo v4 (0,494 en Kaggle; 5 de sus 10 redes) dentro de tu celular: sin servidor y sin cuentas.</p>
            <p className="mt-4 text-white/70">Su punto débil es el viento, y lo decimos: a 3 km el relieve aún se suaviza y una hondonada pequeña puede helar más de lo que marca.</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-8">
            {[["0,499", "nuestro mejor score en Kaggle (mezcla de modelos): 50 % menos error que la climatología"], ["3 km", "por celda, cada hora, 4 variables"], ["~10 s", "para toda la noche, en el navegador"], ["26 MB", "pesa el modelo; se descarga una vez"]].map(([a, b]) => (
              <div key={a} className="border-t border-white/25 pt-3">
                <dt className="font-display text-[clamp(36px,4vw,52px)] font-extrabold leading-none text-hielo">{a}</dt>
                <dd className="mt-2 text-white/85">{b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Equipo y cierre */}
      <section id="equipo" className="px-4 py-16 sm:px-8">
        <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <div>
            <h2 className="text-[clamp(32px,4vw,48px)] font-extrabold">Andes Coders</h2>
            <p className="mt-4">Estudiantes de la PUCP en la Hackathon IA PUCP 2026 (DSC PUCP × IA-PUCP).</p>
            <ul className="mt-6 grid grid-cols-2 gap-4 text-lg font-semibold">
              {["Lucia Gil", "Johana Mamani", "Ashley Lobaton", "Xiome Carbajal"].map((n) => (
                <li key={n} className="border-l-4 border-papa pl-3">{n}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-papa p-8 text-white">
            <h3 className="text-3xl font-extrabold">Mira la alerta de esta noche</h3>
            <p className="mt-3 text-white/90">Elige si eres municipalidad, agricultor o pastor, y tu pueblo. Funciona en el celular.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="/empezar" className="rounded-full bg-white px-6 py-3 font-semibold text-papa hover:bg-hielo">Abrir Qasa</a>
              <a href="/municipalidad?demo=1" className="rounded-full border border-white/50 px-6 py-3 font-semibold hover:bg-white/10">Ver la noche de ejemplo</a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-black/10 px-4 py-8 text-sm opacity-75 sm:px-8 dark:border-white/10">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-3">
          <span>Qasa · Andes Coders · Hackathon IA PUCP 2026</span>
          <span>Datos: GFS vía Open-Meteo · entrenamiento y relieve: data oficial de la competencia en Kaggle · mapa: OpenTopoMap</span>
        </div>
      </footer>
    </main>
  );
}
