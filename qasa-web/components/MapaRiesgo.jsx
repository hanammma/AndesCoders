"use client";
import { useT } from "./Idioma";
import { useEffect, useRef } from "react";
import { NIVELES, NX, NY, datosEstaticos } from "../lib/motor";

import "leaflet/dist/leaflet.css";

// Leaflet usa window: se importa solo en el navegador.
const cargarLeaflet = () => import("leaflet").then((m) => { window.L = m.default || m; return window.L; });

// Mapa con la capa de riesgo de 3 km y los pueblos como círculos con su nivel.
// puntos: [{ n, lat, lon, nivel }]; seleccionado: nombre; onElegir(nombre)
export default function MapaRiesgo({ R, puntos = [], seleccionado, onElegir, alto = "420px" }) {
  const t = useT();
  const caja = useRef(null), mapa = useRef(null), capas = useRef([]);

  useEffect(() => {
    let vivo = true;
    cargarLeaflet().then((L) => {
      if (!vivo || mapa.current) return;
      mapa.current = L.map(caja.current, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false }).setView([-9.4, -77.5], 9);
      L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
        maxZoom: 15, attribution: "© OpenStreetMap, SRTM · © OpenTopoMap (CC-BY-SA)",
      }).addTo(mapa.current);
      dibujar();
    });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { dibujar(); });   // redibuja con cada cambio de datos o selección

  function dibujar() {
    const L = window.L, m = mapa.current, S = datosEstaticos();
    if (!L || !m || !R || !S) return;
    capas.current.forEach((c) => c.remove()); capas.current = [];
    const cv = document.createElement("canvas"); cv.width = NX; cv.height = NY;
    const g = cv.getContext("2d"), img = g.createImageData(NX, NY);
    R.celdas.forEach((k) => {
      if (k.nivel < 0) return;
      const hex = NIVELES[k.nivel].color, p = ((NY - 1 - k.r) * NX + k.c) * 4;
      img.data[p] = parseInt(hex.slice(1, 3), 16); img.data[p + 1] = parseInt(hex.slice(3, 5), 16);
      img.data[p + 2] = parseInt(hex.slice(5, 7), 16); img.data[p + 3] = 150;
    });
    g.putImageData(img, 0, 0);
    const dl = (S.wrf_lats[NY - 1] - S.wrf_lats[0]) / (NY - 1) / 2, dn = (S.wrf_lons[NX - 1] - S.wrf_lons[0]) / (NX - 1) / 2;
    const b = [[S.wrf_lats[0] - dl, S.wrf_lons[0] - dn], [S.wrf_lats[NY - 1] + dl, S.wrf_lons[NX - 1] + dn]];
    capas.current.push(L.imageOverlay(cv.toDataURL(), b, { opacity: 0.75, className: "pixelado" }).addTo(m));
    puntos.forEach((p) => {
      const sel = p.n === seleccionado;
      const c = L.circleMarker([p.lat, p.lon], {
        radius: sel ? 11 : 8, color: sel ? "#0c1d17" : "#ffffff", weight: sel ? 3 : 2,
        fillColor: p.nivel >= 0 ? NIVELES[p.nivel].color : "#9aa5a0", fillOpacity: 1,
      }).addTo(m);
      c.bindTooltip(p.n, { direction: "top", offset: [0, -8], permanent: sel });
      if (onElegir) c.on("click", () => onElegir(p.n));
      capas.current.push(c);
    });
  }

  return <div ref={caja} style={{ height: alto }} className="z-0 w-full overflow-hidden rounded-2xl bg-hielo-50" role="img" aria-label={t("Mapa de riesgo de helada por zona", "Qasa peligropa mapan")} />;
}
