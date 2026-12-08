"use client";
import PantallaZona from "../../components/PantallaZona";

const PUNA = [3800, 4700];   // pastizales de puna

export default function Pastor() {
  return <PantallaZona modo="animal" ruta="/pastor" titulo={<>Protege a tus animales <em>esta noche</em></>} banda={PUNA} />;
}
