"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { NIVELES, PROVINCIAS, PUEBLOS, miles, inicioCarga } from "../lib/motor";
import Buscador from "./Buscador";
import Icono, { Insignia } from "./Iconos";
import { SelectorIdioma, useT } from "./Idioma";

export const RANGO_QU = ["3 °C-pita masmi", "0 – 3 °C", "−3 – 0 °C", "−3 °C-pita uraypa"];
export const NIVEL_QU = ["Mana qasa", "Ichik qasa", "Chawpi qasa", "Hatun qasa"];

const SECCIONES = [
  { href: "/municipalidad", t: "Municipalidad", ico: "municipalidad" },
  { href: "/agricultor", t: "Agricultor", qu: "Chakrakuq", ico: "agricultor" },
  { href: "/pastor", t: "Pastor", qu: "Michiq", ico: "alpaca" },
  { href: "/reportar", t: "Reportar", qu: "Willakuy", ico: "camara" },
];

// Barra superior de las pantallas de la app.
// En celular: logo, panel e idioma arriba; debajo, las cuatro secciones como pestañas con ícono.
export function Barra({ actual, ejemplo }) {
  const t = useT();
  const q = ejemplo ? "?demo=1" : "";
  const panel = t("Panel municipal", "Municipalpa panelnin");
  return (
    <header className="sticky top-0 z-[1100] border-b border-white/10 bg-puna-900 text-white print:hidden">
      <nav className="contenedor py-2 md:flex md:items-center md:justify-between md:gap-6 md:py-3">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="font-display text-2xl font-extrabold tracking-tight">Qasa</Link>
          <div className="flex items-center gap-2 md:hidden">
            <Link href="/panel" aria-current={actual === "/panel" ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold ${actual === "/panel" ? "bg-white text-puna" : "border border-white/25 hover:bg-white/10"}`}>
              <Icono nombre="usuario" size={16} trazo={actual === "/panel" ? "#1d3a2b" : "#ffffff"} />{t("Panel", "Panel")}
            </Link>
            <SelectorIdioma />
          </div>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1 md:hidden">
          {SECCIONES.map((s) => (
            <Link key={s.href} href={s.href + q} aria-current={actual === s.href ? "page" : undefined}
              className={`flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-center text-[12px] leading-tight ${actual === s.href ? "bg-white font-semibold text-puna" : "opacity-85 hover:bg-white/10"}`}>
              <Icono nombre={s.ico} size={22} trazo={actual === s.href ? "#1d3a2b" : "#ffffff"} />
              <span className="w-full truncate">{t(s.t, s.qu)}</span>
            </Link>
          ))}
        </div>
        <div className="hidden items-center gap-1 text-[15px] md:flex">
          {[...SECCIONES, { href: "/panel", t: panel }].map((s) => (
            <Link key={s.href} href={s.href + (s.href === "/panel" ? "" : q)} aria-current={actual === s.href ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 ${actual === s.href ? "bg-white font-semibold text-puna" : "opacity-85 hover:bg-white/10 hover:opacity-100"}`}>
              {t(s.t, s.qu)}
            </Link>
          ))}
          <span className="ml-1"><SelectorIdioma /></span>
        </div>
      </nav>
    </header>
  );
}

// Nombre de la noche en el idioma elegido.
function nombreNoche(R, t) {
  if (!R) return t("Calculando…", "Yupaykan…");
  if (R.ejemplo) return t(R.origen, "2024 watapa agosto 1 – 2 chiri tsakaynin (Kaggle-pa GFS testnin)");
  return t(R.origen, R.origen.replace(/^Noche del /, "") + " tsakay");
}
const HORARIO = (t) => t(" · de 6 p.\u00a0m. a 7 a.\u00a0m.", " · 6 p.\u00a0m.-pita 7 a.\u00a0m.-kama");

// Aviso de qué noche se está mostrando, con el cambio hoy / ejemplo.
export function Noche({ R, ejemplo, ruta, oscuro }) {
  const t = useT();
  if (oscuro)
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px]">
        <span className="flex min-w-0 items-start gap-2"><Insignia nombre="luna" size={28} oscuro className="mt-0.5" />
          <span className="min-w-0"><b>{nombreNoche(R, t)}</b>{R && <span className="whitespace-nowrap opacity-70">{HORARIO(t)}</span>}</span></span>
        <a href={ejemplo ? ruta : `${ruta}?demo=1`} className="rounded-full bg-white/10 px-3 py-1 font-semibold text-brote hover:bg-white/20 print:hidden">
          {ejemplo ? t("Ver la noche de hoy →", "Kanan tsakayta rikay →") : t("Ver una noche fría real →", "Huk chiri tsakayta rikay →")}
        </a>
      </div>
    );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-hielo-50 px-4 py-3 text-[15px] dark:bg-white/5 print:bg-transparent print:px-0">
      <span><b>{nombreNoche(R, t)}</b>{R && <span className="opacity-70">{HORARIO(t)}</span>}</span>
      <a href={ejemplo ? ruta : `${ruta}?demo=1`} className="font-semibold text-hoja underline underline-offset-2 print:hidden dark:text-brote">
        {ejemplo ? t("Ver la noche de hoy", "Kanan tsakayta rikay") : t("Ver una noche fría real (ejemplo)", "Huk chiri tsakayta rikay (ejemplo)")}
      </a>
    </div>
  );
}

// Pasos que se muestran mientras se calcula el pronóstico.
const PASOS_CARGA = [
  { ico: "luna", es: "Mirando el cielo de esta noche", qu: "Kanan tsakaypa syelunta rikaykan" },
  { ico: "montana", es: "Ajustando el pronóstico a tus cerros", qu: "Hirkaykikunaman pronósticuta allichaykan" },
  { ico: "campana", es: "Preparando tu alerta", qu: "Willakuyniykita alistaykan" },
];

export function Cargando({ fase, error, forma }) {
  const t = useT();
  // el paso sigue el tiempo desde que empezó la carga: al volver a esta pantalla no regresa a cero
  const pasoAhora = () => (inicioCarga ? Math.min(Math.floor((Date.now() - inicioCarga) / 1800), PASOS_CARGA.length - 1) : 0);
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    if (fase === "error") return;
    setPaso(pasoAhora());
    const id = setInterval(() => setPaso((p) => Math.min(Math.max(p + 1, pasoAhora()), PASOS_CARGA.length - 1)), 1800);
    return () => clearInterval(id);
  }, [fase]);
  if (fase === "error")
    return (
      <div role="alert" className="rounded-2xl border-l-4 border-n3 bg-[#fdecee] p-4 text-[#5c1019]">
        <b>{t("No pudimos preparar el pronóstico.", "Manam pronósticuta alistayta atirqantsu.")}</b> {t("Revisa tu conexión o mira la noche de ejemplo.", "Internetniykita rikay o ejemplo tsakayta rikay.")}
        <span className="mt-1 block text-sm opacity-70">{error}</span>
      </div>
    );
  return (
    <div aria-live="polite" aria-busy="true">
      <div className="ficha px-5 py-4">
        <p className="font-display text-lg font-extrabold">{t("Preparando el pronóstico de esta noche", "Kanan tsakaypa pronósticunta alistaykan")}</p>
        <ol className="mt-3 grid gap-2 sm:grid-cols-3">
          {PASOS_CARGA.map((x, i) => (
            <li key={x.ico} className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[15px] transition ${i === paso ? "bg-hielo-50 font-semibold dark:bg-white/10" : i < paso ? "opacity-70" : "opacity-40"}`}>
              <span className="relative grid h-9 w-9 shrink-0 place-items-center">
                {i === paso && <span className="absolute inset-0 animate-spin rounded-full border-2 border-hoja border-t-transparent dark:border-brote dark:border-t-transparent" />}
                <Insignia nombre={x.ico} size={28} />
              </span>
              <span className="min-w-0">{t(x.es, x.qu)}{i < paso && <span className="sr-only"> ({t("listo", "listu")})</span>}</span>
              {i < paso && <svg viewBox="0 0 24 24" width="18" height="18" className="ml-auto shrink-0 text-hoja dark:text-brote" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm opacity-65">{t("Toma unos segundos; la primera vez un poco más.", "Ichik unanqa; puntaq kutichaw ichikta masraq.")}</p>
      </div>
      {forma && <Esqueleto forma={forma} />}
    </div>
  );
}

// Silueta de la pantalla que viene, para que no salte el diseño al cargar.
function Esqueleto({ forma }) {
  const Ficha = ({ children, className = "" }) => <div className={`ficha p-5 ${className}`}>{children}</div>;
  const Linea = ({ w = "100%", h = 14, className = "" }) => <div className={`hueso ${className}`} style={{ width: w, height: h }} />;
  if (forma === "municipal")
    return (
      <div className="mt-6" aria-hidden="true">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Ficha key={i} className="p-4"><div className="flex justify-between"><Linea w={54} h={42} /><div className="hueso h-11 w-11 rounded-full" /></div><Linea w="80%" className="mt-3" /><Linea w="55%" h={11} className="mt-2" /></Ficha>
          ))}
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div><Linea w={140} h={11} /><Linea w="75%" h={30} className="mt-3" />
            {[0, 1].map((i) => <Ficha key={i} className="mt-5 space-y-3"><Linea w="40%" h={22} /><Linea /><Linea w="90%" /><Linea w="70%" /></Ficha>)}
          </div>
          <div><Linea w={110} h={11} /><Linea w="55%" h={30} className="mt-3" /><Ficha className="mt-3 p-3"><div className="hueso h-[380px] w-full" /></Ficha></div>
        </div>
      </div>
    );
  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" aria-hidden="true">
      <div className="space-y-6">
        <Ficha><Linea w={110} h={11} /><Linea w="60%" h={26} className="mt-3" /><div className="hueso mt-5 h-36 w-full" /></Ficha>
        <Ficha className="p-3"><div className="hueso h-[300px] w-full" /></Ficha>
      </div>
      <div className="ficha overflow-hidden"><div className="h-14 bg-puna/90" /><div className="space-y-3 p-5"><Linea w="85%" h={52} /><Linea w="60%" h={36} />
        <div className="flex flex-wrap gap-2 pt-24">{[70, 60, 80, 66, 78, 62].map((w, i) => <div key={i} className="hueso h-10 rounded-full" style={{ width: w + 24 }} />)}</div></div></div>
    </div>
  );
}

export function Semaforo({ nivel, grande = false }) {
  const t = useT();
  const n = NIVELES[nivel];
  return (
    <span data-nivel={nivel} className={`semaforo inline-flex items-center gap-2 rounded-full font-bold ${grande ? "px-4 py-1.5 text-lg" : "px-3 py-0.5 text-sm"}`}
      style={{ background: n.color + "26", color: nivel === 1 ? "#6b5200" : n.color === "#4caf6a" ? "#1f6b35" : n.color }}>
      <span className={`inline-block rounded-full ${grande ? "h-3.5 w-3.5" : "h-2.5 w-2.5"}`} style={{ background: n.color }} />
      {t(n.nombre, NIVEL_QU[nivel])}
    </span>
  );
}

export function Leyenda() {
  const t = useT();
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {NIVELES.map((n, i) => (
        <li key={n.nombre} className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: n.color }} />
          {t(n.nombre, NIVEL_QU[i])} <span className="opacity-60">({t(n.rango, RANGO_QU[i])})</span>
        </li>
      ))}
    </ul>
  );
}

// Selector de pueblo agrupado por provincia.
const OPC_PUEBLOS = PUEBLOS.map((p) => ({ valor: p.n, etiqueta: p.n, grupo: `Provincia ${p.prov}`, detalle: `${p.prov} · ${miles(p.alt)} m` }))
  .sort((a, b) => PROVINCIAS.indexOf(a.grupo.slice(10)) - PROVINCIAS.indexOf(b.grupo.slice(10)));

export function ElegirPueblo({ valor, onChange, id = "pueblo" }) {
  const t = useT();
  return <Buscador id={id} opciones={OPC_PUEBLOS} valor={valor} onChange={onChange} placeholder={t("Busca tu pueblo o provincia…", "Markaykita ashiy…")} vacio={t("No encontramos ese pueblo. Prueba con tu provincia.", "Manam tarintsu. Provinciaykita qillqay.")} />;
}

// Portada verde de cada pantalla: andenes y nevados de fondo, título y controles encima.
export function Portada({ antetitulo, titulo, children, lado }) {
  return (
    <section className="tono-oscuro relative isolate rounded-3xl bg-gradient-to-br from-puna-900 via-puna to-[#2f6b3f] px-5 py-7 text-white shadow-xl shadow-puna/20 sm:px-8 sm:py-9 print:bg-none print:text-black print:shadow-none">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-3xl"><Andenes /></div>
      <div className={`grid grid-cols-1 items-center gap-7 ${lado ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]" : ""}`}>
        <div className="min-w-0">
          {antetitulo && <p className="antetitulo">{antetitulo}</p>}
          <h1 className="mt-2 text-[clamp(32px,4.4vw,52px)] font-extrabold">{titulo}</h1>
          <div className="mt-5">{children}</div>
        </div>
        {lado}
      </div>
    </section>
  );
}

function Andenes() {
  // curvas de nivel de andenes a la derecha y una cordillera nevada al pie
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full print:hidden" preserveAspectRatio="xMaxYMax slice" viewBox="0 0 1200 360">
      <g fill="none" stroke="#ffffff" strokeOpacity=".07" strokeWidth="2">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${560 + i * 18},360 C${700 + i * 10},${300 - i * 26} ${900 - i * 6},${250 - i * 22} 1200,${210 - i * 24}`} />
        ))}
      </g>
      <path d="M520 360 L700 230 L760 270 L860 170 L930 240 L1010 150 L1120 260 L1200 210 V360 Z" fill="#0c1d17" fillOpacity=".35" />
      <path d="M860 170 L835 196 L852 192 L866 204 L880 188 Z M1010 150 L985 178 L1002 172 L1016 186 L1032 170 Z" fill="#ffffff" fillOpacity=".3" />
    </svg>
  );
}

// Dato con insignia redonda (temperatura, hora, humedad, viento…)
export function Dato({ ico, etiqueta, valor, nota, oscuro, fondo }) {
  return (
    <div className={`flex items-center gap-2.5 rounded-2xl p-3 sm:gap-3 sm:p-3.5 ${oscuro ? "vidrio" : "ficha"}`}>
      <Insignia nombre={ico} size={36} oscuro={oscuro} />
      <div className="min-w-0 leading-tight">
        <div className={`text-[13px] ${oscuro ? "text-white/75" : "opacity-70"}`}>{etiqueta}</div>
        <div className="whitespace-nowrap font-display text-[17px] font-extrabold min-[420px]:text-[19px] sm:text-[22px]">{valor}</div>
        {nota && <div className={`text-xs ${oscuro ? "text-white/65" : "opacity-60"}`}>{nota}</div>}
      </div>
    </div>
  );
}

export function Pie() {
  const t = useT();
  return (
    <footer className="mt-20 border-t border-black/10 py-8 text-sm opacity-75 dark:border-white/10 print:hidden">
      <div className="contenedor flex flex-wrap justify-between gap-3">
        <span>Qasa · Andes Coders · Hackathon IA PUCP 2026</span>
        <span>{t("Las recomendaciones son generales: valídalas con la Agencia Agraria de tu provincia.", "Kay yachachikuykunaqa llapanpaqmi: provinciaykipa Agencia Agrarianwan tapukuy.")}</span>
      </div>
    </footer>
  );
}
