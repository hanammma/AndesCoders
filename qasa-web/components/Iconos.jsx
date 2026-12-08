// Íconos planos de Qasa (en lugar de emojis): mismo trazo y paleta en todas las pantallas.
const T = { stroke: "currentColor", strokeWidth: 1.6, strokeLinejoin: "round", strokeLinecap: "round" };

const DIBUJOS = {
  papa: (
    <>
      <path d="M7 15c-2-4 1-9 6-9.5s8 2.5 7.5 7-3.5 7-8 7S8.5 18 7 15z" fill="#c99a5b" {...T} />
      <circle cx="11" cy="10" r=".9" fill="#7a5530" /><circle cx="15.5" cy="12.5" r=".9" fill="#7a5530" /><circle cx="12" cy="15.5" r=".9" fill="#7a5530" />
    </>
  ),
  oca: (
    <>
      <path d="M6 17c0-6 3-11 6-11s6 5 6 11c0 2-2.5 3-6 3s-6-1-6-3z" fill="#e8885a" {...T} />
      <path d="M8 11h8M7.2 14h9.6M7 17h10" stroke="#b85a32" strokeWidth="1.2" />
      <path d="M12 6c0-2 1-3 2.5-3.5" {...T} fill="none" />
    </>
  ),
  olluco: (
    <>
      <ellipse cx="9.5" cy="14" rx="5" ry="4.5" fill="#f2c230" {...T} />
      <ellipse cx="16" cy="12" rx="4" ry="3.6" fill="#ec6a8c" {...T} />
      <path d="M8 12.5l.6.6M10.5 15l.6.6M15.5 11l.6.6" stroke="#9c5a00" strokeWidth="1.3" />
    </>
  ),
  haba: (
    <>
      <path d="M4.5 15c2-6 9-10 15-9-1 6-7 11-13.5 11-1.2 0-1.8-.8-1.5-2z" fill="#7fb85a" {...T} />
      <circle cx="9" cy="13.5" r="1.7" fill="#b9de8f" stroke="currentColor" strokeWidth="1" /><circle cx="12.6" cy="11" r="1.7" fill="#b9de8f" stroke="currentColor" strokeWidth="1" /><circle cx="16" cy="8.8" r="1.6" fill="#b9de8f" stroke="currentColor" strokeWidth="1" />
    </>
  ),
  quinua: (
    <>
      <path d="M12 21V9" {...T} fill="none" />
      <path d="M12 9c-3-1-4-4-3-6 2 0 3.5 2 3 6zM12 9c3-1 4-4 3-6-2 0-3.5 2-3 6z" fill="#d9472b" {...T} />
      <path d="M12 13c-3 0-5-2-5-4 2 0 4 1.5 5 4zM12 13c3 0 5-2 5-4-2 0-4 1.5-5 4z" fill="#e8873a" {...T} />
      <path d="M12 17c-2.5 0-4-1.5-4.5-3.3 2 0 3.6 1.2 4.5 3.3zM12 17c2.5 0 4-1.5 4.5-3.3-2 0-3.6 1.2-4.5 3.3z" fill="#f2c230" {...T} />
    </>
  ),
  maiz: (
    <>
      <path d="M12 3c2.8 0 4 4 4 8.5S14.5 20 12 20s-4-4-4-8.5S9.2 3 12 3z" fill="#f2c230" {...T} />
      <path d="M10 7h4M9.4 10h5.2M9.3 13h5.4M9.8 16h4.4M12 4v15" stroke="#c4900e" strokeWidth="1" />
      <path d="M8 13c-2 2-3 5-2.5 8 2-1 4-3 6-1M16 13c2 2 3 5 2.5 8-2-1-4-3-6-1" fill="#7fb85a" {...T} />
    </>
  ),
  alpaca: (
    <>
      <path d="M7 20v-5c0-2 1-3 3-3h4c1.5 0 2.5-1 2.5-2.5V6c0-1 .7-2 2-2s2 1 2 2v1.5" fill="#f4ede1" {...T} />
      <path d="M8 13c-1.5-1-1.2-3 .5-3.2M7 20h2M13 20h2M13 15v5M9 15v5" {...T} fill="none" />
      <path d="M17.2 4.2l-.4-2M19.6 4.2l.6-2" {...T} fill="none" />
      <circle cx="19.2" cy="6" r=".7" fill="currentColor" />
    </>
  ),
  oveja: (
    <>
      <path d="M6 15a3 3 0 0 1 0-6 3 3 0 0 1 5-2 3 3 0 0 1 5 1 3 3 0 0 1 1 6 3 3 0 0 1-5 1.5A3 3 0 0 1 6 15z" fill="#f4ede1" {...T} />
      <ellipse cx="18.5" cy="11.5" rx="2.2" ry="2.8" fill="#3b3a36" {...T} />
      <path d="M8.5 16v4M14 16.5v3.5" {...T} fill="none" />
    </>
  ),
  vaca: (
    <>
      <rect x="4" y="9" width="12" height="8" rx="3" fill="#ffffff" {...T} />
      <path d="M7 9.5c1 2 3 2 3.5 0M11 17c0-2 2-3 3-2" fill="#3b3a36" stroke="none" />
      <rect x="15" y="6.5" width="5.5" height="6" rx="2.2" fill="#ffffff" {...T} />
      <rect x="15.8" y="10.5" width="4" height="2.6" rx="1.2" fill="#f3b3b3" {...T} />
      <path d="M15.5 6.5l-1-2M20 6.5l1-2M6.5 17v3M13.5 17v3" {...T} fill="none" />
    </>
  ),
  cuy: (
    <>
      <path d="M4 16c0-4 3-7 8-7s8 2.5 8 5.5S17 19 12 19s-8-.5-8-3z" fill="#c98a4b" {...T} />
      <path d="M12 9.2c-1 2-1 5 1 9.6" stroke="#f4ede1" strokeWidth="2.4" />
      <circle cx="17" cy="12.5" r=".8" fill="currentColor" /><path d="M16 9.6c.3-1 1.4-1.4 2.2-.8" {...T} fill="none" />
    </>
  ),
  municipalidad: (
    <>
      <path d="M3 9l9-5 9 5z" fill="#c4553b" {...T} />
      <rect x="4" y="9" width="16" height="10" fill="#f2d27a" {...T} />
      <path d="M7 12v5M10.5 12v5M13.5 12v5M17 12v5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 20h18" {...T} />
    </>
  ),
  agricultor: (
    <>
      <path d="M4 13c4-1 12-1 16 0" fill="none" {...T} />
      <ellipse cx="12" cy="11" rx="5" ry="2.5" fill="#d9b26a" {...T} />
      <path d="M8.5 10.5c0-3 1.5-5 3.5-5s3.5 2 3.5 5" fill="#d9b26a" {...T} />
      <path d="M8 13.5c0 3 1.8 5.5 4 5.5s4-2.5 4-5.5" fill="#c98a5a" {...T} />
      <path d="M8.8 10.4h6.4" stroke="#b33a3a" strokeWidth="1.6" />
    </>
  ),
  termometro: (
    <>
      <path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" fill="#ffffff" {...T} />
      <circle cx="12" cy="17.5" r="2.2" fill="#4f9fd8" /><path d="M12 15.5V9" stroke="#4f9fd8" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  reloj: (
    <>
      <circle cx="12" cy="12" r="8" fill="#ffffff" {...T} />
      <path d="M12 7.5V12l3 2" {...T} fill="none" />
    </>
  ),
  gota: (
    <path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z" fill="#7cc4ec" {...T} />
  ),
  viento: (
    <path d="M3.5 9h11a2.5 2.5 0 1 0-2.5-2.5M3.5 13h14a2.5 2.5 0 1 1-2.5 2.5M3.5 17h7" {...T} fill="none" />
  ),
  luna: (
    <>
      <path d="M15.5 4a8 8 0 1 0 4.5 12.5A7 7 0 0 1 15.5 4z" fill="#f2d27a" {...T} />
      <path d="M6 5l.5 1.2L7.7 6.7 6.5 7.2 6 8.4l-.5-1.2-1.2-.5 1.2-.5z" fill="#ffffff" />
    </>
  ),
  montana: (
    <>
      <path d="M2.5 19l6.5-11 3.5 5.5 2.5-3.5 6.5 9z" fill="#8cc63f" {...T} />
      <path d="M7 10.5l2-2.5 1.6 2.6-1.4.9zM14 12l1-1.5 1.3 1.8" fill="#ffffff" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </>
  ),
  escarcha: (
    <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M10 4.5l2 1.8 2-1.8M10 19.5l2-1.8 2 1.8" {...T} fill="none" stroke="#2a7fbf" />
  ),
  campana: (
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" fill="#f2c230" {...T} />
      <path d="M10 20a2 2 0 0 0 4 0" {...T} fill="none" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5z" fill="#25d366" {...T} />
      <path d="M9 8.5c.3-.6.8-.6 1-.2l.8 1.7c.1.3 0 .5-.2.7l-.5.5c.5 1.2 1.5 2.2 2.7 2.7l.5-.5c.2-.2.4-.3.7-.2l1.7.8c.4.2.4.7-.2 1-1 .6-2.3.5-3.6-.3a8 8 0 0 1-3-3c-.8-1.3-.9-2.6-.4-3.4z" fill="#ffffff" />
    </>
  ),
  reporte: (
    <>
      <path d="M6 3.5h8.5L18.5 7.5V20.5H6z" fill="#ffffff" {...T} />
      <path d="M14.5 3.5v4h4" {...T} fill="none" />
      <path d="M9 16v-2.5M12 16v-5M15 16v-3.5" stroke="#3f8f3a" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  granizo: (
    <>
      <path d="M7 13.5a4 4 0 0 1-.4-8 5 5 0 0 1 9.6 1.2A3.5 3.5 0 0 1 17 13.5z" fill="#dfe9ef" {...T} />
      <circle cx="8.5" cy="17" r="1.3" fill="#ffffff" {...T} strokeWidth="1.1" /><circle cx="12.5" cy="19.5" r="1.3" fill="#ffffff" {...T} strokeWidth="1.1" /><circle cx="15.5" cy="16.5" r="1.3" fill="#ffffff" {...T} strokeWidth="1.1" />
    </>
  ),
  nevada: (
    <>
      <path d="M7 13a4 4 0 0 1-.4-8 5 5 0 0 1 9.6 1.2A3.5 3.5 0 0 1 17 13z" fill="#dfe9ef" {...T} />
      <path d="M8.5 15.5v4M6.8 17.5h3.4M15 15.5v4M13.3 17.5h3.4" stroke="#2a7fbf" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  telefono: (
    <path d="M6.5 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z" fill="#8cc63f" {...T} />
  ),
  camara: (
    <>
      <path d="M3.5 8.5a2 2 0 0 1 2-2h2l1.5-2h6l1.5 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" fill="#ffffff" {...T} />
      <circle cx="12" cy="13" r="3.5" fill="#8cc63f" {...T} />
    </>
  ),
  usuario: (
    <>
      <circle cx="12" cy="8.5" r="4" fill="#f2d27a" {...T} />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0z" fill="#8cc63f" {...T} />
    </>
  ),
  ubicacion: (
    <>
      <path d="M12 21s-6.5-6.3-6.5-11a6.5 6.5 0 0 1 13 0C18.5 14.7 12 21 12 21z" fill="#7a2e6e" {...T} />
      <circle cx="12" cy="10" r="2.4" fill="#ffffff" />
    </>
  ),
};

// Ícono suelto, sin círculo detrás. En fondos oscuros se pasa oscuro para que el trazo sea blanco.
export function Insignia({ nombre, size = 44, oscuro = false, className = "" }) {
  return <Icono nombre={nombre} size={Math.round(size * 0.8)} trazo={oscuro ? "#ffffff" : "#1d3a2b"} className={className} />;
}

export default function Icono({ nombre, size = 22, className = "", trazo = "#1d3a2b" }) {
  const d = DIBUJOS[nombre];
  if (!d) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={`inline-block shrink-0 ${trazo === "#ffffff" ? "icono-oscuro" : ""} ${className}`} style={{ color: trazo }} aria-hidden="true">
      {d}
    </svg>
  );
}
