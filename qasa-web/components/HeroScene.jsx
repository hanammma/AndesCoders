// Noche en la Cordillera Blanca: nevados, cerros y andenes de papa con escarcha.
// SVG puro, sin imágenes externas. Las estrellas y la escarcha usan un aleatorio con semilla
// para que el dibujo sea siempre el mismo.

function aleatorio(semilla) {
  let s = semilla;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const W = 1440, H = 720;

// Picos de la cordillera (x, y): un perfil dentado como el de los nevados.
const PICOS = [
  [0, 430], [70, 380], [130, 405], [210, 300], [260, 335], [330, 250], [380, 290], [440, 270],
  [500, 330], [560, 230], [600, 255], [660, 190], [720, 240], [790, 215], [850, 280], [920, 225],
  [980, 265], [1050, 205], [1110, 250], [1180, 300], [1240, 260], [1300, 320], [1380, 300], [1440, 350],
];

function nieve() {
  // Un casquete por cada pico (punto más alto que sus vecinos).
  const out = [];
  for (let i = 1; i < PICOS.length - 1; i++) {
    const [x, y] = PICOS[i], [xa, ya] = PICOS[i - 1], [xb, yb] = PICOS[i + 1];
    if (y < ya && y < yb) {
      const f = 0.42;
      out.push(`M${x + (xa - x) * f},${y + (ya - y) * f} L${x},${y} L${x + (xb - x) * f},${y + (yb - y) * f}
        L${x + (xb - x) * f * 0.55},${y + (yb - y) * f * 0.75} L${x + (xb - x) * f * 0.2},${y + (yb - y) * f * 1.05}
        L${x + (xa - x) * f * 0.35},${y + (ya - y) * f * 0.8} Z`);
    }
  }
  return out;
}

// Andenes: franjas curvas que bajan hacia el frente.
const ANDENES = [
  { y: 520, amp: 18, fill: "#1f4a33" },
  { y: 568, amp: 22, fill: "#245539" },
  { y: 622, amp: 26, fill: "#2a5f40" },
  { y: 682, amp: 30, fill: "#2f6845" },
];
const borde = (y, amp) =>
  `M0,${y} C${W * 0.25},${y - amp} ${W * 0.5},${y + amp} ${W * 0.75},${y - amp * 0.6} S${W},${y + amp * 0.4} ${W},${y}`;
const yBorde = (x, y, amp) => y - amp * Math.sin((x / W) * Math.PI * 2) * 0.55;

export default function HeroScene() {
  const r = aleatorio(7);
  const estrellas = Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * 300, s: 0.6 + r() * 1.6, t: r() > 0.8 }));
  const surcos = [], escarcha = [];
  ANDENES.forEach((a, k) => {
    for (let x = 12; x < W; x += 26 - k * 3) {
      const y = yBorde(x, a.y, a.amp) + 14 + k * 4;
      surcos.push({ x: x + (r() - 0.5) * 4, y, rx: 5 + k * 1.3, ry: 3 + k * 0.8 });
      if (r() > 0.55) escarcha.push({ x: x + r() * 10, y: y - 6 - r() * 6, s: 1.5 + r() * 2.2 + k * 0.5, t: r() > 0.6 });
    }
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#081511" />
          <stop offset="1" stopColor="#1b3b38" />
        </linearGradient>
        <linearGradient id="cordillera" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f6f72" />
          <stop offset="1" stopColor="#2b4746" />
        </linearGradient>
        <radialGradient id="halo">
          <stop offset="0" stopColor="#d7ecf6" stopOpacity=".35" />
          <stop offset="1" stopColor="#d7ecf6" stopOpacity="0" />
        </radialGradient>
        <symbol id="cristal" viewBox="-10 -10 20 20">
          <path d="M0,-10 L1.6,-1.6 L10,0 L1.6,1.6 L0,10 L-1.6,1.6 L-10,0 L-1.6,-1.6 Z" fill="#eaf6fc" />
        </symbol>
      </defs>

      <rect width={W} height={H} fill="url(#cielo)" />
      {estrellas.map((e, i) => (
        <circle key={i} cx={e.x} cy={e.y} r={e.s} fill="#eaf6fc" className={e.t ? "titila" : undefined} opacity={e.t ? 1 : 0.55} />
      ))}
      <circle cx="1180" cy="120" r="120" fill="url(#halo)" />
      <circle cx="1180" cy="120" r="36" fill="#f1f8fc" />
      <circle cx="1192" cy="112" r="34" fill="#0d1d19" opacity=".9" />

      {/* Cordillera Blanca con nieve */}
      <path d={`M${PICOS.map((p) => p.join(",")).join(" L")} L${W},${H} L0,${H} Z`} fill="url(#cordillera)" />
      {nieve().map((d, i) => <path key={i} d={d} fill="#e6f2f7" />)}
      <path d={`M${PICOS.map((p) => p.join(",")).join(" L")}`} fill="none" stroke="#d7ecf6" strokeOpacity=".25" strokeWidth="1.5" />

      {/* Cerros intermedios */}
      <path d={`M0,470 C220,400 380,430 560,410 S900,380 1080,420 S1330,400 ${W},430 L${W},${H} L0,${H} Z`} fill="#173a2c" />
      <path d={`M0,500 C260,455 520,490 760,470 S1180,450 ${W},480 L${W},${H} L0,${H} Z`} fill="#1a4230" />

      {/* Andenes de papa con escarcha */}
      {ANDENES.map((a, k) => (
        <g key={k}>
          <path d={`${borde(a.y, a.amp)} L${W},${H} L0,${H} Z`} fill={a.fill} />
          <path d={borde(a.y, a.amp)} fill="none" stroke="#d7ecf6" strokeOpacity=".55" strokeWidth="2.5" />
        </g>
      ))}
      {surcos.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill="#0f2a1e" opacity=".55" />)}
      {escarcha.map((e, i) => (
        <use key={i} href="#cristal" x={e.x - e.s} y={e.y - e.s} width={e.s * 2} height={e.s * 2} className={e.t ? "titila" : undefined} />
      ))}
    </svg>
  );
}
