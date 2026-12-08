"use client";
import { useEffect, useRef } from "react";
import { useT } from "./Idioma";
import { nombresTipos, SEVERIDAD } from "../lib/comunidad";
import "leaflet/dist/leaflet.css";

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const cargarLeaflet = () => import("leaflet").then((m) => { window.L = m.default || m; return window.L; });

// Mapa de reportes con ubicación. Los que piden apoyo llevan borde rojo grueso.
// Al tocar un punto se abre una ventanita con enlaces a Google Maps (ruta y punto exacto).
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
  // Se redibuja solo si cambian los reportes o el idioma: así la ventanita de Google Maps no se cierra sola.
  const firma = t("es", "qu") + reportes.map((r) => `${r.id}:${r.estado}:${r.lat}:${r.lon}:${r.pide_apoyo}:${r.severidad}:${(r.otros || []).join()}`).join("|");
  useEffect(() => { dibujar(); }, [firma]); // eslint-disable-line react-hooks/exhaustive-deps
  function dibujar() {
    const L = window.L, m = mapa.current; if (!L || !m) return;
    if (capa.current) capa.current.remove();
    capa.current = L.layerGroup().addTo(m);
    const con = reportes.filter((r) => r.lat != null && r.lon != null);
    con.forEach((r) => {
      const c = L.circleMarker([r.lat, r.lon], { radius: 9, color: r.pide_apoyo ? "#d62839" : "#ffffff", weight: r.pide_apoyo ? 4 : 2, fillColor: SEVERIDAD[(r.severidad || 1) - 1].color, fillOpacity: 1 });
      const nombre = nombresTipos(r, t) + (r.comunidad ? " · " + r.comunidad : "");
      const pos = `${r.lat},${r.lon}`;
      c.bindTooltip(esc(nombre), { direction: "top", offset: [0, -8] });
      c.bindPopup(`<div style="font:15px/1.35 inherit;min-width:190px">
        <b>${esc(nombre)}</b>${r.pide_apoyo ? `<div style="color:#d62839;font-weight:600">${esc(t("Pide apoyo", "Yanapakuyta mañakun"))}</div>` : ""}
        <div style="opacity:.7;font-size:13px;margin:2px 0 8px">${Number(r.lat).toFixed(5)}, ${Number(r.lon).toFixed(5)}</div>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${pos}" target="_blank" rel="noopener" style="display:block;text-align:center;background:#1d4d35;color:#fff;border-radius:999px;padding:7px 12px;font-weight:600;text-decoration:none">${esc(t("Cómo llegar (Google Maps)", "Imanuy chayay (Google Maps)"))}</a>
        <a href="https://www.google.com/maps/search/?api=1&query=${pos}" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:6px;color:#1d4d35;font-weight:600">${esc(t("Ver el punto en Google Maps", "Google Mapschaw rikay"))}</a>
      </div>`, { offset: [0, -4] });
      if (onElegir) c.on("click", () => onElegir(r.id));
      c.addTo(capa.current);
    });
    const clave = con.map((r) => r.id).join();
    if (con.length && clave !== visto.current) { visto.current = clave; m.fitBounds(L.latLngBounds(con.map((r) => [r.lat, r.lon])).pad(0.3), { maxZoom: 13 }); }
  }
  return <div ref={caja} style={{ height: alto }} className="z-0 w-full overflow-hidden rounded-2xl bg-hielo-50" role="region" aria-label={t("Mapa de reportes de la comunidad", "Ayllupa willakuyninkunapa mapan")} />;
}
