"use client";
import PantallaZona from "../../components/PantallaZona";
import { useT } from "../../components/Idioma";

const PUNA = [3800, 4700];   // pastizales de puna

export default function Pastor() {
  const t = useT();
  return <PantallaZona modo="animal" ruta="/pastor" titulo={t(<>Protege a tus animales <em>esta noche</em></>, <>Uywaykikunata qawapay <em>kanan tsakay</em></>)} banda={PUNA} />;
}
