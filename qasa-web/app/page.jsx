"use client";
import HeroScene from "../components/HeroScene";
import Comparador from "../components/Comparador";
import { Insignia } from "../components/Iconos";
import BarraInicio from "../components/BarraInicio";
import { useT } from "../components/Idioma";

const DATOS = [
  { cifra: "18", texto: "heladas en Áncash entre enero y agosto de 2020", fuente: "COER Áncash, en Correo", qu: "Áncashchaw qasakuna 2020 watapa enero – agosto killankunachaw",
    url: "https://diariocorreo.pe/peru/ancash-dieciocho-heladas-en-lo-que-va-del-ano-han-afectado-a-mas-de-140-hectareas-de-cultivos-nnpp-noticia/" },
  { cifra: "6", texto: "de ellas en Carhuaz, la provincia más golpeada: 40,8 ha de cultivo", fuente: "COER Áncash, en Correo", qu: "Carhuazchaw, aswan nanasqa provincia: 40,8 ha tarpuy",
    url: "https://diariocorreo.pe/peru/ancash-dieciocho-heladas-en-lo-que-va-del-ano-han-afectado-a-mas-de-140-hectareas-de-cultivos-nnpp-noticia/" },
  { cifra: "1,94 M", texto: "personas en riesgo muy alto por heladas en 296 distritos del Perú", fuente: "CENEPRED, en ProActivo (2024)", qu: "nunakuna qasawan hatun peligrochaw, Perúpa 296 distritunchaw",
    url: "https://proactivo.com.pe/cenepred-mas-de-2-3-millones-de-personas-en-riesgo-muy-alto-por-heladas-y-friaje/" },
  { cifra: "30–40 %", texto: "de caída estimada en la papa de la sierra por las heladas de 2024", fuente: "Corpapa, en Gestión", qu: "papa urmanqan sierrachaw 2024 watapa qasankunawan",
    url: "https://gestion.pe/economia/produccion-de-papa-peruana-caeria-por-las-heladas-en-la-sierra-a-cuanto-descenderia-corpapa-clima-bajas-temperaturas-noticia/" },
];

const PASOS = [
  { n: "01", ico: "luna", t: "Bajamos el GFS", d: "El GFS de cada 6 horas: humedad, temperatura y viento en celdas de 27 km.",
    tq: "GFS-ta urakatsiyaa", dq: "Sapa 6 horachaw GFS: humedad, temperatura, wayra, 27 km celdakunachaw." },
  { n: "02", ico: "montana", t: "La IA lo afina", d: "Una red entrenada con el modelo WRF y el relieve separa el valle de la puna.",
    tq: "IA allichan", dq: "WRF modelowan, hirkakunawan yachachisqa red wayquta punapita rakin." },
  { n: "03", ico: "campana", t: "Semáforo por pueblo", d: "La chacra más expuesta de cada pueblo, con consejos y listo para WhatsApp.",
    tq: "Sapa markapaq semáforo", dq: "Sapa markapa aswan chiriman chakran, yachachikuykunawan, WhatsAppman kachanapaq listu." },
];

const ROLES = [
  { ico: "municipalidad", t: "Municipalidades", d: "Pueblos ordenados por riesgo, mapa de 3 km y alerta lista para reenviar.", href: "/municipalidad",
    tq: "Municipalidadkuna", dq: "Markakuna peligronman churasqa, 3 km mapa, kachanapaq listu willakuy." },
  { ico: "papa", t: "Agricultores", d: "El semáforo de su chacra y qué hacer según su cultivo y su etapa.", href: "/agricultor",
    tq: "Chakrakuqkuna", dq: "Chakranpa semáforon, tarpuyninman, wiñayninman imata ruranampaq." },
  { ico: "alpaca", t: "Pastores", d: "El frío de la puna esta noche y cómo proteger a las crías.", href: "/pastor",
    tq: "Michiqkuna", dq: "Kanan tsakay punapa chirin, uñakunata imanuy harkanampaq." },
];

function Celular() {
  const t = useT();
  return (
    <div className="w-[290px] rounded-[34px] border border-white/15 bg-[#0a1712] p-3 shadow-2xl shadow-black/40">
      <div className="overflow-hidden rounded-[26px] bg-[#e9efe7] text-[#13201b]">
        <div className="flex items-center gap-2 bg-puna px-4 py-3 text-white">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-hielo font-display text-sm font-extrabold text-puna">Q</div>
          <div className="leading-tight"><div className="font-semibold">Qasa · Carhuaz</div><div className="text-xs opacity-80">{t("hoy", "kanan")}, 5:00 p. m.</div></div>
        </div>
        <div className="space-y-2 p-3 text-[15px]">
          <div className="rounded-2xl rounded-tl-sm bg-white p-3 shadow-sm">
            <div className="flex items-center gap-2 font-bold"><span className="inline-block h-3.5 w-3.5 rounded-full bg-n1" /> {t("Helada leve esta noche", "Ichik qasa kanan tsakay")}</div>
            <p className="mt-1">{t("Chacras de papa cerca de Carhuaz, 3 849 m: mínima de ", "Carhuaz kuchun papa chakrakuna, 3 849 m: aswan chiri ")}<b>1,2 °C</b>{t(" a las ", ", ")}<b>6:00 a. m.</b>{t("", " horaman")}</p>
            <ul className="mt-2 list-disc space-y-0.5 pl-4">
              <li>{t("Riega entre las 4 y las 6 p. m.", "Qarpay 4 – 6 p. m. horakama.")}</li>
              <li>{t("Revisa tus plantas al amanecer.", "Achikyaqta yurakunaykita rikay.")}</li>
            </ul>
            <div className="mt-1 text-right text-xs opacity-60">5:00 p. m.</div>
          </div>
          <div className="rounded-2xl rounded-tl-sm bg-white p-3 shadow-sm">
            {t(<p><span className="font-bold" lang="qu">Runasimi:</span> <span lang="qu">Pishi qasa kanqa. Chisyaqpa chakraykita qarpay.</span></p>,
              <p><span className="font-bold" lang="es">Castellano:</span> <span lang="es">Helada leve. Riega tu chacra por la tarde.</span></p>)}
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
  const t = useT();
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
            <p className="antetitulo">{t("Alerta de heladas · Cordillera Blanca", "Qasa willakuy · Cordillera Blanca")}</p>
            <h1 className="mt-3 text-[clamp(42px,5.6vw,72px)] font-extrabold [text-shadow:0_2px_18px_rgba(12,29,23,.6)]">{t(<>Sepa hoy qué comunidades <em>helarán esta noche.</em></>, <>Musyay ima ayllukunachaw <em>qasanqa kanan tsakay.</em></>)}</h1>
            <p className="bajada text-white">{t("Del pronóstico global de 27 km a un mapa de 3 km, con inteligencia artificial. Para municipalidades, agricultores y pastores.", "27 km pachantin pronósticupita 3 km mapaman, yachaq makinawan (IA). Municipalidadkunapaq, chakrakuqkunapaq, michiqkunapaq.")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/municipalidad" className="rounded-full bg-brote px-6 py-3 font-semibold text-puna-900 shadow-lg shadow-black/20 hover:bg-[#9bd34f]">{t("Panel para municipalidades", "Municipalidadpaq panel")}</a>
              <a href="/empezar" className="rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10">{t("Soy agricultor o pastor", "Chakrakuqmi o michiqmi kaa")}</a>
            </div>
            <a href="/reportar" className="group mt-6 flex max-w-[480px] items-center gap-3 rounded-2xl border border-white/20 bg-white/10 p-3 pr-4 backdrop-blur-sm transition hover:bg-white/15">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white"><Insignia nombre="camara" size={34} /></span>
              <span className="min-w-0 flex-1 leading-snug">
                <span className="block font-semibold">{t("¿Ya heló en tu chacra o en tu puna?", "¿Qasarqanku chakraykichaw o punaykichaw?")}</span>
                <span className="block text-sm text-white/75">{t("Repórtalo con una foto, sin correo ni contraseña. Tu municipalidad lo ve al instante.", "Huk fotowan willakuy, mana correowan, mana contraseñawan. Municipalidadniki chaylla rikan.")}</span>
              </span>
              <span aria-hidden="true" className="text-xl text-brote transition group-hover:translate-x-1">→</span>
            </a>
            <p className="mt-4 text-sm text-white/70">{t("Qasa significa “helada” en quechua.", "Qasa castellanuchawqa “helada” ninan.")}</p>
          </div>
          <div className="justify-self-center lg:mt-4 lg:justify-self-end"><Celular /></div>
        </div>
      </section>

      {/* El problema */}
      <section id="problema" className="seccion">
        <div className="contenedor grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center">
          <div>
            <Encabezado ante={t("El problema", "Sasachakuy")}>{t(<>El pronóstico de siempre <em>no ve tu chacra.</em></>, <>Imayaqpis pronósticuqa <em>manam chakraykita rikantsu.</em></>)}</Encabezado>
            <p className="mt-5">{t("El pronóstico global da una sola cifra cada 27 km: valle, ladera y puna en el mismo bloque.", "Pachantin pronósticuqa sapa 27 km-chaw huk yupaylla qun: wayqu, qichqa, puna, llapan huk kuchullachaw.")}</p>
            <p className="mt-4">{t("En la noche fría del 1 al 2 de agosto de 2024 marcaba −3,5 °C en las chacras altas de Carhuaz. Qasa marcó 1,2 °C: helada leve, no fuerte.", "2024 watapa agosto 1 – 2 chiri tsakaychaw Carhuazpa hanan chakrankunapaq −3,5 °C nirqan. Qasam 1,2 °C nirqan: ichik qasa, manam hatun qasatsu.")}</p>
            <p className="mt-6 font-display text-xl font-extrabold">{t("No exagera. No minimiza.", "Manam yapantsu. Manam ichikyachintsu.")} <em className="font-serif font-normal italic text-[color:var(--acento)]">{t("Da el valor de tu zona.", "Markaykipa chaninta qun.")}</em></p>
          </div>
          <div className="ficha p-4 sm:p-5"><Comparador /></div>
        </div>
      </section>

      {/* Lo que está en juego */}
      <section className="tono-oscuro seccion bg-puna text-white">
        <div className="contenedor">
          <Encabezado ante={t("Lo que está en juego", "Ima peligrochaw kaykan")}>{t(<>Una sola noche <em>quema la campaña.</em></>, <>Huk tsakaylla <em>llapan tarpuyta usuchin.</em></>)}</Encabezado>
          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DATOS.map((x) => (
              <div key={x.cifra} className="vidrio flex flex-col rounded-3xl p-6">
                <div className="whitespace-nowrap font-display text-[clamp(36px,3.6vw,48px)] font-extrabold leading-none text-brote">{x.cifra}</div>
                <p className="mt-3 flex-1 text-white/90">{t(x.texto, x.qu)}</p>
                <a href={x.url} target="_blank" rel="noopener" className="mt-4 text-sm text-white/60 underline underline-offset-2 hover:text-white">{x.fuente}</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como" className="seccion">
        <div className="contenedor">
          <Encabezado ante={t("Cómo funciona", "Imanuy llamkan")} bajada={t("El pronóstico corre en tu celular, sin servidor y sin cuentas.", "Pronósticuqa celularniykichaw llamkan, mana servidorwan, mana cuentawan.")}>{t(<>De 27 km a 3 km, <em>en tres pasos.</em></>, <>27 km-pita 3 km-man, <em>kimsa pasullachaw.</em></>)}</Encabezado>
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {PASOS.map((p) => (
              <li key={p.n} className="ficha flex flex-col p-7">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-5xl italic leading-none text-[color:var(--acento)]">{p.n}</span>
                  <Insignia nombre={p.ico} size={52} />
                </div>
                <h3 className="mt-6 text-2xl font-extrabold">{t(p.t, p.tq)}</h3>
                <p className="mt-2 opacity-80">{t(p.d, p.dq)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Para quién */}
      <section className="seccion bg-salvia pt-0 dark:bg-transparent">
        <div className="contenedor">
          <Encabezado ante={t("Para quién es", "Pikunapaq")}>{t(<>Una alerta, <em>tres miradas.</em></>, <>Huk willakuy, <em>kimsa rikay.</em></>)}</Encabezado>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {ROLES.map((r) => (
              <a key={r.t} href={r.href} className="ficha group flex flex-col p-7 transition hover:-translate-y-0.5">
                <Insignia nombre={r.ico} size={60} />
                <h3 className="mt-6 text-2xl font-extrabold">{t(r.t, r.tq)}</h3>
                <p className="mt-2 flex-1 opacity-80">{t(r.d, r.dq)}</p>
                <span className="mt-5 font-semibold text-[color:var(--acento)]">{t("Abrir", "Kichay")} <span aria-hidden="true" className="inline-block transition group-hover:translate-x-1">→</span></span>
              </a>
            ))}
          </div>
          <div className="tono-oscuro mt-4 grid gap-6 rounded-3xl bg-puna p-7 text-white md:grid-cols-[minmax(0,1fr)_auto] md:items-center sm:p-9">
            <div>
              <p className="antetitulo">{t("La comunidad también avisa", "Ayllupis willakun")}</p>
              <h3 className="mt-2 text-[clamp(26px,3vw,36px)] font-extrabold">{t(<>Quien vive la helada <em>la reporta.</em></>, <>Qasata kawsaq <em>willakun.</em></>)}</h3>
              <ul className="mt-5 grid gap-4 text-white/85 lg:grid-cols-3">
                {[["camara", t("Agricultores y pastores reportan con foto y ubicación, sin correo ni contraseña. Sin señal, se envía después.", "Chakrakuqkuna, michiqkuna foto, maychaw kaykanqanwan willakuyan, mana correowan, mana contraseñawan. Señal mana kaptin, qipata kachakun.")],
                  ["municipalidad", t("La municipalidad ve los casos de su distrito, llama a quien pide apoyo y actualiza los teléfonos de emergencia.", "Municipalidadqa distritunpa willakuyninkunata rikan, yanapakuy mañakuqta qayan, emergencia teléfonokunata musuqyachin.")],
                  ["termometro", t("Cada reporte se compara con lo que Qasa pronosticó: así el modelo aprende de los Andes reales.", "Sapa willakuy Qasapa pronósticunwan tupachikun: tsaynuypa modelo rasunpa Andes hirkakunapita yachakun.")]].map(([i, x]) => (
                  <li key={i} className="flex gap-3"><Insignia nombre={i} size={40} oscuro className="shrink-0" /><span>{x}</span></li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-3 md:flex-col">
              <a href="/reportar" className="rounded-full bg-brote px-5 py-2.5 text-center font-semibold text-puna-900 hover:bg-[#9bd34f]">{t("Reportar", "Willakuy")}</a>
              <a href="/panel" className="rounded-full border border-white/40 px-5 py-2.5 text-center font-semibold hover:bg-white/10">{t("Panel municipal", "Municipalpa panelnin")}</a>
            </div>
          </div>
        </div>
      </section>

      {/* El modelo */}
      <section id="modelo" className="tono-oscuro seccion bg-puna-900 text-white">
        <div className="contenedor grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <div>
            <Encabezado ante={t("El modelo", "Modelo")}>{t(<>El mismo modelo <em>que compite en Kaggle.</em></>, <>Kaggle-chaw <em>atipanakuq kikin modelo.</em></>)}</Encabezado>
            <p className="mt-5 text-white/90">{t("Una red convolucional corrige el GFS mirando el relieve y las 3 horas antes y después. Entrenada solo con la data oficial de la Hackathon IA PUCP 2026.", "Huk red convolucional GFS-ta allichan, hirkakunata, 3 hora ñawpaqta, qipatapis rikar. Hackathon IA PUCP 2026-pa oficial datallanwan yachachisqa.")}</p>
            <p className="mt-4 text-white/65">{t("Su punto débil es el viento, y lo decimos.", "Wayrachaw pishipan, tsaytapis willakuyaa.")}</p>
          </div>
          <dl className="grid grid-cols-2 gap-4">
            {[["0,499", t("mejor score en Kaggle: 50 % menos error que la climatología", "Kaggle-chaw aswan alli score: climatologíapitaqa 50 % pishi pantay")], ["3 km", t("por celda, cada hora, 4 variables", "sapa celda, sapa hora, 4 variable")], ["~10 s", t("para toda la noche, en el navegador", "llapan tsakaypaq, navegadorchaw")], ["26 MB", t("pesa el modelo; se descarga una vez", "modelopa llasaynin; huk kutillam urakatsikun")]].map(([a, b]) => (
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
            <p className="antetitulo">{t("Quiénes somos", "Pikunam kaayaa")}</p>
            <h2 className="titulo-seccion">Andes <em>Coders</em></h2>
            <p className="mt-3 opacity-80">{t("Estudiantes de la PUCP en la Hackathon IA PUCP 2026. Un equipo versátil que une la ingeniería industrial y las telecomunicaciones para innovar frente a las heladas.", "PUCP yachakuqkuna, Hackathon IA PUCP 2026-chaw. Industrial ingenieríata, telecomunicacionkunatapis tantaq equipo, qasa contra musuq yuyaykunata ruranapaq.")}</p>
            <ul className="mt-6 grid grid-cols-2 gap-3 font-semibold">
              {["Lucia Gil", "Johana Mamani", "Ashley Lobaton", "Xiome Carbajal"].map((n) => (
                <li key={n} className="rounded-full bg-salvia px-4 py-2 dark:bg-white/10">{n}</li>
              ))}
            </ul>
          </div>
          <div className="tono-oscuro relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-puna-900 via-puna to-[#2f6b3f] p-8 text-white">
            <p className="antetitulo">{t("Empieza aquí", "Kaypita qallay")}</p>
            <h2 className="titulo-seccion">{t(<>Mira la alerta <em>de esta noche.</em></>, <>Kanan tsakaypa <em>willakuyninta rikay.</em></>)}</h2>
            <p className="mt-4 text-white/85">{t("Elige tu rol y tu pueblo. Funciona en el celular.", "Ima kanqaykita, markaykita akray. Celularchaw llamkan.")}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="/empezar" className="rounded-full bg-brote px-6 py-3 font-semibold text-puna-900 hover:bg-[#9bd34f]">{t("Abrir Qasa", "Qasata kichay")}</a>
              <a href="/municipalidad?demo=1" className="rounded-full border border-white/40 px-6 py-3 font-semibold hover:bg-white/10">{t("Ver la noche de ejemplo", "Ejemplo tsakayta rikay")}</a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-black/10 py-8 text-sm opacity-75 dark:border-white/10">
        <div className="contenedor flex flex-wrap justify-between gap-3">
          <span>Qasa · Andes Coders · Hackathon IA PUCP 2026</span>
          <span>{t("Datos: GFS vía Open-Meteo · entrenamiento y relieve: data oficial de la competencia en Kaggle · mapa: OpenTopoMap", "Datakuna: GFS, Open-Meteowan · yachachiy, hirkakuna: Kaggle-chaw atipanakuypa oficial datan · mapa: OpenTopoMap")}</span>
        </div>
      </footer>
    </main>
  );
}
