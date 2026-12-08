"use client";
import { useEffect, useRef, useState } from "react";
import { Barra, Portada, Pie, ElegirPueblo } from "../../components/Marco";
import Icono, { Insignia } from "../../components/Iconos";
import Contactos from "../../components/Contactos";
import { TIPOS, SEVERIDAD, ESTADOS, tipoDe, tiposDe, nombresTipos, fechaCorta, ultimoPronostico } from "../../lib/comunidad";
import * as D from "../../lib/datos";
import { useT, Escuchar } from "../../components/Idioma";

export default function Reportar() {
  const [yo, setYo] = useState(undefined);       // undefined: cargando · null: sin registrar
  const [editar, setEditar] = useState(false);
  const [mios, setMios] = useState([]);
  const [zona, setZona] = useState([]);
  const [cola, setCola] = useState(0);
  const [aviso, setAviso] = useState(null);
  const t = useT();

  async function recargar(p = yo) {
    if (!p) return;
    setCola(D.enCola());
    const [a, b] = await Promise.all([D.misReportes().catch(() => []), D.alertasComunidad(p.distrito).catch(() => [])]);
    setMios(a); setZona(b);
  }
  useEffect(() => {
    D.perfilComunidad().then((p) => { setYo(p); recargar(p); }).catch(() => setYo(null));
    const alVolver = async () => { const n = await D.vaciarCola(); if (n) { setAviso(t(`Volvió la señal: se enviaron ${n} reporte${n > 1 ? "s" : ""} guardado${n > 1 ? "s" : ""}.`, `Señal kutimurqan: ${n} willakuy kachakurqan.`)); recargar(); } };
    window.addEventListener("online", alVolver); alVolver();
    return () => window.removeEventListener("online", alVolver);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const registrado = yo && !editar;
  return (
    <>
      <Barra actual="/reportar" />
      <main className="contenedor pt-6">
        <Portada antetitulo={t("Reportes de la comunidad", "Llaqtapa willakuyninkuna")} titulo={t(<>Cuéntanos qué pasó <em>en tu chacra</em></>, <>Willamay, <em>¿imataq pasarqan chakraykichaw?</em></>)}
          lado={registrado && (
            <div className="vidrio flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl p-4 sm:p-5">
              <Insignia nombre="usuario" size={52} oscuro className="shrink-0" />
              <div className="min-w-0 flex-1 basis-[12rem] leading-tight">
                <div className="text-sm text-white/70">{t("Reportas como", "Willakuqmi kanki")}</div>
                <div className="break-words font-display text-lg font-extrabold sm:text-xl">{yo.nombre}</div>
                <div className="break-words text-[15px] text-white/80">{[yo.comunidad, yo.distrito].filter(Boolean).join(" · ")}</div>
              </div>
              <button onClick={() => setEditar(true)} className="ml-auto shrink-0 rounded-full border border-white/40 px-3 py-1.5 text-sm font-semibold hover:bg-white/10">{t("Cambiar", "Trukay")}</button>
            </div>
          )}>
          <p className="max-w-[60ch] text-[17px] text-white/85">
            {t("Tu experiencia vale. Si ves helada, granizo, animales afectados o una señal del cielo que anuncia frío, repórtalo: tu municipalidad lo ve al momento para ayudarte, tus vecinos reciben la alerta y Qasa aprende a avisar mejor.",
              "Yachayniki allim. Qasata, chikchita, uywakuna nanaqta o chiri shamunanta willaq señalta rikarqa, willakuy: municipalidadniki yanapashunaykipaq rikanqa, llaqtamasikikuna musyanqa, Qasa masta yachakunqa.")}
          </p>
        </Portada>

        {D.modo() === "local" && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-hielo-50 px-4 py-3 text-[15px]">
            <Icono nombre="reporte" size={20} className="mt-0.5 shrink-0" />
            <span><b>{t("Modo de prueba:", "Prueba modo:")}</b> {t("los reportes se guardan solo en este equipo. Cuando el equipo de Qasa conecte la base de datos, llegarán a la municipalidad desde cualquier celular.", "willakuykuna kay equipollachaw waqaychakun. Qasa equipo base de datosta tinkuchiptin, ima celularpitapis municipalidadman chayanqa.")}</span>
          </p>
        )}
        {aviso && <p role="status" className="mt-4 rounded-2xl bg-[#e1f3e5] px-4 py-3 font-semibold text-[#1f5d2e]">{aviso}</p>}
        {cola > 0 && <p role="status" className="mt-4 rounded-2xl bg-[#fdf0d9] px-4 py-3 text-[#6b4300]">{t(<><b>{cola} reporte{cola > 1 ? "s" : ""} esperando señal.</b> Se enviarán solos cuando tu celular vuelva a tener internet.</>, <><b>{cola} willakuy señalta shuyaykan.</b> Internet kutimuptin kikinlla kachakunqa.</>)}</p>}

        {yo === undefined && <div className="ficha mt-6 p-6"><div className="hueso" style={{ height: 18, width: "40%" }} /></div>}
        {yo !== undefined && !registrado && <Registro yo={yo} onListo={(p) => { setYo(p); setEditar(false); recargar(p); }} onCancelar={yo ? () => setEditar(false) : null} />}

        {registrado && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <Formulario yo={yo} onEnviado={(r) => { setAviso(r.enCola ? t("Sin señal: guardamos tu reporte en el celular y se enviará solo cuando vuelva el internet.", "Señal mana kanqantsu: celularnikichaw waqaychashqa, internet kutimuptin kachakunqa.") : t("Reporte enviado. Tu municipalidad ya puede verlo.", "Willakuyniki chaarqanmi. Municipalidadniki rikanqanam.")); recargar(); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
            <div className="space-y-6">
              <AlertaZona reportes={zona} distrito={yo.distrito} mios={mios.map((r) => r.id)} onConfirmar={async (id) => { await D.confirmarReporte(id); recargar(); }} />
              <MisReportes reportes={mios} />
              <Contactos distrito={yo.distrito} />
            </div>
          </div>
        )}
      </main>
      <Pie />
    </>
  );
}

// ── Registro de una sola vez: sin correo ni contraseña ──
function Registro({ yo, onListo, onCancelar }) {
  const [f, setF] = useState({ nombre: yo?.nombre || "", celular: yo?.celular || "", comunidad: yo?.comunidad || "", distrito: yo?.distrito || "" });
  const [error, setError] = useState(null), [enviando, setEnviando] = useState(false);
  const t = useT();
  useEffect(() => { if (!f.distrito) { const g = localStorage.getItem("qasa_pueblo"); if (g) setF((x) => ({ ...x, distrito: g })); } }, [f.distrito]);
  async function enviar(e) {
    e.preventDefault(); setError(null);
    const cel = f.celular.replace(/\D/g, "");
    if (!f.nombre.trim()) return setError(t("Escribe tu nombre.", "Shutikita qillqay."));
    if (cel && cel.length !== 9) return setError(t("El celular tiene 9 números, por ejemplo 987 654 321.", "Celularqa 9 numeruyuqmi, 987 654 321 niraq."));
    if (!f.distrito) return setError(t("Elige tu distrito.", "Distritoykita akray."));
    setEnviando(true);
    try { onListo(await D.registrarComunidad({ ...f, nombre: f.nombre.trim(), comunidad: f.comunidad.trim(), celular: cel })); }
    catch (err) { setError(err.message); } finally { setEnviando(false); }
  }
  return (
    <form onSubmit={enviar} className="ficha mx-auto mt-6 max-w-2xl p-5 sm:p-7">
      <p className="antetitulo">{t("Solo la primera vez", "Punta kutilla")}</p>
      <h2 className="mt-1 text-2xl font-extrabold">{t(<>¿Quién <em>reporta?</em></>, <>¿Pitaq <em>willakun?</em></>)}</h2>
      <p className="mt-1 opacity-75">{t("Sin correo ni contraseña. Tu celular solo lo ve tu municipalidad, para poder llamarte si pides apoyo.", "Mana correo, mana contraseña. Celularnikita municipalidadllam rikanqa, yanapakuy mañakuptiki qayashunaykipaq.")}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><label htmlFor="r-nombre" className="etiqueta">{t("Nombre y apellido", "Shutiki")}</label>
          <input id="r-nombre" className="campo" autoComplete="name" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder="Ej. Juana Quispe" /></div>
        <div><label htmlFor="r-cel" className="etiqueta">Celular <span className="font-normal opacity-60">{t("(opcional)", "(munaptikilla)")}</span></label>
          <input id="r-cel" className="campo" type="tel" inputMode="numeric" autoComplete="tel" value={f.celular} onChange={(e) => setF({ ...f, celular: e.target.value })} placeholder="987 654 321" /></div>
        <div><label htmlFor="r-com" className="etiqueta">{t("Comunidad o caserío", "Llaqtayki o caseríoyki")}</label>
          <input id="r-com" className="campo" value={f.comunidad} onChange={(e) => setF({ ...f, comunidad: e.target.value })} placeholder="Ej. Shilla" /></div>
        <div className="sm:col-span-2"><label htmlFor="r-dist" className="etiqueta">{t("Distrito", "Distritoyki")}</label>
          <ElegirPueblo id="r-dist" valor={f.distrito} onChange={(d) => setF({ ...f, distrito: d })} /></div>
      </div>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-[#fdecee] px-4 py-2.5 text-[#5c1019]">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button className="boton" disabled={enviando}>{enviando ? t("Guardando…", "Waqaychakaa…") : t("Empezar a reportar", "Willakuyta qallariy")}</button>
        {onCancelar && <button type="button" onClick={onCancelar} className="boton-suave">{t("Cancelar", "Manam")}</button>}
      </div>
    </form>
  );
}

// ── Nuevo reporte ──
function Formulario({ yo, onEnviado }) {
  const vacio = { tipos: ["helada"], severidad: 2, cultivo: "", descripcion: "", pide_apoyo: false, personas: "" };
  const [f, setF] = useState(vacio);
  const [foto, setFoto] = useState(null), [vista, setVista] = useState(null);
  const [lugar, setLugar] = useState(null), [buscando, setBuscando] = useState(false), [errLugar, setErrLugar] = useState(null);
  const [enviando, setEnviando] = useState(false), [error, setError] = useState(null);
  const archivo = useRef(null);
  const t = useT(), tr = t;
  const tiene = (id) => f.tipos.includes(id);
  const soloSenalApoyo = f.tipos.every((x) => x === "senal" || x === "apoyo");
  const conAnimales = tiene("animales"), conChacra = f.tipos.some((x) => ["helada", "dano_cultivo", "granizo", "nevada"].includes(x));
  const queAfecta = conAnimales && conChacra ? t("¿Qué cultivos, pastos o animales?", "¿Ima chakrakuna, qachukuna o uywakunataq?")
    : conAnimales ? t("¿Qué animales?", "¿Ima uywakunataq?") : conChacra ? t("¿Qué cultivo o pasto?", "¿Ima chakrataq o qachutaq?") : null;
  // Marca o desmarca una opción; siempre queda al menos una.
  function alternar(id) {
    const tipos = tiene(id) ? f.tipos.filter((x) => x !== id) : [...f.tipos, id];
    if (!tipos.length) return;
    setF({ ...f, tipos, pide_apoyo: id === "apoyo" ? !tiene(id) || f.pide_apoyo : f.pide_apoyo });
  }

  async function elegirFoto(e) {
    const a = e.target.files?.[0]; if (!a) return;
    try { const b = await D.achicarFoto(a); setFoto(b); setVista(URL.createObjectURL(b)); } catch { setError("No pudimos leer esa foto. Prueba con otra."); }
  }
  function ubicar() {
    if (!navigator.geolocation) return setErrLugar("Este celular no comparte ubicación.");
    setBuscando(true); setErrLugar(null);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLugar({ lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5), precision: Math.round(p.coords.accuracy) }); setBuscando(false); },
      () => { setErrLugar("No pudimos obtener tu ubicación. Revisa que el GPS esté activado y vuelve a intentar."); setBuscando(false); },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  }
  async function enviar(e) {
    e.preventDefault(); setError(null);
    if (tiene("apoyo") && !f.descripcion.trim()) return setError(t("Cuéntanos qué apoyo necesitas.", "¿Ima yanapakuytataq munanki? Willamay."));
    setEnviando(true);
    const pr = ultimoPronostico(yo.distrito);
    const rep = {
      distrito: yo.distrito, comunidad: yo.comunidad || null, tipo: f.tipos[0], otros: f.tipos.slice(1), severidad: f.severidad,
      cultivo: f.cultivo.trim() || null, descripcion: f.descripcion.trim() || null,
      lat: lugar?.lat ?? null, lon: lugar?.lon ?? null,
      pide_apoyo: f.pide_apoyo || tiene("apoyo"), personas: f.personas ? +f.personas : null,
      tmin_qasa: pr ? +pr.tmin.toFixed(1) : null, nivel_qasa: pr ? pr.nivel : null,
    };
    try { const r = await D.enviarReporte(rep, foto); setF(vacio); setFoto(null); setVista(null); setLugar(null); onEnviado(r); }
    catch (err) { setError("No se pudo enviar: " + err.message); } finally { setEnviando(false); }
  }

  return (
    <form onSubmit={enviar} className="ficha p-5 sm:p-7" aria-labelledby="t-nuevo">
      <p className="antetitulo">{t("Nuevo reporte", "Musuq willakuy")}</p>
      <h2 id="t-nuevo" className="mt-1 text-2xl font-extrabold">{t(<>¿Qué <em>viste?</em></>, <>¿Imatataq <em>rikarqanki?</em></>)}</h2>

      <fieldset className="mt-5">
        <legend className="etiqueta">{t("Marca todo lo que viste (puedes elegir varios)", "Llapan rikarqanqaykita akray (achkata akrayta puedenki)")}</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {TIPOS.map((x) => (
            <button type="button" key={x.id} aria-pressed={tiene(x.id)} onClick={() => alternar(x.id)} className="opcion relative">
              <Icono nombre={x.ico} size={34} />
              <span className="min-w-0 flex-1 leading-tight"><b className="block">{tr(x.t, x.qu)}</b><span className="text-sm opacity-70">{tr(x.d, x.dqu)}</span></span>
              <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 ${tiene(x.id) ? "border-hoja bg-hoja text-white dark:border-brote dark:bg-brote dark:text-puna-900" : "border-current opacity-40"}`}>
                {tiene(x.id) && <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      {!soloSenalApoyo && (
        <fieldset className="mt-5">
          <legend className="etiqueta">{t("¿Cuánto afectó?", "¿Ayka waqllirqan?")}</legend>
          <div className="grid grid-cols-3 gap-2.5">
            {SEVERIDAD.map((s) => (
              <button type="button" key={s.n} aria-pressed={f.severidad === s.n} onClick={() => setF({ ...f, severidad: s.n })} className="opcion flex-col !items-start !gap-1">
                <span className="flex items-center gap-2 font-bold"><span className="h-3 w-3 rounded-full" style={{ background: s.color }} />{t(s.t, s.qu)}</span>
                <span className="text-[13px] leading-snug opacity-70">{t(s.d, s.dqu)}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {queAfecta && (
        <div className="mt-5"><label htmlFor="n-cult" className="etiqueta">{queAfecta}</label>
          <input id="n-cult" className="campo" value={f.cultivo} onChange={(e) => setF({ ...f, cultivo: e.target.value })}
            placeholder={conAnimales && !conChacra ? t("Ej. 12 crías de alpaca", "Ej. 12 paqu uñakuna") : conAnimales ? t("Ej. papa en flor y 5 crías de alpaca", "Ej. tikayaq papa, 5 paqu uñakuna") : t("Ej. papa en floración", "Ej. tikayaq papa")} /></div>
      )}

      <div className="mt-5"><label htmlFor="n-desc" className="etiqueta">{tiene("apoyo") ? t("¿Qué apoyo necesitas? Cuéntanos también lo que viste", "¿Ima yanapakuytataq munanki? Rikarqanqaykitapis willamay") : f.tipos.length === 1 && tiene("senal") ? t("¿Qué señal viste?", "¿Ima señaltataq rikarqanki?") : t("Cuéntanos lo que pasó", "Ima pasarqanta willamay")} {!tiene("apoyo") && <span className="font-normal opacity-60">{t("(opcional)", "(munaptikilla)")}</span>}</label>
        <textarea id="n-desc" rows={3} className="campo" value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })}
          placeholder={tiene("apoyo") ? t("Ej. frazadas para 3 familias, forraje para las alpacas", "Ej. 3 familiapaq frazadakuna, paqukunapaq qiwa") : f.tipos.length === 1 && tiene("senal") ? t("Ej. cielo muy limpio al atardecer y el zorro aullando: mañana helada", "Ej. chisyaqpa syelu llumpay limpio, atuq waqaykan: paqarin qasa") : t("Ej. amaneció con escarcha y granizo, las hojas de la papa están negras", "Ej. qasawan, chikchiwan waraarqan, papapa rapinkuna yanaña")} /></div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div>
          <span className="etiqueta">Foto <span className="font-normal opacity-60">{t("(ayuda a la municipalidad)", "(municipalidadta yanapan)")}</span></span>
          <input ref={archivo} type="file" accept="image/*" capture="environment" onChange={elegirFoto} className="sr-only" id="n-foto" />
          {vista ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vista} alt="Foto del reporte" className="h-40 w-full rounded-2xl object-cover" />
              <button type="button" onClick={() => { setFoto(null); setVista(null); archivo.current.value = ""; }} className="absolute right-2 top-2 rounded-full bg-white/95 px-3 py-1 text-sm font-semibold shadow">{t("Quitar", "Hurquy")}</button>
            </div>
          ) : (
            <label htmlFor="n-foto" className="opcion h-40 cursor-pointer flex-col justify-center border-dashed !text-center">
              <Icono nombre="camara" size={38} /><b>{t("Tomar o elegir foto", "Fotota hurquy")}</b>
            </label>
          )}
        </div>
        <div>
          <span className="etiqueta">{t("Ubicación", "Maychaw kanki")} <span className="font-normal opacity-60">{t("(para que te encuentren)", "(tarishunaykipaq)")}</span></span>
          <button type="button" onClick={ubicar} disabled={buscando} aria-pressed={!!lugar} className="opcion h-40 w-full flex-col justify-center !text-center">
            <Icono nombre="ubicacion" size={38} />
            {lugar ? <><b>{t("Ubicación lista", "Listum")}</b><span className="text-sm opacity-70">{lugar.lat}, {lugar.lon} · ±{lugar.precision} m</span></>
              : <b>{buscando ? t("Buscando señal GPS…", "GPS-ta ashikaa…") : t("Compartir mi ubicación", "Maychaw kanqaata willay")}</b>}
          </button>
          {errLugar && <p className="mt-2 text-sm text-[#8a1b28]">{errLugar}</p>}
        </div>
      </div>

      <div className={`mt-5 rounded-2xl p-4 ${f.pide_apoyo ? "bg-[#fdecee]" : "bg-salvia"}`}>
        <label className="flex cursor-pointer items-center gap-3 font-semibold">
          <input type="checkbox" className="h-6 w-6 accent-[#d62839]" checked={f.pide_apoyo} onChange={(e) => setF({ ...f, pide_apoyo: e.target.checked })} />
          {t("Necesito apoyo de la municipalidad", "Municipalidadpa yanapakuyninta munaa")}
        </label>
        {f.pide_apoyo && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label htmlFor="n-pers" className="text-[15px]">{t("¿Cuántas familias afectadas?", "¿Ayka familiataq nanayan?")}</label>
            <input id="n-pers" type="number" min="1" max="999" inputMode="numeric" className="campo !w-28" value={f.personas} onChange={(e) => setF({ ...f, personas: e.target.value })} />
            {!lugar && <p className="w-full text-sm opacity-80">{t("Comparte tu ubicación para que puedan llegar a ti.", "Maychaw kanqekita willay, chaamushunaykipaq.")}</p>}
          </div>
        )}
      </div>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-[#fdecee] px-4 py-2.5 text-[#5c1019]">{error}</p>}
      <button className="boton mt-6 w-full text-[17px] sm:w-auto" disabled={enviando}>
        <Icono nombre="reporte" size={20} trazo="#ffffff" /> {enviando ? t("Enviando…", "Kachakaa…") : t("Enviar reporte", "Willakuyta kachay")}
      </button>
    </form>
  );
}

// ── Alerta comunitaria: lo que reportan los vecinos (sin datos personales) ──
function AlertaZona({ reportes, distrito, mios, onConfirmar }) {
  const [hecho, setHecho] = useState({});
  const t = useT();
  const ult = reportes.filter((r) => Date.now() - new Date(r.creado) < 3 * 864e5);
  return (
    <section aria-labelledby="t-alerta" className="ficha p-5">
      <div className="flex items-start justify-between gap-3">
        <div><p className="antetitulo">{t("Alerta de la comunidad", "Llaqtapa alertan")}</p><h2 id="t-alerta" className="mt-1 text-2xl font-extrabold">{t(<>Lo que ven <em>tus vecinos</em></>, <>Llaqtamasikikuna <em>rikayanqan</em></>)}</h2></div>
        <Insignia nombre="campana" size={44} />
      </div>
      <p className="mt-1 text-sm opacity-70">{t(`Reportes en ${distrito} de los últimos 15 días.`, `${distrito} markachaw, 15 junaqpa willakuyninkuna.`)}{ult.length > 0 && <b> {t(`${ult.length} en los últimos 3 días.`, `${ult.length} 3 junaqllachaw.`)}</b>}</p>
      {!reportes.length && <p className="mt-3 rounded-2xl bg-salvia px-4 py-3 text-[15px]">{t("Nadie ha reportado todavía. Sé el primero si ves algo.", "Manaraq pipis willakuntsu. Imatapis rikarqa, punta willakuq kay.")}</p>}
      <ul className="mt-3 space-y-2.5">
        {reportes.slice(0, 8).map((r) => {
          const tp = tipoDe(r.tipo), s = SEVERIDAD[(r.severidad || 1) - 1];
          return (
            <li key={r.id} className="flex gap-3 rounded-2xl border border-black/10 p-3">
              <Icono nombre={tp.ico} size={30} className="mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 font-semibold">{nombresTipos(r, t)}{tiposDe(r).some((x) => x !== "senal" && x !== "apoyo") && <span className="flex items-center gap-1 text-sm font-normal opacity-80"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{t(s.t, s.qu).toLowerCase()}</span>}</div>
                <div className="text-sm opacity-70">{[r.comunidad, fechaCorta(r.creado)].filter(Boolean).join(" · ")}</div>
                {r.descripcion && <p className="mt-1 text-[15px]">{r.descripcion}</p>}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  {r.confirmaciones > 0 && <span className="opacity-75">{r.confirmaciones} {t(r.confirmaciones > 1 ? "vecinos también lo vieron" : "vecino también lo vio", "llaqtamasi rikarqanmi")}</span>}
                  {!mios.includes(r.id) && (hecho[r.id]
                    ? <span className="font-semibold text-hoja">{t("Gracias por confirmar", "Yusulpaa")}</span>
                    : <button onClick={async () => { setHecho({ ...hecho, [r.id]: 1 }); await onConfirmar(r.id); }} className="rounded-full border border-puna/30 px-3 py-1 font-semibold text-puna hover:bg-salvia">{t("Yo también lo vi", "Noqapis rikarqaa")}</button>)}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function MisReportes({ reportes }) {
  const t = useT();
  if (!reportes.length) return null;
  return (
    <section aria-labelledby="t-mios" className="ficha p-5">
      <p className="antetitulo">{t("Seguimiento", "Qatipay")}</p>
      <h2 id="t-mios" className="mt-1 text-2xl font-extrabold">{t(<>Mis <em>reportes</em></>, <>Willakuyniikuna</>)}</h2>
      <ul className="mt-3 divide-y divide-black/10">
        {reportes.slice(0, 10).map((r) => {
          const e = ESTADOS[r.estado] || ESTADOS.nuevo;
          return (
            <li key={r.id} className="py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2 font-semibold"><Icono nombre={tipoDe(r.tipo).ico} size={24} /> <span className="truncate">{nombresTipos(r, t)}</span></span>
                <span className="shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold" style={{ color: e.color, background: e.fondo }}>{t(e.t, e.qu)}</span>
              </div>
              <div className="mt-0.5 text-sm opacity-70">{fechaCorta(r.creado)}{r.pide_apoyo ? t(" · pediste apoyo", " · yanapakuyta mañakurqanki") : ""}</div>
              {r.nota_municipal && <p className="mt-1.5 rounded-xl bg-salvia px-3 py-2 text-[15px]"><b>{t("Municipalidad:", "Municipalidad:")}</b> {r.nota_municipal}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
