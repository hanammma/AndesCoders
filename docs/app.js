// Qasa · Alerta de heladas. Andes Coders · Hackathon IA PUCP 2026.
// Flujo: GFS de Open-Meteo (desde el navegador) -> modelo de Kaggle en ONNX -> mapa de 3 km -> alerta por zona.
"use strict";

const API = "https://api.open-meteo.com/v1/forecast";
const ALT_MIN = 2500, ALT_MAX = 4100;            // zona agrícola (supuesto editable)
const COLORES = ["#7cc46a", "#ffd23f", "#ff8c32", "#d62839"];
const NY = 70, NX = 35;

// Pueblos de referencia (coordenadas y altitudes aproximadas).
const PUEBLOS = [
  ["Caraz", -9.048, -77.810, 2256], ["Yungay", -9.139, -77.745, 2458], ["Mancos", -9.190, -77.716, 2540],
  ["Carhuaz", -9.282, -77.645, 2688], ["Marcará", -9.322, -77.606, 2740], ["Huaraz", -9.527, -77.528, 3052],
  ["Olleros", -9.665, -77.465, 3450], ["Recuay", -9.722, -77.456, 3394], ["Ticapampa", -9.759, -77.443, 3480],
  ["Cátac", -9.803, -77.430, 3540], ["Aija", -9.780, -77.610, 3400], ["Chiquián", -10.152, -77.157, 3350],
  ["Chavín de Huántar", -9.587, -77.177, 3150], ["San Marcos", -9.522, -77.157, 2964], ["Huari", -9.347, -77.170, 3149],
  ["Chacas", -9.160, -77.366, 3360], ["Yanama", -9.022, -77.471, 3380], ["Piscobamba", -8.862, -77.358, 3280],
  ["Pomabamba", -8.820, -77.459, 3000], ["Sihuas", -8.553, -77.629, 2716], ["Corongo", -8.569, -77.898, 3140],
];

// Textos. El quechua (Áncash) es un borrador: validarlo con un hablante antes de difundir.
const TXT = {
  es: {
    elige: "Elige tu pueblo o toca el mapa",
    toca: "Toca el mapa o elige tu pueblo para ver el pronóstico de tu zona.",
    resumen: "Esta noche, pueblo por pueblo",
    como: "¿Cómo funciona?",
    niveles: ["Sin riesgo", "Helada leve", "Helada moderada", "Helada fuerte"],
    rangos: ["más de 3 °C", "0 a 3 °C", "−3 a 0 °C", "menos de −3 °C"],
    acciones: [
      ["Noche sin riesgo de helada para tu papa, oca y olluco."],
      ["Puede helar en las partes más expuestas de la chacra.", "Riega entre las 4 y las 6 p. m.: el suelo húmedo guarda calor.", "Revisa tus plantas al amanecer."],
      ["Riega entre las 4 y las 6 p. m.: el suelo húmedo guarda calor.", "Cubre las plantas tiernas con plástico, mantas o paja antes del anochecer.", "Guarda a tus animales en un corral techado."],
      ["Helada fuerte: haz todo lo de abajo y avisa a tus vecinos.", "Si ya está lista, cosecha hoy.", "Riega por la tarde y cubre tus plantas antes del anochecer.", "Si acostumbras, prende fogatas con humo en el borde de la chacra antes de la hora más fría, sin quemar pastos.", "Abriga a las crías: alpacas, ovejas, cuyes."],
    ],
    fuera: "Esta zona está fuera del rango de cultivo (2 500 a 4 100 msnm): no emitimos alerta agrícola.",
    chacras: "Chacras de papa cerca de", rad: "Aire seco y sin viento a esa hora: es una helada por radiación (cielo despejado). Suele ser más fuerte en hondonadas y fondos de quebrada.",
    minima: "Mínima esta noche", hora: "a las", alt: "Altitud de la zona", hum: "Humedad", viento: "Viento",
    gfs: "La app global (GFS, 27 km) diría", dif: "nuestro mapa de 3 km ve el relieve de tu zona",
    compartir: "Compartir por WhatsApp", pueblo: "Pueblo", nivel: "Nivel", tmin: "Mínima", horaCol: "Hora",
    curva: "Temperatura de la noche (°C)", modelo: "Nuestro modelo (3 km)", crudo: "GFS global (27 km)",
  },
  qu: {
    elige: "Markaykita akllay o mapata llapiy",
    toca: "Mapata llapiy o markaykita akllay.",
    resumen: "Kanan chakay, marka markapa",
    como: "¿Imanaw rurakun?",
    niveles: ["Mana qasa", "Pishi qasa", "Chawpi qasa", "Hatun qasa"],
    rangos: ["3 °C masllaw", "0 – 3 °C", "−3 – 0 °C", "−3 °C ullallaw"],
    acciones: [
      ["Kanan chakay manam qasanqatsu."],
      ["Pishi qasa kanqa.", "Chisyaqpa chakraykita qarpay.", "Tutapayllana almasigukunata rikay."],
      ["Qasa kanqa.", "Chisyaqpa chakraykita qarpay.", "Wawa yurakunata plastikuwan, mantawan o ichuwan qatay.", "Uywaykikunata kanchaman wichqay."],
      ["¡Hatun qasa kanqa! Wasimasiykikunata willay.", "Puqushqa murukunata kananlla pallay.", "Chisyaqpa qarpay, yurakunata qatay.", "Uywa wawakunata qatay."],
    ],
    fuera: "Kay markaqa manam chakrapa altunsu (2 500 – 4 100 m).",
    chacras: "Papa chakrakuna", rad: "Chaki wayra, mana wayrayuq: qasa masmi kanqa uraykunachaw.",
    minima: "Kanan chakay", hora: "", alt: "Altun", hum: "Humedad", viento: "Wayra",
    gfs: "GFS (27 km) ninman", dif: "mapayku (3 km) markaykipa urqunkunata rikan",
    compartir: "WhatsApp-wan willay", pueblo: "Marka", nivel: "Qasa", tmin: "°C", horaCol: "Hora",
    curva: "Chakaypa temperaturan (°C)", modelo: "Mapayku (3 km)", crudo: "GFS (27 km)",
  },
};

let LANG = "es", S, ort_session, R = null, seleccion = null, mapa, capa;
const $ = (s) => document.querySelector(s);
const t = (k) => TXT[LANG][k];
const f1 = (v) => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1);   // evita "-0.0"

// ---------- utilidades de tiempo (strings 'YYYYMMDDHH' en UTC) ----------
const aFecha = (s) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10)));
const aStr = (d) => d.toISOString().slice(0, 13).replace(/[-T]/g, "");
function horaLima(s) {
  const d = new Date(aFecha(s).getTime() - 5 * 3600e3);
  return String(d.getUTCHours()).padStart(2, "0") + ":00";
}
function fechaLima(s) {
  const d = new Date(aFecha(s).getTime() - 5 * 3600e3);
  return d.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}

// La noche "objetivo": de 18:00 a 07:00 (hora de Lima) = 23 a 12 UTC.
function nocheObjetivo(ahoraUTC) {
  const lima = new Date(ahoraUTC.getTime() - 5 * 3600e3);
  const base = new Date(Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate(), 23));
  if (lima.getUTCHours() < 8) base.setUTCDate(base.getUTCDate() - 1);   // la noche ya empezó ayer
  return [base, new Date(base.getTime() + 13 * 3600e3)];
}

// ---------- GFS desde Open-Meteo (misma lógica que app/gfs_forecast.py) ----------
async function bajarGFS() {
  const cache = JSON.parse(localStorage.getItem("qasa_gfs") || "null");
  if (cache && Date.now() - cache.guardado < 3600e3) return cache;
  const pts = [];
  for (const la of S.gfs_lats) for (const lo of S.gfs_lons) pts.push([la, lo]);
  const serie = new Map(); let horas = null;
  for (let i = 0; i < pts.length; i += 50) {
    const sub = pts.slice(i, i + 50);
    const p = new URLSearchParams({
      latitude: sub.map((x) => x[0]).join(","), longitude: sub.map((x) => x[1]).join(","),
      hourly: "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m",
      models: "gfs_global", wind_speed_unit: "ms", timezone: "GMT", past_hours: 4, forecast_hours: 42,
    });
    const r = await fetch(`${API}?${p}`);
    if (!r.ok) throw new Error(`Open-Meteo respondió ${r.status}`);
    let js = await r.json(); if (!Array.isArray(js)) js = [js];
    sub.forEach(([la, lo], k) => {
      const h = js[k].hourly; horas = h.time;
      serie.set(`${la},${lo}`, h.time.map((_, j) => {
        const ws = h.wind_speed_10m[j], wd = (h.wind_direction_10m[j] * Math.PI) / 180;
        return [h.relative_humidity_2m[j], h.temperature_2m[j] + 273.15, -ws * Math.sin(wd), -ws * Math.cos(wd)];
      }));
    });
  }
  const times = [], X = [];
  horas.forEach((s, j) => {
    const fila = S.gfs_lats.map((la) => S.gfs_lons.map((lo) => serie.get(`${la},${lo}`)[j]));
    if (fila.flat(2).some((v) => v === null || Number.isNaN(v))) return;     // hora incompleta
    times.push(s.replace(/[-T]/g, "").slice(0, 10)); X.push(fila);
  });
  const out = { guardado: Date.now(), times, X };
  try { localStorage.setItem("qasa_gfs", JSON.stringify(out)); } catch (e) { /* sin espacio: seguimos */ }
  return out;
}

// ---------- modelo ----------
async function correrModelo(gfs, noche) {
  const n = gfs.times.length, L = S.lags;
  const idx = gfs.times.map((s, i) => [s, i]).filter(([s]) => {
    const d = aFecha(s); return d >= noche[0] && d <= noche[1];
  }).map(([, i]) => i);
  if (!idx.length) throw new Error("El pronóstico no cubre la noche");
  const N = idx.length, paso = 17 * 13 * 4;
  const x = new Float32Array(N * L.length * paso), h = new BigInt64Array(N);
  idx.forEach((i, b) => {
    h[b] = BigInt(+gfs.times[i].slice(8, 10));
    L.forEach((lag, j) => {
      const k = Math.min(Math.max(i - lag, 0), n - 1);           // ventana t-lag (como make_windows)
      x.set(gfs.X[k].flat(2), (b * L.length + j) * paso);
    });
  });
  const salida = await ort_session.run({
    x: new ort.Tensor("float32", x, [N, L.length, 17, 13, 4]), h: new ort.Tensor("int64", h, [N]),
  });
  return { y: salida.y.data, horas: idx.map((i) => gfs.times[i]), gfs: idx.map((i) => gfs.X[i]) };
}

// GFS crudo interpolado (bilineal) a un punto: lo que "vería" una app global.
function gfsEnPunto(Xh, lat, lon, v) {
  const gl = S.gfs_lats, go = S.gfs_lons;
  const fi = Math.min(Math.max((lat - gl[0]) / (gl[1] - gl[0]), 0), gl.length - 1.001);
  const fj = Math.min(Math.max((lon - go[0]) / (go[1] - go[0]), 0), go.length - 1.001);
  const i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j;
  return (Xh[i][j][v] * (1 - b) + Xh[i][j + 1][v] * b) * (1 - a) + (Xh[i + 1][j][v] * (1 - b) + Xh[i + 1][j + 1][v] * b) * a;
}

function analizar(res) {
  const N = res.horas.length, Y = res.y;
  const val = (n, r, c, v) => Y[((n * NY + r) * NX + c) * 4 + v];
  const celdas = [];
  for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) {
    let tmin = Infinity, nmin = 0;
    for (let n = 0; n < N; n++) { const T = val(n, r, c, 1) - 273.15; if (T < tmin) { tmin = T; nmin = n; } }
    const dem = S.dem[r][c], zona = dem >= ALT_MIN && dem <= ALT_MAX;
    const nivel = tmin < -3 ? 3 : tmin <= 0 ? 2 : tmin <= 3 ? 1 : 0;
    const u = val(nmin, r, c, 2), v = val(nmin, r, c, 3);
    const curva = Array.from({ length: N }, (_, n) => val(n, r, c, 1) - 273.15);
    const lat = S.wrf_lats[r], lon = S.wrf_lons[c];
    const curvaGFS = res.gfs.map((Xh) => gfsEnPunto(Xh, lat, lon, 1) - 273.15);
    celdas.push({ r, c, lat, lon, dem, zona, tmin, nivel: zona ? nivel : -1, hora: res.horas[nmin],
      rh: val(nmin, r, c, 0), viento: Math.hypot(u, v), curva, curvaGFS });
  }
  return { celdas, horas: res.horas, get: (r, c) => celdas[r * NX + c] };
}

// ---------- mapa ----------
function dibujarCapa() {
  const cv = document.createElement("canvas"); cv.width = NX; cv.height = NY;
  const g = cv.getContext("2d"), img = g.createImageData(NX, NY);
  R.celdas.forEach((k) => {
    if (k.nivel < 0) return;
    const hex = COLORES[k.nivel], p = ((NY - 1 - k.r) * NX + k.c) * 4;       // fila 0 = sur -> abajo
    img.data[p] = parseInt(hex.slice(1, 3), 16); img.data[p + 1] = parseInt(hex.slice(3, 5), 16);
    img.data[p + 2] = parseInt(hex.slice(5, 7), 16); img.data[p + 3] = 165;
  });
  g.putImageData(img, 0, 0);
  const dl = (S.wrf_lats[NY - 1] - S.wrf_lats[0]) / (NY - 1) / 2, dn = (S.wrf_lons[NX - 1] - S.wrf_lons[0]) / (NX - 1) / 2;
  const b = [[S.wrf_lats[0] - dl, S.wrf_lons[0] - dn], [S.wrf_lats[NY - 1] + dl, S.wrf_lons[NX - 1] + dn]];
  if (capa) capa.remove();
  capa = L.imageOverlay(cv.toDataURL(), b, { opacity: 0.8, className: "pixelado" }).addTo(mapa);
}

function celdaMasCercana(lat, lon, alt) {
  const dl = (S.wrf_lats[NY - 1] - S.wrf_lats[0]) / (NY - 1), dn = (S.wrf_lons[NX - 1] - S.wrf_lons[0]) / (NX - 1);
  const r0 = Math.round((lat - S.wrf_lats[0]) / dl), c0 = Math.round((lon - S.wrf_lons[0]) / dn);
  if (r0 < 0 || r0 >= NY || c0 < 0 || c0 >= NX) return null;
  if (alt == null) return R.get(r0, c0);
  let mejor = null;                                    // en la vecindad, la celda con altitud más parecida
  for (let r = Math.max(r0 - 1, 0); r <= Math.min(r0 + 1, NY - 1); r++)
    for (let c = Math.max(c0 - 1, 0); c <= Math.min(c0 + 1, NX - 1); c++) {
      const k = R.get(r, c); if (!mejor || Math.abs(k.dem - alt) < Math.abs(mejor.dem - alt)) mejor = k;
    }
  return mejor;
}

// ---------- ficha de la zona ----------
function curvaSVG(k) {
  const W = 300, H = 120, p = 24, a = k.curva, b = k.curvaGFS;
  const lo = Math.min(...a, ...b, 0) - 1, hi = Math.max(...a, ...b) + 1;
  const X = (i) => p + (i * (W - 2 * p)) / Math.max(a.length - 1, 1), Yp = (v) => H - p - ((v - lo) * (H - 2 * p)) / (hi - lo);
  const linea = (s) => s.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Yp(v).toFixed(1)}`).join("");
  const n = a.length;
  return `<svg viewBox="0 0 ${W} ${H}" class="curva" role="img" aria-label="${t("curva")}">
    <line x1="${p}" x2="${W - p}" y1="${Yp(0)}" y2="${Yp(0)}" class="cero"/><text x="${W - p + 2}" y="${Yp(0) + 4}" class="eje">0°</text>
    <path d="${linea(b)}" class="gfs"/><path d="${linea(a)}" class="mod"/>
    <text x="${p}" y="${H - 6}" class="eje">${horaLima(R.horas[0])}</text>
    <text x="${W - p}" y="${H - 6}" class="eje" text-anchor="end">${horaLima(R.horas[n - 1])}</text>
  </svg>
  <p class="ley-curva"><span class="sw mod"></span>${t("modelo")} <span class="sw gfs"></span>${t("crudo")}</p>`;
}

function mostrarFicha(k, nombre) {
  seleccion = { k, nombre };
  if (!k) return;
  const titulo = nombre ? `${t("chacras")} ${nombre} · ${Math.round(k.dem)} m` : `${k.lat.toFixed(2)}°, ${k.lon.toFixed(2)}° · ${Math.round(k.dem)} m`;
  const gfsMin = Math.min(...k.curvaGFS);
  const radiacion = k.nivel >= 1 && k.rh < 60 && k.viento < 2;
  const cuerpo = k.nivel < 0 ? `<p>${t("fuera")}</p>` : `
    <div class="nivel n${k.nivel}">${t("niveles")[k.nivel]} <small>(${t("rangos")[k.nivel]})</small></div>
    ${radiacion ? `<p class="rad">${t("rad")}</p>` : ""}
    <ul class="acciones">${t("acciones")[k.nivel].map((s) => `<li>${s}</li>`).join("")}</ul>`;
  $("#ficha").innerHTML = `
    <h2>${titulo}</h2>
    <p class="grande">${t("minima")}: <b>${f1(k.tmin)} °C</b> ${t("hora")} ${horaLima(k.hora)}</p>
    ${cuerpo}
    <p class="compara">${t("gfs")} <b>${f1(gfsMin)} °C</b>; ${t("dif")}.</p>
    ${curvaSVG(k)}
    <p class="datos">${t("alt")}: ${Math.round(k.dem)} m · ${t("hum")}: ${Math.round(k.rh)}% · ${t("viento")}: ${k.viento.toFixed(1)} m/s</p>
    ${k.nivel >= 0 ? `<a class="boton" target="_blank" rel="noopener" href="${enlaceWhatsApp(k, titulo)}">${t("compartir")}</a>` : ""}`;
}

const SEMAFORO = ["🟢", "🟡", "🟠", "🔴"];
function enlaceWhatsApp(k, titulo) {
  const msg = `${SEMAFORO[k.nivel]} Qasa · ${titulo}\n${t("niveles")[k.nivel]}: ${t("minima").toLowerCase()} ${f1(k.tmin)} °C ${t("hora")} ${horaLima(k.hora)}.\n` +
    t("acciones")[k.nivel].slice(0, 3).map((s) => `• ${s}`).join("\n");
  return "https://wa.me/?text=" + encodeURIComponent(msg);
}

// Chacras de papa alrededor de un pueblo: celdas entre 3 300 y 3 900 m a ~8 km o menos.
// Se toma la más fría: la alerta avisa por la chacra más expuesta de la zona.
const PAPA_MIN = 3300, PAPA_MAX = 3900;
function chacraPapa(lat, lon) {
  const c0 = celdaMasCercana(lat, lon); if (!c0) return null;
  let peor = null;
  for (let r = Math.max(c0.r - 3, 0); r <= Math.min(c0.r + 3, NY - 1); r++)
    for (let c = Math.max(c0.c - 3, 0); c <= Math.min(c0.c + 3, NX - 1); c++) {
      const k = R.get(r, c);
      if (k.dem >= PAPA_MIN && k.dem <= PAPA_MAX && (!peor || k.tmin < peor.tmin)) peor = k;
    }
  return peor;
}
const celdaPueblo = ([, la, lo, alt]) => chacraPapa(la, lo) || celdaMasCercana(la, lo, alt);

function tablaPueblos() {
  $("#tabla thead").innerHTML = `<tr><th>${t("pueblo")}</th><th>${t("nivel")}</th><th>${t("tmin")}</th><th>${t("horaCol")}</th></tr>`;
  const filas = PUEBLOS.map((p) => [p[0], celdaPueblo(p)]).filter(([, k]) => k)
    .sort((a, b) => a[1].tmin - b[1].tmin);
  $("#tabla tbody").innerHTML = filas.map(([n, k]) => `<tr data-p="${n}">
    <td>${n}</td><td><span class="chip n${Math.max(k.nivel, 0)}">${k.nivel < 0 ? "—" : t("niveles")[k.nivel]}</span></td>
    <td>${f1(k.tmin)} °C</td><td>${horaLima(k.hora)}</td></tr>`).join("");
  document.querySelectorAll("#tabla tbody tr").forEach((tr) => tr.onclick = () => elegirPueblo(tr.dataset.p));
}

function leyenda() {
  $("#leyenda").innerHTML = t("niveles").map((n, i) => `<span><i style="background:${COLORES[i]}"></i>${n} <small>${t("rangos")[i]}</small></span>`).join("");
}

function elegirPueblo(nombre) {
  const p = PUEBLOS.find((x) => x[0] === nombre); if (!p) return;
  $("#lugar").value = nombre;
  const k = celdaPueblo(p);
  mapa.setView([k.lat, k.lon], 11);
  marcar(k); mostrarFicha(k, nombre);
}

let marcador;
function marcar(k) { if (marcador) marcador.remove(); marcador = L.circleMarker([k.lat, k.lon], { radius: 8, color: "#111", weight: 2, fillOpacity: 0 }).addTo(mapa); }

function aplicarIdioma() {
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll(".idioma button").forEach((b) => b.classList.toggle("activo", b.dataset.lang === LANG));
  leyenda();
  if (R) { tablaPueblos(); if (seleccion) mostrarFicha(seleccion.k, seleccion.nombre); }
}

// ---------- arranque ----------
async function correr(usarEjemplo) {
  const estado = $("#estado");
  try {
    let gfs, noche, origen;
    if (usarEjemplo) {
      gfs = S.ejemplo; noche = [aFecha("2024080123"), aFecha("2024080212")];
      origen = "Ejemplo: noche fría real del 1 al 2 de agosto de 2024 (GFS del test de Kaggle).";
    } else {
      estado.textContent = "Bajando el pronóstico GFS de Open-Meteo…";
      gfs = await bajarGFS(); noche = nocheObjetivo(new Date());
      origen = `Pronóstico GFS actualizado · noche del ${fechaLima(aStr(noche[0]))}.`;
    }
    estado.textContent = "Corriendo el modelo de 3 km…";
    const t0 = performance.now();
    R = analizar(await correrModelo(gfs, noche));
    const seg = ((performance.now() - t0) / 1000).toFixed(1);
    estado.innerHTML = `${origen} Modelo listo en ${seg} s. ${usarEjemplo ? '<button id="vivo">Ver pronóstico de hoy</button>' : '<button id="demo">Ver ejemplo (noche fría de agosto 2024)</button>'}`;
    const b = $("#vivo") || $("#demo"); b.onclick = () => correr(!usarEjemplo);
    dibujarCapa(); tablaPueblos();
    elegirPueblo(seleccion?.nombre || "Carhuaz");
  } catch (e) {
    console.error(e);
    estado.innerHTML = `No pudimos bajar el pronóstico de hoy (${e.message}). <button id="demo">Ver ejemplo (noche fría de agosto 2024)</button>`;
    $("#demo").onclick = () => correr(true);
  }
}

async function iniciar() {
  S = await (await fetch("static.json")).json();
  ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";
  ort_session = await ort.InferenceSession.create("modelo.onnx");

  mapa = L.map("mapa", { zoomControl: true }).setView([-9.35, -77.55], 9);
  L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
    maxZoom: 15, attribution: "© OpenStreetMap, SRTM · © OpenTopoMap (CC-BY-SA)",
  }).addTo(mapa);
  mapa.on("click", (ev) => { const k = celdaMasCercana(ev.latlng.lat, ev.latlng.lng); if (k && R) { $("#lugar").value = ""; marcar(k); mostrarFicha(k); } });

  $("#lugar").innerHTML = `<option value="">—</option>` + PUEBLOS.map((p) => `<option>${p[0]}</option>`).join("");
  $("#lugar").onchange = (e) => elegirPueblo(e.target.value);
  document.querySelectorAll(".idioma button").forEach((b) => b.onclick = () => { LANG = b.dataset.lang; aplicarIdioma(); });
  aplicarIdioma();
  await correr(new URLSearchParams(location.search).has("demo"));
}

iniciar();
