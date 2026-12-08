// Catálogos de la plataforma comunitaria
export const TIPOS = [
  { id: "helada", t: "Helada", qu: "Qasa", d: "Escarcha o plantas quemadas", dqu: "Yuraq qasa, chakra rupashqa", ico: "escarcha" },
  { id: "dano_cultivo", t: "Daño en cultivo", qu: "Chakra waqllishqa", d: "Papa, oca, maíz, haba…", dqu: "Papa, oqa, sara, hawas…", ico: "papa" },
  { id: "animales", t: "Animales afectados", qu: "Uywakuna nanaq", d: "Crías débiles, enfermas o muertas", dqu: "Uywa wawakuna qeshyaq o wanushqa", ico: "alpaca" },
  { id: "granizo", t: "Granizo", qu: "Chikchi", d: "Granizada sobre la chacra", dqu: "Chakrachaw chikchi", ico: "granizo" },
  { id: "nevada", t: "Nevada", qu: "Riti", d: "Nieve en pastos o caminos", dqu: "Qachuchaw o naanchaw riti", ico: "nevada" },
  { id: "senal", t: "Señal que conozco", qu: "Reqishqaa señal", d: "Cielo, viento, animales o plantas que anuncian frío", dqu: "Syelu, wayra, uywa o yura chiri shamunanta willan", ico: "luna" },
  { id: "apoyo", t: "Necesito apoyo", qu: "Yanapakuyta munaa", d: "Pedir ayuda a la municipalidad", dqu: "Municipalidadta yanapakuy mañakuy", ico: "campana" },
];
export const tipoDe = (id) => TIPOS.find((x) => x.id === id) || TIPOS[0];
export const SEVERIDAD = [
  { n: 1, t: "Poco", qu: "Ichiklla", d: "algunas plantas o animales", dqu: "wakin yurakuna o uywakuna", color: "#f2c230" },
  { n: 2, t: "Regular", qu: "Chawpi", d: "una parte de la chacra o del rebaño", dqu: "chakrapa o uywakunapa chawpin", color: "#f08a24" },
  { n: 3, t: "Mucho", qu: "Achka", d: "casi todo se perdió", dqu: "ichanqa llapan ushakarqan", color: "#d62839" },
];
export const ESTADOS = {
  nuevo: { t: "Nuevo", qu: "Musuq", color: "#2a7fbf", fondo: "#e3f0fb" },
  en_atencion: { t: "En atención", qu: "Rikachikaykan", color: "#b26b00", fondo: "#fdf0d9" },
  atendido: { t: "Atendido", qu: "Rikachikurqanna", color: "#1f7a3a", fondo: "#e1f3e5" },
};
export const CONTACTO_QU = { "Centro de salud": "Hampina wasi", "Policía": "Policía", "Radio local": "Markapa radion", "Otro": "Huk" };
export const TIPOS_CONTACTO = ["COE / Defensa Civil", "Centro de salud", "Agencia Agraria", "Policía", "Bomberos", "Radio local", "Teniente gobernador", "Otro"];
// Números nacionales de emergencia del Perú
export const NACIONALES = [
  { tipo: "Defensa Civil (INDECI)", telefono: "115" },
  { tipo: "SAMU · ambulancia", telefono: "106" },
  { tipo: "Policía", telefono: "105" },
  { tipo: "Bomberos", telefono: "116" },
];
export const fechaCorta = (iso) => new Date(iso).toLocaleString("es-PE", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// Último pronóstico visto por el usuario para su pueblo (se adjunta al reporte para validar el modelo)
export function guardarPronostico(p) { try { localStorage.setItem("qasa_ultimo_pronostico", JSON.stringify({ ...p, t: Date.now() })); } catch { /* */ } }
export function ultimoPronostico(pueblo) {
  try { const p = JSON.parse(localStorage.getItem("qasa_ultimo_pronostico")); return p && p.pueblo === pueblo && Date.now() - p.t < 36 * 3600e3 && !p.ejemplo ? p : null; } catch { return null; }
}

// Todos los tipos que marcó un reporte (el principal y los demás).
export const tiposDe = (r) => [r.tipo, ...(r.otros || [])].filter((x, i, a) => x && a.indexOf(x) === i);

// Lo afectado, agrupado desde el texto libre (igual que la vista resumen_comunidad de Supabase).
export const AFECTADOS = {
  papa: { t: "Papa", qu: "Papa", ico: "papa" }, oca: { t: "Oca", qu: "Uqa", ico: "oca" }, olluco: { t: "Olluco", qu: "Ulluku", ico: "olluco" },
  haba: { t: "Haba", qu: "Hawas", ico: "haba" }, quinua: { t: "Quinua", qu: "Kinwa", ico: "quinua" }, maiz: { t: "Maíz", qu: "Sara", ico: "maiz" },
  alpaca: { t: "Alpacas y llamas", qu: "Paqukuna, llamakuna", ico: "alpaca" }, oveja: { t: "Ovejas", qu: "Uushakuna", ico: "oveja" },
  vaca: { t: "Vacas", qu: "Waakakuna", ico: "vaca" }, cuy: { t: "Cuyes y gallinas", qu: "Quwikuna, wallpakuna", ico: "cuy" },
  pasto: { t: "Pastos", qu: "Qachukuna", ico: "escarcha" }, otro: { t: "Otros", qu: "Hukkuna", ico: "reporte" },
};
const PATRONES = [["papa", /papa/i], ["oca", /\b(oca|oqa|uqa)/i], ["olluco", /ollu|ullu/i], ["haba", /haba|hawas/i], ["quinua", /quinu|kinw/i],
  ["maiz", /ma[ií]z|\bsara/i], ["alpaca", /alpaca|llama|paqu/i], ["oveja", /oveja|uusha|carner/i], ["vaca", /vaca|toro|ganado|waaka/i],
  ["cuy", /cuy|gallina|quwi|wallpa/i], ["pasto", /pasto|qachu|forraje|ichu/i]];
export const afectadoDe = (txt) => (!txt || !txt.trim() ? null : (PATRONES.find(([, re]) => re.test(txt)) || ["otro"])[0]);

// Convierte reportes sueltos en filas de resumen { distrito, tipo, principal, afectado, mes, n }.
// "principal" marca una fila por reporte: sirve para contar reportes, cultivos y meses sin repetir.
export function resumir(reportes) {
  const m = new Map();
  for (const r of reportes) for (const tipo of tiposDe(r)) {
    const f = { distrito: r.distrito, tipo, principal: tipo === r.tipo, afectado: afectadoDe(r.cultivo), mes: (r.fecha_evento || r.creado || "").slice(0, 7) + "-01" };
    const k = `${f.distrito}|${f.tipo}|${f.afectado}|${f.mes}`;
    m.set(k, { ...f, n: (m.get(k)?.n || 0) + 1 });
  }
  return [...m.values()];
}

// "Helada + Granizo" en el idioma elegido (t = traductor de useT).
export const nombresTipos = (r, t) => tiposDe(r).map((id) => { const x = tipoDe(id); return t(x.t, x.qu); }).join(" + ");
