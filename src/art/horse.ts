import { HERO_PIXEL } from '../config/balance';
import { addLazy, bakeFigure } from '../systems/pixel';

const INK = '#1c1a30', TAU = Math.PI * 2;
/** Sličica u jednom koraku galopa. */
export const GAIT = 8;
/** Mjere konja: jedinica svijeta po jedinici crteža, i točka na tlu između nogu. */
export const HORSE = { size: 0.7, x: 100, y: 152, w: 212, h: 170 };
export const CAR = { x: 46, y: 62, w: 96, h: 74 };
export type Coat = 'dorat' | 'sivac' | 'bijelac';

const COATS: Record<Coat, { coat: string; shade: string; mane: string; far: string; sock: string }> = {
  dorat: { coat: '#b0784c', shade: '#7a4d3e', mane: '#3c2834', far: '#7a4d3e', sock: '#f4ecdc' },
  sivac: { coat: '#8c86a0', shade: '#5c5878', mane: '#2c2848', far: '#5c5878', sock: '#c8c4d8' },
  bijelac: { coat: '#f4ecdc', shade: '#c8b8b0', mane: '#e8b13c', far: '#c8b8b0', sock: '#ffd84f' },
};
const BODY = 'M20 76 Q22 52 60 56 Q84 58 96 50 L112 18 Q124 6 140 20 L156 42 Q156 54 142 52 L130 48 Q128 84 112 96 Q70 108 34 98 Q20 94 20 76Z';
const BELLY = 'M20 76 Q22 58 44 56 Q30 78 44 94 Q74 104 112 90 Q108 98 98 100 Q70 108 34 98 Q20 94 20 76Z';

interface Stance { legs: [number, number][]; pitch: number; lift: number; flow: number; wave: number }
/** Četiri takta galopa: stražnje noge odguraju, prednje zagrabe, a između konj leti. */
function gallop(i: number): Stance {
  const t = i / GAIT, leg = (off: number, reach: number): [number, number] => {
    const a = (t + off) * TAU;
    return [Math.sin(a) * reach, Math.max(0, Math.cos(a)) * 1.5 + 0.1];
  };
  return { legs: [leg(0.06, 0.95), leg(0.94, 0.95), leg(0.56, 0.9), leg(0.44, 0.9)], pitch: Math.sin(t * TAU) * 0.09, lift: 5 + Math.sin(t * TAU + 1.2) * 6, flow: 1, wave: t * TAU };
}
const STAND: Stance = { legs: [[-0.08, 0.05], [0.12, 0], [-0.06, 0.05], [0.1, 0]], pitch: 0, lift: 0, flow: 0, wave: 0 };
const LEAP: Stance = { legs: [[-0.95, 0.2], [-0.75, 0.3], [0.95, 1.5], [1.15, 1.7]], pitch: -0.12, lift: 0, flow: 1, wave: 1 };

function drawHorse(g: CanvasRenderingContext2D, coat: Coat, s: Stance) {
  const c = COATS[coat], hips: [number, number][] = [[36, 88], [48, 92], [102, 90], [110, 88]];
  g.lineJoin = g.lineCap = 'round';
  g.translate(75, 78 - s.lift); g.rotate(s.pitch); g.translate(-75, -78);
  const leg = (n: number, near: boolean) => {
    const [a, bend] = s.legs[n], [x, y] = hips[n], kx = x + Math.sin(a) * 22, ky = y + Math.cos(a) * 22, b = a - bend, fx = kx + Math.sin(b) * 22, fy = ky + Math.cos(b) * 22;
    const path = (color: string, w: number) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(fx, fy); g.stroke(); };
    path(INK, 16); path(near ? c.coat : c.far, 8);
    g.strokeStyle = near ? c.sock : c.far; g.lineWidth = 8; g.beginPath(); g.moveTo(kx + (fx - kx) * 0.6, ky + (fy - ky) * 0.6); g.lineTo(fx, fy); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.moveTo(fx - 1, fy); g.lineTo(fx + 4, fy); g.stroke();
  };
  const strand = (x: number, y: number, len: number, up: number, w: number) => {
    const sway = Math.sin(s.wave + x * 0.05) * 7, ex = x - (s.flow ? len : 12), ey = y + (s.flow ? up + sway : len);
    for (const [color, wide] of [[INK, w + 7], [c.mane, w]] as const) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - (s.flow ? len * 0.5 : 16), y - (s.flow ? 8 - sway : -4), ex, ey); g.stroke(); }
  };
  leg(0, false); leg(3, false);
  strand(24, 68, 34, 10, 9);
  g.fillStyle = c.coat; g.strokeStyle = INK; g.lineWidth = 4;
  g.fill(new Path2D(BODY)); g.fillStyle = c.shade; g.fill(new Path2D(BELLY)); g.stroke(new Path2D(BODY));
  leg(1, true); leg(2, true);
  // Bedro i rame prekriju spoj nogu s trupom.
  g.fillStyle = c.coat; g.beginPath(); g.ellipse(47, 80, 15, 17, 0.2, 0, TAU); g.ellipse(103, 80, 12, 16, -0.2, 0, TAU); g.fill();
  strand(98, 46, 13, 7, 7); strand(103, 33, 15, 5, 7); strand(110, 20, 15, 3, 7); strand(118, 11, 13, 1, 6);
  g.lineWidth = 4; g.strokeStyle = INK; g.fillStyle = c.coat;
  const ear = new Path2D('M117 14 L119 -2 L129 11Z'); g.fill(ear); g.stroke(ear);
  g.fillStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.ellipse(131, 26, 7, 8, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(134, 27, 3.6, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(143, 47); g.lineTo(152, 45); g.stroke();
  // Uzda i oglavlje
  for (const [color, w] of [[INK, 6], ['#e2553a', 3]] as const) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(137, 50); g.lineTo(145, 28); g.moveTo(140, 42); g.lineTo(118, 34); g.stroke(); }
  for (const [color, w] of [[INK, 9], ['#e2553a', 5]] as const) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(92, 56); g.quadraticCurveTo(98, 82, 90, 100); g.stroke(); }
}

function drawCar(g: CanvasRenderingContext2D, gold: boolean) {
  const [body, dark, trim] = gold ? ['#ffd84f', '#c98f3c', '#e2553a'] : ['#c93d44', '#8a2339', '#ffd84f'];
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 4;
  const shell = new Path2D('M4 12 Q8 58 42 62 Q74 60 82 6 Q68 24 42 24 Q18 24 4 12Z');
  g.fillStyle = body; g.fill(shell); g.fillStyle = dark; g.fill(new Path2D('M4 12 Q8 58 42 62 Q20 50 18 22Z')); g.stroke(shell);
  for (const [color, w] of [[INK, 9], [trim, 5]] as const) { g.strokeStyle = color; g.lineWidth = w; g.stroke(new Path2D('M5 15 Q22 28 42 28 Q68 26 81 9')); }
  g.fillStyle = trim; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 4.5 : 9; g.lineTo(46 + Math.cos(a) * r, 43 + Math.sin(a) * r); }
  g.closePath(); g.fill(); g.stroke();
}
function drawWheel(g: CanvasRenderingContext2D, rim: string) {
  g.lineCap = 'round';
  for (const [color, w, s] of [[INK, 13, 7], [rim, 5, 3]] as const) {
    g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.arc(25, 25, 17, 0, TAU); g.stroke();
    g.lineWidth = s; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; g.beginPath(); g.moveTo(25 - Math.cos(a) * 16, 25 - Math.sin(a) * 16); g.lineTo(25 + Math.cos(a) * 16, 25 + Math.sin(a) * 16); g.stroke(); }
  }
  g.fillStyle = INK; g.beginPath(); g.arc(25, 25, 7, 0, TAU); g.fill(); g.fillStyle = '#ffd84f'; g.beginPath(); g.arc(25, 25, 4, 0, TAU); g.fill();
}

/** Prijavi sve sličice konja i kola; nacrtaju se tek kad zatrebaju. */
export function addChariots() {
  const k = HORSE.size / HERO_PIXEL, horse = (name: string, coat: Coat, s: Stance) =>
    addLazy(name, () => bakeFigure(Math.ceil(HORSE.w * k), Math.ceil(HORSE.h * k), (g) => { g.scale(k, k); g.translate(HORSE.x - 75, HORSE.y - 134); drawHorse(g, coat, s); }));
  for (const coat of Object.keys(COATS) as Coat[]) {
    for (let i = 0; i < GAIT; i++) horse(`konj-${coat}-${i}`, coat, gallop(i));
    horse(`konj-${coat}-stoji`, coat, STAND); horse(`konj-${coat}-skok`, coat, LEAP);
  }
  for (const [name, gold, size] of [['kola-trup', false, 0.92], ['kola-zlatna', true, 1.12]] as const) {
    const c = size / HERO_PIXEL;
    addLazy(name, () => bakeFigure(Math.ceil(CAR.w * c), Math.ceil(CAR.h * c), (g) => { g.scale(c, c); g.translate(5, 3); drawCar(g, gold); }));
    addLazy(`${name}-kotac`, () => bakeFigure(Math.ceil(50 * c), Math.ceil(50 * c), (g) => { g.scale(c, c); drawWheel(g, gold ? '#ffd84f' : '#d8a468'); }));
  }
}
