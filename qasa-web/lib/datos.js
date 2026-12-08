// Capa de datos de la plataforma comunitaria.
// · Con NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY (Vercel > Settings > Environment Variables)
//   todo va a la base compartida: lo que reporta un agricultor lo ve su municipalidad desde otro teléfono.
// · Sin esas claves funciona igual, pero guardado solo en este equipo (modo local, para probar).
// Los reportes hechos sin señal quedan en cola y se envían solos cuando vuelve la conexión.
"use client";
import { createClient } from "@supabase/supabase-js";
import { resumir, TIPOS } from "./comunidad";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL, CLAVE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
let sb = null;
const nube = () => {
  if (!URL || !CLAVE || typeof window === "undefined") return null;
  if (!sb) sb = createClient(URL, CLAVE, { auth: { persistSession: true, storageKey: "qasa_sesion" } });
  return sb;
};
export const modo = () => (URL && CLAVE ? "nube" : "local");

// ── almacenamiento local ──
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const escribir = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
const L = { perfil: "qasa_perfil", reportes: "qasa_reportes", contactos: "qasa_contactos", muni: "qasa_muni", cola: "qasa_cola" };
const fallo = (e) => { throw new Error(e?.message || String(e)); };

// ── Foto: se achica en el teléfono antes de subirla (las redes rurales son lentas) ──
export async function achicarFoto(archivo, lado = modo() === "nube" ? 1280 : 720, calidad = 0.72) {
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = URL_.createObjectURL(archivo); });
  const k = Math.min(1, lado / Math.max(img.width, img.height));
  const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return await new Promise((ok) => cv.toBlob((b) => ok(b), "image/jpeg", calidad));
}
const URL_ = typeof window !== "undefined" ? window.URL : null;
const aDataURL = (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });

// ══════════ Comunidad (agricultores y pastores) ══════════
export async function perfilComunidad() {
  const c = nube();
  if (!c) return leer(L.perfil, null);
  const { data: { session } } = await c.auth.getSession();
  if (!session) return null;
  const { data } = await c.from("perfiles").select("*").eq("id", session.user.id).maybeSingle();
  return data;
}

export async function registrarComunidad({ nombre, celular, comunidad, distrito }) {
  const c = nube();
  if (!c) { const p = { id: leer(L.perfil, {})?.id || uid(), rol: "comunidad", nombre, celular, comunidad, distrito }; escribir(L.perfil, p); return p; }
  let { data: { session } } = await c.auth.getSession();
  if (!session) { const r = await c.auth.signInAnonymously(); if (r.error) fallo(r.error); session = r.data.session; }
  const p = { id: session.user.id, rol: "comunidad", nombre, celular, comunidad, distrito };
  const { data, error } = await c.from("perfiles").upsert(p).select().single();
  if (error) fallo(error);
  return data;
}

export async function salirComunidad() {
  const c = nube(); if (c) await c.auth.signOut(); localStorage.removeItem(L.perfil);
}

// rep: { distrito, comunidad, tipo, severidad, cultivo, descripcion, lat, lon, pide_apoyo, personas, tmin_qasa, nivel_qasa }
export async function enviarReporte(rep, foto) {
  if (typeof navigator !== "undefined" && !navigator.onLine && modo() === "nube") {
    const cola = leer(L.cola, []);
    cola.push({ rep, foto: foto ? await aDataURL(foto) : null, t: Date.now() });
    escribir(L.cola, cola);
    return { enCola: true };
  }
  return await subir(rep, foto);
}

async function subir(rep, foto) {
  const c = nube();
  if (!c) {
    const yo = leer(L.perfil, {}) || {};
    const r = { ...rep, id: uid(), autor: yo.id, nombre: yo.nombre, celular: yo.celular, foto: foto ? await aDataURL(foto) : null, estado: "nuevo", confirmaciones: 0,
      creado: new Date().toISOString(), fecha_evento: new Date().toISOString().slice(0, 10) };
    const todos = leer(L.reportes, []); todos.unshift(r);
    try { escribir(L.reportes, todos); } catch { r.foto = null; todos[0] = r; escribir(L.reportes, todos); }   // si no entra la foto en el equipo
    return r;
  }
  const { data: { session } } = await c.auth.getSession();
  let ruta = null;
  if (foto) {
    ruta = `${session.user.id}/${Date.now()}.jpg`;
    const up = await c.storage.from("evidencias").upload(ruta, foto, { contentType: "image/jpeg" });
    if (up.error) fallo(up.error);
  }
  let fila = { ...rep, foto: ruta };
  if (!fila.otros?.length) delete fila.otros;
  if (!ruta) delete fila.foto_publica;
  if (!fila.nombre_publico) delete fila.nombre_publico;
  let { data, error } = await c.from("reportes").insert(fila).select().single();
  // Si la base aún no tiene alguna columna nueva (falta correr un .sql de supabase/), se envía igual sin ella.
  // Los tipos extra ("otros") pasan al final de la descripción para no perderlos.
  for (let i = 0; i < 3 && error; i++) {
    const col = ["otros", "foto_publica", "nombre_publico"].find((k) => k in fila && (error.message || "").includes(k));
    if (!col) break;
    const { [col]: quitado, ...resto } = fila;
    if (col === "otros") {
      const extra = quitado.map((id) => TIPOS.find((x) => x.id === id)?.t || id).join(", ");
      resto.descripcion = [resto.descripcion, `(También: ${extra})`].filter(Boolean).join(" ");
    }
    fila = resto;
    ({ data, error } = await c.from("reportes").insert(fila).select().single());
  }
  if (error) fallo(error);
  return data;
}

// Envía lo que quedó en cola sin señal. Devuelve cuántos se enviaron.
export async function vaciarCola() {
  const cola = leer(L.cola, []); if (!cola.length || !navigator.onLine) return 0;
  const quedan = []; let n = 0;
  for (const it of cola) {
    try { const blob = it.foto ? await (await fetch(it.foto)).blob() : null; await subir(it.rep, blob); n++; } catch { quedan.push(it); }
  }
  escribir(L.cola, quedan); return n;
}
export const enCola = () => (typeof window === "undefined" ? 0 : leer(L.cola, []).length);

export async function misReportes() {
  const c = nube();
  if (!c) { const yo = leer(L.perfil, {})?.id; return leer(L.reportes, []).filter((r) => r.autor === yo); }
  const { data: { session } } = await c.auth.getSession(); if (!session) return [];
  const { data, error } = await c.from("reportes").select("*").eq("autor", session.user.id).order("creado", { ascending: false }).limit(50);
  if (error) fallo(error); return data;
}

// Alerta comunitaria: reportes recientes de la zona, sin datos personales
export async function alertasComunidad(distrito) {
  const c = nube();
  if (!c) {
    const lim = Date.now() - 15 * 864e5;
    return leer(L.reportes, []).filter((r) => (!distrito || r.distrito === distrito) && new Date(r.creado) > lim)
      .map(({ nombre, celular, foto, autor, ...r }) => ({ ...r, foto_vecinos: r.foto_publica ? foto : null }));
  }
  let q = c.from("reportes_publicos").select("*").order("creado", { ascending: false }).limit(100);
  if (distrito) q = q.eq("distrito", distrito);
  const { data, error } = await q; if (error) fallo(error); return data;
}

// Resumen de la comunidad por distrito, tipo, lo afectado y mes (sin datos personales).
// Usa la vista resumen_comunidad (todo el historial); si aún no existe, resume los últimos 15 días públicos.
export async function resumenComunidad() {
  const c = nube();
  if (!c) return { filas: resumir(leer(L.reportes, [])), completo: true };
  const v = await c.from("resumen_comunidad").select("*").limit(5000);
  if (!v.error) return { filas: v.data, completo: true };
  const r = await c.from("reportes_publicos").select("*").limit(1000);
  if (r.error) fallo(r.error);
  return { filas: resumir(r.data), completo: false };
}

export async function confirmarReporte(id) {
  const c = nube();
  if (!c) { const t = leer(L.reportes, []); const r = t.find((x) => x.id === id); if (r) r.confirmaciones = (r.confirmaciones || 0) + 1; escribir(L.reportes, t); return; }
  // Quien solo consulta también puede confirmar: se abre una sesión anónima del teléfono, sin pedir datos.
  const { data: { session } } = await c.auth.getSession();
  if (!session) { const r = await c.auth.signInAnonymously(); if (r.error) fallo(r.error); }
  const { error } = await c.rpc("confirmar_reporte", { p_id: id }); if (error) fallo(error);
}

// ══════════ Contactos de emergencia (públicos) ══════════
export async function contactos(distrito) {
  const c = nube();
  if (!c) return leer(L.contactos, []).filter((x) => x.distrito === distrito);
  const { data, error } = await c.from("contactos").select("*").eq("distrito", distrito).order("tipo"); if (error) fallo(error); return data;
}
export async function guardarContacto(ct) {
  const c = nube(), fila = { ...ct, actualizado: new Date().toISOString() };
  if (!c) { const t = leer(L.contactos, []); const i = t.findIndex((x) => x.id === ct.id); if (i >= 0) t[i] = fila; else t.push({ ...fila, id: uid() }); escribir(L.contactos, t); return; }
  const { error } = ct.id ? await c.from("contactos").update(fila).eq("id", ct.id) : await c.from("contactos").insert(fila);
  if (error) fallo(error);
}
export async function borrarContacto(id) {
  const c = nube();
  if (!c) { escribir(L.contactos, leer(L.contactos, []).filter((x) => x.id !== id)); return; }
  const { error } = await c.from("contactos").delete().eq("id", id); if (error) fallo(error);
}

// ══════════ Municipalidad ══════════
const CODIGO_LOCAL = "QASA2026";   // solo en modo local; en la nube cada distrito tiene su código

export async function perfilMunicipal() {
  const c = nube();
  if (!c) return leer(L.muni, null);
  const { data: { session } } = await c.auth.getSession();
  if (!session || session.user.is_anonymous) return null;
  const { data } = await c.from("perfiles").select("*").eq("id", session.user.id).maybeSingle();
  return data?.rol === "municipal" ? data : null;
}

export async function ingresarMunicipal(correo, clave) {
  const c = nube();
  if (!c) { const p = leer(L.muni, null); if (p && p.correo === correo) return p; fallo("En este equipo no hay una cuenta con ese correo. Crea una con el código de tu distrito."); }
  const { error } = await c.auth.signInWithPassword({ email: correo, password: clave });
  if (error) fallo(error.message.includes("Invalid") ? "Correo o contraseña incorrectos." : error);
  const p = await perfilMunicipal(); if (!p) fallo("Esta cuenta aún no está activada para una municipalidad.");
  return p;
}

export async function crearCuentaMunicipal({ correo, clave, codigo, nombre, cargo, distrito }) {
  const c = nube();
  if (!c) {
    if (codigo.replace(/[\s-]/g, "").toUpperCase() !== CODIGO_LOCAL) fallo(`Código no válido. En el modo de prueba usa ${CODIGO_LOCAL}.`);
    const p = { id: uid(), rol: "municipal", correo, nombre, cargo, distrito }; escribir(L.muni, p); return p;
  }
  const { data: { session } } = await c.auth.getSession();
  if (session?.user?.is_anonymous) await c.auth.signOut();
  const r = await c.auth.signUp({ email: correo, password: clave });
  if (r.error) fallo(r.error);
  if (!r.data.session) fallo("Revisa tu correo para confirmar la cuenta y luego ingresa.");
  const { error } = await c.rpc("activar_municipal", { p_codigo: codigo.replace(/[\s-]/g, ""), p_nombre: nombre, p_cargo: cargo });
  if (error) fallo(error.message.includes("Código") ? "Código no válido." : error);
  return await perfilMunicipal();
}

export async function salirMunicipal() { const c = nube(); if (c) await c.auth.signOut(); else localStorage.removeItem(L.muni); }

export async function reportesDistrito(distrito) {
  const c = nube();
  if (!c) return leer(L.reportes, []).filter((r) => r.distrito === distrito);
  const { data, error } = await c.from("reportes").select("*, perfiles(nombre, celular)").eq("distrito", distrito)
    .order("creado", { ascending: false }).limit(300);
  if (error) {   // si la relación con perfiles no está disponible, sin nombres
    const r2 = await c.from("reportes").select("*").eq("distrito", distrito).order("creado", { ascending: false }).limit(300);
    if (r2.error) fallo(r2.error); return r2.data;
  }
  return data.map((r) => ({ ...r, nombre: r.perfiles?.nombre, celular: r.perfiles?.celular }));
}

export async function actualizarReporte(id, cambios) {
  const c = nube();
  if (!c) { const t = leer(L.reportes, []); const r = t.find((x) => x.id === id); Object.assign(r, cambios); escribir(L.reportes, t); return; }
  const { error } = await c.from("reportes").update(cambios).eq("id", id); if (error) fallo(error);
}

export async function urlFoto(ruta) {
  if (!ruta) return null;
  if (ruta.startsWith("data:")) return ruta;
  const c = nube(); if (!c) return null;
  const { data } = await c.storage.from("evidencias").createSignedUrl(ruta, 3600);
  return data?.signedUrl || null;
}
