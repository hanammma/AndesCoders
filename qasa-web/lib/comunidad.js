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
