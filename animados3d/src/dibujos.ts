// Dibujos 2D de tinta (personajes, animales y objetos) que se pegan como cartas en el mundo 3D.
// Todo original: cabezas grandes y redondas, ojos ovalados, contorno negro grueso, colores planos.
import * as THREE from 'three';

export type Opts = {
  tipo: string; expr?: string; ropa?: string; pelo?: string; piel?: string; texto?: string;
  suda?: boolean; gesto?: string; boca?: number; paso?: number; fase?: number; extra?: string; color?: string;
};

const TINTA = '#141414';
const FUENTE = '"InterDisplay", "Arial Black", sans-serif';
const cache = new Map<string, {tex: THREE.CanvasTexture; asp: number}>();

type C = CanvasRenderingContext2D;
const ln = (c: C, w = 9) => { c.lineWidth = w; c.strokeStyle = TINTA; c.lineJoin = 'round'; c.lineCap = 'round'; };
const ell = (c: C, x: number, y: number, rx: number, ry: number, fill: string, w = 9, rot = 0) => {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (w) { ln(c, w); c.stroke(); }
};
const rr = (c: C, x: number, y: number, w: number, h: number, r: number, fill: string, lw = 9) => {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (lw) { ln(c, lw); c.stroke(); }
};
const poly = (c: C, pts: number[][], fill: string, lw = 9) => {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = fill; c.fill(); if (lw) { ln(c, lw); c.stroke(); }
};
const linea = (c: C, pts: number[][], w = 12, col = TINTA) => {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); ln(c, w); c.strokeStyle = col; c.stroke();
};
const gota = (c: C, x: number, y: number, s: number, col = '#7fd0ff') => {
  c.beginPath(); c.moveTo(x, y - s * 1.6); c.bezierCurveTo(x + s, y - s * 0.3, x + s, y + s, x, y + s);
  c.bezierCurveTo(x - s, y + s, x - s, y - s * 0.3, x, y - s * 1.6); c.fillStyle = col; c.fill(); ln(c, 5); c.stroke();
  ell(c, x - s * 0.3, y, s * 0.18, s * 0.3, '#ffffff', 0);
};

// ojos ovalados con brillo; dir = hacia dónde miran (-1..1)
function ojos(c: C, x: number, y: number, sep: number, r: number, expr: string, dir = 0.25) {
  for (const s of [-1, 1]) {
    const ox = x + s * sep;
    if (expr === 'cansado' || expr === 'feliz') {
      // ojos entrecerrados / sonrientes
      c.beginPath();
      if (expr === 'feliz') c.arc(ox, y + r * 0.3, r * 0.8, Math.PI * 1.1, Math.PI * 1.9);
      else { c.moveTo(ox - r, y); c.lineTo(ox + r, y); }
      ln(c, 8); c.stroke();
      continue;
    }
    const k = expr === 'sorpresa' ? 1.25 : 1;
    ell(c, ox, y, r * 0.78 * k, r * k, '#ffffff', 6);
    ell(c, ox + dir * r * 0.35, y + r * 0.1, r * 0.4, r * 0.48, TINTA, 0);
    ell(c, ox + dir * r * 0.35 - r * 0.15, y - r * 0.1, r * 0.12, r * 0.14, '#ffffff', 0);
  }
  if (expr === 'asco' || expr === 'enfado') {
    for (const s of [-1, 1]) linea(c, [[x + s * (sep + r), y - r * 1.5], [x + s * (sep - r * 0.6), y - r * 1.05]], 8);
  } else if (expr === 'sorpresa') {
    for (const s of [-1, 1]) linea(c, [[x + s * (sep + r * 0.8), y - r * 1.7], [x + s * (sep - r * 0.6), y - r * 1.9]], 8);
  }
}

function boca(c: C, x: number, y: number, w: number, expr: string, abierta = 0) {
  if (abierta || expr === 'sorpresa' || expr === 'grita') {
    const h = expr === 'sorpresa' ? w * 0.55 : w * (0.25 + 0.3 * (abierta || 1));
    ell(c, x, y + h * 0.4, w * 0.45, h, '#5a1a1a', 7);
    ell(c, x, y + h * 0.9, w * 0.25, h * 0.35, '#e86a6a', 0);
    return;
  }
  c.beginPath();
  if (expr === 'feliz' || expr === 'risa') { c.arc(x, y - w * 0.2, w * 0.6, Math.PI * 0.15, Math.PI * 0.85); }
  else if (expr === 'asco' || expr === 'cansado') { c.moveTo(x - w * 0.5, y + w * 0.1); c.quadraticCurveTo(x, y - w * 0.35, x + w * 0.5, y + w * 0.1); }
  else { c.moveTo(x - w * 0.4, y); c.quadraticCurveTo(x, y + w * 0.15, x + w * 0.4, y); }
  ln(c, 8); c.stroke();
}

// ---------- personas ----------
function persona(c: C, o: Opts) {
  const W = 420, piel = o.piel || '#f3c9a0', ropa = o.ropa || '#2f5d8a', pelo = o.pelo || '#3a2a1a';
  const e = o.expr || 'neutral', paso = o.paso || 0, g = o.gesto || '';
  const cx = W / 2, hy = 165, hr = 125;
  // piernas
  const pz = Math.sin(paso) * 26;
  linea(c, [[cx - 30, 520], [cx - 34 - pz, 690]], 16); linea(c, [[cx + 30, 520], [cx + 34 + pz, 690]], 16);
  ell(c, cx - 40 - pz, 695, 32, 14, TINTA, 0); ell(c, cx + 40 + pz, 695, 32, 14, TINTA, 0);
  // brazos
  const fase = o.fase || 0;
  const brazos: Record<string, number[][][]> = {
    '': [[[cx - 62, 330], [cx - 92, 440], [cx - 84, 510]], [[cx + 62, 330], [cx + 92, 440], [cx + 84, 510]]],
    celebra: [[[cx - 62, 330], [cx - 130, 250], [cx - 150 + Math.sin(fase) * 12, 150]], [[cx + 62, 330], [cx + 130, 250], [cx + 150 - Math.sin(fase) * 12, 150]]],
    senala: [[[cx - 62, 330], [cx - 92, 440], [cx - 84, 510]], [[cx + 62, 330], [cx + 160, 330], [cx + 200, 320]]],
    cabeza: [[[cx - 62, 330], [cx - 150, 260], [cx - 105, 150]], [[cx + 62, 330], [cx + 150, 260], [cx + 105, 150]]],
    pesas: [[[cx - 62, 330], [cx - 140, 300], [cx - 150, 200]], [[cx + 62, 330], [cx + 140, 300], [cx + 150, 200]]],
    flexiona: [[[cx - 62, 330], [cx - 92, 440], [cx - 84, 510]], [[cx + 62, 330], [cx + 150, 340], [cx + 140, 240]]],
  };
  for (const b of brazos[g] || brazos['']) { linea(c, b, 30); linea(c, b, 18, ropa); ell(c, b[2][0], b[2][1], 20, 20, piel, 7); }
  if (g === 'pesas') {
    for (const s of [-1, 1]) { linea(c, [[cx + s * 150 - 40, 195], [cx + s * 150 + 40, 195]], 12); rr(c, cx + s * 150 - 62, 165, 24, 60, 6, '#555', 6); rr(c, cx + s * 150 + 38, 165, 24, 60, 6, '#555', 6); }
  }
  // cuerpo
  rr(c, cx - 75, 300, 150, 235, 50, ropa);
  for (let i = 0; i < 3; i++) ell(c, cx, 350 + i * 50, 6, 6, TINTA, 0);
  // cabeza
  ell(c, cx, hy, hr, hr, piel);
  c.save(); c.beginPath(); c.arc(cx, hy, hr - 4, 0, Math.PI * 2); c.clip();
  c.fillStyle = pelo; c.beginPath(); c.ellipse(cx, hy - hr * 0.95, hr * 1.1, hr * 0.62, 0, 0, Math.PI * 2); c.fill(); c.restore();
  c.beginPath(); c.arc(cx, hy, hr, Math.PI * 1.08, Math.PI * 1.92); ln(c, 9); c.stroke();
  ojos(c, cx, hy + 5, 42, 26, e);
  boca(c, cx, hy + 70, 44, e, o.boca || 0);
  ell(c, cx - 78, hy + 45, 16, 10, 'rgba(230,110,110,0.35)', 0); ell(c, cx + 78, hy + 45, 16, 10, 'rgba(230,110,110,0.35)', 0);
  if (o.suda) { gota(c, cx + 105, hy - 35, 14); gota(c, cx - 112, hy + 5, 11); gota(c, cx + 60, 330, 10); }
  return W;
}

// ---------- animales (de perfil, mirando a la derecha) ----------
function patas(c: C, xs: number[], y0: number, y1: number, col: string, ancho: number, paso: number) {
  xs.forEach((x, i) => {
    const d = Math.sin(paso + i * 1.7) * 14;
    linea(c, [[x, y0], [x + d, y1]], ancho + 8); linea(c, [[x, y0], [x + d, y1]], ancho, col);
    ell(c, x + d, y1 + 4, ancho * 0.6, ancho * 0.35, TINTA, 0);
  });
}
function cerdo(c: C, o: Opts) {
  const rosa = '#f4a6b4', e = o.expr || 'feliz';
  patas(c, [170, 230, 380, 440], 420, 520, rosa, 26, o.paso || 0);
  c.beginPath(); c.moveTo(130, 330); c.bezierCurveTo(80, 300, 120, 260, 95, 250); ln(c, 9); c.stroke();
  ell(c, 300, 340, 190, 125, rosa);
  if (o.extra === 'barro') { ell(c, 230, 400, 70, 35, '#7a5230', 0); ell(c, 360, 300, 50, 30, '#7a5230', 0); ell(c, 300, 430, 90, 20, '#7a5230', 0); }
  ell(c, 500, 270, 105, 100, rosa);
  poly(c, [[440, 190], [455, 120], [500, 175]], rosa); poly(c, [[520, 180], [560, 120], [565, 200]], rosa);
  ell(c, 590, 300, 42, 34, '#f08a9c'); ell(c, 578, 300, 7, 11, TINTA, 0); ell(c, 602, 300, 7, 11, TINTA, 0);
  ojos(c, 505, 245, 30, 17, e, 0.6);
  boca(c, 540, 345, 36, e, o.boca || 0);
  return 680;
}
function perro(c: C, o: Opts) {
  const pelaje = o.color || '#c98a4a', e = o.expr || 'feliz';
  patas(c, [190, 240, 380, 430], 400, 520, pelaje, 24, o.paso || 0);
  linea(c, [[150, 330], [90, 250 + Math.sin(o.fase || 0) * 20]], 22); linea(c, [[150, 330], [90, 250 + Math.sin(o.fase || 0) * 20]], 12, pelaje);
  ell(c, 310, 350, 170, 85, pelaje);
  ell(c, 500, 250, 95, 90, pelaje);
  ell(c, 590, 285, 55, 40, pelaje); ell(c, 640, 270, 15, 13, TINTA, 0);
  ell(c, 455, 245, 35, 85, '#8a5a2a', 9, 0.25);
  ojos(c, 520, 225, 26, 16, e, 0.6);
  if (o.extra === 'jadea') {
    const l = 45 + Math.abs(Math.sin(o.fase || 0)) * 30;
    rr(c, 585, 310, 34, l, 16, '#f06a7a', 7); linea(c, [[602, 318], [602, 310 + l - 10]], 5, '#c04050');
    ell(c, 600, 312, 40, 18, '#5a1a1a', 6);
  } else boca(c, 600, 318, 30, e, o.boca || 0);
  if (o.suda) for (const x of [190, 240, 380, 430]) gota(c, x + 24, 545, 12);
  return 700;
}
function caballo(c: C, o: Opts) {
  const col = o.color || '#8a5530', e = o.expr || 'neutral';
  patas(c, [180, 240, 420, 480], 420, 640, col, 26, o.paso || 0);
  linea(c, [[120, 330], [80, 470]], 30, '#2a1a10');
  ell(c, 320, 350, 210, 110, col);
  poly(c, [[440, 300], [520, 120], [600, 140], [540, 330]], col);
  ell(c, 600, 140, 95, 55, col, 9, 0.5);
  poly(c, [[470, 130], [500, 60], [525, 120]], col);
  for (let i = 0; i < 6; i++) ell(c, 470 + i * 12, 150 + i * 30, 22, 30, '#2a1a10', 0);
  ojos(c, 585, 115, 0, 16, e, 0.6);
  ell(c, 670, 175, 9, 6, TINTA, 0);
  if (o.extra === 'espuma') {
    const pts = [[250, 300], [330, 280], [400, 320], [300, 400], [200, 380], [470, 260], [520, 200], [360, 420], [430, 400]];
    pts.forEach(([x, y], i) => ell(c, x, y, 26 + (i % 3) * 8, 20 + (i % 2) * 8, '#ffffff', 5));
  }
  if (o.suda) { gota(c, 250, 470, 13); gota(c, 400, 480, 13); gota(c, 560, 220, 12); }
  return 760;
}
function hipopotamo(c: C, o: Opts) {
  const col = '#8d7f9c', e = o.expr || 'feliz';
  patas(c, [190, 260, 420, 490], 430, 520, col, 44, 0);
  ell(c, 330, 330, 230, 145, col);
  ell(c, 560, 280, 120, 105, col);
  ell(c, 640, 320, 90, 75, '#a495b3');
  ell(c, 615, 290, 8, 11, TINTA, 0); ell(c, 665, 290, 8, 11, TINTA, 0);
  ell(c, 520, 175, 20, 18, col); ell(c, 575, 170, 20, 18, col);
  ojos(c, 550, 215, 24, 16, e, 0.6);
  boca(c, 640, 360, 50, e, o.boca || 0);
  if (o.extra === 'rojo') { const g: number[][] = [[250, 260], [330, 230], [420, 270], [300, 340], [480, 330], [560, 250], [380, 380], [220, 350]]; g.forEach(([x, y]) => gota(c, x, y, 13, '#e0402a')); }
  return 760;
}
function canguro(c: C, o: Opts) {
  const col = '#c8915a', e = o.expr || 'feliz';
  c.beginPath(); c.moveTo(170, 520); c.quadraticCurveTo(60, 620, 30, 650); ln(c, 46); c.stroke(); c.strokeStyle = col; c.lineWidth = 32; c.stroke();
  ell(c, 250, 440, 110, 160, col);
  ell(c, 270, 470, 55, 80, '#e3b886', 6);
  ell(c, 230, 650, 80, 28, col); ell(c, 300, 655, 80, 26, col);
  ell(c, 300, 200, 80, 72, col);
  ell(c, 365, 215, 50, 38, col); ell(c, 405, 205, 11, 9, TINTA, 0);
  ell(c, 250, 110, 22, 60, col, 9, -0.3); ell(c, 300, 105, 22, 60, col, 9, 0.2);
  ojos(c, 320, 180, 0, 15, e, 0.6);
  const lame = o.extra === 'lame';
  const brazo = lame ? [[290, 330], [360, 300], [395, 255]] : [[300, 340], [360, 380], [380, 420]];
  linea(c, brazo, 30); linea(c, brazo, 18, col);
  if (lame) { rr(c, 380, 225, 22, 34 + Math.abs(Math.sin(o.fase || 0)) * 16, 10, '#f06a7a', 6); gota(c, 380, 300, 10); }
  else boca(c, 385, 240, 24, e, o.boca || 0);
  return 470;
}
function ciguena(c: C, o: Opts) {
  const e = o.expr || 'neutral';
  linea(c, [[230, 420], [215, 690]], 20); linea(c, [[230, 420], [215, 690]], 10, '#e0402a');
  linea(c, [[290, 420], [305, 690]], 20); linea(c, [[290, 420], [305, 690]], 10, '#e0402a');
  if (o.extra === 'caca') for (const [x, y] of [[215, 520], [304, 560], [218, 610]]) { rr(c, x - 9, y - 30, 18, 60, 9, '#f4f4ee', 5); }
  ell(c, 260, 360, 140, 85, '#f7f7f2');
  poly(c, [[150, 340], [60, 380], [170, 410]], TINTA, 0);
  ell(c, 250, 380, 100, 45, '#202020', 0);
  linea(c, [[350, 320], [390, 180]], 40); linea(c, [[350, 320], [390, 180]], 26, '#f7f7f2');
  ell(c, 395, 160, 50, 45, '#f7f7f2');
  poly(c, [[430, 150], [560, 185], [430, 180]], '#e0402a', 7);
  ojos(c, 400, 145, 0, 12, e, 0.6);
  return 600;
}

// ---------- objetos y textos ----------
function texto(c: C, s: string, x: number, y: number, tam: number, col = TINTA, borde = 0) {
  c.font = `900 ${tam}px ${FUENTE}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (borde) { c.lineWidth = borde; c.strokeStyle = TINTA; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}
function anchoTexto(s: string, tam: number) {
  const cv = document.createElement('canvas').getContext('2d')!; cv.font = `900 ${tam}px ${FUENTE}`; return cv.measureText(s).width;
}

type Dib = (c: C, o: Opts) => number;
const DIB: Record<string, [Dib, number, number]> = {
  // tipo: [función, ancho máx. del lienzo, alto]
  persona: [persona, 420, 720], cerdo: [cerdo, 680, 560], perro: [perro, 700, 560], caballo: [caballo, 760, 680],
  hipopotamo: [hipopotamo, 760, 560], canguro: [canguro, 470, 700], ciguena: [ciguena, 600, 710],
  gota: [(c) => { gota(c, 100, 120, 60); return 200; }, 200, 200],
  gota_roja: [(c) => { gota(c, 100, 120, 60, '#e0402a'); return 200; }, 200, 200],
  sol: [(c, o) => { const f = o.fase || 0; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + f * 0.2; linea(c, [[200 + Math.cos(a) * 120, 200 + Math.sin(a) * 120], [200 + Math.cos(a) * 180, 200 + Math.sin(a) * 180]], 18, '#ffc93a'); }
    ell(c, 200, 200, 105, 105, '#ffd84a'); ojos(c, 200, 185, 35, 16, 'feliz'); boca(c, 200, 235, 34, 'feliz'); return 400; }, 400, 400],
  arbol: [(c) => { linea(c, [[200, 560], [200, 300], [140, 220]], 34, '#6a4a2a'); linea(c, [[200, 300], [270, 230]], 26, '#6a4a2a');
    ell(c, 200, 190, 190, 70, '#5e8c3a'); ell(c, 120, 220, 90, 40, '#5e8c3a'); ell(c, 290, 215, 90, 40, '#5e8c3a'); return 400; }, 400, 580],
  nube: [(c) => { ell(c, 150, 130, 90, 60, '#ffffff', 7); ell(c, 250, 110, 100, 75, '#ffffff', 7); ell(c, 340, 140, 80, 55, '#ffffff', 7); ell(c, 240, 160, 150, 40, '#ffffff', 0); return 440; }, 440, 230],
  barro: [(c) => { ell(c, 300, 150, 290, 130, '#6e4a2a', 8); ell(c, 220, 120, 60, 22, '#8a6040', 0); ell(c, 390, 180, 50, 18, '#8a6040', 0); return 600; }, 600, 300],
  agua: [(c) => { ell(c, 300, 150, 290, 130, '#3a8fc8', 8); for (let i = 0; i < 4; i++) linea(c, [[150 + i * 80, 120 + (i % 2) * 40], [200 + i * 80, 120 + (i % 2) * 40]], 7, '#bfe6ff'); return 600; }, 600, 300],
  termometro: [(c, o) => { rr(c, 70, 20, 60, 300, 30, '#ffffff'); const n = 0.55 + 0.4 * Math.abs(Math.sin((o.fase || 0) * 0.5));
    rr(c, 88, 320 - 280 * n, 24, 280 * n, 12, '#e0402a', 0); ell(c, 100, 340, 50, 50, '#e0402a'); return 200; }, 200, 400],
  mancuerna: [(c) => { linea(c, [[60, 100], [340, 100]], 26); rr(c, 20, 30, 60, 140, 14, '#444'); rr(c, 320, 30, 60, 140, 14, '#444'); return 400; }, 400, 200],
  interrogacion: [(c) => { texto(c, '?', 100, 110, 200, '#ffd84a', 18); return 200; }, 200, 220],
  exclama: [(c) => { texto(c, '!', 100, 110, 200, '#ff4a3a', 18); return 200; }, 200, 220],
  corazon: [(c) => { c.beginPath(); c.moveTo(100, 170); c.bezierCurveTo(-20, 80, 40, -10, 100, 55); c.bezierCurveTo(160, -10, 220, 80, 100, 170);
    c.fillStyle = '#ff4a6a'; c.fill(); ln(c, 8); c.stroke(); return 200; }, 200, 200],
  tache: [(c) => { linea(c, [[30, 30], [170, 170]], 40, '#ff3a3a'); linea(c, [[170, 30], [30, 170]], 40, '#ff3a3a'); return 200; }, 200, 200],
  check: [(c) => { linea(c, [[30, 110], [80, 160], [175, 40]], 40, '#3ad14a'); return 200; }, 200, 200],
};

function lienzo(o: Opts): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  if (o.tipo === 'bocadillo' || o.tipo === 'grito' || o.tipo === 'letrero') {
    const lineas = (o.texto || '').split('\n'); const tam = 72;
    const w = Math.max(...lineas.map((l) => anchoTexto(l, tam))) + 120, h = lineas.length * tam * 1.1 + 110 + (o.tipo === 'bocadillo' ? 60 : 0);
    cv.width = Math.ceil(w); cv.height = Math.ceil(h); const c = cv.getContext('2d')!;
    if (o.tipo === 'bocadillo') {
      rr(c, 8, 8, w - 16, h - 76, 50, '#ffffff', 9); poly(c, [[w * 0.3, h - 72], [w * 0.22, h - 8], [w * 0.45, h - 72]], '#ffffff', 0);
      linea(c, [[w * 0.3, h - 70], [w * 0.22, h - 10], [w * 0.45, h - 70]], 9);
    } else if (o.tipo === 'grito') {
      const pts: number[][] = []; const n = 18;
      for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? 0.86 : 1; pts.push([w / 2 + Math.cos(a) * w / 2 * r * 0.98, h / 2 + Math.sin(a) * h / 2 * r * 0.98]); }
      poly(c, pts, '#ffd84a', 8);
    } else rr(c, 8, 8, w - 16, h - 16, 16, '#fff8e6', 9);
    const h0 = o.tipo === 'bocadillo' ? (h - 68) / 2 : h / 2;
    lineas.forEach((l, i) => texto(c, l, w / 2, h0 + (i - (lineas.length - 1) / 2) * tam * 1.1, tam, o.tipo === 'grito' ? '#c0201a' : TINTA));
    return cv;
  }
  const d = DIB[o.tipo] || DIB.interrogacion;
  cv.width = d[1] + 20; cv.height = d[2] + 20; const c = cv.getContext('2d')!; c.translate(10, 10);
  d[0](c, o);
  return cv;
}

export function textura(o: Opts) {
  const key = JSON.stringify(o);
  let t = cache.get(key);
  if (!t) {
    const cv = lienzo(o);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    t = {tex, asp: cv.width / cv.height}; cache.set(key, t);
    if (cache.size > 400) { const k = cache.keys().next().value; cache.get(k!)!.tex.dispose(); cache.delete(k!); }
  }
  return t;
}
