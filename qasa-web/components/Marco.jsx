"use client";
import { NIVELES, PROVINCIAS, PUEBLOS, miles } from "../lib/motor";
import Buscador from "./Buscador";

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
      <nav className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-8">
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
export function Noche({ R, ejemplo, ruta }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-hielo-50 px-4 py-3 text-[15px] dark:bg-white/5 print:bg-transparent print:px-0">
      <span><b>{R ? R.origen : "Calculando…"}</b>{R && <span className="opacity-70"> · de 6 p.&nbsp;m. a 7 a.&nbsp;m.</span>}</span>
      <a href={ejemplo ? ruta : `${ruta}?demo=1`} className="font-semibold text-papa underline underline-offset-2 print:hidden dark:text-[#e3a6d8]">
        {ejemplo ? "Ver la noche de hoy" : "Ver una noche fría real (ejemplo)"}
      </a>
    </div>
  );
}

export function Cargando({ fase, error }) {
  if (fase === "error")
    return (
      <div role="alert" className="rounded-xl border-l-4 border-n3 bg-[#fdecee] p-4 text-[#5c1019]">
        <b>No pudimos calcular el pronóstico.</b> {error}. Revisa tu conexión o prueba la noche de ejemplo.
      </div>
    );
  return (
    <div className="flex items-center gap-3 rounded-xl bg-hielo-50 p-4 dark:bg-white/5" aria-live="polite">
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

export function Pie() {
  return (
    <footer className="mt-16 border-t border-black/10 px-4 py-8 text-sm opacity-75 sm:px-8 dark:border-white/10 print:hidden">
      <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-3">
        <span>Qasa · Andes Coders · Hackathon IA PUCP 2026</span>
        <span>Las recomendaciones son generales: valídalas con la Agencia Agraria de tu provincia.</span>
      </div>
    </footer>
  );
}
