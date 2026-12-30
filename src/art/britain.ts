import type { Palette } from '../config/theme';
import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

/** Veličina sloja pozadine; ista kao LAYER u terrain.ts. */
const W = 384, H = 190;
const THATCH = R.thatch, STONE = R.stone;
const WATTLE: Ramp = ['#5a4650', '#8f7468', '#c4a586', '#e8d0a8', '#fbeccb'];
const wrap = (x: number) => ((Math.round(x) % W) + W) % W;
const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);

// ---------- pozadina ----------

/** Bijele litice s travnatim vrhom i okomitim pukotinama. */
export function paintCliffs(c: Palette) {
  const m = c.mountains, top = [...Array(W)].map((_, x) => 58 - Math.round(smooth((x / W) * 5, 41, 5) * 4) * 8 - smooth((x / W) * 24, 9, 24) * 5);
  return new Px(W, H).each((x, y) => {
    const d = y - top[x];
    if (d < 0) return null;
    if (d < 5 + smooth(x / 5, 2) * 4) return pick(c.forests[0], 1.8 - d * 0.1 + dither(x, y) * 0.5);
    const crack = smooth(x / 3.2, 7) + smooth(x / 11, 12) * 0.9;
    return pick(m, 3.1 - (crack > 1.15 ? 1.3 : crack < 0.5 ? 0.6 : 0) - (y % 13 === 0 ? 0.4 : 0) - d * 0.006 + dither(x, y) * 0.5);
  }).done();
}
/** Bregovi s živicama koje dijele polja; `sheep` dodaje ovce. */
export function paintDowns(colors: string[], seed: number, height: number, sheep = false) {
  const top = [...Array(W)].map((_, x) => 64 - smooth((x / W) * 4, seed, 4) * height - smooth((x / W) * 9, seed + 3, 9) * 7), p = new Px(W, H);
  p.each((x, y) => {
    const d = y - top[x];
    if (d < 0) return null;
    const slope = top[(x + 6) % W] - top[(x + W - 6) % W], row = Math.floor(d / 17 + smooth((x / W) * 8, seed + 8, 8) * 1.6), col = Math.floor((x + row * 37) / 48);
    const hedge = Math.abs((d / 17 + smooth((x / W) * 8, seed + 8, 8) * 1.6) % 1) < 0.14 || (x + row * 37) % 48 < 3;
    if (hedge) return pick(colors, (hash(x, y) > 0.6 ? 0.8 : 0) + dither(x, y) * 0.4);
    return d > 74 && dither(x, y) > 0.5 - (d - 74) / 50 ? colors[3] : pick(colors.slice(0, 3), 1.5 - slope * 0.07 + (hash(col, row) - 0.5) * 0.9 + dither(x, y) * 0.4);
  });
  if (sheep) for (let i = 0; i < 16; i++) { const x = Math.floor(hash(i, seed) * W), y = Math.round(top[x] + 8 + hash(i, 5) * 40); for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) p.set(wrap(x + a), y + b, '#f2efe6'); p.set(wrap(x + 5), y + 1, '#3b3f5c').set(wrap(x + 1), y + 3, '#3b3f5c').set(wrap(x + 4), y + 3, '#3b3f5c'); }
  return p.done();
}
/** Slamnati krovovi grada ili sela, s dimnjacima i svjetlom u prozorima. */
export function paintRoofs(colors: string[], seed: number, glow: string) {
  const p = new Px(W, H);
  for (let i = 0; i < 22; i++) {
    const cx = (i / 22) * W + hash(i, seed) * 9, w = 13 + hash(i, seed + 1) * 10, peak = 34 + hash(i, seed + 2) * 30, eave = peak + 15 + hash(i, seed + 4) * 8;
    for (let y = Math.floor(peak); y < H; y++) {
      const half = y < eave ? ((y - peak) / (eave - peak)) * w : w * 0.82;
      for (let x = -Math.round(half); x <= half; x++) p.set(wrap(cx + x), y, y < eave ? colors[x < -half * 0.2 ? 2 : (x + y) % 5 ? 1 : 0] : colors[x < -w * 0.4 ? 1 : 0]);
    }
    if (hash(i, seed + 6) > 0.4) for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) p.set(wrap(cx - 2 + x), Math.round(eave + 7 + y), glow);
    if (hash(i, seed + 7) > 0.55) for (let y = 0; y < 13; y++) for (let x = 0; x < 5; x++) p.set(wrap(cx + w * 0.4 + x), Math.round(peak + 1 + y), colors[x < 2 ? 2 : 0]);
  }
  return p.each((x, y) => (y > 128 && dither(x, y) > 0.5 - (y - 128) / 40 ? colors[3] : null)).done();
}
/** Pramen magle: mekani rubovi u nekoliko stupnjeva prozirnosti. */
function fogBank() {
  const p = new Px(192, 96);
  for (let y = 0; y < 96; y++) for (let x = 0; x < 192; x++) {
    const n = smooth((x / 192) * 6, 3, 6) * 0.5 + smooth((x / 192) * 14, 8 + Math.floor(y / 24), 14) * 0.5, edge = Math.sin((y / 96) * Math.PI);
    const a = Math.floor((n * 0.7 + 0.45) * edge * 6 + dither(x, y) * 0.9) / 6;
    if (a > 0) p.set(x, y, '#dfe6ea', Math.min(150, a * 150));
  }
  return p.done();
}

// ---------- predmeti ----------

function cottage(accent: Ramp, seed: number) {
  const p = new Px(112, 88);
  p.rect(16, 44, 80, 44, (x, y) => pick(WATTLE, 3.3 - (x - 16) * 0.016 + (smooth(x / 6, Math.floor(y / 4) + seed) - 0.5) * 0.8 + dither(x, y) * 0.4));
  for (const x of [16, 40, 68, 92]) p.rect(x, 44, 4, 44, (a, b) => pick(R.wood, 2.6 - (a - x) * 0.5 + (hash(a, Math.floor(b / 7)) - 0.5) * 0.8));
  p.line(20, 62, 40, 46, R.wood[2], 3).line(72, 46, 92, 62, R.wood[2], 3);
  for (let y = 0; y < 42; y++) { const half = 14 + y * 1.02; for (let x = Math.round(56 - half); x <= 56 + half; x++) p.set(x, 6 + y + Math.round(hash(x, seed) * (y > 38 ? 3 : 0)), pick(THATCH, 3.6 - y * 0.03 - ((x - 56) / half) * 0.7 - (y % 13 === 12 ? 1.4 : 0) + (hash(x, Math.floor(y / 5)) - 0.5) * 1.1)); }
  p.rect(48, 60, 17, 28, (x, y) => (Math.hypot(x - 56, Math.min(0, y - 68)) > 8.6 ? null : pick(accent, 2.8 - ((x - 48) % 5 === 0 ? 1.2 : 0) - (y > 82 ? 0.6 : 0))));
  for (const x of [24, 76]) p.rect(x, 60, 12, 12, '#2b2440').rect(x + 1, 61, 10, 10, (a, b) => pick(['#d8853c', '#ffc65a', '#fff0b0'], 1.6 - Math.hypot(a - x - 6, b - 66) * 0.18)).rect(x + 5, 60, 2, 12, '#3f2a3c');
  return lit(p);
}
/** Dva uspravna kamena s gredom. */
function trilith() {
  const p = new Px(76, 78);
  p.poly([[8, 20], [25, 18], [27, 78], [5, 78]], STONE, (x, y) => 0.92 - (x - 5) * 0.022 + (smooth(x / 5, Math.floor(y / 6)) - 0.5) * 0.3);
  p.poly([[50, 18], [67, 20], [71, 78], [48, 78]], STONE, (x, y) => 0.86 - (x - 48) * 0.022 + (smooth(x / 5, Math.floor(y / 6)) - 0.5) * 0.3);
  p.rect(2, 5, 71, 14, (x, y) => pick(STONE, 3.7 - (y - 5) * 0.13 - x * 0.012 + (smooth(x / 5, Math.floor(y / 6)) - 0.5) * 1.3 + dither(x, y) * 0.4));
  for (let x = 2; x < 73; x++) if (hash(x, 4) > 0.45) p.rect(x, 4, 1, 2 + Math.floor(hash(x, 6) * 4), '#5f9a4a');
  return lit(p);
}
function crates() {
  const p = new Px(66, 58), box = (x0: number, y0: number, w: number, h: number) => { p.rect(x0, y0, w, h, (x, y) => pick(R.wood, (x - x0 < 3 || x0 + w - x < 4 || y - y0 < 3 || y0 + h - y < 4 ? 3.8 : 2.6) - ((y - y0) % 7 === 0 ? 0.9 : 0) - (x - x0) * 0.02)); p.line(x0 + 4, y0 + 4, x0 + w - 6, y0 + h - 6, R.wood[4], 2); };
  box(2, 30, 30, 28); box(34, 34, 28, 24); box(14, 4, 28, 26);
  p.rect(24, 12, 9, 9, R.red[2]).rect(26, 14, 5, 5, R.gold[3]);
  return lit(p, 0.12);
}
/** Stari drveni stup s rezbarijom i užetom. */
function woodenPost() {
  const p = new Px(26, 84);
  p.rect(9, 8, 8, 76, (x, y) => pick(R.wood, 3.6 - (x - 9) * 0.34 + (hash(x, Math.floor(y / 9)) - 0.5) * 1.1 - (y > 78 ? 0.8 : 0)));
  p.poly([[8, 9], [13, 1], [18, 9]], R.wood, (x) => 1 - (x - 8) * 0.05).rect(7, 9, 12, 3, R.wood[4]).rect(7, 12, 12, 1, R.wood[1]);
  p.ball(13, 22, 3.4, 3.4, R.wood, 0.2).ball(13, 22, 1.4, 1.4, [R.wood[1]], 0).line(10, 30, 16, 34, R.wood[1]).line(16, 30, 10, 34, R.wood[1]);
  for (const y of [42, 45, 48]) p.rect(8, y, 10, 2, y === 45 ? '#dcb882' : '#b98a5a');
  p.line(17, 48, 21, 58, '#b98a5a', 2);
  for (let i = 0; i < 12; i++) p.set(8 + Math.floor(hash(i, 3) * 10), 74 + Math.floor(hash(i, 8) * 9), '#5f9a4a');
  return finish(p.done(), 0.1);
}
function sheep() {
  const p = new Px(42, 32), wool: Ramp = ['#a9a9bd', '#cfcfda', '#efece4', '#ffffff'];
  for (const x of [11, 16, 26, 30]) p.rect(x, 22, 3, 10, '#3b3f5c');
  for (let i = 0; i < 16; i++) p.ball(9 + hash(i, 3) * 22, 11 + hash(i, 5) * 9, 6, 5.4, wool, 0.6);
  p.ball(34, 11, 5.5, 6.5, ['#23273f', '#3b3f5c', '#5a5f82'], 0.3).rect(35, 9, 2, 2, '#ffffff').rect(36, 9, 1, 2, '#1c1a30').ball(32, 5, 5, 3, wool, 0.3);
  return finish(p.done(), 0.1);
}
/** Pčela iz roja: dvije sličice zamaha krilima. */
function bee(up: boolean) {
  const p = new Px(9, 8);
  p.rect(2, 3, 5, 4, '#ffc62b').rect(3, 3, 1, 4, '#2b2440').rect(5, 3, 1, 4, '#2b2440').rect(7, 4, 1, 2, '#2b2440').rect(1, 4, 1, 2, '#ffe58a');
  return finish(up ? p.rect(3, 0, 3, 3, '#e8f4fa').done() : p.rect(2, 2, 2, 1, '#e8f4fa').rect(5, 2, 2, 1, '#e8f4fa').done(), 0);
}
/** Gomila zaplijenjene robe na kojoj stoji carinik. */
function lootPile() {
  const p = new Px(104, 62), box = (x0: number, y0: number, w: number, h: number, v = 0) => { p.rect(x0, y0, w, h, (x, y) => pick(R.wood, (x - x0 < 3 || x0 + w - x < 4 || y - y0 < 3 || y0 + h - y < 4 ? 3.9 : 2.6) + v - ((y - y0) % 8 === 0 ? 0.9 : 0) - (x - x0) * 0.015)); p.line(x0 + 4, y0 + 4, x0 + w - 6, y0 + h - 6, R.wood[4], 2).line(x0 + w - 6, y0 + 4, x0 + 4, y0 + h - 6, R.wood[3], 2); };
  box(4, 30, 34, 32); box(66, 28, 34, 34, -0.3); box(36, 34, 32, 28, 0.2); box(16, 4, 34, 28); box(52, 2, 34, 28, -0.2);
  p.ball(12, 24, 8, 7, R.gold, 0.4).ball(92, 22, 8, 7, ['#6a4030', '#a87552', '#d8b080', '#f3dcb0'], 0.4);
  return finish(p.done(), 0.15);
}
/** Kolut sira koji se kotrlja. */
function cheese() {
  const p = new Px(26, 26);
  p.ball(13, 13, 12, 12, ['#a8642e', '#d8922f', '#ffc62b', '#ffe58a'], 0.4);
  for (const [x, y, r] of [[8, 9, 2.4], [17, 8, 1.8], [15, 17, 2.8], [7, 17, 1.6]]) p.ball(x, y, r, r, ['#a8642e', '#b87a32'], 0.1);
  return finish(p.done(), 0.1);
}
function goods(i: number) {
  const p = new Px(28, 30);
  if (i === 0) p.ball(14, 19, 9, 10, R.clay, 0.4).rect(11, 3, 6, 8, R.clay[3]).rect(9, 2, 10, 2, R.clay[4]);
  else if (i === 1) p.ball(14, 18, 12, 11, ['#6a5040', '#a08060', '#d0b080', '#f0dcb0'], 0.5).rect(10, 3, 8, 6, '#d0b080').rect(9, 8, 10, 2, R.red[2]);
  else p.rect(3, 6, 22, 22, (x, y) => pick(R.wood, (x < 6 || x > 21 || y < 9 || y > 24 ? 3.8 : 2.5) - x * 0.02)).line(6, 9, 21, 24, R.wood[4], 2);
  return finish(p.done(), 0.1);
}
/** Stol ispred gostionice: čaj, pita i zastavica. */
function innTable() {
  const p = new Px(64, 42);
  p.rect(6, 18, 52, 5, (x, y) => pick(R.wood, 4 - (y - 18) * 0.5 - (x % 13 === 0 ? 1.2 : 0))).rect(10, 23, 4, 19, R.wood[2]).rect(50, 23, 4, 19, R.wood[1]);
  p.ball(20, 14, 7, 5, ['#8289ae', '#b0b6d0', '#dadde8', '#f7f4ea'], 0.3).rect(26, 11, 4, 2, '#dadde8').rect(18, 7, 4, 2, '#dadde8');
  p.ball(42, 17, 9, 5, R.thatch, 0.4, 17).rect(32, 16, 20, 2, '#dadde8');
  return lit(p, 0.1);
}

export function britainProps(): Record<string, () => HTMLCanvasElement> {
  return {
    'britkuca-0': () => cottage(['#16383f', '#1f5f63', '#2c8a84', '#5ec0a8'], 4), 'britkuca-1': () => cottage(R.red, 9), trilit: () => trilith(), sanduci: () => crates(), 'stup-drveni': () => woodenPost(), ovca: () => sheep(),
    'pcela-0': () => bee(true), 'pcela-1': () => bee(false), gomila: () => lootPile(), sir: () => cheese(), 'roba-0': () => goods(0), 'roba-1': () => goods(1), 'roba-2': () => goods(2), 'stol-gostionica': () => innTable(), magla: () => fogBank(),
  };
}
