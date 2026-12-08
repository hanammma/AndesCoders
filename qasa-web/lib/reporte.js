// Reporte PDF de una página por bloque, con la identidad de Qasa. Se arma en el navegador con jsPDF
// (texto vectorial, sin capturas de pantalla) y se descarga con un clic.
import { NIVELES, NX, NY, f1, miles, horaLima, datosEstaticos } from "./motor";
import { APOYO_MUNICIPAL } from "./consejos";
import { fechaNoche } from "./mensajes";

const VERDE = [12, 29, 23], PUNA = [29, 77, 53], BROTE = [140, 198, 63], HOJA = [63, 143, 58], SALVIA = [243, 247, 240], TINTA = [19, 32, 27];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Helvetica de jsPDF usa WinAnsi: sin signo menos tipográfico ni espacios finos.
const t = (s) => String(s).replace(/−/g, "-").replace(/[   ]/g, " ").replace(/→/g, "a").replace(/\*\*/g, "");

function mapaCanvas(R, puntos) {
  const S = datosEstaticos(), k = 8, cv = document.createElement("canvas");
  cv.width = NX * k; cv.height = NY * k;
  const g = cv.getContext("2d");
  const lo = [238, 243, 234], hi = [176, 188, 172];
  for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) {
    const z = S.dem[r][c], zx = S.dem[r][Math.min(c + 1, NX - 1)] - S.dem[r][Math.max(c - 1, 0)], zy = S.dem[Math.min(r + 1, NY - 1)][c] - S.dem[Math.max(r - 1, 0)][c];
    const luz = Math.max(0.8, Math.min(1.08, 0.95 + (-zx + zy) / 9000)), a = Math.min(Math.max(z, 0), 5500) / 5500;
    const [R0, G0, B0] = lo.map((v, i) => Math.round((v + (hi[i] - v) * a) * luz));
    g.fillStyle = z < 50 ? "#dcebf2" : `rgb(${R0},${G0},${B0})`;
    g.fillRect(c * k, (NY - 1 - r) * k, k, k);
    const cel = R.get(r, c);
    if (cel && cel.nivel >= 0) { const [x, y, d] = rgb(NIVELES[cel.nivel].color); g.fillStyle = `rgba(${x},${y},${d},.55)`; g.fillRect(c * k, (NY - 1 - r) * k, k, k); }
  }
  const lat0 = S.wrf_lats[0], lat1 = S.wrf_lats[NY - 1], lon0 = S.wrf_lons[0], lon1 = S.wrf_lons[NX - 1];
  const pos = (la, lo) => [((lo - lon0) / (lon1 - lon0) * (NX - 1) + 0.5) / NX, 1 - ((la - lat0) / (lat1 - lat0) * (NY - 1) + 0.5) / NY];
  return { url: cv.toDataURL("image/png"), puntos: puntos.map((p) => ({ ...p, xy: pos(p.lat, p.lon) })) };
}

const W = 210, H = 297, M = 14;
function herramientas(doc) {
  const fill = (c) => doc.setFillColor(...c), color = (c) => doc.setTextColor(...c), font = (st, sz) => { doc.setFont("helvetica", st); doc.setFontSize(sz); };

  function cabecera(sub) {
    fill(VERDE); doc.rect(0, 0, W, 30, "F");
    fill(PUNA); doc.triangle(130, 30, 165, 12, 190, 30, "F"); doc.triangle(160, 30, 185, 8, 210, 30, "F");
    fill([255, 255, 255]); doc.triangle(185, 8, 181.5, 12.5, 188.5, 12.5, "F"); doc.triangle(165, 12, 162, 15.5, 168, 15.5, "F");
    color([255, 255, 255]); font("bold", 20); doc.text("Qasa", M, 15);
    color(BROTE); font("bold", 7.5); doc.text(t("ALERTA DE HELADAS · CORDILLERA BLANCA"), M, 21.5, { charSpace: 0.6 });
    color([255, 255, 255]); font("normal", 8.5); doc.text(t(sub), M, 26.5);
  }
  function pie() {
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); doc.setDrawColor(210, 220, 205); doc.line(M, H - 14, W - M, H - 14);
      color([110, 125, 115]); font("normal", 7.5);
      doc.text(t("Qasa · Andes Coders · Hackathon IA PUCP 2026 · Pronóstico GFS 27 km llevado a 3 km con IA. Consejos generales: validar con la Agencia Agraria."), M, H - 9.5, { maxWidth: W - 2 * M - 14 });
      doc.text(`${i}/${n}`, W - M, H - 9.5, { align: "right" });
    }
  }
  function antetitulo(txt, x, y) { color(HOJA); font("bold", 7.5); doc.text(t(txt.toUpperCase()), x, y, { charSpace: 0.5 }); }
  function titulo(txt, x, y, sz = 15) { color(TINTA); font("bold", sz); doc.text(t(txt), x, y); }
  function parrafo(txt, x, y, w, sz = 9.5, st = "normal") { color(TINTA); font(st, sz); const l = doc.splitTextToSize(t(txt), w); doc.text(l, x, y); return y + l.length * sz * 0.42; }
  function punto(n, x, y, r = 1.6) { fill(rgb(NIVELES[n].color)); doc.circle(x, y, r, "F"); }

  return { fill, color, font, cabecera, pie, antetitulo, titulo, parrafo, punto };
}

export async function descargarReporte({ R, filas, ambito, url }) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const max = filas.reduce((m, f) => Math.max(m, f.nivel), 0);
  const { fill, color, font, cabecera, pie, antetitulo, titulo, parrafo, punto } = herramientas(doc);

  // ── Página 1: resumen, mapa y apoyo ──
  cabecera(`${fechaNoche(R)} · de 6 p. m. a 7 a. m. · ${ambito}`);
  fill(SALVIA); doc.rect(0, 30, W, H - 30, "F");
  antetitulo("Resumen de la noche", M, 41);
  titulo(max === 0 ? "Sin helada en las zonas de cultivo" : `${NIVELES[max].nombre}: actuar hoy en la tarde`, M, 48.5, 16);
  const cw = (W - 2 * M - 9) / 4;
  [3, 2, 1, 0].forEach((n, i) => {
    const x = M + i * (cw + 3), cnt = filas.filter((f) => f.nivel === n).length;
    fill([255, 255, 255]); doc.roundedRect(x, 54, cw, 24, 3, 3, "F");
    fill(rgb(NIVELES[n].color)); doc.roundedRect(x, 54, 2.2, 24, 1, 1, "F");
    color(TINTA); font("bold", 20); doc.text(String(cnt), x + 6, 66);
    font("bold", 8); doc.text(t(`${cnt === 1 ? "pueblo" : "pueblos"} · ${NIVELES[n].nombre.toLowerCase()}`), x + 6, 71.5);
    color([110, 125, 115]); font("normal", 7); doc.text(t(`mínima ${NIVELES[n].rango}`), x + 6, 75.5);
  });

  const mw = 72, mh = mw * NY / NX, my = 91;
  const mapa = mapaCanvas(R, filas.map((f) => ({ n: f.n, lat: f.lat, lon: f.lon, nivel: f.nivel })));
  fill([255, 255, 255]); doc.roundedRect(M - 2, my - 9, mw + 4, mh + 19, 3, 3, "F");
  antetitulo("Mapa de 3 km", M + 1, my - 3.5);
  doc.addImage(mapa.url, "PNG", M, my, mw, mh);
  mapa.puntos.forEach((p) => {
    const x = M + p.xy[0] * mw, y = my + p.xy[1] * mh;
    fill([255, 255, 255]); doc.circle(x, y, 1.6, "F"); punto(Math.max(p.nivel, 0), x, y, 1.15);
    color(TINTA); font("bold", 5.5);
    if (p.xy[0] > 0.68) doc.text(t(p.n), x - 2.2, y + 0.9, { align: "right" }); else doc.text(t(p.n), x + 2.2, y + 0.9);
  });
  let ly = my + mh + 5;
  NIVELES.forEach((n, i) => { const x = M + (i % 2) * 37; const y = ly + Math.floor(i / 2) * 4; punto(i, x + 1, y - 0.9, 1.1); color(TINTA); font("normal", 6.5); doc.text(t(`${n.nombre} (${n.rango})`), x + 3, y); });

  // columna derecha: pueblos en alerta y qué hacer
  const cx = M + mw + 8, cwid = W - M - cx;
  let y = my - 3.5;
  antetitulo("Pueblos en alerta", cx, y); y += 6;
  const alerta = filas.filter((f) => f.nivel >= 1);
  if (!alerta.length) { y = parrafo("Ningún pueblo con helada en las chacras (3 300 a 3 900 m). Mínimas sobre 3 °C.", cx, y, cwid); }
  alerta.slice(0, 12).forEach((f) => {
    punto(f.nivel, cx + 1.5, y - 1.1); color(TINTA); font("bold", 9.5); doc.text(t(f.n), cx + 5, y);
    const ancho = doc.getTextWidth(t(f.n));
    font("normal", 7.5); color([110, 125, 115]); doc.text(t(`${f.prov} · ${miles(f.k.dem)} m`), cx + 5 + ancho + 2, y);
    color(TINTA); font("bold", 9.5); doc.text(t(`${f1(f.k.tmin)} °C`), W - M - 16, y, { align: "right" }); font("normal", 7.5); doc.text(t(horaLima(f.k.hora)), W - M, y, { align: "right" });
    y += 5.6;
  });
  if (alerta.length > 12) { color([110, 125, 115]); font("normal", 8); doc.text(`y ${alerta.length - 12} más (ver la lista completa)`, cx, y); y += 5; }
  y += 3;
  const caja = y;
  let yy = caja + 7;
  const lineas = [];
  lineas.push(["Apoyo municipal", APOYO_MUNICIPAL[max]]);
  if (max >= 1) {
    lineas.push(["Hoy en la tarde", "Regar ligero de 3 a 5 p. m.; " + (max >= 2 ? "cubrir plantas pequeñas o en flor y aporcar; " : "") + (max >= 3 ? "cosechar lo que esté listo; " : "") + "guardar crías en corrales techados."]);
    lineas.push(["En la madrugada", "La hora más fría llega antes del amanecer: abrigar a niños y adultos mayores; ventilar si se usa brasero."]);
    lineas.push(["Mañana", "Esperar 2 o 3 días antes de dar la chacra por perdida; registrar daños (EDAN) si se perdió más de la mitad."]);
  }
  const alto = lineas.reduce((a, [, d]) => a + 5 + doc.splitTextToSize(t(d), cwid - 6).length * 3.6 + 2, 4);
  fill(VERDE); doc.roundedRect(cx - 2, caja, cwid + 2, alto + 4, 3, 3, "F");
  lineas.forEach(([h, d]) => {
    color(BROTE); font("bold", 7.5); doc.text(t(h.toUpperCase()), cx + 2, yy, { charSpace: 0.4 }); yy += 4;
    color([255, 255, 255]); font("normal", 8.5); const l = doc.splitTextToSize(t(d), cwid - 6); doc.text(l, cx + 2, yy); yy += l.length * 3.6 + 3;
  });

  // ── Página 2: lista completa por nivel ──
  doc.addPage(); cabecera(`Lista completa · ${fechaNoche(R)}`);
  y = 42; antetitulo("Pueblos por riesgo", M, y); y += 7;
  titulo("Del más frío al menos frío", M, y, 14); y += 4;
  color([110, 125, 115]); font("normal", 8); doc.text(t("Para cada pueblo se toma la chacra más expuesta (3 300 a 3 900 m) en unos 8 km a la redonda."), M, y + 4); y += 10;
  for (const n of [3, 2, 1, 0]) {
    const g = filas.filter((f) => f.nivel === n); if (!g.length) continue;
    if (y + 16 > H - 20) { doc.addPage(); cabecera("Lista completa (continuación)"); y = 40; }
    const [a, b, c] = rgb(NIVELES[n].color);
    doc.setFillColor(a + (255 - a) * 0.82, b + (255 - b) * 0.82, c + (255 - c) * 0.82); doc.roundedRect(M, y, W - 2 * M, 9, 2, 2, "F");
    fill([a, b, c]); doc.rect(M, y, 2, 9, "F");
    color(TINTA); font("bold", 10); doc.text(t(`${NIVELES[n].nombre}`), M + 5, y + 6);
    font("normal", 8); doc.text(t(`${g.length} ${g.length === 1 ? "pueblo" : "pueblos"} · mínima ${NIVELES[n].rango}`), W - M - 3, y + 6, { align: "right" });
    y += 9;
    color([80, 95, 85]); font("bold", 7); ["PUEBLO", "PROVINCIA", "ALTITUD", "MÍNIMA", "HORA"].forEach((h, i) => doc.text(t(h), [M + 5, M + 70, M + 115, M + 145, W - M - 3][i], y + 5, { align: i >= 2 ? "right" : "left" }));
    y += 7;
    g.forEach((f, i) => {
      if (y + 7 > H - 20) { doc.addPage(); cabecera("Lista completa (continuación)"); y = 40; }
      if (i % 2 === 0) { fill(SALVIA); doc.rect(M, y, W - 2 * M, 6.5, "F"); }
      color(TINTA); font("bold", 9); doc.text(t(f.n), M + 5, y + 4.5);
      font("normal", 9); doc.text(t(f.prov), M + 70, y + 4.5); doc.text(t(`${miles(f.k.dem)} m`), M + 115, y + 4.5, { align: "right" });
      font("bold", 9); doc.text(t(`${f1(f.k.tmin)} °C`), M + 145, y + 4.5, { align: "right" }); font("normal", 9); doc.text(t(horaLima(f.k.hora)), W - M - 3, y + 4.5, { align: "right" });
      y += 6.5;
    });
    y += 6;
  }
  if (url) { color(HOJA); font("normal", 8.5); doc.textWithLink(t(`Mapa interactivo: ${url}`), M, Math.min(y + 2, H - 18), { url }); }
  pie();
  const nombre = R.ejemplo ? "qasa-reporte-ejemplo-2024-08-01.pdf" : `qasa-reporte-${R.horas[0].slice(0, 4)}-${R.horas[0].slice(4, 6)}-${R.horas[0].slice(6, 8)}.pdf`;
  doc.save(nombre);
}

// ── Reporte del agricultor o del pastor: su zona, la curva de la noche y qué hacer ──
export async function descargarReporteZona({ R, zona, pueblo, modo, puntos, url }) {
  const { jsPDF } = await import("jspdf");
  const A = await import("./asistente");
  const { CULTIVOS, ETAPAS, ANIMALES } = await import("./consejos");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const { fill, color, font, cabecera, pie, antetitulo, titulo, parrafo, punto } = herramientas(doc);
  const c = A.leerNoche(zona, R.horas), nivel = Math.max(zona.nivel, 0), animal = modo === "animal";
  const GRIS = [110, 125, 115];
  let y;
  const nueva = (sub) => { doc.addPage(); cabecera(sub); fill(SALVIA); doc.rect(0, 30, W, H - 30, "F"); y = 42; };
  const cabe = (h) => { if (y + h > H - 20) nueva(`${pueblo} · continuación`); };

  // caja verde con secciones de viñetas; si no cabe entera, se parte por secciones
  function medir(secciones, w) {
    font("normal", 9);
    const med = secciones.map(([h, items]) => [h, items.map((s) => doc.splitTextToSize(t(s), w - 12))]);
    return [med, med.reduce((a, [, its]) => a + 7 + its.reduce((b, l) => b + l.length * 3.9 + 1.6, 0), 6)];
  }
  function caja(secciones, x = M, w = W - 2 * M) {
    const [med, alto] = medir(secciones, w);
    if (y + alto > H - 20 && secciones.length > 1) { secciones.forEach((sec) => caja([sec], x, w)); return; }
    cabe(alto);
    fill(VERDE); doc.roundedRect(x, y, w, alto, 3, 3, "F");
    let yy = y + 8;
    med.forEach(([h, its]) => {
      color(BROTE); font("bold", 7.5); doc.text(t(h.toUpperCase()), x + 5, yy, { charSpace: 0.4 }); yy += 5;
      its.forEach((l) => { fill(BROTE); doc.circle(x + 6, yy - 1.1, 0.7, "F"); color([255, 255, 255]); font("normal", 9); doc.text(l, x + 9, yy); yy += l.length * 3.9 + 1.6; });
      yy += 2;
    });
    y += alto + 5;
  }

  // ── Página 1 ──
  cabecera(`${fechaNoche(R)} · de 6 p. m. a 7 a. m. · ${pueblo}`);
  fill(SALVIA); doc.rect(0, 30, W, H - 30, "F");
  antetitulo(animal ? "Tus animales esta noche" : "Tu chacra esta noche", M, 41);
  titulo(`${NIVELES[nivel].nombre} en ${pueblo}`, M, 49, 18);
  color(GRIS); font("normal", 9);
  doc.text(t(`${animal ? "Pastizales altos" : "Chacras"} cerca de ${pueblo} · ${miles(zona.dem)} m de altitud`), M, 55);

  const cw = (W - 2 * M - 9) / 4;
  [["Mínima", `${f1(c.tmin)} °C`], ["Hora más fría", c.hora], ["Humedad", `${Math.round(c.rh)} %`], ["Viento", `${f1(c.viento)} m/s`]].forEach(([e, v], i) => {
    const x = M + i * (cw + 3);
    fill([255, 255, 255]); doc.roundedRect(x, 60, cw, 21, 3, 3, "F");
    fill(i === 0 ? rgb(NIVELES[nivel].color) : BROTE); doc.roundedRect(x, 60, 2.2, 21, 1, 1, "F");
    color(GRIS); font("normal", 7.5); doc.text(t(e), x + 6, 67);
    color(TINTA); font("bold", 15); doc.text(t(v), x + 6, 75.5);
  });

  // curva de la noche (vector)
  const gx = M, gy = 89, gw = 112, gh = 66;
  fill([255, 255, 255]); doc.roundedRect(gx, gy, gw, gh, 3, 3, "F");
  antetitulo("Hora por hora", gx + 5, gy + 7);
  const a = zona.curva, b = zona.curvaGFS, n = a.length, x0 = gx + 12, x1 = gx + gw - 8, y0 = gy + 14, y1 = gy + gh - 14;
  const lo = Math.min(...a, ...b, 0) - 1, hi = Math.max(...a, ...b) + 1;
  const X = (i) => x0 + (i * (x1 - x0)) / Math.max(n - 1, 1), Y = (v) => y1 - ((v - lo) * (y1 - y0)) / (hi - lo);
  doc.setLineDashPattern([1, 1], 0); doc.setDrawColor(79, 159, 216); doc.setLineWidth(0.3); doc.line(x0, Y(0), x1, Y(0));
  color([79, 159, 216]); font("normal", 7); doc.text("0 °C", x0 - 1.5, Y(0) + 1, { align: "right" });
  doc.setLineDashPattern([1.6, 1.2], 0); doc.setDrawColor(160, 168, 162); doc.setLineWidth(0.5);
  for (let i = 1; i < n; i++) doc.line(X(i - 1), Y(b[i - 1]), X(i), Y(b[i]));
  doc.setLineDashPattern([], 0); doc.setDrawColor(...HOJA); doc.setLineWidth(1);
  for (let i = 1; i < n; i++) doc.line(X(i - 1), Y(a[i - 1]), X(i), Y(a[i]));
  const imin = a.indexOf(Math.min(...a));
  fill(rgb(NIVELES[nivel].color)); doc.circle(X(imin), Y(a[imin]), 1.4, "F");
  color(TINTA); font("bold", 7.5); doc.text(t(`${f1(a[imin])} °C`), X(imin) + (imin > n * 0.8 ? -2.5 : 0), Y(a[imin]) - 2.5, { align: imin > n * 0.8 ? "right" : "center" });
  color(GRIS); font("normal", 7); doc.text(t(horaLima(R.horas[0])), x0, y1 + 5); doc.text(t(horaLima(R.horas[n - 1])), x1, y1 + 5, { align: "right" });
  doc.setLineWidth(1); doc.setDrawColor(...HOJA); doc.line(gx + 5, gy + gh - 4.5, gx + 11, gy + gh - 4.5);
  doc.text("Qasa 3 km", gx + 13, gy + gh - 3.5);
  doc.setLineWidth(0.5); doc.setLineDashPattern([1.6, 1.2], 0); doc.setDrawColor(160, 168, 162); doc.line(gx + 36, gy + gh - 4.5, gx + 42, gy + gh - 4.5); doc.setLineDashPattern([], 0);
  doc.text(t("pronóstico global 27 km"), gx + 44, gy + gh - 3.5);

  // mapa
  const mx = gx + gw + 5, mwid = W - M - mx, mw = mwid - 6, mh = gh - 12;
  const mapa = mapaCanvas(R, puntos);
  fill([255, 255, 255]); doc.roundedRect(mx, gy, mwid, gh, 3, 3, "F");
  antetitulo("Mapa de 3 km", mx + 4, gy + 7);
  // recorte centrado en el pueblo: se dibuja la imagen completa ampliada y se tapa lo que sobra
  const yo = mapa.puntos.find((p) => p.n === pueblo) || mapa.puntos[0];
  const esc = 2.2, iw = mw * esc, ih = iw * NY / NX;
  let ix = mx + 3 + mw / 2 - yo.xy[0] * iw, iy = gy + 10 + mh / 2 - yo.xy[1] * ih;
  ix = Math.min(mx + 3, Math.max(mx + 3 + mw - iw, ix)); iy = Math.min(gy + 10, Math.max(gy + 10 + mh - ih, iy));
  doc.saveGraphicsState(); doc.roundedRect(mx + 3, gy + 10, mw, mh, 2, 2, null); doc.clip(); doc.discardPath();
  doc.addImage(mapa.url, "PNG", ix, iy, iw, ih);
  mapa.puntos.forEach((p) => {
    const px = ix + p.xy[0] * iw, py = iy + p.xy[1] * ih, sel = p.n === pueblo;
    if (px < mx + 3 || px > mx + 3 + mw || py < gy + 10 || py > gy + 10 + mh) return;
    fill(sel ? VERDE : [255, 255, 255]); doc.circle(px, py, sel ? 2.4 : 1.6, "F"); punto(Math.max(p.nivel, 0), px, py, sel ? 1.6 : 1.1);
    color(TINTA); font(sel ? "bold" : "normal", sel ? 7 : 5.5); doc.text(t(p.n), px + 2.8, py + 1);
  });
  doc.restoreGraphicsState();

  y = gy + gh + 8;
  antetitulo("Cómo será la noche", M, y); y += 5.5;
  A.resumenNoche(c).parrafos.forEach((p) => { y = parrafo(p, M, y, W - 2 * M, 9.5) + 2; });
  y += 3;

  if (!animal) {
    caja([
      ["Hoy en la tarde (antes de las 6 p. m.)", A.accionesTarde(c, nivel).lista],
      ["En la madrugada", A.accionesMadrugada(c, nivel).lista || A.accionesMadrugada(c, nivel).parrafos],
      ...(nivel >= 1 ? [["Si ya heló", A.DESPUES_HELADA.lista.slice(0, 4)]] : []),
    ]);
    // riesgo por cultivo y etapa
    cabe(70);
    antetitulo("Riesgo por cultivo y etapa", M, y); y += 6;
    titulo("¿Qué tan expuesto está cada cultivo?", M, y, 13); y += 5;
    color(GRIS); font("normal", 8); doc.text(t("Según la temperatura a la que cada cultivo empieza a dañarse en cada etapa (referencias INIA, CIP y FAO)."), M, y + 1); y += 6;
    const c0 = M + 34, cwid2 = (W - M - c0) / ETAPAS.length;
    fill([255, 255, 255]); doc.roundedRect(M, y, W - 2 * M, 9 + Object.keys(CULTIVOS).length * 8, 3, 3, "F");
    color(GRIS); font("bold", 7);
    ETAPAS.forEach((e, i) => doc.text(doc.splitTextToSize(t(e.nombre.toUpperCase()), cwid2 - 3), c0 + i * cwid2 + 2, y + 5));
    y += 10;
    Object.entries(CULTIVOS).forEach(([id, cu], j) => {
      if (j % 2 === 0) { fill(SALVIA); doc.rect(M + 1, y - 1, W - 2 * M - 2, 8, "F"); }
      color(TINTA); font("bold", 9.5); doc.text(t(cu.nombre), M + 5, y + 4.2);
      ETAPAS.forEach((e, i) => {
        const r = A.riesgoCultivo(c, id, e.id);
        punto(r.nivel, c0 + i * cwid2 + 4, y + 3, 1.7);
        color(TINTA); font("normal", 8); doc.text(t(["Sin daño", "Bajo", "Protege", "Alto"][r.nivel]), c0 + i * cwid2 + 7.5, y + 4.2);
      });
      y += 8;
    });
    y += 8;
  } else {
    antetitulo("Por animal", M, y); y += 6;
    Object.entries(ANIMALES).forEach(([id, an]) => {
      const r = A.animales(c, id), items = r.lista.slice(0, 4);
      const ls = items.map((s) => doc.splitTextToSize(t(s), W - 2 * M - 14));
      const alto = 11 + ls.reduce((s2, l) => s2 + l.length * 3.9 + 1.4, 0);
      cabe(alto + 4);
      fill([255, 255, 255]); doc.roundedRect(M, y, W - 2 * M, alto, 3, 3, "F");
      fill(rgb(NIVELES[r.nivel].color)); doc.roundedRect(M, y, 2.2, alto, 1, 1, "F");
      color(TINTA); font("bold", 11); doc.text(t(an.nombre), M + 6, y + 7);
      color(GRIS); font("normal", 8); doc.text(t(NIVELES[r.nivel].nombre), W - M - 4, y + 7, { align: "right" }); punto(r.nivel, W - M - 6 - doc.getTextWidth(t(NIVELES[r.nivel].nombre)), y + 6.1, 1.4);
      let yy = y + 12.5;
      ls.forEach((l) => { fill(HOJA); doc.circle(M + 7, yy - 1.1, 0.7, "F"); color(TINTA); font("normal", 9); doc.text(l, M + 10, yy); yy += l.length * 3.9 + 1.4; });
      y += alto + 4;
    });
    y += 2;
    caja([["En la mañana", ["Suelta a los animales cuando salga el sol y el pasto ya no tenga escarcha.", "Rompe el hielo de los bebederos.", "Revisa a las crías: si alguna está débil, fría o con diarrea, abrígala y llama al promotor pecuario."]]]);
  }
  if (url) { cabe(8); color(HOJA); font("normal", 8.5); doc.textWithLink(t(`Ver mi zona en Qasa: ${url}`), M, y, { url }); }
  pie();
  const fecha = R.ejemplo ? "ejemplo-2024-08-01" : `${R.horas[0].slice(0, 4)}-${R.horas[0].slice(4, 6)}-${R.horas[0].slice(6, 8)}`;
  const slug = pueblo.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  doc.save(`qasa-${animal ? "pastor" : "agricultor"}-${slug}-${fecha}.pdf`);
}
