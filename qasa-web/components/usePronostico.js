"use client";
import { useEffect, useState } from "react";
import { pronostico, PUEBLOS } from "../lib/motor";

// Corre el modelo en el navegador. ?demo=1 usa la noche fría real del 1-2 ago 2024.
export function usePronostico() {
  const [estado, setEstado] = useState({ fase: "cargando", R: null, error: null, ejemplo: false });
  useEffect(() => {
    const ejemplo = new URLSearchParams(location.search).has("demo");
    setEstado((e) => ({ ...e, ejemplo }));
    pronostico({ ejemplo })
      .then((R) => setEstado({ fase: "listo", R, error: null, ejemplo }))
      .catch((err) => setEstado({ fase: "error", R: null, error: String(err.message || err), ejemplo }));
  }, []);
  return estado;
}

// Pueblo elegido: ?pueblo=, si no el último guardado, si no Carhuaz.
export function usePueblo() {
  const [nombre, setNombre] = useState("Carhuaz");
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("pueblo");
    const g = localStorage.getItem("qasa_pueblo");
    const n = [q, g].find((x) => x && PUEBLOS.some((p) => p.n === x));
    if (n) setNombre(n);
  }, []);
  const elegir = (n) => { setNombre(n); try { localStorage.setItem("qasa_pueblo", n); } catch {} };
  return [nombre, elegir];
}
