import type { Palette } from '../config/theme';
import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

/** Veličina sloja pozadine; ista kao LAYER u terrain.ts. */
const W = 384, H = 190;
const wrap = (x: number) => ((Math.round(x) % W) + W) % W;
const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);
const ICE: Ramp = ['#2f6490', '#5a9cc4', '#94d0e4', '#ccf0f6', '#ffffff'];
const SNOW: Ramp = ['#7c94b8', '#a8bcd4', '#d4e0ec', '#f4f8fc', '#ffffff'];
const NEEDLE: Ramp = ['#123040', '#1c4650', '#2c645c', '#4a8468'];

// ---------- pozadina ----------

/** Polarna svjetlost: zavjese koje se protežu cijelim nebom bez spoja. */
export function paintAurora(colors: string[]) {
  const p = new Px(W, H);
  for (let x = 0; x < W; x++) for (const [k, seed] of [[0, 3], [1, 11]] as const) {
    const top = 34 + k * 26 + Math.sin((x / W) * Math.PI * 4 + k * 2) * 16 + smooth((x / W) * 12, seed, 12) * 14, ray = smooth((x / W) * 96, seed + 1, 96), tall = 34 + ray * 40;
    for (let y = 0; y < tall; y++) {
      const a = (1 - y / tall) * (0.5 + ray * 0.6) + dither(x, y) * 0.35;
      if (a > 0.22) p.set(x, Math.round(top - tall * 0.5 + y), colors[Math.min(colors.length - 1, Math.floor((y / tall) * colors.length))], Math.min(170, Math.round(a * 190)));
    }
  }
  return p.done();
}
/** Ledeni bregovi na horizontu i more pod njima. */
export function paintBergs(c: Palette) {
  const p = new Px(W, H);
  p.each((x, y) => (y < 66 ? null : pick(c.water, 3.2 - (y - 66) * 0.026 + (smooth((x / W) * 20, Math.floor((y - 66) / (1 + (y - 66) * 0.05)), 20) > 0.74 ? 1.3 : 0) + dither(x, y) * 0.6)));
  for (let i = 0; i < 9; i++) {
    const cx = ((i + hash(i, 4) * 0.6) / 9) * W, w = 16 + hash(i, 6) * 24, h = 18 + hash(i, 8) * 34, peak = (hash(i, 9) - 0.5) * w;
    for (let y = 0; y < h; y++) { const t = y / h, l = cx + peak * (1 - t) - w * t, r = cx + peak * (1 - t) + w * t * 0.9; for (let x = Math.round(l); x <= r; x++) p.set(wrap(x), Math.round(70 - h + y), pick(c.mountains, (x < cx + peak * (1 - t) + (hash(i, Math.floor(y / 5)) - 0.5) * 6 ? 3 : 1.2) + dither(x, y) * 0.5)); }
  }
  return p.done();
}

// ---------- predmeti ----------

function snowyFir(seed: number) {
  const p = new Px(66, 130);
  p.rect(30, 104, 7, 26, (x) => pick(R.wood, 3 - (x - 30) * 0.4));
  for (let y = 0; y < 112; y++) { const tier = (y % 19) / 19, half = (y / 112) * 30 * (0.62 + tier * 0.5); for (let x = -Math.round(half); x <= half; x++) { const snow = tier < 0.34 + (hash(x + 40, Math.floor(y / 19) + seed) - 0.5) * 0.4; p.set(33 + x, y + 2, snow ? pick(SNOW, 3.6 - (x / (half + 1)) * 1.2 - tier * 1.5) : pick(NEEDLE, 2.4 - (x / (half + 1)) * 1.1 - tier + (hash(x + seed * 9, y) - 0.5) * 1.2)); } }
  return lit(p, 0.08);
}
/** Vikinška kuća s rogovima na sljemenu i snijegom na krovu. */
function lodge() {
  const p = new Px(126, 88);
  p.rect(18, 52, 90, 36, (x, y) => pick(R.wood, 3.1 - (y % 8 === 7 ? 1.5 : 0) - (x - 18) * 0.008 + (hash(Math.floor(x / 14), Math.floor(y / 8)) - 0.5) * 0.8));
  for (let y = 0; y < 44; y++) { const half = 12 + y * 1.08, snow = 10 + smooth(y / 4, 3) * 5; for (let x = Math.round(63 - half); x <= 63 + half; x++) p.set(x, 12 + y, 63 + half - Math.abs(x - 63) - (63) < snow - half + 40 && y < 38 ? pick(SNOW, 3.5 - ((x - 63) / half) * 0.9 - (hash(Math.floor(x / 5), y) > 0.85 ? 0.8 : 0)) : pick(R.wood, 2.2 + (hash(x, Math.floor(y / 4)) - 0.5))); }
  p.line(63, 14, 48, 0, R.wood[4], 4).line(61, 14, 78, 0, R.wood[3], 4);
  p.rect(54, 58, 19, 30, (x, y) => (Math.hypot(x - 63, Math.min(0, y - 67)) > 9.6 ? null : pick(R.red, 2.5 - ((x - 54) % 5 === 0 ? 1.2 : 0))));
  for (const x of [28, 86]) { p.ball(x + 6, 66, 9, 9, R.iron, 0.2).ball(x + 6, 66, 7, 7, x < 50 ? R.red : ['#1f3358', '#33507e', '#5c94d8'], 0.3).ball(x + 6, 66, 2.6, 2.6, R.gold, 0.1); }
  return lit(p, 0.1);
}
function runestone() {
  const p = new Px(40, 64);
  p.poly([[4, 64], [2, 22], [12, 4], [26, 2], [37, 18], [36, 64]], R.stone, (x, y) => 0.86 - (x - 2) * 0.014 + (smooth(x / 5, Math.floor(y / 6)) - 0.5) * 0.25);
  for (const [a, b, c, d] of [[14, 14, 14, 26], [14, 14, 20, 18], [24, 14, 24, 26], [24, 20, 30, 15], [12, 34, 12, 46], [12, 40, 18, 34], [23, 34, 23, 46], [23, 34, 29, 40], [23, 46, 29, 40]]) p.line(a, b, c, d, '#7fe0e8');
  for (let x = 4; x < 36; x++) p.rect(x, Math.round(6 + Math.abs(x - 19) * 0.55), 1, 3 + Math.floor(hash(x, 2) * 3), SNOW[3]);
  return lit(p, 0.1);
}
function snowman() {
  const p = new Px(40, 60);
  p.ball(20, 47, 16, 13, SNOW, 0.5).ball(20, 27, 11.5, 10, SNOW, 0.5).ball(20, 11, 8.5, 8, SNOW, 0.4).rect(12, 3, 17, 3, R.steel[2]).rect(15, 0, 11, 4, R.steel[3]);
  p.line(12, 2, 7, -2, '#f3e2b0', 2).line(28, 2, 33, -2, '#f3e2b0', 2).rect(17, 9, 2, 2, '#1c1a30').rect(23, 9, 2, 2, '#1c1a30').poly([[20, 12], [32, 14], [20, 15]], ['#cc5526', '#f58a42'], () => 0.9);
  return lit(p.line(9, 27, 0, 18, R.wood[2], 2).line(31, 27, 39, 20, R.wood[2], 2).rect(19, 23, 2, 2, '#1c1a30').rect(19, 29, 2, 2, '#1c1a30').rect(10, 17, 20, 3, R.red[2]), 0.1);
}
function longship() {
  const p = new Px(170, 96);
  p.each((x, y) => { const e = Math.abs(x - 84) / 80, top = 66 - e ** 3 * 34, bottom = 92 - e ** 4 * 40; return y < top || y > bottom || e > 1 ? null : pick(R.wood, 3.2 - (y - top) * 0.06 - ((y - Math.round(top)) % 6 === 5 ? 1.2 : 0)); });
  p.rect(80, 6, 5, 64, R.wood[2]); p.poly([[44, 12], [122, 12], [116, 48], [50, 48]], R.cloth, (x) => (Math.floor((x - 44) / 11) % 2 ? 0.95 : 0.2)); for (let x = 50; x < 118; x += 22) p.poly([[x, 13], [x + 10, 13], [x + 9, 47], [x + 2, 47]], R.red, () => 0.75);
  for (let i = 0; i < 6; i++) p.ball(42 + i * 17, 70, 7, 7, i % 2 ? R.red : ['#1f3358', '#33507e', '#5c94d8'], 0.3).ball(42 + i * 17, 70, 2.2, 2.2, R.gold, 0.1);
  p.ball(162, 24, 6, 5, R.wood, 0.3).line(158, 34, 161, 26, R.wood[3], 4).rect(164, 22, 2, 2, '#ffd84f');
  return lit(p, 0.1);
}
function campfire() {
  const p = new Px(56, 40);
  for (const [a, b, c, d] of [[8, 38, 40, 28], [46, 38, 16, 28], [12, 32, 46, 36]]) p.line(a, b, c, d, R.wood[1], 6).line(a, b - 1, c, d - 1, R.wood[3], 3);
  for (let i = 0; i < 26; i++) { const t = hash(i, 3), x = 28 + (hash(i, 5) - 0.5) * 22 * (1 - t * 0.7), y = 30 - t * 26; p.ball(x, y, 4.6 - t * 3, 5 - t * 3, t > 0.55 ? ['#e2553a', '#ff9a3c'] : ['#ff9a3c', '#ffd84f', '#fff7c8'], 0.5); }
  return finish(p.done(), 0);
}
/** Santa leda; puca po sredini kad se zatrese. */
function floe() {
  const p = new Px(57, 26);
  p.each((x, y) => { const e = Math.abs(x - 28) / 28; return e > 1 - (y > 7 ? (y - 7) * 0.035 : hash(x, 2) * 0.03) || y > 24 - e * 12 ? null : y < 7 ? pick(SNOW, 4 - y * 0.35 + (hash(Math.floor(x / 4), y) - 0.5) * 0.6) : pick(ICE, 2.8 - (y - 7) * 0.13 + (smooth(x / 4, Math.floor(y / 3)) - 0.5) * 1.4); });
  return lit(p.line(28, 1, 24, 7, ICE[1]).line(24, 7, 31, 12, ICE[1]).line(31, 12, 27, 20, ICE[0]), 0.1);
}
function icicle() {
  const p = new Px(20, 42);
  p.each((x, y) => { const half = 9.5 * (1 - (y / 42) ** 1.3); return Math.abs(x - 10 + 0.5) > half ? null : pick(ICE, 3.6 - ((x - 10) / (half + 1)) * 1.6 - (y % 11 === 5 ? 0.8 : 0) + dither(x, y) * 0.4); });
  return finish(p.done(), 0.15);
}
/** Ledena ploha preko tla; ponavlja se vodoravno. */
function iceSheet() {
  return new Px(48, 9).each((x, y) => (y === 0 ? '#ffffff' : y > 7 - (hash(x, 3) > 0.7 ? 2 : 0) ? null : (x + y * 2) % 24 < 3 ? '#ffffff' : pick(ICE, 3.1 - y * 0.24 + ((x + y) % 17 < 2 ? 0.8 : 0) + dither(x, y) * 0.5))).done();
}
/** Zmaj od platna na stalku i raširen iznad junaka. */
function kite(open: boolean) {
  const p = new Px(open ? 96 : 44, open ? 40 : 70), cloth: Ramp = ['#8a2339', '#c93d44', '#f0705a', '#ffb088'];
  if (open) { for (const [pts, r] of [[[[48, 2], [4, 26], [30, 24], [48, 30]], cloth], [[[48, 2], [92, 26], [66, 24], [48, 30]], ['#c98f3c', '#e8b13c', '#ffe07a']]] as [[number, number][], Ramp][]) p.poly(pts, r, (x, y) => 0.9 - y * 0.012 - (Math.abs(x - 48) % 14 < 1 ? 0.4 : 0)); p.line(48, 2, 48, 32, R.wood[3], 2).line(48, 5, 5, 26, R.wood[2], 2).line(48, 5, 91, 26, R.wood[2], 2).line(36, 26, 44, 39, '#dcb882').line(60, 26, 52, 39, '#dcb882').rect(40, 37, 16, 3, R.wood[3]); return finish(p.done(), 0.15); }
  p.rect(20, 34, 4, 36, (x) => R.wood[x < 22 ? 3 : 2]).rect(12, 66, 20, 4, R.wood[1]);
  p.poly([[22, 2], [40, 24], [22, 48]], ['#c98f3c', '#e8b13c', '#ffe07a'], (_x, y) => 0.9 - y * 0.01).poly([[22, 2], [4, 24], [22, 48]], cloth, (_x, y) => 0.85 - y * 0.01).line(22, 2, 22, 48, R.wood[3], 2).line(4, 24, 40, 24, R.wood[2], 2);
  return finish(p.line(22, 48, 30, 58, '#dcb882').rect(28, 56, 6, 3, cloth[2]).done(), 0.15);
}
/** Most od polarne svjetlosti: vrpca na kojoj se stoji i zavjesa koja blijedi prema dolje. */
function lightBridge(on: boolean) {
  const p = new Px(57, 44), glow = ['#ffffff', '#c8ffe8', '#7cf4c4', '#4cd0b8', '#5c94dc', '#8c6cd4'];
  for (let x = 0; x < 57; x++) {
    const edge = Math.min(1, Math.min(x + 1, 57 - x) / 5), wave = Math.sin(x * 0.34) * 2.4 + Math.sin(x * 0.13 + 1) * 2, len = (24 + wave * 2.6 + smooth(x / 3, 5) * 12) * edge;
    for (let y = 0; y < 5; y++) p.set(x, y, on ? glow[y < 1 ? 0 : y < 3 ? 1 : 2] : '#5c7cac', on ? 255 : y < 1 ? 190 : 60);
    for (let y = 5; y < 5 + len; y++) { const t = (y - 5) / len; if (dither(x, y) + 0.5 > t * 0.9) p.set(x, y, glow[Math.min(5, 2 + Math.floor(t * 4))], Math.round((on ? 215 : 60) * (1 - t * 0.85))); }
  }
  return p.done();
}
/** Napukla ploča u areni: cijela i razbijena. */
function plate(broken: boolean) {
  const p = new Px(70, 14);
  p.each((x, y) => { const d = Math.hypot((x - 34.5) / 35, (y - 6) / 7.5); return d > 1 ? null : broken ? (d > 0.82 ? ICE[4] : pick(['#0e2c4c', '#1c4c74', '#3c84a8'], 1 + dither(x, y) + (smooth(x / 6, y) > 0.7 ? 1 : 0))) : pick(ICE, 3.2 - d * 0.8 + dither(x, y) * 0.5); });
  if (!broken) for (const [a, b, c, d] of [[34, 6, 12, 2], [34, 6, 58, 3], [34, 6, 24, 12], [34, 6, 50, 12], [24, 4, 18, 9], [46, 4, 52, 8]]) p.line(a, b, c, d, '#c93d44');
  return finish(p.done(), 0);
}
/** Velika mekana gruda lavine. */
function snowball(seed: number) {
  const p = new Px(72, 64);
  for (let i = 0; i < 26; i++) { const a = hash(i, seed) * 6.28, q = Math.sqrt(hash(i, seed + 4)); p.ball(36 + Math.cos(a) * q * 22, 34 + Math.sin(a) * q * 18, 9 + hash(i, seed + 7) * 6, 8 + hash(i, seed + 9) * 5, SNOW, 0.8); }
  for (let i = 0; i < 40; i++) p.set(36 + (hash(i, seed + 1) - 0.5) * 70, 32 + (hash(i, seed + 2) - 0.5) * 60, SNOW[3]);
  return p.done();
}
function iceBlock() { const p = new Px(30, 30); p.each((x, y) => { const cx = Math.min(x, 29 - x), cy = Math.min(y, 29 - y); return cx + cy < 4 ? null : pick(ICE, 3.6 - (x + y) * 0.05 + ((x - y + 40) % 13 < 3 ? 0.9 : 0)); }); return finish(p.done(), 0.15); }

export function northProps(): Record<string, () => HTMLCanvasElement> {
  return {
    'snjezna-jela-0': () => snowyFir(2), 'snjezna-jela-1': () => snowyFir(7), brvnara: () => lodge(), 'runski-kamen': () => runestone(), snjesko: () => snowman(), drakkar: () => longship(), lomaca: () => campfire(), santa: () => floe(), siga: () => icicle(), 'led-ploha': () => iceSheet(),
    'gruda-0': () => snowball(3), 'gruda-1': () => snowball(17), 'zmaj-stalak': () => kite(false), 'zmaj-let': () => kite(true), 'svjetlost-da': () => lightBridge(true), 'svjetlost-ne': () => lightBridge(false), 'ploca-leda': () => plate(false), 'ploca-rupa': () => plate(true), 'komad-leda': () => iceBlock(),
  };
}
