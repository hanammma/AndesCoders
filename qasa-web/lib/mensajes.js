// Mensajes de WhatsApp, en castellano y runasimi. Usan el formato de WhatsApp (*negrita*, _cursiva_) y emojis
// sencillos: un círculo de color por nivel de helada y un ícono por sección. Se envían por api.whatsapp.com
// (no por wa.me). WhatsApp Web convierte en "�" los emojis que llegan por enlace, así que en computadora el
// enlace va sin emojis; el botón "Copiar mensaje" sí los conserva (pegados en WhatsApp Web se ven bien).
import { NIVELES, f1, horaLima, fechaLima } from "./motor";
import { APOYO_MUNICIPAL } from "./consejos";

const limpio = (s) => s.replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/m\.\./g, "m.").replace(/[   ]/g, " ").replace(/\u2212/g, "-");
// api.whatsapp.com conserva los saltos de línea; wa.me pasa por una redirección que en WhatsApp Web los pierde.
export const textoLimpio = (txt) => limpio(txt);
export const sinEmojis = (txt) => txt.replace(/\p{Extended_Pictographic}\uFE0F?\u20E3?[ ]?/gu, "").replace(/[ \t]+$/gm, "");
export const enlaceWhatsApp = (txt, { emojis = true, cel = "" } = {}) =>
  `https://api.whatsapp.com/send?${cel ? `phone=51${cel}&` : ""}text=` + encodeURIComponent(emojis ? limpio(txt) : sinEmojis(limpio(txt)));
// En el celular los emojis llegan bien; en computadora (WhatsApp Web o de escritorio) no.
export const esCelular = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

export function fechaNoche(R) {
  return R.ejemplo ? "noche del 1 al 2 de agosto de 2024 (ejemplo)" : `noche del ${fechaLima(R.horas[0])}`;
}

const MARCA = ["SIN RIESGO", "HELADA LEVE", "HELADA MODERADA", "HELADA FUERTE"];
const MARCA_QU = ["MANA QASA", "ICHIK QASA", "CHAWPI QASA", "HATUN QASA"];
const BOLA = ["🟢", "🟡", "🟠", "🔴"];
const num = (xs) => xs.map((x, i) => `${i + 1}. ${x}`);
// Une los dos bloques: primero el del idioma de quien envía.
const dos = (es, qu, idioma) => (idioma === "qu" ? [...qu, "", ...es] : [...es, "", ...qu]);

// Acciones clave en runasimi (quechua de Áncash), cortas para el WhatsApp. Deben revisarlas hablantes de la zona.
function accionesQu(nivel, animal) {
  if (nivel <= 0) return ["Imayaqpis rikaykalla."];
  return [
    animal ? "Uywa uñakunata wasiman, kanchaman wichqay, chaki ichuwan." : "Chisyaqpa (3 - 5 p. m.) ichikta qarpay.",
    ...(nivel >= 2 && !animal ? ["Uchuk o tikayaq yurakunata ichuwan, costalwan, plastikowan qatay."] : []),
    "Wamrakunata, machukunata, qishyaqkunata qatay.",
    animal ? "Paqarin, inti lluqsiptinna qachuman qarqoy." : "Qasawan yurakunata ama chaqchuytsu.",
  ];
}

export function textoMunicipal(R, filas, ambito, url, idioma = "es") {
  const max = filas.reduce((m, f) => Math.max(m, f.nivel), 0);
  const fecha = fechaNoche(R).replace(/^noche del /, "");
  const cab = [`${BOLA[max]} *QASA · ALERTA DE HELADA · QASA WILLAKUY*`, `🌙 _${fecha[0].toUpperCase() + fecha.slice(1)}, de 6 p. m. a 7 a. m._`, `📍 _${ambito}_`, ""];
  const L = ["🗣️ *CASTELLANO*"];
  if (max === 0) {
    L.push("🟢 *SIN HELADA ESTA NOCHE*", "Mínimas sobre 3 °C en las chacras de todos los pueblos.", "Monitoreo normal.", "");
  } else {
    for (const n of [3, 2, 1]) {
      const g = filas.filter((f) => f.nivel === n);
      if (!g.length) continue;
      L.push(`${BOLA[n]} *${MARCA[n]}* (${NIVELES[n].rango})`);
      g.slice(0, 12).forEach((f) => L.push(`• ${f.n}: 🌡️ *${f1(f.k.tmin)} °C* · 🕔 ${horaLima(f.k.hora)}`));
      if (g.length > 12) L.push(`• y ${g.length - 12} pueblos más`);
      L.push("");
    }
    const sin = filas.filter((f) => f.nivel === 0).length;
    if (sin) L.push(sin > 1 ? `🟢 _Otros ${sin} pueblos sin riesgo._` : "🟢 _Otro pueblo sin riesgo._", "");

    L.push("🌇 *HOY EN LA TARDE*",
      "1. Regar ligero de 3 a 5 p. m.",
      ...(max >= 2 ? ["2. Cubrir plantas pequeñas o en flor (paja, costales, plástico).", "3. Aporcar papa, oca y olluco."] : []),
      `${max >= 2 ? 4 : 2}. Guardar crías y cuyes bajo techo, con paja seca.`,
      ...(max >= 3 ? ["5. Cosechar lo que ya esté listo."] : []), "");
    L.push("🌙 *EN LA MADRUGADA*",
      "1. Abrigar a niños, mayores y enfermos.",
      "2. Si hay brasero dentro de casa, dejar ventilación.",
      "3. No sacudir plantas con escarcha.", "");
    L.push("☀️ *MAÑANA*",
      "1. Esperar 2 o 3 días antes de dar la chacra por perdida.",
      "2. Reportar daños a la municipalidad.", "");
  }
  L.push("🏛️ *Municipalidad:* " + APOYO_MUNICIPAL[max]);

  // Bloque corto en runasimi: lo esencial.
  const Q = ["🗣️ *RUNASIMICHAW*"];
  if (max === 0) Q.push("🟢 Kanan tsakay manam qasanqatsu. Llapan markakunachaw 3 °C-pita masmi.");
  else {
    for (const n of [3, 2, 1]) {
      const g = filas.filter((f) => f.nivel === n);
      if (g.length) Q.push(`${BOLA[n]} *${MARCA_QU[n]}:* ` + g.slice(0, 8).map((f) => `${f.n} ${f1(f.k.tmin)} °C`).join(", ") + (g.length > 8 ? ` (+${g.length - 8})` : ""));
    }
    Q.push("", "🌇 *Kanan chisyaq ruranapaq:*", ...num(accionesQu(max, false)), "📣 Willakuykunata municipalidadman kachay.");
  }

  const F = [""];
  if (url) F.push("🗺️ Mapa por pueblo / Markakunapa mapan:", url, "");
  F.push("_Qasa · pronóstico 3 km con IA. Consejos generales; valídelos con la Agencia Agraria._");
  return [...cab, ...dos(L, Q, idioma), ...F].join("\n");
}

// Mensaje del agricultor o pastor: su zona, qué hacer hoy y en la madrugada.
export function textoZona({ pueblo, titulo, nivel, tmin, hora, R, tarde = [], madrugada = [], despues = [], url, animal = false, idioma = "es" }) {
  const fecha = fechaNoche(R).replace(/^noche del /, "");
  const cab = [`${BOLA[nivel]} *QASA · ${pueblo.toUpperCase()}*`, `🌙 _${fecha[0].toUpperCase() + fecha.slice(1)}_`, ""];
  const L = ["🗣️ *CASTELLANO*", `${BOLA[nivel]} *${MARCA[nivel]}* para ${titulo}`, `🌡️ Mínima de *${f1(tmin)} °C* · 🕔 hacia las ${hora}`, ""];
  if (tarde.length) L.push("🌇 *QUÉ HACER HOY*", ...num(tarde), "");
  if (madrugada.length) L.push("🌙 *EN LA MADRUGADA*", ...num(madrugada), "");
  if (despues.length) L.push("❄️ *SI YA HELÓ*", ...num(despues), "");
  while (L[L.length - 1] === "") L.pop();
  const Q = ["🗣️ *RUNASIMICHAW*", `${BOLA[nivel]} *${MARCA_QU[nivel]}* kanan tsakay ${pueblo}-chaw.`, `🌡️ Aswan chiri *${f1(tmin)} °C* · 🕔 ${hora} horaman`, "", "🌇 *Ruranapaq:*", ...num(accionesQu(nivel, animal))];
  const F = [""];
  if (url) F.push("🗺️ Ver mi zona / Markaata rikay:", url, "");
  F.push("_Qasa · consejos generales; valídelos con la Agencia Agraria._");
  return [...cab, ...dos(L, Q, idioma), ...F].join("\n");
}

// Dirección pública de Qasa: los enlaces de WhatsApp y de los PDF siempre apuntan aquí,
// aunque se generen desde localhost o desde una vista previa de Vercel.
export const SITIO = (process.env.NEXT_PUBLIC_SITIO || "https://qasa-ac.vercel.app").replace(/\/$/, "");
