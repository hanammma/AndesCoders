// Recomendaciones del Asistente Qasa. Son prácticas generales de manejo de heladas
// (SENAMHI, INIA, FAO, Agencias Agrarias); no reemplazan a la Agencia Agraria de tu provincia.

// Umbral aproximado (°C del aire a 2 m) desde el que suele haber daño en hoja, por etapa.
// En noches despejadas la hoja puede estar 2 a 3 °C más fría que el aire.
export const CULTIVOS = {
  papa: {
    nombre: "Papa", emoji: "🥔",
    umbral: { siembra: -1, crecimiento: -1.5, floracion: -1, cosecha: -2 },
    nota: "La papa mejorada se quema con poco frío; las nativas amargas (para chuño) aguantan más.",
    extra: ["Aporca bien: la tierra protege los tubérculos y los brotes bajos.", "Si la helada quema el follaje, no cortes nada de inmediato: espera 3 o 4 días para ver qué rebrota."],
  },
  oca: {
    nombre: "Oca", emoji: "🌱",
    umbral: { siembra: -1, crecimiento: -2, floracion: -1.5, cosecha: -2 },
    nota: "La oca y el olluco aguantan algo más que la papa mejorada, pero el follaje tierno se quema igual.",
    extra: ["Aporca para proteger los tubérculos que están formándose.", "Revisa el follaje 2 o 3 días después: si rebrota desde abajo, la planta se recupera."],
  },
  olluco: {
    nombre: "Olluco", emoji: "🌱",
    umbral: { siembra: -1, crecimiento: -1.5, floracion: -1, cosecha: -2 },
    nota: "El olluco es algo más delicado que la oca en la floración.",
    extra: ["Aporca para proteger los tubérculos.", "No riegues de noche ni de madrugada: solo por la tarde."],
  },
  haba: {
    nombre: "Haba", emoji: "🫘",
    umbral: { siembra: -2, crecimiento: -3, floracion: -1, cosecha: -2 },
    nota: "El haba aguanta bien de planta, pero la flor y la vaina tierna son muy sensibles.",
    extra: ["En floración, una sola helada puede tumbar las flores: prioriza cubrir esas parcelas.", "Si ya hay vainas verdes listas, cosecha lo que puedas para venta en verde."],
  },
  quinua: {
    nombre: "Quinua", emoji: "🌾",
    umbral: { siembra: -2, crecimiento: -4, floracion: -2, cosecha: -3 },
    nota: "La quinua resiste el frío de planta, pero en floración y grano lechoso se daña con menos.",
    extra: ["En floración, el riego por la tarde ayuda mucho.", "Si el grano ya está pastoso o maduro, cosecha y seca bajo techo."],
  },
  maiz: {
    nombre: "Maíz", emoji: "🌽",
    umbral: { siembra: 0, crecimiento: -1, floracion: 0, cosecha: -1 },
    nota: "El maíz es el más sensible: en los valles por debajo de 3 300 m es el primero en dañarse.",
    extra: ["Si el choclo ya está listo, cosecha antes de la helada.", "Las plantas jóvenes se recuperan si el cogollo no se congela: revísalo al día siguiente."],
  },
};

export const ETAPAS = [
  { id: "siembra", nombre: "Recién sembrado o brotando" },
  { id: "crecimiento", nombre: "Creciendo (follaje)" },
  { id: "floracion", nombre: "En flor" },
  { id: "cosecha", nombre: "Cerca de la cosecha" },
];

// Riesgo del cultivo: compara la mínima pronosticada con su umbral (con 2 °C de margen por la helada de radiación).
export function riesgoCultivo(tmin, cultivo, etapa) {
  const u = CULTIVOS[cultivo].umbral[etapa];
  if (tmin <= u) return 3;
  if (tmin <= u + 2) return 2;
  if (tmin <= 3) return 1;
  return 0;
}

export const ACCIONES_TARDE = [
  ["Esta noche no se espera helada. Aprovecha para preparar tus coberturas por si acaso."],
  ["Riega ligero entre las 3 y las 5 p. m.: el suelo húmedo guarda el calor del día.", "Ten a la mano paja, costales o plástico por si baja más."],
  ["Riega entre las 3 y las 5 p. m., no de noche.", "Cubre las plantas pequeñas o en flor con paja, costales o plástico antes de que oscurezca.", "Aporca las plantas que todavía no lo estén."],
  ["Riega por la tarde y cubre todo lo que puedas antes del anochecer.", "Si el cultivo ya está listo, cosecha hoy.", "Si tu comunidad lo acostumbra, prepara fogatas con humo en el borde de la chacra para la madrugada, sin quemar pastos ni monte.", "Avisa a tus vecinos."],
];

export const ACCIONES_MADRUGADA = [
  ["No hace falta levantarse a revisar."],
  ["Al amanecer, mira si hay escarcha en las hojas."],
  ["La hora más fría suele ser justo antes de que salga el sol.", "Si hay escarcha, no toques ni sacudas las plantas: deja que se descongelen solas.", "Si tienes riego por aspersión, puedes regar antes del amanecer y hasta que se derrita la escarcha."],
  ["Si preparaste fogatas, préndelas 1 o 2 horas antes de la hora más fría y cuida que no se extiendan.", "No toques las plantas congeladas.", "Si tienes riego por aspersión, mantenlo hasta que se derrita toda la escarcha."],
];

export const DESPUES = [
  "Espera 2 o 3 días antes de evaluar: lo que se ve negro el primer día a veces rebrota.",
  "Si se perdió más de la mitad de la chacra, avisa a la Agencia Agraria o al municipio: registran los daños para el apoyo.",
  "Una vez que pase el frío, un abono foliar puede ayudar al rebrote. Pregunta en la Agencia Agraria cuál usar.",
];

export const ANIMALES = {
  alpaca: {
    nombre: "Alpacas y llamas", emoji: "🦙",
    acciones: [
      ["Noche normal: revisa que el cobertizo esté en buen estado."],
      ["Guarda a las crías (tuis) en el cobertizo o corral con techo.", "Deja agua y forraje a la mano para la mañana."],
      ["Encierra a todo el rebaño en el cobertizo antes de que oscurezca, crías y madres primero.", "Pon paja seca en el piso para que no se echen sobre el suelo helado.", "En la mañana, rompe el hielo de los bebederos antes de soltarlas."],
      ["Encierra a todo el rebaño temprano y cierra el cobertizo contra el viento.", "Abriga a las crías y a los animales flacos o enfermos.", "Da forraje o heno extra al anochecer: comer ayuda a producir calor.", "Si ves tos, moco o un animal que no se levanta, llama al promotor pecuario o al veterinario."],
    ],
  },
  oveja: {
    nombre: "Ovejas", emoji: "🐑",
    acciones: [
      ["Noche normal."],
      ["Guarda a los corderos y a las ovejas por parir en un corral con techo."],
      ["Encierra al rebaño en corral techado y con paja seca en el piso.", "Rompe el hielo de los bebederos en la mañana."],
      ["Encierra temprano y protege del viento.", "Da forraje extra al anochecer.", "Vigila a los corderos: si están fríos y débiles, abrígalos cerca de la casa.", "Ante tos o decaimiento, llama al promotor pecuario."],
    ],
  },
  vaca: {
    nombre: "Vacas", emoji: "🐄",
    acciones: [
      ["Noche normal."],
      ["Guarda a los terneros bajo techo."],
      ["Guarda a terneros y vacas preñadas bajo techo.", "Rompe el hielo de los bebederos en la mañana."],
      ["Todo el ganado bajo techo o al abrigo del viento.", "Forraje extra al anochecer.", "Ante tos o fiebre, llama al veterinario."],
    ],
  },
  cuy: {
    nombre: "Cuyes y gallinas", emoji: "🐹",
    acciones: [
      ["Noche normal."],
      ["Revisa que el galpón o la cocina no tengan rendijas."],
      ["Tapa las rendijas del galpón con costales.", "Pon paja seca en el piso."],
      ["Tapa bien el galpón y pon paja abundante.", "Separa a las crías y abrígalas."],
    ],
  },
};

// Acciones para el municipio y la plataforma de Defensa Civil, por nivel.
export const APOYO_MUNICIPAL = [
  "Monitoreo normal. Sin acciones especiales.",
  "Difundir el aviso por radio local y grupos de WhatsApp de las comunidades; recordar el riego por la tarde.",
  "Activar la alerta en la Plataforma de Defensa Civil; coordinar con la Agencia Agraria; priorizar comunidades altas; revisar stock de mantas y plásticos.",
  "Activar el COE distrital; perifoneo y radio en quechua; entregar abrigo a niños, adultos mayores y familias de altura; alertar al centro de salud por infecciones respiratorias; preparar la evaluación de daños (EDAN) para mañana.",
];
