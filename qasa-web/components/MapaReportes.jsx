"use client";
import { useEffect, useRef } from "react";
import { useT } from "./Idioma";
import { tipoDe, SEVERIDAD } from "../lib/comunidad";
import "leaflet/dist/leaflet.css";

const cargarLeaflet = () => import("leaflet").then((m) => { window.L = m.default || m; return window.L; });

// Mapa de reportes con ubicación. Los que piden apoyo llevan borde rojo grueso.
export default function MapaReportes({ reportes, centro, alto = "360px", onElegir }) {
  const t = useT();
  const caja = useRef(null), mapa = useRef(null), capa = useRef(null), visto = useRef("");
  useEffect(() => {
    let vivo = true;
    cargarLeaflet().then((L) => {
      if (!vivo || mapa.current) return;
      mapa.current = L.map(caja.current, { scrollWheelZoom: false, tap: false }).setView(centro || [-9.4, -77.5], centro ? 11 : 9);
      L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", { maxZoom: 16, attribution: "© OpenStreetMap, SRTM · © OpenTopoMap (CC-BY-SA)" }).addTo(mapa.current);
      dibujar();
    });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { dibujar(); });
  function dibujar() {
    const L = window.L, m = mapa.current; if (!L || !m) return;
    if (capa.current) capa.current.remove();
    capa.current = L.layerGroup().addTo(m);
    const con = reportes.filter((r) => r.lat != null && r.lon != null);
    con.forEach((r) => {
      const c = L.circleMarker([r.lat, r.lon], { radius: 9, color: r.pide_apoyo ? "#d62839" : "#ffffff", weight: r.pide_apoyo ? 4 : 2, fillColor: SEVERIDAD[(r.severidad || 1) - 1].color, fillOpacity: 1 });
      c.bindTooltip(`${tipoDe(r.tipo).t}${r.comunidad ? " · " + r.comunidad : ""}`, { direction: "top", offset: [0, -8] });
      if (onElegir) c.on("click", () => onElegir(r.id));
      c.addTo(capa.current);
    });
    const clave = con.map((r) => r.id).join();
    if (con.length && clave !== visto.current) { visto.current = clave; m.fitBounds(L.latLngBounds(con.map((r) => [r.lat, r.lon])).pad(0.3), { maxZoom: 13 }); }
  }
  return <div ref={caja} style={{ height: alto }} className="z-0 w-full overflow-hidden rounded-2xl bg-hielo-50" role="img" aria-label={t("Mapa de reportes de la comunidad", "Ayllupa willakuyninkunapa mapan")} />;
}
