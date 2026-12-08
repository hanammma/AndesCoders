"use client";
import { useT } from "./Idioma";
import { useEffect, useId, useMemo, useRef, useState } from "react";

// Buscador con lista desplegable corta: se escribe y se filtra al instante (sin tildes ni mayúsculas).
// opciones: [{ valor, etiqueta, grupo?, detalle? }]
const plano = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function Buscador({ id, opciones, valor, onChange, placeholder, vacio, ancho = "sm:w-[320px]" }) {
  const t = useT();
  const lista = useId();
  const [q, setQ] = useState(null);          // null = mostrando el valor elegido
  const [abierto, setAbierto] = useState(false);
  const [act, setAct] = useState(0);
  const caja = useRef(null), ul = useRef(null);
  const elegida = opciones.find((o) => o.valor === valor);
  // al abrir, la lista empieza en el valor elegido
  useEffect(() => { if (abierto && q == null) setAct(Math.max(0, opciones.findIndex((o) => o.valor === valor))); }, [abierto]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtradas = useMemo(() => {
    const t = plano((q ?? "").trim());
    if (!t) return opciones;
    const pal = t.split(/\s+/);
    return opciones
      .filter((o) => pal.every((p) => plano(`${o.etiqueta} ${o.grupo || ""} ${o.detalle || ""}`).includes(p)))
      .sort((a, b) => plano(b.etiqueta).startsWith(t) - plano(a.etiqueta).startsWith(t));
  }, [q, opciones]);

  useEffect(() => { setAct(0); }, [q]);
  useEffect(() => {
    const fuera = (e) => { if (caja.current && !caja.current.contains(e.target)) { setAbierto(false); setQ(null); } };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, []);
  // desplaza solo la lista (nunca la página) para que la opción activa se vea, sin quedar bajo la cabecera de provincia
  useEffect(() => {
    const L = ul.current, el = L?.querySelector(`[data-i="${act}"]`);
    if (!L || !el) return;
    const tapa = L.querySelector("[data-grupo]")?.offsetHeight || 0;
    if (el.offsetTop - tapa < L.scrollTop) L.scrollTop = el.offsetTop - tapa;
    else if (el.offsetTop + el.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = el.offsetTop + el.offsetHeight - L.clientHeight;
  }, [act, abierto]);
  // si abajo no hay espacio, la lista se abre hacia arriba
  const [arriba, setArriba] = useState(false);
  useEffect(() => {
    if (!abierto || !caja.current) return;
    const r = caja.current.getBoundingClientRect();
    setArriba(window.innerHeight - r.bottom < 280 && r.top > window.innerHeight - r.bottom);
  }, [abierto]);

  function elegir(o) { onChange(o.valor); setQ(null); setAbierto(false); }
  function tecla(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setAbierto(true); setAct((a) => Math.min(a + 1, filtradas.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAct((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { if (abierto && filtradas[act]) { e.preventDefault(); elegir(filtradas[act]); } }
    else if (e.key === "Escape") { setAbierto(false); setQ(null); }
  }

  let grupoPrevio = null;
  return (
    <div ref={caja} className={`buscador relative w-full ${ancho}`}>
      <div className="relative">
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-puna/70" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" />
        </svg>
        <input id={id} role="combobox" aria-expanded={abierto} aria-controls={lista} aria-autocomplete="list"
          aria-activedescendant={abierto && filtradas[act] ? `${lista}-${act}` : undefined}
          autoComplete="off" spellCheck="false"
          value={q ?? elegida?.etiqueta ?? ""} placeholder={placeholder ?? t("Escribe para buscar…", "Ashinapaq qillqay…")}
          onFocus={(e) => { setAbierto(true); e.target.select(); }}
          onChange={(e) => { setQ(e.target.value); setAbierto(true); }}
          onKeyDown={tecla}
          className="w-full rounded-full border border-black/15 bg-white py-2.5 pl-10 pr-10 text-[17px] text-[#13201b] shadow-sm outline-none focus:border-puna focus:ring-2 focus:ring-puna/25" />
        <button type="button" tabIndex={-1} aria-label={t("Mostrar lista", "Listata rikachiy")} onClick={() => setAbierto((a) => !a)}
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-[#13201b]/60 hover:bg-black/5">
          <svg viewBox="0 0 24 24" className={`h-4 w-4 transition ${abierto ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      </div>
      {abierto && (
        <ul ref={ul} id={lista} role="listbox"
          className={`absolute left-0 right-0 z-[1200] ${arriba ? "bottom-full mb-1.5" : "top-full mt-1.5"} max-h-64 overflow-y-auto overscroll-contain rounded-2xl border border-black/10 bg-white py-1 text-[#13201b] shadow-xl shadow-black/15`}>
          {filtradas.length === 0 && <li className="px-4 py-3 text-[15px] opacity-70">{vacio ?? t("No encontramos ese nombre", "Manam tarirqantsu tsay sutita")}</li>}
          {filtradas.map((o, i) => {
            const cabecera = !(q ?? "").trim() && o.grupo && o.grupo !== grupoPrevio;
            grupoPrevio = o.grupo;
            return [
              cabecera && <li key={`g-${o.grupo}`} role="presentation" data-grupo className="sticky top-0 z-10 bg-hielo-50 px-4 py-1 text-xs font-bold uppercase tracking-wide text-puna">{o.grupo}</li>,
              <li key={o.valor} id={`${lista}-${i}`} data-i={i} role="option" aria-selected={o.valor === valor}
                onPointerDown={(e) => e.preventDefault()} onClick={() => elegir(o)} onMouseEnter={() => setAct(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-[16px] ${i === act ? "bg-puna/10" : ""} ${o.valor === valor ? "font-bold text-puna" : ""}`}>
                <span>{o.etiqueta}</span>
                {(o.detalle || ((q ?? "").trim() && o.grupo)) && <span className="text-xs opacity-60">{o.detalle || o.grupo}</span>}
              </li>,
            ];
          })}
        </ul>
      )}
    </div>
  );
}
