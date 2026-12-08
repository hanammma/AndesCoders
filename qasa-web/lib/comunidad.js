// Catálogos de la plataforma comunitaria
export const TIPOS = [
  { id: "helada", t: "Helada", d: "Escarcha o plantas quemadas", ico: "escarcha" },
  { id: "dano_cultivo", t: "Daño en cultivo", d: "Papa, oca, maíz, haba…", ico: "papa" },
  { id: "animales", t: "Animales afectados", d: "Crías débiles, enfermas o muertas", ico: "alpaca" },
  { id: "granizo", t: "Granizo", d: "Granizada sobre la chacra", ico: "granizo" },
  { id: "nevada", t: "Nevada", d: "Nieve en pastos o caminos", ico: "nevada" },
  { id: "senal", t: "Señal que conozco", d: "Cielo, viento, animales o plantas que anuncian frío", ico: "luna" },
  { id: "apoyo", t: "Necesito apoyo", d: "Pedir ayuda a la municipalidad", ico: "campana" },
];
export const tipoDe = (id) => TIPOS.find((x) => x.id === id) || TIPOS[0];
export const SEVERIDAD = [
  { n: 1, t: "Poco", d: "algunas plantas o animales", color: "#f2c230" },
  { n: 2, t: "Regular", d: "una parte de la chacra o del rebaño", color: "#f08a24" },
  { n: 3, t: "Mucho", d: "casi todo se perdió", color: "#d62839" },
];
export const ESTADOS = {
  nuevo: { t: "Nuevo", color: "#2a7fbf", fondo: "#e3f0fb" },
  en_atencion: { t: "En atención", color: "#b26b00", fondo: "#fdf0d9" },
  atendido: { t: "Atendido", color: "#1f7a3a", fondo: "#e1f3e5" },
};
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
