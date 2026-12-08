"use client";
import { useEffect, useMemo, useState } from "react";
import { TIPOS, AFECTADOS } from "../lib/comunidad";
import { PUEBLOS } from "../lib/motor";
import * as D from "../lib/datos";
import Icono from "./Iconos";
import Buscador from "./Buscador";
import { useT } from "./Idioma";

// Lo que reporta la comunidad, resumido: sin nombres, celulares ni fotos.
// · Sin distrito: tabla de distritos × tipo de reporte (más oscuro = más reportes) y, al elegir uno, su detalle.
// · Con distrito (panel municipal): directo el detalle de ese distrito.
export default function ResumenComunidad({ distrito, provincia }) {
  const t = useT();
  const [datos, setDatos] = useState(null);
  const [elegido, setElegido] = useState(distrito || "");
  useEffect(() => { D.resumenComunidad().then(setDatos).catch(() => setDatos({ filas: [], completo: false, error: true })); }, []);

  const filas = useMemo(() => {
    if (!datos) return [];
    const enProv = provincia ? new Set(PUEBLOS.filter((p) => p.prov === provincia).map((p) => p.n)) : null;
    return datos.filas.filter((f) => (!distrito || f.distrito === distrito) && (!enProv || enProv.has(f.distrito)));
  }, [datos, distrito, provincia]);

  if (!datos) return <div className="ficha p-6"><div className="hueso" style={{ height: 18, width: "45%" }} /><div className="hueso mt-4" style={{ height: 160 }} /></div>;

  const nota = datos.completo
    ? t("Cuenta todos los reportes desde que empezó Qasa.", "Qasa qallaykunanpita llapan willakuykunata yupan.")
    : t("Por ahora cuenta los reportes de los últimos 15 días.", "Kananqa 15 junaqpa willakuyninkunallata yupan.");

  return (
    <section className="ficha p-5 sm:p-6" aria-labelledby="t-resumen">
      <p className="antetitulo">{t("Lo que dice la comunidad", "Ayllu nikunqan")}</p>
      <h2 id="t-resumen" className="mt-1 text-[clamp(24px,2.6vw,32px)] font-extrabold">
        {distrito ? t(<>Qué se reporta <em>en {distrito}</em></>, <>{distrito}-chaw <em>ima willakunqan</em></>)
          : t(<>Qué se reporta <em>en cada distrito</em></>, <>Sapa distritochaw <em>ima willakunqan</em></>)}
      </h2>
      <p className="mt-1 max-w-[70ch] text-[15px] opacity-75">
        {t("Cada reporte de agricultores y pastores se suma aquí, sin nombres ni celulares. Así se ve qué pasa más seguido en cada zona y qué se daña más.",
          "Chakrakuqkunapa, michiqkunapa sapa willakuyninmi kaychaw yapakun, mana sutinkunawan, mana celularninkunawan. Tsaynuypa rikakun sapa markachaw ima masta pasanqan, ima masta waqllinqan.")} {nota}
      </p>
      {!filas.length ? (
        <p className="mt-4 rounded-2xl bg-salvia px-4 py-3">{t("Todavía no hay reportes para resumir. Aparecen aquí apenas la comunidad empieza a reportar.", "Manaraqmi willakuykuna kantsu. Ayllu willakuyta qallaykuptinmi kaychaw rikakunqa.")}</p>
      ) : distrito ? <Detalle filas={filas} /> : (
        <>
          <Tabla filas={filas} elegido={elegido} onElegir={setElegido} />
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label htmlFor="res-dist" className="font-semibold">{t("Ver el detalle de un distrito:", "Huk distritopa detallenta rikay:")}</label>
            <Buscador id="res-dist" ancho="sm:w-[260px]" valor={elegido} onChange={setElegido}
              opciones={[{ valor: "", etiqueta: t("Elige un distrito", "Distritota akray") },
                ...[...new Set(filas.map((f) => f.distrito))].sort().map((d) => ({ valor: d, etiqueta: d }))]} />
          </div>
          {elegido && <div className="mt-5 border-t border-black/10 pt-5 dark:border-white/10"><h3 className="text-xl font-extrabold">{elegido}</h3><Detalle filas={filas.filter((f) => f.distrito === elegido)} /></div>}
        </>
      )}
    </section>
  );
}

const suma = (a) => a.reduce((s, f) => s + f.n, 0);
const agrupar = (filas, clave) => {
  const m = new Map();
  for (const f of filas) if (f[clave]) m.set(f[clave], (m.get(f[clave]) || 0) + f.n);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

// Distritos × tipo de reporte. Cada celda: número de reportes; el fondo verde más oscuro = más reportes.
function Tabla({ filas, elegido, onElegir }) {
  const t = useT();
  const tipos = TIPOS.filter((x) => x.id !== "apoyo" && filas.some((f) => f.tipo === x.id));
  const dist = agrupar(filas.filter((f) => f.principal), "distrito");
  const max = Math.max(1, ...filas.map((f) => f.n), ...dist.map(([d]) => Math.max(...tipos.map((x) => suma(filas.filter((f) => f.distrito === d && f.tipo === x.id))))));
  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[620px] border-separate border-spacing-[3px] text-left text-[15px]">
        <caption className="sr-only">{t("Reportes por distrito y tipo", "Distritopi, imapi willakuykuna")}</caption>
        <thead>
          <tr className="text-sm">
            <th scope="col" className="pb-1 pr-2 font-semibold opacity-70">{t("Distrito", "Distrito")}</th>
            <th scope="col" className="pb-1 pr-2 text-right font-semibold opacity-70">{t("Reportes", "Willakuy")}</th>
            {tipos.map((x) => (
              <th key={x.id} scope="col" className="pb-1 text-center font-semibold" title={t(x.t, x.qu)}>
                <Icono nombre={x.ico} size={26} className="mx-auto" /><span className="mt-0.5 block text-[12px] font-normal leading-tight opacity-75">{t(x.t, x.qu)}</span>
              </th>
            ))}
            <th scope="col" className="pb-1 pl-2 font-semibold opacity-70">{t("Más afectado", "Aswan waqllisqa")}</th>
          </tr>
        </thead>
        <tbody>
          {dist.map(([d, total]) => {
            const af = agrupar(filas.filter((f) => f.distrito === d && f.principal), "afectado")[0];
            return (
              <tr key={d} className={elegido === d ? "outline outline-2 outline-hoja dark:outline-brote" : ""}>
                <th scope="row" className="pr-2 font-semibold">
                  <button type="button" onClick={() => onElegir(d)} className="text-left underline decoration-black/20 underline-offset-4 hover:decoration-current dark:decoration-white/30">{d}</button>
                </th>
                <td className="pr-2 text-right font-display text-lg font-extrabold tabular-nums">{total}</td>
                {tipos.map((x) => {
                  const n = suma(filas.filter((f) => f.distrito === d && f.tipo === x.id));
                  const a = n ? 0.14 + 0.76 * (n / max) : 0;
                  return (
                    <td key={x.id} title={`${d} · ${t(x.t, x.qu)}: ${n}`} className="h-10 min-w-[64px] rounded-md text-center font-semibold tabular-nums"
                      style={{ background: n ? `rgb(47 107 63 / ${a.toFixed(2)})` : "transparent", color: a > 0.5 ? "#fff" : undefined }}>
                      {n || <span className="opacity-30">·</span>}
                    </td>
                  );
                })}
                <td className="pl-2 text-sm">{af ? <span className="inline-flex items-center gap-1.5"><Icono nombre={AFECTADOS[af[0]].ico} size={20} />{t(AFECTADOS[af[0]].t, AFECTADOS[af[0]].qu)}</span> : <span className="opacity-40">—</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-sm opacity-70">{t("Verde más oscuro = más reportes de ese tipo. Un reporte puede marcar varias cosas, por eso las columnas pueden sumar más que el total.",
        "Aswan yana qumir = chay willakuy masmi. Huk willakuymi achka imakunata akranman, tsaymi columnakuna total-pita masta yupayanman.")}</p>
    </div>
  );
}

// Detalle de un distrito: qué se reporta, qué se daña y en qué meses.
function Detalle({ filas }) {
  const t = useT();
  const princ = filas.filter((f) => f.principal);
  const total = suma(princ);
  const porTipo = TIPOS.map((x) => [x, suma(filas.filter((f) => f.tipo === x.id))]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
  const porAfectado = agrupar(princ, "afectado");
  const porMes = agrupar(princ, "mes").sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  const mesCorto = (m) => new Date(m + "T12:00:00").toLocaleDateString("es-PE", { month: "short", year: "2-digit" }).replace(".", "");
  const top = porTipo[0], topAf = porAfectado[0];
  return (
    <div className="mt-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Cifra valor={total} texto={t(total === 1 ? "reporte de la comunidad" : "reportes de la comunidad", "ayllupa willakuyninkuna")} />
        {top && <Cifra ico={top[0].ico} valor={t(top[0].t, top[0].qu)} texto={t(`lo más reportado (${top[1]})`, `aswan willakusqa (${top[1]})`)} />}
        {topAf && <Cifra ico={AFECTADOS[topAf[0]].ico} valor={t(AFECTADOS[topAf[0]].t, AFECTADOS[topAf[0]].qu)} texto={t(`lo más afectado (${topAf[1]})`, `aswan waqllisqa (${topAf[1]})`)} />}
      </div>
      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Barras titulo={t("Qué se reporta", "Ima willakun")} filas={porTipo.map(([x, n]) => ({ k: x.id, ico: x.ico, et: t(x.t, x.qu), n }))} />
        <Barras titulo={t("Qué se daña", "Ima waqllin")} vacio={t("Nadie escribió aún qué cultivo o animal se afectó.", "Manaraqmi pipis ima chakra o uywa waqllinqanta qillqantsu.")}
          filas={porAfectado.map(([k, n]) => ({ k, ico: AFECTADOS[k].ico, et: t(AFECTADOS[k].t, AFECTADOS[k].qu), n }))} />
      </div>
      {porMes.length > 1 && (
        <div className="mt-6">
          <h4 className="font-bold">{t("Cuándo se reporta", "Imay willakun")}</h4>
          <div className="mt-3 flex h-36 items-end gap-1.5 border-b border-black/15 dark:border-white/20" role="img"
            aria-label={porMes.map(([m, n]) => `${mesCorto(m)}: ${n}`).join(", ")}>
            {porMes.map(([m, n]) => {
              const max = Math.max(...porMes.map(([, x]) => x));
              return (
                <div key={m} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${mesCorto(m)}: ${n}`}>
                  <span className="mb-0.5 text-[12px] font-semibold tabular-nums">{n}</span>
                  <div className="w-full max-w-[36px] rounded-t bg-hoja dark:bg-brote" style={{ height: `${Math.max(4, (n / max) * 100)}%` }} />
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex gap-1.5 text-[12px] opacity-70">{porMes.map(([m]) => <span key={m} className="min-w-0 flex-1 truncate text-center">{mesCorto(m)}</span>)}</div>
        </div>
      )}
    </div>
  );
}

function Cifra({ valor, texto, ico }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-salvia p-4 dark:bg-white/5">
      {ico && <Icono nombre={ico} size={34} />}
      <div className="min-w-0 leading-tight"><div className="font-display text-2xl font-extrabold">{valor}</div><div className="text-sm opacity-75">{texto}</div></div>
    </div>
  );
}

// Barras horizontales: largo = cantidad de reportes; el número va al final de cada barra.
function Barras({ titulo, filas, vacio }) {
  const max = Math.max(1, ...filas.map((f) => f.n));
  return (
    <div>
      <h4 className="font-bold">{titulo}</h4>
      {!filas.length ? <p className="mt-2 text-sm opacity-70">{vacio}</p> : (
        <ul className="mt-3 space-y-2">
          {filas.map((f) => (
            <li key={f.k} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-3 text-[15px]" title={`${f.et}: ${f.n}`}>
              <span className="flex min-w-0 items-center gap-2"><Icono nombre={f.ico} size={22} /><span className="truncate">{f.et}</span></span>
              <span className="flex items-center gap-2">
                <span className="h-3 rounded-r bg-hoja dark:bg-brote" style={{ width: `${Math.max(3, (f.n / max) * 100)}%` }} />
                <b className="tabular-nums">{f.n}</b>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
