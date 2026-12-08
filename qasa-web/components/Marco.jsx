"use client";
import { NIVELES, PROVINCIAS, PUEBLOS, miles } from "../lib/motor";
import Buscador from "./Buscador";
import { Insignia } from "./Iconos";

const SECCIONES = [
  { href: "/municipalidad", t: "Municipalidad" },
  { href: "/agricultor", t: "Agricultor" },
  { href: "/pastor", t: "Pastor" },
];

// Barra superior de las pantallas de la app.
export function Barra({ actual, ejemplo }) {
  const q = ejemplo ? "?demo=1" : "";
  return (
    <header className="sticky top-0 z-[1100] border-b border-white/10 bg-puna-900 text-white print:hidden">
      <nav className="contenedor flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <a href="/" className="font-display text-2xl font-extrabold tracking-tight">Qasa</a>
        <div className="flex flex-wrap items-center gap-1 text-[15px]">
          {SECCIONES.map((s) => (
            <a key={s.href} href={s.href + q} aria-current={actual === s.href ? "page" : undefined}
              className={`rounded-full px-3 py-1.5 ${actual === s.href ? "bg-white font-semibold text-puna" : "opacity-85 hover:bg-white/10 hover:opacity-100"}`}>
              {s.t}
            </a>
          ))}
        </div>
      </nav>
    </header>
  );
}

// Aviso de qué noche se está mostrando, con el cambio hoy / ejemplo.
export function Noche({ R, ejemplo, ruta, oscuro }) {
  if (oscuro)
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px]">
        <span className="inline-flex items-center gap-2"><Insignia nombre="luna" size={30} fondo="rgb(255 255 255 / .14)" />
          <b>{R ? R.origen : "Calculando…"}</b>{R && <span className="opacity-70">· de 6 p.&nbsp;m. a 7 a.&nbsp;m.</span>}</span>
        <a href={ejemplo ? ruta : `${ruta}?demo=1`} className="rounded-full bg-white/10 px-3 py-1 font-semibold text-brote hover:bg-white/20 print:hidden">
          {ejemplo ? "Ver la noche de hoy →" : "Ver una noche fría real →"}
        </a>
      </div>
    );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-hielo-50 px-4 py-3 text-[15px] dark:bg-white/5 print:bg-transparent print:px-0">
      <span><b>{R ? R.origen : "Calculando…"}</b>{R && <span className="opacity-70"> · de 6 p.&nbsp;m. a 7 a.&nbsp;m.</span>}</span>
      <a href={ejemplo ? ruta : `${ruta}?demo=1`} className="font-semibold text-hoja underline underline-offset-2 print:hidden dark:text-brote">
        {ejemplo ? "Ver la noche de hoy" : "Ver una noche fría real (ejemplo)"}
      </a>
    </div>
  );
}

export function Cargando({ fase, error }) {
  if (fase === "error")
    return (
      <div role="alert" className="rounded-2xl border-l-4 border-n3 bg-[#fdecee] p-4 text-[#5c1019]">
        <b>No pudimos calcular el pronóstico.</b> {error}. Revisa tu conexión o prueba la noche de ejemplo.
      </div>
    );
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-hielo-50 p-4 dark:bg-white/5" aria-live="polite">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-puna border-t-transparent" />
      Bajando el pronóstico global y corriendo el modelo en tu equipo… (unos segundos)
    </div>
  );
}

export function Semaforo({ nivel, grande = false }) {
  const n = NIVELES[nivel];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full font-bold ${grande ? "px-4 py-1.5 text-lg" : "px-3 py-0.5 text-sm"}`}
      style={{ background: n.color + "26", color: nivel === 1 ? "#6b5200" : n.color === "#4caf6a" ? "#1f6b35" : n.color }}>
      <span className={`inline-block rounded-full ${grande ? "h-3.5 w-3.5" : "h-2.5 w-2.5"}`} style={{ background: n.color }} />
      {n.nombre}
    </span>
  );
}

export function Leyenda() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {NIVELES.map((n) => (
        <li key={n.nombre} className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ background: n.color }} />
          {n.nombre} <span className="opacity-60">({n.rango})</span>
        </li>
      ))}
    </ul>
  );
}

// Selector de pueblo agrupado por provincia.
const OPC_PUEBLOS = PUEBLOS.map((p) => ({ valor: p.n, etiqueta: p.n, grupo: `Provincia ${p.prov}`, detalle: `${p.prov} · ${miles(p.alt)} m` }))
  .sort((a, b) => PROVINCIAS.indexOf(a.grupo.slice(10)) - PROVINCIAS.indexOf(b.grupo.slice(10)));

export function ElegirPueblo({ valor, onChange, id = "pueblo" }) {
  return <Buscador id={id} opciones={OPC_PUEBLOS} valor={valor} onChange={onChange} placeholder="Busca tu pueblo o provincia…" vacio="No encontramos ese pueblo. Prueba con tu provincia." />;
}

// Portada verde de cada pantalla: andenes y nevados de fondo, título y controles encima.
export function Portada({ antetitulo, titulo, children, lado }) {
  return (
    <section className="tono-oscuro relative isolate rounded-3xl bg-gradient-to-br from-puna-900 via-puna to-[#2f6b3f] px-5 py-7 text-white shadow-xl shadow-puna/20 sm:px-8 sm:py-9 print:bg-none print:text-black print:shadow-none">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-3xl"><Andenes /></div>
      <div className={`grid items-center gap-7 ${lado ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)]" : ""}`}>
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
    <div className={`flex items-center gap-3 rounded-2xl p-3.5 ${oscuro ? "vidrio" : "ficha"}`}>
      <Insignia nombre={ico} size={42} fondo={fondo || (oscuro ? "#8cc63f" : "#e3f0d6")} />
      <div className="min-w-0 leading-tight">
        <div className={`text-[13px] ${oscuro ? "text-white/75" : "opacity-70"}`}>{etiqueta}</div>
        <div className="font-display text-[22px] font-extrabold">{valor}</div>
        {nota && <div className={`text-xs ${oscuro ? "text-white/65" : "opacity-60"}`}>{nota}</div>}
      </div>
    </div>
  );
}

export function Pie() {
  return (
    <footer className="mt-20 border-t border-black/10 py-8 text-sm opacity-75 dark:border-white/10 print:hidden">
      <div className="contenedor flex flex-wrap justify-between gap-3">
        <span>Qasa · Andes Coders · Hackathon IA PUCP 2026</span>
        <span>Las recomendaciones son generales: valídalas con la Agencia Agraria de tu provincia.</span>
      </div>
    </footer>
  );
}
