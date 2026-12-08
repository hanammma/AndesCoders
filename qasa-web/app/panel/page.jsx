"use client";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Barra, Portada, Pie, ElegirPueblo, Dato } from "../../components/Marco";
import Icono, { Insignia } from "../../components/Iconos";
import { TIPOS, SEVERIDAD, ESTADOS, TIPOS_CONTACTO, CONTACTO_QU, tipoDe, tiposDe, nombresTipos, fechaCorta } from "../../lib/comunidad";
import { useT } from "../../components/Idioma";
import { NIVEL_QU } from "../../components/Marco";
import { NIVELES, buscarPueblo } from "../../lib/motor";
import * as D from "../../lib/datos";
import ResumenComunidad from "../../components/ResumenComunidad";
import { enlaceWhatsApp, esCelular } from "../../lib/mensajes";

const MapaReportes = dynamic(() => import("../../components/MapaReportes"), { ssr: false });

export default function Panel() {
  const [yo, setYo] = useState(undefined);
  useEffect(() => { D.perfilMunicipal().then(setYo).catch(() => setYo(null)); }, []);
  return (
    <>
      <Barra actual="/panel" />
      <main className="contenedor pt-6">
        {yo === undefined && <div className="ficha p-6"><div className="hueso" style={{ height: 18, width: "40%" }} /></div>}
        {yo === null && <Acceso onListo={setYo} />}
        {yo && <Tablero yo={yo} onSalir={async () => { await D.salirMunicipal(); setYo(null); }} />}
      </main>
      <Pie />
    </>
  );
}

// ── Ingreso / alta con el código del distrito ──
function Acceso({ onListo }) {
  const [crear, setCrear] = useState(false);
  const [f, setF] = useState({ correo: "", clave: "", codigo: "", nombre: "", cargo: "", distrito: "" });
  const [error, setError] = useState(null), [enviando, setEnviando] = useState(false);
  const local = D.modo() === "local";
  const t = useT();
  async function enviar(e) {
    e.preventDefault(); setError(null);
    if (crear && (!f.nombre.trim() || !f.codigo.trim() || (local && !f.distrito))) return setError(t("Completa tu nombre, el código" + (local ? " y el distrito." : "."), "Sutiykita, códigota" + (local ? ", distritoykitapis" : "") + " qillqay."));
    if (f.clave.length < 6 && !local) return setError(t("La contraseña debe tener al menos 6 caracteres.", "Contraseñaqa 6 letrayuq o masmi kanan."));
    setEnviando(true);
    try { onListo(crear ? await D.crearCuentaMunicipal(f) : await D.ingresarMunicipal(f.correo.trim(), f.clave)); }
    catch (err) { setError(err.message); } finally { setEnviando(false); }
  }
  const campo = (id, et, props = {}) => (
    <div className={props.ancho ? "sm:col-span-2" : ""}><label htmlFor={`m-${id}`} className="etiqueta">{et}</label>
      <input id={`m-${id}`} className="campo" value={f[id]} onChange={(e) => setF({ ...f, [id]: e.target.value })} {...props.input} /></div>
  );
  return (
    <Portada antetitulo={t("Panel municipal", "Municipalpa panelnin")} titulo={t(<>Atiende a tu <em>comunidad</em></>, <>Aylluykita <em>yanapay</em></>)}
      lado={
        <form onSubmit={enviar} className="rounded-3xl bg-white p-5 text-[#13201b] shadow-xl sm:p-6">
          <div className="grid grid-cols-2 rounded-full bg-salvia p-1 text-[15px] font-semibold" role="tablist">
            {[t("Ingresar", "Yaykuy"), t("Crear cuenta", "Cuentata ruray")].map((x, i) => (
              <button type="button" role="tab" key={i} aria-selected={crear === !!i} onClick={() => { setCrear(!!i); setError(null); }}
                className={`rounded-full py-2 ${crear === !!i ? "bg-white shadow" : "opacity-70"}`}>{x}</button>
            ))}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {crear && campo("nombre", t("Nombre", "Suti"), { input: { autoComplete: "name" } })}
            {crear && campo("cargo", t("Cargo", "Cargo"), { input: { placeholder: t("Ej. Defensa Civil", "Ej. Defensa Civil") } })}
            {campo("correo", t("Correo", "Correo"), { ancho: 1, input: { type: "email", autoComplete: "email", required: true } })}
            {campo("clave", t("Contraseña", "Contraseña"), { ancho: 1, input: { type: "password", autoComplete: crear ? "new-password" : "current-password", required: !local } })}
            {crear && local && <div className="sm:col-span-2"><label htmlFor="m-dist" className="etiqueta">{t("Distrito", "Distrito")}</label><ElegirPueblo id="m-dist" valor={f.distrito} onChange={(d) => setF({ ...f, distrito: d })} /></div>}
            {crear && campo("codigo", t("Código de tu municipalidad", "Municipalidadnikipa códigon"), { ancho: 1, input: { autoCapitalize: "characters", placeholder: local ? t("En modo de prueba: QASA2026", "Prueba modochaw: QASA2026") : "Ej. 7BF1 75A5" } })}
          </div>
          {crear && <p className="mt-2 text-sm opacity-75">{t("Cada municipalidad tiene un código de 8 letras y números que le entrega el equipo de Qasa. El código dice de qué distrito eres, así solo ves los reportes de tu zona.", "Sapa municipalidadmi 8 letrayuq, yupayyuq códigota chaskin Qasa equipopita. Códigom ima distritopita kanqaykita willan: tsaynuypa markaykipa willakuyninkunallata rikanki.")}</p>}
          {!crear && <p className="mt-3 text-sm opacity-75">{t("¿Primera vez? Elige ", "¿Puntaq kutichu? ")}<b>{t("Crear cuenta", "Cuentata ruray")}</b>{t(" con el código de tu municipalidad.", " akray, municipalidadnikipa códigonwan.")}</p>}
          {error && <p role="alert" className="mt-4 rounded-2xl bg-[#fdecee] px-4 py-2.5 text-[#5c1019]">{error}</p>}
          <button className="boton mt-5 w-full" disabled={enviando}>{enviando ? t("Un momento…", "Ichikllata…") : crear ? t("Crear cuenta y activar", "Cuentata ruray, kichay") : t("Ingresar", "Yaykuy")}</button>
          <p className="mt-4 border-t border-black/10 pt-3 text-sm opacity-80">{t("¿Eres agricultor o pastor? No necesitas cuenta: ", "¿Chakrakuqmi o michiqmi kanki? Manam cuentata munankitsu: ")}<a href="/reportar" className="font-semibold text-hoja underline underline-offset-2">{t("reporta aquí", "kaychaw willakuy")}</a>.</p>
        </form>
      }>
      <p className="max-w-[56ch] text-[17px] text-white/85">
        {t("Ve en un solo lugar lo que reportan agricultores y pastores de tu distrito: fotos, ubicación y quién pide apoyo. Marca cada caso como atendido, mantén al día los teléfonos de emergencia y ayuda a validar el pronóstico de Qasa.",
          "Huk kuchullachaw rikay distritoykipa chakrakuqninkuna, michiqninkuna willakuyanqanta: fotokuna, maychaw, pikunam yanapakuyta mañakuyan. Sapa willakuyta rikachikurqanna nir churay, emergencia teléfonokunata musuqyachiy, Qasapa pronósticunta chaninchayta yanapay.")}
      </p>
      <ul className="mt-5 space-y-2 text-[15px] text-white/85">
        <li className="flex items-center gap-2"><Insignia nombre="municipalidad" size={30} oscuro /> {t("Cada municipalidad recibe un código de activación de su distrito.", "Sapa municipalidadmi distritunpa códigonta chaskin.")}</li>
        <li className="flex items-center gap-2"><Insignia nombre="ubicacion" size={30} oscuro /> {t("El celular y la ubicación exacta solo los ve tu municipalidad.", "Celulartaqa, maychaw kanqantaqa municipalidadnikillam rikan.")}</li>
      </ul>
    </Portada>
  );
}

// ── Tablero ──
function Tablero({ yo, onSalir }) {
  const [rep, setRep] = useState(null);
  const [pest, setPest] = useState("reportes");
  const t = useT();
  const cargar = () => D.reportesDistrito(yo.distrito).then(setRep).catch(() => setRep([]));
  useEffect(() => { cargar(); const iv = setInterval(cargar, 60000); return () => clearInterval(iv); /* eslint-disable-next-line */ }, [yo.distrito]);
  const r = rep || [];
  const k = {
    nuevos: r.filter((x) => x.estado === "nuevo").length,
    atencion: r.filter((x) => x.estado === "en_atencion").length,
    apoyo: r.filter((x) => x.pide_apoyo && x.estado !== "atendido").length,
    familias: r.filter((x) => x.pide_apoyo && x.estado !== "atendido").reduce((a, x) => a + (x.personas || 0), 0),
  };
  const PEST = [["reportes", t("Reportes", "Willakuykuna")], ["patrones", t("Lo que dice la comunidad", "Ayllu nikunqan")], ["contactos", t("Contactos de emergencia", "Emergencia teléfonokuna")], ["validar", t("Validar el pronóstico", "Pronósticuta chaninchay")]];
  return (
    <>
      <Portada antetitulo={`${t("Panel municipal", "Municipalpa panelnin")} · ${yo.distrito}`} titulo={<>{t("Hola", "Allillanchu")}, <em>{(yo.nombre || "").split(" ")[0]}</em></>}
        lado={
          <div className="grid grid-cols-2 gap-2.5">
            <Dato oscuro ico="reporte" etiqueta={t("Nuevos", "Musuqkuna")} valor={k.nuevos} />
            <Dato oscuro ico="reloj" etiqueta={t("En atención", "Rikachikaykan")} valor={k.atencion} />
            <Dato oscuro ico="campana" etiqueta={t("Piden apoyo", "Yanapakuyta mañakuyan")} valor={k.apoyo} />
            <Dato oscuro ico="usuario" etiqueta={t("Familias", "Ayllukuna")} valor={k.familias} nota={t("por atender", "rikachinapaq")} />
          </div>
        }>
        <div className="flex flex-wrap items-center gap-3 text-[15px] text-white/85">
          <span>{yo.cargo ? `${yo.cargo} · ` : ""}{t(`Municipalidad de ${yo.distrito}`, `${yo.distrito} municipalidad`)}</span>
          <button onClick={onSalir} className="rounded-full border border-white/40 px-3 py-1 font-semibold hover:bg-white/10">{t("Salir", "Yarqay")}</button>
        </div>
        {D.modo() === "local" && <p className="mt-4 max-w-[60ch] rounded-2xl bg-white/10 px-4 py-2.5 text-[15px] text-white/85"><b>{t("Modo de prueba:", "Prueba modo:")}</b> {t("ves los reportes hechos en este mismo equipo.", "kay equipochaw rurasqa willakuykunallata rikanki.")}</p>}
        <div className="mt-5 flex flex-wrap gap-2" role="tablist">
          {PEST.map(([id, et]) => (
            <button key={id} role="tab" aria-selected={pest === id} onClick={() => setPest(id)}
              className={`rounded-full px-4 py-2 font-semibold ${pest === id ? "bg-white text-puna" : "bg-white/10 hover:bg-white/20"}`}>{et}</button>
          ))}
        </div>
      </Portada>
      <div className="mt-6">
        {rep === null && <div className="ficha p-6"><div className="hueso" style={{ height: 18, width: "50%" }} /></div>}
        {rep && pest === "reportes" && <Reportes lista={rep} distrito={yo.distrito} onCambio={cargar} />}
        {pest === "patrones" && <ResumenComunidad distrito={yo.distrito} />}
        {pest === "contactos" && <EditarContactos distrito={yo.distrito} />}
        {rep && pest === "validar" && <Validar lista={rep} distrito={yo.distrito} />}
      </div>
    </>
  );
}

function Reportes({ lista, distrito, onCambio }) {
  const [filtro, setFiltro] = useState({ estado: "pendientes", tipo: "", apoyo: false });
  const [abierto, setAbierto] = useState(null);
  const vis = lista.filter((r) => (filtro.estado === "pendientes" ? r.estado !== "atendido" : !filtro.estado || r.estado === filtro.estado)
    && (!filtro.tipo || tiposDe(r).includes(filtro.tipo)) && (!filtro.apoyo || r.pide_apoyo))
    .sort((a, b) => (b.pide_apoyo - a.pide_apoyo) || (b.severidad - a.severidad) || (new Date(b.creado) - new Date(a.creado)));
  const p = buscarPueblo(distrito);
  const t = useT();
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <section className="ficha p-5" aria-labelledby="t-casos">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="antetitulo">{t("Casos", "Willakuykuna")}</p><h2 id="t-casos" className="mt-1 text-2xl font-extrabold">{t(<>Reportes <em>de la comunidad</em></>, <>Ayllupa <em>willakuyninkuna</em></>)}</h2></div>
          <span className="text-sm opacity-70">{vis.length} {t("de", "/")} {lista.length}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-[15px]">
          <select aria-label={t("Estado", "Imanuy kaykan")} className="campo !w-auto !py-2" value={filtro.estado} onChange={(e) => setFiltro({ ...filtro, estado: e.target.value })}>
            <option value="pendientes">{t("Por atender", "Rikachinapaq")}</option><option value="">{t("Todos", "Llapan")}</option>
            {Object.entries(ESTADOS).map(([id, e]) => <option key={id} value={id}>{t(e.t, e.qu)}</option>)}
          </select>
          <select aria-label={t("Tipo", "Ima willakuy")} className="campo !w-auto !py-2" value={filtro.tipo} onChange={(e) => setFiltro({ ...filtro, tipo: e.target.value })}>
            <option value="">{t("Todos los tipos", "Llapan willakuykuna")}</option>{TIPOS.map((x) => <option key={x.id} value={x.id}>{t(x.t, x.qu)}</option>)}
          </select>
          <label className="flex items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-[#d62839]" checked={filtro.apoyo} onChange={(e) => setFiltro({ ...filtro, apoyo: e.target.checked })} /> {t("Solo piden apoyo", "Yanapakuy mañakuqkunalla")}
          </label>
        </div>
        {!vis.length && <p className="mt-4 rounded-2xl bg-salvia px-4 py-3">{t("No hay reportes con estos filtros.", "Manam willakuykuna kantsu.")}</p>}
        <ul className="mt-4 space-y-3">
          {vis.map((r) => <Caso key={r.id} r={r} abierto={abierto === r.id} onAbrir={() => setAbierto(abierto === r.id ? null : r.id)} onCambio={onCambio} />)}
        </ul>
      </section>
      <section className="ficha p-3 lg:sticky lg:top-20 lg:self-start" aria-labelledby="t-mapa-c">
        <div className="px-2 pb-3 pt-2"><p className="antetitulo">{t("Ubicación", "Maychaw")}</p><h2 id="t-mapa-c" className="mt-1 text-2xl font-extrabold">{t(<>Dónde <em>están</em></>, <>Maychaw <em>kaykan</em></>)}</h2>
          <p className="mt-1 text-sm opacity-70">{t("Solo reportes que compartieron ubicación. Borde rojo: piden apoyo. Toca un punto para abrirlo en Google Maps.", "Maychaw kanqanta willakuqkunalla. Puka muyuy: yanapakuyta mañakuyan. Google Mapschaw kichanapaq huk puntuta tupay.")}</p></div>
        <MapaReportes reportes={vis} centro={[p.lat, p.lon]} alto="420px" onElegir={(id) => { setAbierto(id); document.getElementById(`caso-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }} />
        <div className="flex flex-wrap gap-4 px-2 pb-1 pt-3 text-sm">
          {SEVERIDAD.map((s) => <span key={s.n} className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: s.color }} />{t(s.t, s.qu)}</span>)}
        </div>
      </section>
    </div>
  );
}

function Caso({ r, abierto, onAbrir, onCambio }) {
  const tr = useT();
  const t = tipoDe(r.tipo), s = SEVERIDAD[(r.severidad || 1) - 1], e = ESTADOS[r.estado] || ESTADOS.nuevo;
  const [nota, setNota] = useState(r.nota_municipal || ""), [foto, setFoto] = useState(null), [guardando, setGuardando] = useState(false);
  useEffect(() => { if (abierto && r.foto && !foto) D.urlFoto(r.foto).then(setFoto); }, [abierto, r.foto, foto]);
  async function cambiar(cambios) { setGuardando(true); try { await D.actualizarReporte(r.id, cambios); await onCambio(); } finally { setGuardando(false); } }
  const cel = (r.celular || "").replace(/\D/g, "");
  // Mensaje en los dos idiomas: primero el que usa la municipalidad en la app.
  const nom = r.nombre?.split(" ")[0] || "";
  const es = `👋 Hola ${nom}, le escribimos de la Municipalidad de ${r.distrito} por su reporte de ${nombresTipos(r, (x) => x).toLowerCase()} en Qasa. ¿Cómo está usted y su familia? ¿Qué apoyo necesita? 🏛️`;
  const qu = `👋 Allillanchu ${nom}, ${r.distrito} municipalidadpitam qillqamuyaa, Qasachaw willakuyniykipita (${nombresTipos(r, (a, b) => b || a).toLowerCase()}). ¿Imanuylla kaykanki, familiaykipis? ¿Ima yanapakuytataq munanki? 🏛️`;
  const msj = tr("es", "qu") === "qu" ? `${qu}\n\n${es}` : `${es}\n\n${qu}`;
  const [enCel, setEnCel] = useState(true);
  useEffect(() => setEnCel(esCelular()), []);
  return (
    <li id={`caso-${r.id}`} className={`scroll-mt-24 rounded-2xl border ${r.pide_apoyo && r.estado !== "atendido" ? "border-[#d62839]/50 bg-[#fff8f8]" : "border-black/10"}`}>
      <button onClick={onAbrir} aria-expanded={abierto} className="flex w-full items-start gap-3 p-3.5 text-left">
        <Icono nombre={t.ico} size={34} className="mt-0.5 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <b>{nombresTipos(r, tr)}</b>
            {tiposDe(r).some((x) => x !== "senal" && x !== "apoyo") && <span className="flex items-center gap-1 text-sm"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{tr(s.t, s.qu)}</span>}
            {r.pide_apoyo && <span className="rounded-full bg-[#d62839] px-2 py-0.5 text-[13px] font-semibold text-white">{tr("Pide apoyo", "Yanapakuyta mañakun")}{r.personas ? ` · ${r.personas} fam.` : ""}</span>}
          </span>
          <span className="block text-sm opacity-70">{[r.nombre, r.comunidad, fechaCorta(r.creado)].filter(Boolean).join(" · ")}</span>
          {r.descripcion && <span className={`mt-1 block text-[15px] ${abierto ? "" : "line-clamp-2"}`}>{r.descripcion}</span>}
        </span>
        <span className="shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold" style={{ color: e.color, background: e.fondo }}>{tr(e.t, e.qu)}</span>
      </button>
      {abierto && (
        <div className="border-t border-black/10 p-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2 text-[15px]">
              {r.cultivo && <p><b>{tr("Afectado:", "Nanaq:")}</b> {r.cultivo}</p>}
              {r.confirmaciones > 0 && <p><b>{r.confirmaciones}</b> {tr(r.confirmaciones > 1 ? "vecinos lo confirmaron" : "vecino lo confirmó", "kuchun runa rasunpa ninmi")}</p>}
              {r.tmin_qasa != null && <p><b>{tr("Qasa pronosticaba:", "Qasa ninqan:")}</b> {r.tmin_qasa} °C · {tr(NIVELES[Math.max(r.nivel_qasa, 0)]?.nombre, NIVEL_QU[Math.max(r.nivel_qasa, 0)])}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                {cel && <a href={`tel:+51${cel}`} className="boton-suave"><Icono nombre="telefono" size={18} /> {tr("Llamar", "Qayay")}</a>}
                {cel && <a href={enlaceWhatsApp(msj, { emojis: enCel, cel })} target="_blank" rel="noopener" className="boton-suave"><Icono nombre="whatsapp" size={18} /> WhatsApp</a>}
                {r.lat != null && <a href={`https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lon}`} target="_blank" rel="noopener" className="boton-suave"><Icono nombre="ubicacion" size={18} /> {tr("Cómo llegar", "Imanuy chayay")}</a>}
              </div>
              {r.lat != null && <p className="text-sm"><span className="opacity-70">{tr("Ubicación exacta:", "Maychaw kaykan:")} {Number(r.lat).toFixed(5)}, {Number(r.lon).toFixed(5)} · </span><a href={`https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lon}`} target="_blank" rel="noopener" className="font-semibold text-hoja underline underline-offset-2 dark:text-brote">{tr("ver en Google Maps", "Google Mapschaw rikay")}</a></p>}
              {!cel && <p className="text-sm opacity-70">{tr("No dejó celular.", "Manam celularta saqirqantsu.")}</p>}
            </div>
            {r.foto && (foto
              /* eslint-disable-next-line @next/next/no-img-element */
              ? <a href={foto} target="_blank" rel="noopener"><img src={foto} alt={tr(`Foto del reporte de ${t.t.toLowerCase()}`, `${t.qu} willakuypa fotonta`)} className="max-h-56 w-full rounded-xl object-cover" /></a>
              : <div className="hueso h-40 rounded-xl" />)}
          </div>
          <label htmlFor={`nota-${r.id}`} className="etiqueta mt-4">{tr("Respuesta para quien reportó", "Willakuqpaq kutichiy")}</label>
          <textarea id={`nota-${r.id}`} rows={2} className="campo" value={nota} onChange={(ev) => setNota(ev.target.value)} placeholder={tr("Ej. Mañana a las 9 a. m. llega el equipo con frazadas y forraje.", "Ej. Paqarin 9 a. m. equipo frazadakunawan, qiwawan chaanqa.")} />
          <div className="mt-3 flex flex-wrap gap-2">
            {r.estado !== "en_atencion" && r.estado !== "atendido" && <button disabled={guardando} onClick={() => cambiar({ estado: "en_atencion", nota_municipal: nota || null })} className="boton !py-2.5">{tr("Atender", "Rikachiy")}</button>}
            {r.estado !== "atendido" && <button disabled={guardando} onClick={() => cambiar({ estado: "atendido", nota_municipal: nota || null })} className="boton !py-2.5">{tr("Marcar atendido", "Rikachikurqanna")}</button>}
            {nota !== (r.nota_municipal || "") && <button disabled={guardando} onClick={() => cambiar({ nota_municipal: nota || null })} className="boton-suave">{tr("Guardar respuesta", "Kutichiyta waqaychay")}</button>}
            {r.estado !== "nuevo" && <button disabled={guardando} onClick={() => cambiar({ estado: "nuevo" })} className="boton-suave">{tr("Volver a nuevo", "Musuqman kutichiy")}</button>}
          </div>
        </div>
      )}
    </li>
  );
}

function EditarContactos({ distrito }) {
  const vacio = { tipo: TIPOS_CONTACTO[0], nombre: "", telefono: "", nota: "" };
  const [lista, setLista] = useState(null), [f, setF] = useState(vacio), [error, setError] = useState(null);
  const t = useT();
  const tc = (x) => t(x, CONTACTO_QU[x]);
  const cargar = () => D.contactos(distrito).then(setLista).catch(() => setLista([]));
  useEffect(() => { cargar(); /* eslint-disable-next-line */ }, [distrito]);
  async function guardar(e) {
    e.preventDefault(); setError(null);
    if (!f.nombre.trim() || f.telefono.replace(/\D/g, "").length < 3) return setError(t("Escribe el nombre y un teléfono válido.", "Sutita, alli teléfonota qillqay."));
    try { await D.guardarContacto({ ...f, distrito, nombre: f.nombre.trim(), telefono: f.telefono.trim() }); setF(vacio); cargar(); } catch (err) { setError(err.message); }
  }
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <section className="ficha p-5" aria-labelledby="t-cts">
        <p className="antetitulo">{t(`Se ven en las pantallas de agricultores y pastores de ${distrito}`, `${distrito}-pa chakrakuqninkuna, michiqninkuna rikayan`)}</p>
        <h2 id="t-cts" className="mt-1 text-2xl font-extrabold">{t(<>Teléfonos <em>de emergencia</em></>, <>Emergencia <em>teléfonokuna</em></>)}</h2>
        {lista && !lista.length && <p className="mt-4 rounded-2xl bg-salvia px-4 py-3">{t("Aún no hay teléfonos. Agrega el del COE, el centro de salud y la Agencia Agraria.", "Manaraqmi teléfonokuna kantsu. COE, hampina wasi, Agencia Agrariapa teléfononta yapay.")}</p>}
        <ul className="mt-3 divide-y divide-black/10">
          {lista?.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0"><b>{tc(c.tipo)}</b> · {c.nombre} <span className="whitespace-nowrap font-semibold text-hoja">{c.telefono}</span>
                {c.nota && <div className="text-sm opacity-70">{c.nota}</div>}
                <div className="text-[13px] opacity-55">{t("Actualizado", "Musuqyachisqa")} {fechaCorta(c.actualizado)}</div></div>
              <div className="flex gap-2">
                <button onClick={() => setF({ id: c.id, tipo: c.tipo, nombre: c.nombre, telefono: c.telefono, nota: c.nota || "" })} className="boton-suave !py-1.5">{t("Editar", "Allichay")}</button>
                <button onClick={async () => { if (confirm(t(`¿Borrar ${c.tipo} · ${c.nombre}?`, `¿${tc(c.tipo)} · ${c.nombre} pichanqakuy?`))) { await D.borrarContacto(c.id); cargar(); } }} className="boton-suave !py-1.5 !text-[#a11d2c]">{t("Borrar", "Pichay")}</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <form onSubmit={guardar} className="ficha p-5" aria-labelledby="t-ct-f">
        <h2 id="t-ct-f" className="text-xl font-extrabold">{f.id ? t("Editar teléfono", "Teléfonota allichay") : t("Agregar teléfono", "Teléfonota yapay")}</h2>
        <div className="mt-4 space-y-4">
          <div><label htmlFor="c-tipo" className="etiqueta">{t("Tipo", "Imataq")}</label>
            <select id="c-tipo" className="campo" value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>{TIPOS_CONTACTO.map((x) => <option key={x} value={x}>{tc(x)}</option>)}</select></div>
          <div><label htmlFor="c-nom" className="etiqueta">{t("Nombre o lugar", "Suti o maychaw")}</label><input id="c-nom" className="campo" value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} placeholder={t("Ej. Puesto de salud de Shilla", "Ej. Shillapa hampina wasin")} /></div>
          <div><label htmlFor="c-tel" className="etiqueta">{t("Teléfono", "Teléfono")}</label><input id="c-tel" type="tel" className="campo" value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} placeholder="Ej. 943 123 456" /></div>
          <div><label htmlFor="c-nota" className="etiqueta">{t("Nota", "Willakuy")} <span className="font-normal opacity-60">({t("opcional", "munaptiki")})</span></label><input id="c-nota" className="campo" value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} placeholder={t("Ej. atiende 24 horas", "Ej. 24 horam rikan")} /></div>
        </div>
        {error && <p role="alert" className="mt-4 rounded-2xl bg-[#fdecee] px-4 py-2.5 text-[#5c1019]">{error}</p>}
        <div className="mt-5 flex gap-2"><button className="boton">{f.id ? t("Guardar cambios", "Waqaychay") : t("Agregar", "Yapay")}</button>{f.id && <button type="button" onClick={() => setF(vacio)} className="boton-suave">{t("Cancelar", "Sayachiy")}</button>}</div>
      </form>
    </div>
  );
}

// ── Validación: lo que vio la gente frente a lo que pronosticó Qasa ──
function Validar({ lista, distrito }) {
  const frio = ["helada", "dano_cultivo", "animales", "nevada"];
  const esFrio = (r) => tiposDe(r).some((x) => frio.includes(x));
  const con = lista.filter((r) => r.tmin_qasa != null && esFrio(r));
  const ok = con.filter((r) => r.nivel_qasa >= 1).length;
  const tasa = con.length ? Math.round((100 * ok) / con.length) : null;
  const t = useT();
  const filas = useMemo(() => lista.map((r) => ({
    fecha: r.fecha_evento || r.creado?.slice(0, 10), distrito: r.distrito, comunidad: r.comunidad || "", tipo: tiposDe(r).join(" + "), severidad: r.severidad,
    lat: r.lat ?? "", lon: r.lon ?? "", tmin_qasa: r.tmin_qasa ?? "", nivel_qasa: r.nivel_qasa ?? "", confirmaciones: r.confirmaciones || 0, estado: r.estado,
  })), [lista]);
  function csv() {
    const cab = Object.keys(filas[0] || { fecha: 0 });
    const txt = [cab.join(","), ...filas.map((f) => cab.map((c) => `"${String(f[c]).replace(/"/g, '""')}"`).join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + txt], { type: "text/csv" }));
    a.download = `qasa-reportes-${distrito.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  }
  return (
    <section className="ficha p-5" aria-labelledby="t-val">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="antetitulo">{t("Inteligencia artificial que aprende del campo", "Chakrapita yachakuq IA")}</p>
          <h2 id="t-val" className="mt-1 text-2xl font-extrabold">{t(<>¿Qasa <em>lo vio venir?</em></>, <>¿Qasa <em>ñawpaqta rikarqanchu?</em></>)}</h2></div>
        <button onClick={csv} disabled={!filas.length} className="boton"><Icono nombre="reporte" size={20} trazo="#ffffff" /> {t("Descargar datos (CSV)", "Datakunata urakatsiy (CSV)")}</button>
      </div>
      <p className="mt-2 max-w-[70ch] opacity-80">
        {t("Cada reporte de helada o daño guarda lo que Qasa pronosticaba para esa zona. Si la gente reporta helada donde Qasa no avisó, el equipo usa estos datos (sin nombres ni celulares) para corregir el modelo en la siguiente versión.",
          "Sapa qasa o waqlliy willakuymi Qasa tsay markapaq ninqanta waqaychan. Qasa mana willanqanchaw runakuna qasata willakuptin, equipo kay datakunata (mana sutikunawan, mana celularkunawan) modelota allichanapaq usan.")}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Dato ico="reporte" etiqueta={t("Reportes de frío", "Chiri willakuykuna")} valor={lista.filter(esFrio).length} />
        <Dato ico="termometro" etiqueta={t("Con pronóstico", "Pronósticuyuq")} valor={con.length} />
        <Dato ico="campana" etiqueta={t("Qasa avisó", "Qasa willarqan")} valor={tasa == null ? "—" : `${tasa} %`} nota={con.length ? `${ok} / ${con.length}` : t("sin datos aún", "manaraq datayuq")} />
        <Dato ico="escarcha" etiqueta={t("No avisó", "Mana willarqantsu")} valor={con.length - ok} nota={t("casos para revisar", "rikanapaq")} />
      </div>
      {con.length > 0 && (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[15px]">
            <thead><tr className="border-b border-black/15 text-sm opacity-70"><th className="py-2 pr-3">{t("Fecha", "Fecha")}</th><th className="pr-3">{t("Comunidad", "Ayllu")}</th><th className="pr-3">{t("Reporte", "Willakuy")}</th><th className="pr-3">Qasa</th><th>{t("Resultado", "Lluqsiynin")}</th></tr></thead>
            <tbody>
              {con.map((r) => (
                <tr key={r.id} className="border-b border-black/5">
                  <td className="py-2 pr-3">{fechaCorta(r.creado)}</td><td className="pr-3">{r.comunidad || "—"}</td>
                  <td className="pr-3">{nombresTipos(r, t)} · {t(SEVERIDAD[(r.severidad || 1) - 1].t, SEVERIDAD[(r.severidad || 1) - 1].qu).toLowerCase()}</td>
                  <td className="pr-3">{r.tmin_qasa} °C · {t("nivel", "nivel")} {r.nivel_qasa}</td>
                  <td>{r.nivel_qasa >= 1 ? <span className="font-semibold text-hoja">{t("Avisó", "Willarqan")}</span> : <span className="font-semibold text-[#b26b00]">{t("No avisó", "Mana willarqantsu")}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!con.length && <p className="mt-4 rounded-2xl bg-salvia px-4 py-3">{t("Todavía no hay reportes de frío con pronóstico. Llegan cuando la gente reporta después de ver la alerta de su pueblo.", "Manaraqmi pronósticuyuq chiri willakuykuna kantsu. Runakuna markanpa willakuyninta rikarnin willakuptin chaamun.")}</p>}
    </section>
  );
}
