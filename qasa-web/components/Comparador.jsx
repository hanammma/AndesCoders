"use client";
import { useT } from "./Idioma";
// Mapa real de la noche del 1 al 2 de agosto de 2024: mínima según el GFS (27 km) y según Qasa (3 km).
// Lee /landing.json (generado por app/exportar_landing.py con el modelo de Kaggle).
import { useEffect, useState } from "react";

const PARADAS = [
  [-6, [59, 28, 110]], [-3, [47, 78, 163]], [0, [79, 159, 216]], [3, [191, 227, 245]],
  [8, [243, 239, 226]], [14, [233, 194, 122]], [20, [201, 120, 62]],
];
function color(v) {
  if (v <= PARADAS[0][0]) return `rgb(${PARADAS[0][1]})`;
  for (let i = 1; i < PARADAS.length; i++) {
    const [b, cb] = PARADAS[i], [a, ca] = PARADAS[i - 1];
    if (v <= b) {
      const f = (v - a) / (b - a);
      return `rgb(${ca.map((c, k) => Math.round(c + (cb[k] - c) * f)).join(",")})`;
    }
  }
  return `rgb(${PARADAS.at(-1)[1]})`;
}

const PUEBLOS = [
  ["Caraz", -9.048, -77.81], ["Carhuaz", -9.282, -77.645], ["Huaraz", -9.527, -77.528],
  ["Recuay", -9.722, -77.456], ["Chavín", -9.587, -77.177],
];

function Panel({ d, tipo }) {
  const la = d.wrf_lats, lo = d.wrf_lons;
  const dla = (la.at(-1) - la[0]) / (la.length - 1), dlo = (lo.at(-1) - lo[0]) / (lo.length - 1);
  const lat0 = la[0] - dla / 2, lat1 = la.at(-1) + dla / 2, lon0 = lo[0] - dlo / 2, lon1 = lo.at(-1) + dlo / 2;
  const W = 340, H = Math.round(W * (lat1 - lat0) / (lon1 - lon0));
  const X = (x) => ((x - lon0) / (lon1 - lon0)) * W;
  const Y = (y) => ((lat1 - y) / (lat1 - lat0)) * H;
  const celdas = [];
  if (tipo === "gfs") {
    d.gfs_lats.forEach((y, i) => d.gfs_lons.forEach((x, j) => {
      if (y - 0.125 > lat1 || y + 0.125 < lat0 || x - 0.125 > lon1 || x + 0.125 < lon0) return;
      celdas.push(<rect key={`${i}-${j}`} x={X(x - 0.125)} y={Y(y + 0.125)} width={X(x + 0.125) - X(x - 0.125)}
        height={Y(y - 0.125) - Y(y + 0.125)} fill={color(d.tmin_gfs[i][j])} />);
    }));
  } else {
    la.forEach((y, i) => lo.forEach((x, j) => {
      celdas.push(<rect key={`${i}-${j}`} x={X(x - dlo / 2)} y={Y(y + dla / 2)} width={X(x + dlo / 2) - X(x - dlo / 2) + 0.4}
        height={Y(y - dla / 2) - Y(y + dla / 2) + 0.4} fill={color(d.tmin_modelo[i][j])} />);
    }));
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full rounded-2xl" role="img"
      aria-label={tipo === "gfs" ? "Mínima según el GFS de 27 km" : "Mínima según Qasa, 3 km"}>
      <defs><clipPath id={`c-${tipo}`}><rect width={W} height={H} rx="12" /></clipPath></defs>
      <g clipPath={`url(#c-${tipo})`}>{celdas}</g>
      {PUEBLOS.map(([n, y, x]) => (
        <g key={n}>
          <circle cx={X(x)} cy={Y(y)} r="5" fill="#13201b" stroke="#fff" strokeWidth="2" />
          <text x={X(x) > W - 80 ? X(x) - 9 : X(x) + 9} y={Y(y) + 5} fontSize="15" fontWeight="700" fill="#13201b"
            textAnchor={X(x) > W - 80 ? "end" : "start"}
            style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 4 }}>{n}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Comparador() {
  const t = useT();
  const [d, setD] = useState(null);
  useEffect(() => { fetch("/landing.json").then((r) => r.json()).then(setD).catch(() => setD(false)); }, []);

  if (d === false) return <p className="text-sm">{t("No se pudo cargar el mapa de ejemplo.", "Ejemplo mapa mana yaykurqantsu.")}</p>;
  if (!d) return <div className="h-[520px] animate-pulse rounded-2xl bg-hielo-50" aria-label={t("Cargando mapa", "Mapa yaykuykan")} />;

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 sm:gap-8">
        <figure className="min-w-0">
          <figcaption className="mb-2 font-display text-lg font-extrabold sm:text-xl">{t("Pronóstico global · 27 km", "Pachantin · 27 km")}</figcaption>
          <Panel d={d} tipo="gfs" />
        </figure>
        <figure className="min-w-0">
          <figcaption className="mb-2 font-display text-lg font-extrabold text-hoja sm:text-xl dark:text-[#e4a8da]">Qasa · 3 km</figcaption>
          <Panel d={d} tipo="modelo" />
        </figure>
      </div>
      <div className="mt-5">
        <div className="h-3 rounded-full" style={{
          background: `linear-gradient(to right, ${PARADAS.map(([v]) => `${color(v)} ${((v + 6) / 26) * 100}%`).join(",")})`,
        }} />
        <div className="relative mt-1 h-5 text-[13px] tabular-nums opacity-80">
          {PARADAS.map(([v]) => (
            <span key={v} className="absolute -translate-x-1/2" style={{ left: `${((v + 6) / 26) * 100}%` }}>{v}°</span>
          ))}
        </div>
        <p className="mt-2 text-[15px] opacity-80">{t(`Temperatura mínima de la noche del ${d.noche} (18:00 a 07:00). Mismo pronóstico GFS de entrada; a la derecha, la salida de nuestro modelo de Kaggle.`, `2024 watapa agosto 1 – 2 tsakaypa aswan chiri temperaturan (18:00 – 07:00). Kikin GFS pronósticum yaykun; allaukaman, Kaggle modeloykupa yarqamuynin.`)}</p>
      </div>
    </div>
  );
}
