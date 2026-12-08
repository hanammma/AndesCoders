// Cerebro del Asistente Qasa: arma respuestas a partir del pronóstico de la zona (curva hora por hora,
// humedad, viento, altitud, mes) y de una base de conocimiento agronómico general.
// Fuentes de referencia: SENAMHI (avisos de heladas y friaje), INIA y Agencias Agrarias (manejo de cultivos
// andinos), CIP (papa y rancha), FAO (protección contra heladas, 2005). Son prácticas generales; no
// reemplazan a la Agencia Agraria.
import { f1, horaLima, miles } from "./motor";
import { CULTIVOS, ETAPAS, ANIMALES } from "./consejos";

const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// ---------- lo que se puede leer de la noche ----------
export function leerNoche(zona, horas) {
  const curva = zona.curva, n = curva.length;
  const ultima = horas[n - 1];
  const mes = +ultima.slice(4, 6) - 1;
  const bajo = (u) => curva.filter((v) => v <= u).length;
  const cruce = (u) => { const i = curva.findIndex((v) => v <= u); return i < 0 ? null : horaLima(horas[i]); };
  const gfsMin = Math.min(...zona.curvaGFS);
  return {
    tmin: zona.tmin, hora: horaLima(zona.hora), rh: zona.rh, viento: zona.viento, dem: zona.dem,
    mes, nombreMes: MES[mes],
    secaEstacion: mes >= 4 && mes <= 8,                    // may-sep: temporada de heladas
    lluvias: mes >= 10 || mes <= 2,                        // nov-mar: temporada de lluvias
    calma: zona.viento < 2, seca: zona.rh < 70, humeda: zona.rh >= 85,
    bajo, cruce, gfsMin, difGFS: zona.tmin - gfsMin,
    inicio: horaLima(horas[0]), fin: horaLima(ultima),
  };
}

// ¿Helada por radiación (cielo despejado, aire seco y calmo) o con viento?
export function tipoHelada(c) {
  if (c.calma && c.seca) return "radiacion";
  if (!c.calma) return "viento";
  return "mixta";
}

// ---------- respuestas ----------
// Cada respuesta es { titulo?, parrafos: [], lista: [] }.

export function resumenNoche(c) {
  const p = [`La mínima en tu zona será de **${f1(c.tmin)} °C** hacia las **${c.hora}**, con humedad de ${Math.round(c.rh)} % y viento de ${c.viento.toFixed(1)} m/s.`];
  const h0 = c.bajo(0);
  if (h0 > 0) p.push(`Pasará unas **${h0} ${h0 === 1 ? "hora" : "horas"} bajo 0 °C**, desde las ${c.cruce(0)}.`);
  if (Math.abs(c.difGFS) >= 1.5)
    p.push(`El pronóstico global de 27 km marca ${f1(c.gfsMin)} °C: ${c.difGFS > 0 ? "más frío" : "más templado"} que lo que calcula Qasa para tu ladera, porque mezcla en un solo bloque valles y nevados.`);
  const t = tipoHelada(c);
  if (c.tmin <= 3) {
    if (t === "radiacion") p.push("Será una noche **despejada, seca y sin viento**: el suelo pierde calor hacia el cielo y el frío se junta en las hondonadas y el fondo de las quebradas. Las hojas pueden estar 2 a 3 °C más frías que el aire.");
    else if (t === "viento") p.push("Habrá **viento**: mezcla el aire y la helada es más pareja en toda la ladera. El humo y las fogatas sirven poco con viento; mejor cubrir.");
  }
  return { parrafos: p };
}

export function temporada(c, modo) {
  const p = [];
  if (c.secaEstacion) p.push(`Estamos en ${c.nombreMes}, plena temporada de heladas (de mayo a septiembre, con las noches más frías en junio, julio y agosto). Revisa Qasa cada tarde.`);
  else if (c.lluvias) {
    p.push(`Estamos en ${c.nombreMes}, temporada de lluvias: las nubes guardan el calor de noche y las heladas son raras, aunque pueden darse en las partes más altas después de días despejados.`);
    if (modo === "animal") p.push("Es también época de nacimiento de crías de alpaca: el frío **con lluvia** es el mayor peligro para los tuis (hipotermia, neumonía, diarrea).");
    else p.push("Con lluvias, el riesgo principal en la papa es la **rancha** (un hongo): pregúntame por ella si ves manchas en las hojas.");
  } else p.push(`Estamos en ${c.nombreMes}, en el cambio de temporada: pueden venir noches frías después de días despejados.`);
  return { parrafos: p };
}

export function riesgoCultivo(c, id, etapa) {
  const cu = CULTIVOS[id], u = cu.umbral[etapa], et = ETAPAS.find((e) => e.id === etapa).nombre.toLowerCase();
  const margen = c.tmin - u;
  const nivel = margen <= 0 ? 3 : margen <= 2 ? 2 : c.tmin <= 3 ? 1 : 0;
  const p = [];
  if (nivel === 3) p.push(`Tu ${cu.nombre.toLowerCase()} ${et} se daña desde unos **${f1(u)} °C**, y esta noche se espera **${f1(c.tmin)} °C**: hay riesgo alto de daño. Bajará de ese límite a eso de las **${c.cruce(u)}** y se quedará ahí unas ${c.bajo(u)} ${c.bajo(u) === 1 ? "hora" : "horas"}.`);
  else if (nivel === 2) p.push(`Tu ${cu.nombre.toLowerCase()} ${et} se daña desde unos **${f1(u)} °C**; la mínima del aire será de ${f1(c.tmin)} °C, pero en noches despejadas la hoja se enfría 2 o 3 °C más que el aire. Protégela.`);
  else if (nivel === 1) p.push(`La mínima (${f1(c.tmin)} °C) queda por encima del límite de tu ${cu.nombre.toLowerCase()} ${et} (unos ${f1(u)} °C). Riesgo bajo, pero puede haber escarcha en las partes bajas de la chacra.`);
  else p.push(`Esta noche no se espera daño por frío en tu ${cu.nombre.toLowerCase()}: la mínima será de ${f1(c.tmin)} °C y se daña desde unos ${f1(u)} °C.`);
  p.push(cu.nota);
  return { nivel, parrafos: p };
}

export function accionesTarde(c, nivel) {
  const t = tipoHelada(c), L = [];
  if (nivel === 0) {
    L.push("No hace falta proteger esta noche.");
    if (c.lluvias && c.humeda) L.push("Con tanta humedad, revisa si hay manchas de rancha en las hojas (pregúntame por la rancha).");
    else L.push("Aprovecha para tener listos paja, costales o plástico para las noches frías.");
    return { lista: L };
  }
  L.push("Riega ligero entre las 3 y las 5 p. m.: el suelo húmedo guarda más calor del día y lo suelta en la noche. No riegues de noche.");
  if (nivel >= 2) L.push("Cubre las plantas pequeñas o en flor con paja, costales, mantas o plástico **antes de que oscurezca**, sin que el plástico toque las hojas si puedes.");
  if (nivel >= 2) L.push("Aporca las plantas que aún no lo estén: la tierra protege los brotes bajos y los tubérculos.");
  if (nivel >= 3) L.push("Si el cultivo ya está listo o casi, cosecha hoy lo que puedas.");
  if (nivel >= 2 && t === "radiacion") L.push(`Las partes bajas y hondonadas de la chacra serán las más frías: empieza a proteger por ahí.`);
  if (nivel >= 3 && t !== "viento") L.push(`Si tu comunidad lo acostumbra, ten listas fogatas con humo en el borde de la chacra para prenderlas 1 o 2 horas antes de las ${c.hora}, cuidando que no se extiendan.`);
  if (nivel >= 2 && t === "viento") L.push("Con viento el humo se va: no gastes en fogatas, mejor cubre y amarra bien las coberturas.");
  if (nivel >= 3) L.push("Avisa a tus vecinos.");
  return { lista: L };
}

export function accionesMadrugada(c, nivel) {
  if (nivel === 0) return { parrafos: [`Lo más frío será hacia las ${c.hora}, con ${f1(c.tmin)} °C. No hace falta levantarse a revisar.`] };
  const L = [`Lo más frío llega hacia las **${c.hora}**, justo antes de que salga el sol.`];
  if (c.bajo(0) > 0) L.push(`Estará bajo 0 °C desde las ${c.cruce(0)} aproximadamente.`);
  L.push("Si hay escarcha, no toques ni sacudas las plantas: déjalas descongelarse solas.");
  L.push("Si riegas por aspersión, empieza antes de que baje de 0 °C y no pares hasta que se derrita todo el hielo; si paras a medias, daña más.");
  if (nivel >= 3 && tipoHelada(c) !== "viento") L.push("Si preparaste fogatas, préndelas 1 o 2 horas antes de la hora más fría.");
  L.push("Retira los plásticos cuando el sol ya caliente, para que las plantas no se cocinen.");
  return { lista: L };
}

export const DESPUES_HELADA = {
  lista: [
    "Espera 2 o 3 días antes de decidir: lo que se ve negro el primer día a veces rebrota desde abajo.",
    "En papa, oca y olluco, si el tallo sigue verde y firme, la planta suele recuperarse; si está blando y oscuro hasta la base, se perdió.",
    "No cortes el follaje quemado de inmediato. Cuando veas qué rebrota, retira lo muerto.",
    "Un abono foliar puede ayudar al rebrote; pregunta en la Agencia Agraria cuál usar y en qué dosis.",
    "Si se perdió más de la mitad de la chacra, avisa a la municipalidad o a la Agencia Agraria: registran los daños para el apoyo.",
  ],
};

export function rancha(c) {
  const favorable = c.rh >= 85 && c.tmin >= 5;
  return {
    parrafos: [
      "La **rancha** (tizón tardío) es un hongo que ataca a la papa cuando hay **mucha humedad** (hojas mojadas por horas, neblina o lluvia) y temperaturas templadas, más o menos entre 10 y 25 °C. Se extiende muy rápido.",
      favorable
        ? `Esta noche la humedad será de ${Math.round(c.rh)} % y la mínima de ${f1(c.tmin)} °C: condiciones **favorables** para la rancha. Revisa tus plantas mañana.`
        : `Esta noche la humedad será de ${Math.round(c.rh)} %: no es la condición más peligrosa, pero revisa tus plantas después de días de lluvia.`,
    ],
    lista: [
      "Busca manchas oscuras en las hojas, a veces con un borde claro y una pelusa blanca por debajo en las mañanas húmedas.",
      "Saca y entierra lejos las plantas muy atacadas; no las dejes en la chacra.",
      "Aporca alto para proteger los tubérculos.",
      "Los fungicidas funcionan mejor antes de que avance: consulta en la Agencia Agraria o el SENASA cuál usar y cuándo.",
      "Para la próxima campaña, pregunta por variedades con resistencia a la rancha.",
    ],
  };
}

export const GRANIZO = {
  parrafos: [
    "Qasa pronostica temperatura, humedad y viento, pero **no el granizo**: es muy local y difícil de anticipar con un modelo de 3 km.",
    "Para tormentas y granizo, sigue los avisos de SENAMHI (senamhi.gob.pe y su radio) y de la municipalidad.",
  ],
  lista: ["Después de una granizada, espera unos días para ver qué rebrota antes de resembrar.", "Si hubo daño grande, avisa a la Agencia Agraria para el registro."],
};

export const SIEMBRA = {
  parrafos: [
    "En las chacras de secano de la sierra, la siembra grande suele hacerse con las primeras lluvias, entre septiembre y diciembre, para que el cultivo crezca en la temporada húmeda y se coseche antes de las heladas fuertes de junio y julio.",
    "Si siembras temprano con riego, las plantas jóvenes pueden encontrarse con heladas de septiembre u octubre: revisa Qasa en esas semanas.",
  ],
  lista: ["Las partes altas de la ladera suelen helar menos que el fondo de la quebrada en noches despejadas.", "Pregunta en la Agencia Agraria por semilla certificada y variedades para tu altitud."],
};

export function abono() {
  return {
    parrafos: ["Una planta bien nutrida resiste y se recupera mejor del frío, pero el abono **no evita** la helada de esta noche."],
    lista: ["El guano de corral bien descompuesto mejora el suelo y guarda humedad.", "Después de una helada, un abono foliar puede ayudar al rebrote: consulta en la Agencia Agraria cuál y en qué dosis.", "Evita abonar con mucho nitrógeno justo antes de la temporada de heladas: el follaje tierno se quema más."],
  };
}

export function animales(c, id) {
  const a = ANIMALES[id], n = c.tmin < -3 ? 3 : c.tmin <= 0 ? 2 : c.tmin <= 3 ? 1 : 0;
  const L = [...a.acciones[n]];
  if (c.lluvias && (id === "alpaca" || id === "oveja")) L.push("Con lluvia, que las crías duerman bajo techo y secas: el frío mojado es lo que más las enferma.");
  if (!c.calma && n >= 1) L.push(`Habrá viento (${c.viento.toFixed(1)} m/s): cierra el lado del cobertizo que da al viento.`);
  return { nivel: n, parrafos: [`En los pastizales altos (${miles(c.dem)} m) la mínima será de **${f1(c.tmin)} °C** hacia las ${c.hora}.`], lista: L };
}

// ---------- preguntas escritas ----------
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const TEMAS = [
  ["rancha", /rancha|hongo|mancha|tizon|pelusa|fungicida/],
  ["granizo", /graniz|tormenta|rayo/],
  ["despues", /ya helo|helo|quem|negr|dano|danad|marchit|perdi|se murio|recuper/],
  ["madrugada", /madrugada|amanec|manana temprano|aspersi|escarcha/],
  ["humo", /humo|fogat|quema|fuego/],
  ["riego", /rieg|regar|agua/],
  ["cubrir", /cubr|tapar|tapo|plastic|paja|manta|costal/],
  ["cosecha", /cosech/],
  ["siembra", /siembr|sembr|semilla/],
  ["abono", /abon|fertiliz|guano|foliar/],
  ["animal", /alpaca|llama|oveja|vaca|cuy|gallina|ganado|cria|tui|animal|cordero|ternero/],
  ["hora", /hora|cuando|a que hora|frio|temperatura|minima|grados|helara|helada/],
];
export function entenderPregunta(texto) {
  const t = norm(texto);
  const cultivo = Object.keys(CULTIVOS).find((k) => t.includes(norm(CULTIVOS[k].nombre)));
  const animal = /alpaca|llama/.test(t) ? "alpaca" : /oveja|cordero/.test(t) ? "oveja" : /vaca|ternero|ganado/.test(t) ? "vaca" : /cuy|gallina/.test(t) ? "cuy" : null;
  const tema = (TEMAS.find(([, re]) => re.test(t)) || [null])[0];
  return { tema, cultivo, animal };
}

export function responderTema(tema, c, ctx) {
  const nivel = ctx.nivel ?? (c.tmin <= 0 ? 2 : c.tmin <= 3 ? 1 : 0);
  switch (tema) {
    case "rancha": return rancha(c);
    case "granizo": return GRANIZO;
    case "despues": return DESPUES_HELADA;
    case "madrugada": return accionesMadrugada(c, nivel);
    case "siembra": return SIEMBRA;
    case "abono": return abono();
    case "hora": return resumenNoche(c);
    case "cosecha": return { parrafos: [nivel >= 3 ? "Con este frío, si el cultivo está listo o casi listo, **cosecha hoy**: el tubérculo o grano maduro aguanta, pero la planta en pie se pierde." : "Esta noche no hace falta adelantar la cosecha por el frío."], lista: ["Guarda la cosecha en un lugar seco y ventilado, sin que le dé la helada directa.", "La papa expuesta a la helada en la chacra se arruga y se pudre en el almacén."] };
    case "riego": return { parrafos: [nivel >= 1 ? "Sí conviene regar esta tarde, entre las 3 y las 5 p. m." : "Esta noche no hace falta regar por el frío."], lista: ["El suelo húmedo guarda más calor del día y lo suelta en la noche.", "No riegues de noche ni de madrugada con agua por gravedad: enfría más.", "La aspersión de madrugada sí protege, pero solo si no se corta hasta que se derrita el hielo."] };
    case "cubrir": return { parrafos: [nivel >= 2 ? "Sí, cubre esta tarde antes de que oscurezca." : "Esta noche no hace falta cubrir."], lista: ["Sirven paja, costales, mantas viejas o plástico; mejor si no tocan las hojas.", "Cubre primero las plantas pequeñas, las que están en flor y las de las partes bajas.", "Destapa en la mañana cuando el sol ya caliente."] };
    case "humo": return tipoHelada(c) === "viento"
      ? { parrafos: ["Esta noche habrá viento: el humo se dispersa y casi no protege. Mejor riega por la tarde y cubre."] }
      : { parrafos: ["El humo y las fogatas ayudan un poco en noches **despejadas y sin viento**: el humo frena la pérdida de calor del suelo.", `Prende 1 o 2 horas antes de lo más frío (hacia las ${c.hora}), en el borde de la chacra del lado de donde viene el aire, y cuida que el fuego no pase a los pastos.`], lista: ["No quemes llantas ni plásticos: el humo es tóxico.", "Coordina con tus vecinos: funciona mejor cuando varias chacras lo hacen juntas."] };
    default: return null;
  }
}
