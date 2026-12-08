// Mensajes de WhatsApp. Sin emojis: WhatsApp Web los rompe (sale "�") cuando llegan por un enlace wa.me.
// Se usa el formato propio de WhatsApp: *negrita*, _cursiva_ y viñetas "•".
import { NIVELES, f1, horaLima, fechaLima } from "./motor";
import { APOYO_MUNICIPAL } from "./consejos";

const limpio = (s) => s.replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/m\.\./g, "m.").replace(/[   ]/g, " ").replace(/\u2212/g, "-");
export const enlaceWhatsApp = (txt) => "https://wa.me/?text=" + encodeURIComponent(limpio(txt));

export function fechaNoche(R) {
  return R.ejemplo ? "noche del 1 al 2 de agosto de 2024 (ejemplo)" : `noche del ${fechaLima(R.horas[0])}`;
}

const MARCA = ["SIN RIESGO", "HELADA LEVE", "HELADA MODERADA", "HELADA FUERTE"];

export function textoMunicipal(R, filas, ambito, url) {
  const max = filas.reduce((m, f) => Math.max(m, f.nivel), 0);
  const L = [`*QASA · ALERTA DE HELADA*`, `_${fechaNoche(R)} · de 6 p. m. a 7 a. m._`, `Zona: ${ambito}`, ""];
  if (max === 0) {
    L.push("*Sin helada en las zonas de cultivo esta noche.*", "Mínimas sobre 3 °C en todos los pueblos. Monitoreo normal.", "");
  } else {
    for (const n of [3, 2, 1]) {
      const g = filas.filter((f) => f.nivel === n);
      if (!g.length) continue;
      L.push(`*${MARCA[n]}* (mínima ${NIVELES[n].rango})`);
      g.forEach((f) => L.push(`• ${f.n}: ${f1(f.k.tmin)} °C a las ${horaLima(f.k.hora)}`));
      L.push("");
    }
    const sin = filas.filter((f) => f.nivel === 0).length;
    if (sin) L.push(`_${sin} pueblo${sin > 1 ? "s" : ""} más sin riesgo._`, "");

    L.push("*HOY EN LA TARDE (antes de las 6 p. m.)*",
      "• Regar ligero entre las 3 y las 5 p. m.: el suelo húmedo guarda calor y lo suelta en la noche.");
    if (max >= 2) L.push("• Cubrir plantas pequeñas o en flor con paja, costales, mantas o plástico antes de que oscurezca.",
      "• Aporcar papa, oca y olluco: la tierra protege brotes y tubérculos.");
    if (max >= 3) L.push("• Cosechar hoy lo que ya esté listo.");
    L.push("• Guardar crías, animales débiles y cuyes en corrales techados, con paja seca en el piso.", "");

    L.push("*EN LA MADRUGADA (4 a 7 a. m.)*",
      "• Es la hora más fría: abrigar a niños, adultos mayores y enfermos.",
      "• Si se usa brasero o fogón dentro de la casa, dejar ventilación: el humo encerrado intoxica.",
      "• No tocar ni sacudir las plantas con escarcha; quitar plásticos cuando caliente el sol.", "");

    L.push("*MAÑANA*",
      "• Esperar 2 o 3 días antes de dar la chacra por perdida: muchas plantas rebrotan.",
      "• Si se perdió más de la mitad, avisar a la municipalidad o a la Agencia Agraria para registrar daños.",
      "• Romper el hielo de los bebederos y revisar a las crías.", "");
  }
  L.push(`*Apoyo municipal:* ${APOYO_MUNICIPAL[max]}`, "");
  if (url) L.push(`Mapa y detalle por pueblo: ${url}`);
  L.push("_Qasa: pronóstico de 3 km con IA (Andes Coders). Consejos generales: valídelos con la Agencia Agraria._");
  return L.join("\n");
}

// Mensaje del agricultor o pastor: su zona, qué hacer hoy y en la madrugada.
export function textoZona({ pueblo, titulo, nivel, tmin, hora, R, tarde = [], madrugada = [], despues = [], url }) {
  const L = [`*QASA · ${pueblo.toUpperCase()}*`, `_${fechaNoche(R)}_`, "",
    `*${MARCA[nivel]}* para ${titulo}`, `Mínima de *${f1(tmin)} °C* hacia las ${hora}.`, ""];
  if (tarde.length) { L.push("*QUÉ HACER HOY*"); tarde.forEach((s) => L.push(`• ${s}`)); L.push(""); }
  if (madrugada.length) { L.push("*EN LA MADRUGADA*"); madrugada.forEach((s) => L.push(`• ${s}`)); L.push(""); }
  if (despues.length) { L.push("*SI YA HELÓ*"); despues.forEach((s) => L.push(`• ${s}`)); L.push(""); }
  if (url) L.push(`Ver mi zona: ${url}`);
  L.push("_Qasa · consejos generales; valídelos con la Agencia Agraria._");
  return L.join("\n");
}
