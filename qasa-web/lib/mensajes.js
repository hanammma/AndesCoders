// Mensajes de WhatsApp. Sin emojis: WhatsApp Web los rompe (sale "�") cuando llegan por un enlace wa.me.
// Se usa el formato propio de WhatsApp: *negrita*, _cursiva_ y viñetas "•".
import { NIVELES, f1, horaLima, fechaLima } from "./motor";
import { APOYO_MUNICIPAL } from "./consejos";

const limpio = (s) => s.replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/m\.\./g, "m.").replace(/[   ]/g, " ").replace(/\u2212/g, "-");
// api.whatsapp.com conserva los saltos de línea; wa.me pasa por una redirección que en WhatsApp Web los pierde.
export const textoLimpio = (txt) => limpio(txt);
export const enlaceWhatsApp = (txt) => "https://api.whatsapp.com/send?text=" + encodeURIComponent(limpio(txt));

export function fechaNoche(R) {
  return R.ejemplo ? "noche del 1 al 2 de agosto de 2024 (ejemplo)" : `noche del ${fechaLima(R.horas[0])}`;
}

const MARCA = ["SIN RIESGO", "HELADA LEVE", "HELADA MODERADA", "HELADA FUERTE"];

export function textoMunicipal(R, filas, ambito, url) {
  const max = filas.reduce((m, f) => Math.max(m, f.nivel), 0);
  const fecha = fechaNoche(R).replace(/^noche del /, "");
  const L = ["*QASA · ALERTA DE HELADA*", `_${fecha[0].toUpperCase() + fecha.slice(1)}, de 6 p. m. a 7 a. m._`, `_${ambito}_`, ""];
  if (max === 0) {
    L.push("*SIN HELADA ESTA NOCHE*", "Mínimas sobre 3 °C en las chacras de todos los pueblos.", "Monitoreo normal.", "");
  } else {
    for (const n of [3, 2, 1]) {
      const g = filas.filter((f) => f.nivel === n);
      if (!g.length) continue;
      L.push(`*${MARCA[n]}* (${NIVELES[n].rango})`);
      g.slice(0, 12).forEach((f) => L.push(`• ${f.n}: *${f1(f.k.tmin)} °C* a las ${horaLima(f.k.hora)}`));
      if (g.length > 12) L.push(`• y ${g.length - 12} pueblos más`);
      L.push("");
    }
    const sin = filas.filter((f) => f.nivel === 0).length;
    if (sin) L.push(`_Otros ${sin} pueblo${sin > 1 ? "s" : ""} sin riesgo._`, "");

    L.push("*HOY EN LA TARDE*",
      "1. Regar ligero de 3 a 5 p. m.",
      ...(max >= 2 ? ["2. Cubrir plantas pequeñas o en flor (paja, costales, plástico).", "3. Aporcar papa, oca y olluco."] : []),
      `${max >= 2 ? 4 : 2}. Guardar crías y cuyes bajo techo, con paja seca.`,
      ...(max >= 3 ? ["5. Cosechar lo que ya esté listo."] : []), "");
    L.push("*EN LA MADRUGADA*",
      "1. Abrigar a niños, mayores y enfermos.",
      "2. Si hay brasero dentro de casa, dejar ventilación.",
      "3. No sacudir plantas con escarcha.", "");
    L.push("*MAÑANA*",
      "1. Esperar 2 o 3 días antes de dar la chacra por perdida.",
      "2. Reportar daños a la municipalidad.", "");
  }
  L.push("*Municipalidad:* " + APOYO_MUNICIPAL[max], "");
  if (url) L.push("Mapa por pueblo:", url, "");
  L.push("_Qasa · pronóstico 3 km con IA. Consejos generales; valídelos con la Agencia Agraria._");
  return L.join("\n");
}

// Mensaje del agricultor o pastor: su zona, qué hacer hoy y en la madrugada.
export function textoZona({ pueblo, titulo, nivel, tmin, hora, R, tarde = [], madrugada = [], despues = [], url }) {
  const fecha = fechaNoche(R).replace(/^noche del /, "");
  const num = (xs) => xs.map((x, i) => `${i + 1}. ${x}`);
  const L = [`*QASA · ${pueblo.toUpperCase()}*`, `_${fecha[0].toUpperCase() + fecha.slice(1)}_`, "",
    `*${MARCA[nivel]}* para ${titulo}`, `Mínima de *${f1(tmin)} °C* hacia las ${hora}.`, ""];
  if (tarde.length) L.push("*QUÉ HACER HOY*", ...num(tarde), "");
  if (madrugada.length) L.push("*EN LA MADRUGADA*", ...num(madrugada), "");
  if (despues.length) L.push("*SI YA HELÓ*", ...num(despues), "");
  if (url) L.push("Ver mi zona:", url, "");
  L.push("_Qasa · consejos generales; valídelos con la Agencia Agraria._");
  return L.join("\n");
}

// Dirección pública de Qasa: los enlaces de WhatsApp y de los PDF siempre apuntan aquí,
// aunque se generen desde localhost o desde una vista previa de Vercel.
export const SITIO = (process.env.NEXT_PUBLIC_SITIO || "https://qasa-ac.vercel.app").replace(/\/$/, "");
