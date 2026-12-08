// Prueba la base de Supabase de punta a punta, sin navegador.
// Uso (desde qasa-web):  node --env-file=.env.local scripts/probar-supabase.mjs
import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL, CLAVE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!URL || !CLAVE) { console.error("Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local"); process.exit(1); }
const nuevo = () => createClient(URL, CLAVE, { auth: { persistSession: false } });
let fallas = 0;
const paso = async (t, fn) => { try { const r = await fn(); console.log("OK   ", t, r ?? ""); return r; } catch (e) { fallas++; console.log("FALLA", t, "->", e.message || e); } };
const ok = ({ data, error }) => { if (error) throw error; return data; };

const pub = nuevo();
await paso("Distritos cargados", async () => `${ok(await pub.from("distritos").select("nombre")).length} distritos`);

const agri = nuevo();
const uid = await paso("Ingreso anónimo (agricultor)", async () => ok(await agri.auth.signInAnonymously()).user.id);
await paso("Crear perfil de comunidad", async () => { ok(await agri.from("perfiles").upsert({ id: uid, rol: "comunidad", nombre: "Prueba Qasa", celular: "999999999", comunidad: "Shilla", distrito: "Carhuaz" })); });
await paso("Un agricultor NO puede volverse municipal", async () => {
  const { error } = await agri.from("perfiles").update({ rol: "municipal" }).eq("id", uid);
  const { data } = await agri.from("perfiles").select("rol").eq("id", uid).single();
  if (data.rol !== "comunidad") throw new Error("¡cambió su rol! revisar políticas"); return error ? "bloqueado" : "sin cambios";
});
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const ruta = `${uid}/prueba.png`;
await paso("Subir foto de evidencia", async () => { ok(await agri.storage.from("evidencias").upload(ruta, png, { contentType: "image/png", upsert: true })); });
const rep = await paso("Enviar reporte", async () => ok(await agri.from("reportes").insert({ distrito: "Carhuaz", comunidad: "Shilla", tipo: "helada", severidad: 2, descripcion: "PRUEBA automática, se puede borrar", lat: -9.28, lon: -77.64, pide_apoyo: true, personas: 2, foto: ruta, tmin_qasa: 1.2, nivel_qasa: 1 }).select().single()).id);
await paso("Ver mis reportes", async () => `${ok(await agri.from("reportes").select("id").eq("autor", uid)).length} reporte(s)`);
await paso("Alerta comunitaria (vista pública sin datos personales)", async () => {
  const d = ok(await pub.from("reportes_publicos").select("*").eq("id", rep)); if (!d.length) throw new Error("no aparece");
  if ("autor" in d[0] || "foto" in d[0]) throw new Error("¡la vista expone datos personales!"); return "sin nombre, celular ni foto";
});
await paso("Un visitante sin sesión NO ve reportes completos", async () => { const d = ok(await pub.from("reportes").select("id")); if (d.length) throw new Error(`ve ${d.length}`); return "0 visibles"; });
await paso("Yo también lo vi", async () => { ok(await agri.rpc("confirmar_reporte", { p_id: rep })); });

const codigo = process.env.CODIGO_CARHUAZ;
if (codigo) {
  const muni = nuevo(); const correo = `prueba.${Date.now()}@qasa-prueba.pe`;
  await paso("Crear cuenta municipal", async () => { const d = ok(await muni.auth.signUp({ email: correo, password: "prueba-qasa-123" })); if (!d.session) throw new Error("pide confirmar correo: desactiva 'Confirm email' en Authentication > Sign In / Providers > Email"); });
  await paso("Activar con el código de Carhuaz", async () => ok(await muni.rpc("activar_municipal", { p_codigo: codigo, p_nombre: "Municipal de prueba", p_cargo: "Prueba" })));
  await paso("Municipal ve el reporte con nombre y celular", async () => { const d = ok(await muni.from("reportes").select("*, perfiles(nombre, celular)").eq("id", rep).single()); return `${d.perfiles?.nombre} · ${d.perfiles?.celular}`; });
  await paso("Municipal ve la foto", async () => ok(await muni.storage.from("evidencias").createSignedUrl(ruta, 60)).signedUrl ? "enlace firmado" : null);
  await paso("Municipal atiende el caso", async () => { ok(await muni.from("reportes").update({ estado: "en_atencion", nota_municipal: "Prueba" }).eq("id", rep)); });
  await paso("Agricultor ve la respuesta", async () => ok(await agri.from("reportes").select("estado, nota_municipal").eq("id", rep).single()).estado);
  const ct = await paso("Municipal agrega contacto", async () => ok(await muni.from("contactos").insert({ distrito: "Carhuaz", tipo: "Otro", nombre: "PRUEBA", telefono: "000" }).select().single()).id);
  await paso("Contacto visible para todos", async () => { if (!ok(await pub.from("contactos").select("id").eq("id", ct)).length) throw new Error("no visible"); });
  await paso("Municipal NO edita contactos de otro distrito", async () => { const { error } = await muni.from("contactos").insert({ distrito: "Huaraz", tipo: "Otro", nombre: "X", telefono: "0" }); if (!error) throw new Error("¡pudo!"); return "bloqueado"; });
  await paso("Limpiar contacto de prueba", async () => { ok(await muni.from("contactos").delete().eq("id", ct)); });
} else console.log("\n(Para probar también el panel municipal: CODIGO_CARHUAZ=XXXXXXXX node --env-file=.env.local scripts/probar-supabase.mjs)");

console.log(fallas ? `\n${fallas} paso(s) fallaron.` : "\nTodo funciona. El reporte de prueba quedó en la tabla reportes (descripción 'PRUEBA automática'): puedes borrarlo.");
process.exit(fallas ? 1 : 0);
