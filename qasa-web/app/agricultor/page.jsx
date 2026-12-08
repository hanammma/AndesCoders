"use client";
import PantallaZona from "../../components/PantallaZona";
import { useT } from "../../components/Idioma";

export default function Agricultor() {
  const t = useT();
  return <PantallaZona modo="cultivo" ruta="/agricultor" titulo={t(<>¿Helará esta noche <em>en mi chacra?</em></>, <>Kanan tsakay, <em>¿chakraachaw qasanqa?</em></>)} />;
}
