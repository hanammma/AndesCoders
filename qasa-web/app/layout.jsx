import "./globals.css";
import { IdiomaProvider } from "../components/Idioma";

export const metadata = {
  title: "Qasa · Alerta de heladas",
  description:
    "Alerta de heladas para papa, oca y olluco en Carhuaz y Recuay. Pronóstico de 3 km con IA, por WhatsApp y en quechua. Andes Coders, Hackathon IA PUCP 2026.",
};

export const viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;800&family=Instrument+Serif:ital@0;1&family=Source+Sans+3:wght@400;600;700&display=swap"
        />
      </head>
      <body className="font-sans text-[17px] leading-relaxed antialiased"><IdiomaProvider>{children}</IdiomaProvider></body>
    </html>
  );
}
