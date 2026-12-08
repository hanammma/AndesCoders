// Motor de Qasa: corre en el navegador.
// GFS de Open-Meteo -> modelo de Kaggle en ONNX (onnxruntime-web) -> mapa de 3 km -> riesgo de helada por zona.
// Es la misma lógica que public/app.js, empaquetada para las pantallas de Next.

export const NY = 70, NX = 35;
export const ALT_MIN = 2500, ALT_MAX = 4100;          // zona agrícola
const PAPA_MIN = 3300, PAPA_MAX = 3900;                // franja de la papa
const API = "https://api.open-meteo.com/v1/forecast";
const ORT_CDN = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/";

// Pueblos de referencia (coordenadas y altitudes aproximadas) con su provincia.
export const PUEBLOS = [
  { n: "Caraz", prov: "Huaylas", lat: -9.048, lon: -77.81, alt: 2256 },
  { n: "Yungay", prov: "Yungay", lat: -9.139, lon: -77.745, alt: 2458 },
  { n: "Mancos", prov: "Yungay", lat: -9.19, lon: -77.716, alt: 2540 },
  { n: "Yanama", prov: "Yungay", lat: -9.022, lon: -77.471, alt: 3380 },
  { n: "Carhuaz", prov: "Carhuaz", lat: -9.282, lon: -77.645, alt: 2688 },
  { n: "Marcará", prov: "Carhuaz", lat: -9.322, lon: -77.606, alt: 2740 },
  { n: "Huaraz", prov: "Huaraz", lat: -9.527, lon: -77.528, alt: 3052 },
  { n: "Olleros", prov: "Huaraz", lat: -9.665, lon: -77.465, alt: 3450 },
  { n: "Recuay", prov: "Recuay", lat: -9.722, lon: -77.456, alt: 3394 },
  { n: "Ticapampa", prov: "Recuay", lat: -9.759, lon: -77.443, alt: 3480 },
  { n: "Cátac", prov: "Recuay", lat: -9.803, lon: -77.43, alt: 3540 },
  { n: "Aija", prov: "Aija", lat: -9.78, lon: -77.61, alt: 3400 },
  { n: "Chiquián", prov: "Bolognesi", lat: -10.152, lon: -77.157, alt: 3350 },
  { n: "Chavín de Huántar", prov: "Huari", lat: -9.587, lon: -77.177, alt: 3150 },
  { n: "San Marcos", prov: "Huari", lat: -9.522, lon: -77.157, alt: 2964 },
  { n: "Huari", prov: "Huari", lat: -9.347, lon: -77.17, alt: 3149 },
  { n: "Chacas", prov: "Asunción", lat: -9.16, lon: -77.366, alt: 3360 },
  { n: "Piscobamba", prov: "Mariscal Luzuriaga", lat: -8.862, lon: -77.358, alt: 3280 },
  { n: "Pomabamba", prov: "Pomabamba", lat: -8.82, lon: -77.459, alt: 3000 },
  { n: "Sihuas", prov: "Sihuas", lat: -8.553, lon: -77.629, alt: 2716 },
  { n: "Corongo", prov: "Corongo", lat: -8.569, lon: -77.898, alt: 3140 },
];
export const PROVINCIAS = [...new Set(PUEBLOS.map((p) => p.prov))];

export const NIVELES = [
  { nombre: "Sin riesgo", rango: "más de 3 °C", color: "#4caf6a", corto: "Bajo" },
  { nombre: "Helada leve", rango: "0 a 3 °C", color: "#f2c230", corto: "Medio" },
  { nombre: "Helada moderada", rango: "−3 a 0 °C", color: "#f08a24", corto: "Alto" },
  { nombre: "Helada fuerte", rango: "menos de −3 °C", color: "#d62839", corto: "Muy alto" },
];
export const nivelDe = (t) => (t < -3 ? 3 : t <= 0 ? 2 : t <= 3 ? 1 : 0);
// 3695 -> "3 695" (separador de miles con espacio fino, como en la norma peruana)
export const miles = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
export const f1 = (v) => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1).replace(".", ",").replace("-", "\u2212");   // signo menos tipográfico

// ---------- tiempo: strings 'YYYYMMDDHH' en UTC ----------
const aFecha = (s) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10)));
const aStr = (d) => d.toISOString().slice(0, 13).replace(/[-T]/g, "");
export function horaLima(s) {
  const d = new Date(aFecha(s).getTime() - 5 * 3600e3);
  const h = d.getUTCHours();
  return `${h % 12 || 12}:00\u00a0${h < 12 ? "a. m." : "p. m."}`;
}
export function fechaLima(s) {
  const d = new Date(aFecha(s).getTime() - 5 * 3600e3);
  return d.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}
// La noche objetivo: de 6 p. m. a 7 a. m. (Lima) = 23 a 12 UTC.
function nocheObjetivo(ahora) {
  const lima = new Date(ahora.getTime() - 5 * 3600e3);
  const base = new Date(Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), lima.getUTCDate(), 23));
  if (lima.getUTCHours() < 8) base.setUTCDate(base.getUTCDate() - 1);
  return [base, new Date(base.getTime() + 13 * 3600e3)];
}

// ---------- carga (una sola vez por pestaña) ----------
let S = null, sesion = null, cargando = null;
function cargarScript(src) {
  return new Promise((ok, mal) => {
    if (window.ort) return ok();
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => mal(new Error("No se pudo cargar onnxruntime-web"));
    document.head.appendChild(s);
  });
}
export function cargarMotor() {
  if (!cargando) cargando = (async () => {
    const [st] = await Promise.all([fetch("/static.json").then((r) => r.json()), cargarScript(ORT_CDN + "ort.min.js")]);
    S = st;
    window.ort.env.wasm.wasmPaths = ORT_CDN;
    // El modelo corre en un hilo aparte (worker) para que la pantalla no se congele mientras calcula.
    // Si el navegador no lo permite, corre en el hilo principal como antes.
    window.ort.env.wasm.proxy = true;
    try { sesion = await window.ort.InferenceSession.create("/modelo.onnx"); }
    catch { window.ort.env.wasm.proxy = false; sesion = await window.ort.InferenceSession.create("/modelo.onnx"); }
    return S;
  })();
  return cargando;
}

// ---------- GFS desde Open-Meteo ----------
// Open-Meteo a veces corta por límite de consultas por minuto: se reintenta con espera creciente.
async function conReintentos(url, intentos = 4) {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
      if (k >= intentos - 1) throw new Error(`Open-Meteo respondió ${r.status}`);
    } catch (e) {
      if (k >= intentos - 1) throw new Error("No se pudo bajar el pronóstico de Open-Meteo");
    }
    await new Promise((ok) => setTimeout(ok, 1500 * 2 ** k));
  }
}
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
    let js = await conReintentos(`${API}?${p}`); if (!Array.isArray(js)) js = [js];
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
    if (fila.flat(2).some((v) => v === null || Number.isNaN(v))) return;
    times.push(s.replace(/[-T]/g, "").slice(0, 10)); X.push(fila);
  });
  const out = { guardado: Date.now(), times, X };
  try { localStorage.setItem("qasa_gfs", JSON.stringify(out)); } catch { /* sin espacio */ }
  return out;
}

async function correrModelo(gfs, noche) {
  const n = gfs.times.length, L = S.lags;
  const idx = gfs.times.map((s, i) => [s, i]).filter(([s]) => { const d = aFecha(s); return d >= noche[0] && d <= noche[1]; }).map(([, i]) => i);
  if (!idx.length) throw new Error("El pronóstico no cubre la noche");
  const N = idx.length, paso = 17 * 13 * 4;
  const x = new Float32Array(N * L.length * paso), h = new BigInt64Array(N);
  idx.forEach((i, b) => {
    h[b] = BigInt(+gfs.times[i].slice(8, 10));
    L.forEach((lag, j) => { const k = Math.min(Math.max(i - lag, 0), n - 1); x.set(gfs.X[k].flat(2), (b * L.length + j) * paso); });
  });
  const ort = window.ort;
  const out = await sesion.run({ x: new ort.Tensor("float32", x, [N, L.length, 17, 13, 4]), h: new ort.Tensor("int64", h, [N]) });
  return { y: out.y.data, horas: idx.map((i) => gfs.times[i]), gfs: idx.map((i) => gfs.X[i]) };
}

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
    const lat = S.wrf_lats[r], lon = S.wrf_lons[c];
    const u = val(nmin, r, c, 2), v = val(nmin, r, c, 3);
    celdas.push({
      r, c, lat, lon, dem, zona, tmin, nivel: zona ? nivelDe(tmin) : -1, hora: res.horas[nmin],
      rh: val(nmin, r, c, 0), viento: Math.hypot(u, v),
      curva: Array.from({ length: N }, (_, n) => val(n, r, c, 1) - 273.15),
      curvaGFS: res.gfs.map((Xh) => gfsEnPunto(Xh, lat, lon, 1) - 273.15),
    });
  }
  return { celdas, horas: res.horas, get: (r, c) => celdas[r * NX + c] };
}

// ---------- pronóstico (con caché en memoria) ----------
// Se guarda la promesa (no solo el resultado): si se cambia de pantalla a media carga, la nueva
// pantalla espera la misma carga en vez de empezar de cero.
let ultimo = {};
export let inicioCarga = null;
export function pronostico({ ejemplo = false } = {}) {
  const clave = ejemplo ? "ejemplo" : "hoy";
  // vale 1 hora (como el GFS guardado) y solo para la misma noche: una pestaña abierta por horas se actualiza sola
  const noche = ejemplo ? "" : nocheObjetivo(new Date())[0].getTime();
  const u = ultimo[clave];
  if (!u || u.noche !== noche || Date.now() - u.hora > 3600e3) {
    inicioCarga = Date.now();
    const promesa = calcular(ejemplo).catch((e) => { delete ultimo[clave]; inicioCarga = null; throw e; });
    ultimo[clave] = { promesa, noche, hora: Date.now() };
  }
  return ultimo[clave].promesa;
}
async function calcular(ejemplo) {
  await cargarMotor();
  let gfs, noche, origen;
  if (ejemplo) {
    gfs = S.ejemplo; noche = [aFecha("2024080123"), aFecha("2024080212")];
    origen = "Noche fría real del 1 al 2 de agosto de 2024 (GFS del test de Kaggle)";
  } else {
    gfs = await bajarGFS(); noche = nocheObjetivo(new Date());
    origen = `Noche del ${fechaLima(aStr(noche[0]))}`;
  }
  const t0 = performance.now();
  const R = analizar(await correrModelo(gfs, noche));
  R.origen = origen; R.ejemplo = ejemplo; R.segundos = (performance.now() - t0) / 1000;
  return R;
}

// ---------- zonas ----------
export function celdaMasCercana(R, lat, lon, alt) {
  const dl = (S.wrf_lats[NY - 1] - S.wrf_lats[0]) / (NY - 1), dn = (S.wrf_lons[NX - 1] - S.wrf_lons[0]) / (NX - 1);
  const r0 = Math.round((lat - S.wrf_lats[0]) / dl), c0 = Math.round((lon - S.wrf_lons[0]) / dn);
  if (r0 < 0 || r0 >= NY || c0 < 0 || c0 >= NX) return null;
  if (alt == null) return R.get(r0, c0);
  let mejor = null;
  for (let r = Math.max(r0 - 1, 0); r <= Math.min(r0 + 1, NY - 1); r++)
    for (let c = Math.max(c0 - 1, 0); c <= Math.min(c0 + 1, NX - 1); c++) {
      const k = R.get(r, c); if (!mejor || Math.abs(k.dem - alt) < Math.abs(mejor.dem - alt)) mejor = k;
    }
  return mejor;
}
// La chacra de papa más expuesta (3 300–3 900 m) a ~8 km del pueblo; si no hay, la celda del pueblo.
// Con banda = [3800, 4600] da el pastizal más frío (para pastores).
export function zonaPueblo(R, p, banda = [PAPA_MIN, PAPA_MAX]) {
  const c0 = celdaMasCercana(R, p.lat, p.lon); if (!c0) return null;
  let peor = null;
  for (let r = Math.max(c0.r - 3, 0); r <= Math.min(c0.r + 3, NY - 1); r++)
    for (let c = Math.max(c0.c - 3, 0); c <= Math.min(c0.c + 3, NX - 1); c++) {
      const k = R.get(r, c);
      if (k.dem >= banda[0] && k.dem <= banda[1] && (!peor || k.tmin < peor.tmin)) peor = k;
    }
  if (peor) peor = { ...peor, nivel: nivelDe(peor.tmin) };   // en la puna también cuenta, aunque esté sobre la zona agrícola
  return peor || celdaMasCercana(R, p.lat, p.lon, p.alt);
}
export const datosEstaticos = () => S;
export const pueblosDe = (prov) => (prov ? PUEBLOS.filter((p) => p.prov === prov) : PUEBLOS);
export const buscarPueblo = (n) => PUEBLOS.find((p) => p.n === n) || PUEBLOS.find((p) => p.n === "Carhuaz");
