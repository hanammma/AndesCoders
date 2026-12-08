"use client";
import { useEffect, useState } from "react";
import { SEVERIDAD, ESTADOS, AFECTADOS, tiposDe, tipoDe, nombresTipos, afectadoDe } from "../lib/comunidad";
import * as D from "../lib/datos";
import Icono, { Insignia } from "./Iconos";
import { useT } from "./Idioma";

// Lo que reportan los vecinos de un distrito (últimos 15 días). No pide cuenta.
// Nunca muestra celular ni ubicación exacta; la foto y el primer nombre solo si quien reportó lo permitió.
export default function Vecinos({ distrito, mios = [], version = 0, reportar = false, oscuroCta = false }) {
  const t = useT();
  const [lista, setLista] = useState(null);
  const [todos, setTodos] = useState(false);
  const [hechos, setHechos] = useState({});
  useEffect(() => { try { setHechos(JSON.parse(localStorage.getItem("qasa_confirmados")) || {}); } catch { /* */ } }, []);
  useEffect(() => {
    if (!distrito) return;
    setLista(null);
    D.alertasComunidad(distrito).then(setLista).catch(() => setLista([]));
  }, [distrito, version]);

  async function confirmar(id) {
    const h = { ...hechos, [id]: 1 }; setHechos(h);
    try { localStorage.setItem("qasa_confirmados", JSON.stringify(h)); } catch { /* */ }
    setLista((l) => l.map((r) => (r.id === id ? { ...r, confirmaciones: (r.confirmaciones || 0) + 1 } : r)));
    try { await D.confirmarReporte(id); } catch { /* si falla, queda marcado igual en este teléfono */ }
  }

  const ult = (lista || []).filter((r) => Date.now() - new Date(r.creado) < 3 * 864e5).length;
  const cuenta = (f) => { const m = {}; (lista || []).forEach((r) => f(r).forEach((k) => k && (m[k] = (m[k] || 0) + 1))); return Object.entries(m).sort((a, b) => b[1] - a[1])[0]; };
  const topTipo = cuenta((r) => tiposDe(r).filter((x) => x !== "apoyo"));
  const topAf = cuenta((r) => [afectadoDe(r.cultivo)]);
  const vis = todos ? lista || [] : (lista || []).slice(0, 4);

  return (
    <section aria-labelledby="t-vecinos" className="ficha p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="antetitulo">{t("Alerta de la comunidad", "Llaqtapa alertan")}</p>
          <h2 id="t-vecinos" className="mt-1 text-2xl font-extrabold">{t(<>Lo que reportan <em>tus vecinos</em></>, <>Llaqtamasikikuna <em>willakuyanqan</em></>)}</h2>
        </div>
        <Insignia nombre="campana" size={44} />
      </div>
      <p className="mt-1 text-[15px] opacity-75">
        {t(`${distrito}, últimos 15 días.`, `${distrito}, 15 junaqpa.`)}
        {ult > 0 && <b> {t(`${ult} en los últimos 3 días.`, `${ult} 3 junaqllachaw.`)}</b>}
        {topTipo && <> {t("Lo más reportado:", "Aswan willakusqa:")} <b>{t(tipoDe(topTipo[0]).t, tipoDe(topTipo[0]).qu).toLowerCase()}</b>{topAf && <>{t(", y lo más afectado: ", ", aswan waqllisqa: ")}<b>{t(AFECTADOS[topAf[0]].t, AFECTADOS[topAf[0]].qu).toLowerCase()}</b></>}.</>}
      </p>

      {lista === null && <div className="mt-4 space-y-3"><div className="hueso h-24 rounded-2xl" /><div className="hueso h-24 rounded-2xl" /></div>}
      {lista && !lista.length && <p className="mt-4 rounded-2xl bg-salvia px-4 py-3 text-[15px] dark:bg-white/5">{t("Nadie ha reportado todavía en tu distrito. Si ves algo, sé el primero en avisar.", "Manaraq pipis distritoykichaw willakuntsu. Imatapis rikarqa, punta willakuq kay.")}</p>}

      <ul className="mt-4 space-y-3">
        {vis.map((r) => <Reporte key={r.id} r={r} mio={mios.includes(r.id)} hecho={!!hechos[r.id]} onConfirmar={() => confirmar(r.id)} />)}
      </ul>
      {lista && lista.length > 4 && (
        <button type="button" onClick={() => setTodos(!todos)} className="mt-3 font-semibold text-hoja underline underline-offset-2 dark:text-brote">
          {todos ? t("Ver menos", "Pishita rikay") : t(`Ver los ${lista.length} reportes`, `${lista.length} willakuykunata rikay`)}
        </button>
      )}

      {reportar && (
        <a href="/reportar" className={`mt-5 flex items-center gap-3 rounded-2xl p-4 font-semibold transition ${oscuroCta ? "bg-puna text-white hover:bg-puna-700" : "bg-salvia hover:bg-hielo-50 dark:bg-white/10 dark:hover:bg-white/15"}`}>
          <Icono nombre="camara" size={30} trazo={oscuroCta ? "#ffffff" : undefined} />
          <span className="flex-1 leading-snug">{t("¿Tú también lo viste o te pasó algo? Repórtalo con una foto.", "¿Qampis rikarqankichu? Huk fotowan willakuy.")}</span>
          <span aria-hidden="true">→</span>
        </a>
      )}
    </section>
  );
}

function Reporte({ r, mio, hecho, onConfirmar }) {
  const t = useT();
  const [foto, setFoto] = useState(null), [grande, setGrande] = useState(false);
  useEffect(() => { if (r.foto_vecinos) D.urlFoto(r.foto_vecinos).then(setFoto).catch(() => {}); }, [r.foto_vecinos]);
  const s = SEVERIDAD[(r.severidad || 1) - 1], e = ESTADOS[r.estado] || ESTADOS.nuevo;
  const conDano = tiposDe(r).some((x) => x !== "senal" && x !== "apoyo");
  const quien = r.nombre_publico || t("Un vecino", "Huk llaqtamasi");
  return (
    <li className="rounded-2xl border border-black/10 p-3.5 dark:border-white/15">
      <div className="flex gap-3">
        {foto ? (
          <button type="button" onClick={() => setGrande(true)} className="shrink-0" aria-label={t("Ver foto grande", "Fotota hatunta rikay")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto} alt={t(`Foto de ${quien}: ${nombresTipos(r, t)}`, `${quien}-pa fotun: ${nombresTipos(r, t)}`)} className="h-20 w-20 rounded-xl object-cover sm:h-24 sm:w-24" />
          </button>
        ) : r.foto_vecinos ? <div className="hueso h-20 w-20 shrink-0 rounded-xl sm:h-24 sm:w-24" /> : <Icono nombre={tipoDe(r.tipo).ico} size={34} className="mt-0.5 shrink-0" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-semibold">
            <span>{nombresTipos(r, t)}</span>
            {conDano && <span className="flex items-center gap-1 text-sm font-normal opacity-80"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{t(s.t, s.qu).toLowerCase()}</span>}
          </div>
          <div className="text-sm opacity-70">{[quien, r.comunidad, hace(r.creado, t)].filter(Boolean).join(" · ")}</div>
          {r.cultivo && <div className="mt-1 text-[15px]"><b>{t("Afectado:", "Waqllisqa:")}</b> {r.cultivo}</div>}
          {r.descripcion && <p className="mt-1 text-[15px]">{r.descripcion}</p>}
        </div>
      </div>
      {(r.estado !== "nuevo" || r.nota_municipal) && (
        <p className="mt-2.5 rounded-xl px-3 py-2 text-[14px]" style={{ background: e.fondo, color: "#13201b" }}>
          <b style={{ color: e.color }}>{r.estado === "atendido" ? t("La municipalidad ya lo atendió", "Municipalidad rikachirqanna") : r.estado === "en_atencion" ? t("La municipalidad lo está atendiendo", "Municipalidad rikachikaykan") : t("Municipalidad:", "Municipalidad:")}</b>
          {r.nota_municipal && <> · {r.nota_municipal}</>}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
        {r.confirmaciones > 0 && <span className="opacity-75">{r.confirmaciones} {t(r.confirmaciones > 1 ? "vecinos también lo vieron" : "vecino también lo vio", "llaqtamasi rikarqanmi")}</span>}
        {!mio && (hecho
          ? <span className="font-semibold text-hoja dark:text-brote">{t("Gracias por confirmar", "Yusulpaa")}</span>
          : <button type="button" onClick={onConfirmar} className="rounded-full border border-puna/30 px-3 py-1 font-semibold text-puna hover:bg-salvia dark:border-white/30 dark:text-white dark:hover:bg-white/10">{t("Yo también lo vi", "Noqapis rikarqaa")}</button>)}
      </div>
      {grande && foto && (
        <div role="dialog" aria-modal="true" aria-label={t("Foto del reporte", "Willakuypa fotun")} onClick={() => setGrande(false)}
          className="fixed inset-0 z-[1200] grid place-items-center bg-black/80 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foto} alt="" className="max-h-[85vh] max-w-full rounded-2xl object-contain" />
          <button type="button" onClick={() => setGrande(false)} className="absolute right-4 top-4 rounded-full bg-white px-4 py-2 font-semibold text-[#13201b]">{t("Cerrar", "Wichqay")}</button>
        </div>
      )}
    </li>
  );
}

function hace(iso, t) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso)) / 6e4));
  if (m < 60) return t(`hace ${m} min`, `${m} min-na`);
  const h = Math.round(m / 60);
  if (h < 24) return t(`hace ${h} h`, `${h} hora-na`);
  const d = Math.round(h / 24);
  return t(`hace ${d} día${d > 1 ? "s" : ""}`, `${d} junaq-na`);
}
