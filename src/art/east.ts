import type { Palette } from '../config/theme';
import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

const W = 384, H = 190;
const wrap = (x: number) => ((Math.round(x) % W) + W) % W;
const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);
const JADE: Ramp = ['#123c40', '#1c5c54', '#2f8468', '#5cb47c', '#a8dc94'];
const TILE: Ramp = ['#14303c', '#1c4c54', '#2c7470', '#54a490', '#a4dcb4'];
const LACQUER: Ramp = ['#4a1428', '#8c2434', '#c83c3c', '#ec6c48', '#ffac74'];
const GOLD: Ramp = ['#7d4a2a', '#b87a32', '#e8b13c', '#ffe07a', '#fff7c8'];
const PINE: Ramp = ['#143438', '#1f5048', '#34745a', '#5c9c68', '#9cc884'];

// ---------- pozadina ----------

/** Strmi stupovi planina koji izranjaju iz magle. */
export function paintPeaks(colors: string[], seed: number, height: number) {
  const p = new Px(W, H);
  for (let i = 0; i < 11; i++) {
    const cx = ((i + hash(i, seed) * 0.7) / 11) * W, w = 13 + hash(i, seed + 1) * 19, h = height * (0.55 + hash(i, seed + 2) * 0.6);
    for (let y = 0; y < h + 40; y++) {
      const t = Math.min(1, y / h), half = w * (0.34 + 0.66 * Math.min(1, t * 2.4) ** 0.6) + (smooth(y / 6, i + seed) - 0.5) * 7;
      for (let x = -Math.round(half); x <= half; x++) p.set(wrap(cx + x), Math.round(100 - h + y), pick(colors.slice(0, 3), 2.1 - (x / half + 1) * 0.75 - (smooth(x / 3, Math.floor(y / 9) + i) > 0.72 ? 0.8 : 0) + dither(x + 40, y) * 0.5));
    }
    // Bor na vrhu, savijen vjetrom.
    const top = Math.round(100 - h);
    for (let k = 0; k < 8; k++) { const half = (k % 4) * 1.5 + 1 + Math.floor(k / 4) * 1.5; for (let x = -half; x <= half; x++) p.set(wrap(cx + x + 2 - k * 0.3), top - 9 + k, colors[k % 4 === 0 ? 1 : 0]); }
  }
  return p.each((x, y) => (y > 84 && dither(x, y) + smooth((x / W) * 8, seed, 8) * 0.5 > 0.95 - (y - 84) / 34 ? colors[3] : null)).done();
}
/** Dugi zid s kulama koji vijuga preko brda. */
export function paintGreatWall(c: Palette) {
  const p = new Px(W, H), hill = (x: number) => 82 - smooth((x / W) * 6, 17, 6) * 40;
  p.each((x, y) => (y < hill(x) ? null : pick(c.forests[1], 1.6 - (y - hill(x)) * 0.012 + (smooth(x / 7, Math.floor(y / 5)) - 0.5) * 1.1 + dither(x, y) * 0.5)));
  for (let x = 0; x < W; x++) { const y0 = Math.round(hill(x)) - 9; for (let y = 0; y < 13; y++) if (y > 1 || x % 6 < 3) p.set(x, y0 + y, pick(c.soil.slice(2, 6), 2.4 - (y > 9 ? 1 : 0) - (y % 5 === 0 ? 0.7 : 0) + dither(x, y) * 0.4)); }
  for (const cx of [38, 136, 226, 322]) { const y0 = Math.round(hill(cx)) - 28; for (let y = 0; y < 32; y++) for (let x = -11; x <= 11; x++) p.set(wrap(cx + x), y0 + y, y > 8 && y < 16 && Math.abs(x) % 8 < 3 && Math.abs(x) > 2 ? c.soil[1] : pick(c.soil.slice(2, 6), 2.6 - (x + 11) * 0.06 - (y % 6 === 0 ? 0.7 : 0))); for (let y = 0; y < 6; y++) for (let x = -15 + y; x <= 15 - y; x++) p.set(wrap(cx + x), y0 - y, pick(TILE, 2.4 - x * 0.05)); }
  return p.done();
}
/** Grad pagoda; u prozorima gori svjetlo. */
export function paintPagodas(colors: string[], seed: number, glow: string) {
  const p = new Px(W, H), base = (x: number) => 92 - smooth((x / W) * 4, seed, 4) * 16;
  for (let i = 0; i < 12; i++) {
    const cx = ((i + hash(i, seed) * 0.6) / 12) * W, floors = hash(i, seed + 1) > 0.66 ? 4 : hash(i, seed + 3) > 0.4 ? 2 : 1, w = 15 + hash(i, seed + 2) * 9, foot = Math.round(base(wrap(cx)));
    for (let f = 0; f < floors; f++) {
      const half = w * (1 - f * 0.17), y0 = foot - f * 17;
      for (let y = 0; y < 12; y++) for (let x = -Math.round(half * 0.72); x <= half * 0.72; x++) p.set(wrap(cx + x), y0 - y, Math.abs(x) % 7 > 3 && y > 2 && y < 9 ? (hash(i * 7 + Math.floor((x + 50) / 7), f + seed) > 0.42 ? glow : colors[0]) : colors[x < 0 ? 1 : 0]);
      for (let y = 0; y < 6; y++) { const r = half + 3 - y * 2.1; for (let x = -Math.round(r); x <= r; x++) p.set(wrap(cx + x), y0 - 12 - y - (y === 0 && Math.abs(x) > r - 3 ? 2 : 0), colors[y === 0 ? 0 : 2]); }
    }
  }
  return p.each((x, y) => (y > base(x) && !p.has(x, y) ? pick([colors[1], colors[0], colors[3]], (y - base(x)) / 30 + dither(x, y) * 0.8) : null)).done();
}
/** Gusti bambusov gaj. */
export function paintBambooGrove(colors: string[], seed: number, count: number) {
  const p = new Px(W, H);
  for (let i = 0; i < count; i++) {
    const cx = ((i + hash(i, seed) * 0.9) / count) * W, w = 2 + Math.floor(hash(i, seed + 1) * 4), lean = (hash(i, seed + 2) - 0.5) * 16, tone = hash(i, seed + 4) * 0.9;
    for (let y = 0; y < H; y++) { const joint = (y + Math.floor(hash(i, 9) * 20)) % 21; for (let x = 0; x < w; x++) p.set(wrap(cx + x + lean * (1 - y / H) ** 2), y, pick(colors.slice(0, 3), 1.7 + tone - (x / w) * 1.3 - (joint === 0 ? 1.4 : joint === 1 ? -0.8 : 0))); }
    for (let k = 0; k < 7; k++) { const y = hash(i * 9 + k, seed + 6) * 90, dir = k % 2 ? 1 : -1; for (let n = 0; n < 11; n++) p.set(wrap(cx + lean * (1 - y / H) ** 2 + dir * n), y + n * 0.5, colors[k % 3]).set(wrap(cx + lean * (1 - y / H) ** 2 + dir * n), y + 1 + n * 0.5, colors[k % 3]); }
  }
  return p.each((x, y) => (y > 120 && dither(x, y) > 0.5 - (y - 120) / 50 ? colors[3] : null)).done();
}

// ---------- predmeti ----------

function stalk() { const p = new Px(9, 24); return finish(p.rect(1, 0, 7, 24, (x, y) => pick(JADE, 4 - (x - 1) * 0.5 - (y === 0 || y === 23 ? 2 : y === 1 ? -1 : 0))).done(), 0); }
function stalkTop() { const p = new Px(58, 40); for (const [x, y, dx, dy] of [[29, 24, -24, 6], [29, 22, 25, 4], [29, 18, -19, -8], [29, 16, 20, -10], [29, 14, -8, -13], [29, 14, 9, -14]]) for (let i = 0; i <= 26; i++) { const t = i / 26, half = Math.sin(t * Math.PI) * 3; for (let k = -half; k <= half; k++) p.set(x + dx * t, y + dy * t + k + t * t * 5, pick(JADE, 3 - k * 0.4 - t)); } return lit(p.rect(27, 14, 4, 26, (x) => JADE[x < 29 ? 4 : 2]), 0.1); }
function taiko(hit: boolean) {
  const p = new Px(57, 34), top = hit ? 7 : 3;
  p.each((x, y) => { const e = Math.sqrt(Math.max(0, 1 - ((x - 28) / 27) ** 2)); if (!e || y < top + 4 - e * 4 || y > 24 + e * 6) return null; return y < top + 4 + e * 4 ? pick(R.cloth, 3 - Math.abs(x - 28) * 0.03 - (Math.hypot((x - 28) / 2.6, y - top - 4) < 3 ? 1.6 : 0)) : y < top + 7 + e * 4 && x % 5 < 2 ? GOLD[3] : pick(LACQUER, 3 - x * 0.035 - (y > 24 ? 0.8 : 0)); });
  return finish(p.rect(6, 26, 5, 8, R.wood[1]).rect(46, 26, 5, 8, R.wood[1]).done(), 0.12);
}
/** Papirnati lampion s postoljem na kojem se može stajati. */
function lantern() {
  const p = new Px(56, 44);
  p.rect(0, 0, 55, 4, (x, y) => pick(GOLD, 3 - y * 0.6 - (x % 11 === 0 ? 1 : 0)));
  p.each((x, y) => { const d = Math.hypot((x - 27.5) / 24, (y - 21) / 17); return d > 1 || y < 4 ? null : pick(LACQUER, 3.9 - d * 1.7 - ((x + 2) % 9 === 0 ? 0.8 : 0) + dither(x, y) * 0.4); });
  p.rect(18, 36, 20, 3, GOLD[2]); for (const x of [23, 27, 31]) p.rect(x, 39, 2, 5, GOLD[x === 27 ? 3 : 2]);
  return finish(p.done(), 0.12);
}
/** Velika raketa: na daščici na vrhu se može stajati. */
function rocket() {
  const p = new Px(57, 62);
  p.rect(0, 0, 56, 5, (x, y) => pick(R.wood, 3.8 - y * 0.4 - (x % 14 === 0 ? 1.3 : 0)));
  p.rect(17, 5, 22, 40, (x, y) => (y > 14 && y < 20 || y > 32 && y < 37 ? pick(GOLD, 3 - (x - 17) * 0.09) : pick(LACQUER, 3.4 - (x - 17) * 0.11))).poly([[17, 45], [39, 45], [33, 53], [23, 53]], R.iron, () => 0.6).poly([[17, 28], [7, 46], [17, 44]], TILE, () => 0.7).poly([[39, 28], [49, 46], [39, 44]], TILE, () => 0.45);
  return finish(p.line(28, 53, 31, 61, '#dcb882').done(), 0.12);
}
function gong(hit: boolean) {
  const p = new Px(56, 62);
  p.rect(2, 6, 6, 56, (x) => pick(LACQUER, 3 - (x - 2) * 0.3)).rect(48, 6, 6, 56, (x) => pick(LACQUER, 2.4 - (x - 48) * 0.3)).rect(0, 2, 56, 6, (x, y) => pick(LACQUER, 3.4 - (y - 2) * 0.35 - (x % 14 === 0 ? 0.8 : 0))).ball(1, 3, 3, 3, GOLD, 0.2).ball(54, 3, 3, 3, GOLD, 0.2).line(20, 8, 20, 14, '#dcb882').line(35, 8, 35, 14, '#dcb882');
  p.ball(28, 32, 19, 19, GOLD, 0.4).ball(28, 32, 15, 15, hit ? ['#ffe07a', '#fff7c8', '#ffffff'] : ['#a8702a', '#dc9c38', '#f4c454'], 0.3).ball(28, 32, 5, 5, GOLD, 0.2);
  return finish(p.done(), 0.12);
}
/** Crijep preko tla; ponavlja se vodoravno. */
function roofTiles() { return new Px(24, 12).each((x, y) => { const k = x % 8; return y > 9 - (k === 0 || k === 7 ? 3 : 0) ? null : y === 0 ? TILE[4] : pick(TILE, 3.4 - y * 0.24 - (k < 1 ? 1.6 : k > 5 ? 0.8 : 0)); }).done(); }
function pagoda() {
  const p = new Px(124, 128);
  for (let f = 0; f < 3; f++) {
    const half = 46 - f * 11, y0 = 126 - f * 36;
    p.rect(Math.round(62 - half * 0.76), y0 - 25, Math.round(half * 1.52), 26, (x, y) => { const k = (x - 62 + 200) % 15; return k < 3 ? pick(LACQUER, 3 - k * 0.6) : y < y0 - 20 ? LACQUER[1] : Math.abs(x - 62) < 7 && f === 0 ? R.wood[1] : k > 5 && k < 12 && y > y0 - 18 && y < y0 - 6 ? pick(['#ec9840', '#ffd070', '#fff0b0'], 1.5 - Math.abs(k - 8.5) * 0.3) : pick(R.wall, 3 - (x - 20) * 0.012); });
    for (let y = 0; y < 13; y++) { const r = half + 13 - y * 2.1 + (y < 3 ? 2 : 0); for (let x = -Math.round(r); x <= r; x++) p.set(62 + x, y0 - 25 - y - (Math.abs(x) > r - 7 ? Math.round((Math.abs(x) - r + 7) * 0.6) : 0), pick(TILE, 3.1 - (x / r) * 0.8 - (Math.abs(x) % 5 === 0 ? 1.2 : 0) - (y === 0 ? 1.4 : 0))); }
  }
  return lit(p.rect(61, 0, 3, 16, GOLD[2]).ball(62, 4, 3.5, 3.5, GOLD, 0.2), 0.08);
}
/** Kameni lav čuvar. */
function guardian() {
  const p = new Px(48, 66);
  p.rect(5, 48, 38, 18, (x, y) => pick(R.stone, 3.4 - (x - 5) * 0.03 - (y === 53 || y === 61 ? 1 : 0)));
  p.poly([[13, 48], [15, 24], [31, 24], [37, 48]], R.stone, (x, y) => 0.92 - (x - 13) * 0.018 - ((y + x) % 9 === 0 ? 0.2 : 0)).ball(25, 16, 12, 12, R.stone, 0.4);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; p.ball(25 + Math.cos(a) * 11, 16 + Math.sin(a) * 11, 3.6, 3.6, R.stone, 0.3); }
  p.rect(19, 13, 4, 4, '#1c1a30').rect(28, 13, 4, 4, '#1c1a30').rect(20, 21, 12, 3, '#262b45').rect(21, 21, 2, 2, '#ffffff').rect(29, 21, 2, 2, '#ffffff').ball(38, 44, 6, 6, R.stone, 0.3).ball(16, 45, 5, 4, R.stone, 0.3);
  return lit(p, 0.12);
}
function lampPost() { const p = new Px(26, 78); p.rect(5, 12, 4, 66, (x) => R.wood[x < 7 ? 3 : 2]).rect(5, 12, 16, 3, R.wood[3]).line(18, 15, 18, 20, '#dcb882'); p.each((x, y) => { const d = Math.hypot((x - 17.5) / 7.5, (y - 28) / 8.5); return d > 1 ? null : pick(LACQUER, 4 - d * 1.6 - (x % 4 === 0 ? 0.6 : 0)); }); return lit(p.rect(14, 19, 8, 2, GOLD[2]).rect(14, 36, 8, 2, GOLD[2]).rect(17, 38, 2, 5, GOLD[3]), 0.1); }
function windPine(seed: number) {
  const p = new Px(104, 100);
  for (let y = 28; y < 100; y++) { const t = (y - 28) / 72, cx = 40 + Math.sin(t * 4 + seed) * 11 + t * 8, half = 2.6 + t * t * 5; for (let x = -Math.round(half); x <= half; x++) p.set(cx + x, y, pick(R.wood, 3 - (x / half) * 1.1 - ((x * 2 + y) % 9 < 2 ? 0.9 : 0))); }
  for (const [cx, cy, rx] of [[34, 22, 27], [66, 34, 28], [22, 46, 20], [74, 54, 20], [48, 12, 18]]) { p.line(44, cy + 12, cx, cy + 3, R.wood[2], 2); for (let i = 0; i < 9; i++) p.ball(cx + (hash(i, seed + cx) - 0.5) * rx * 1.5, cy + (hash(i, seed + cy) - 0.5) * 5, 9, 5.4, PINE, 1.6); }
  return lit(p, 0.12);
}
function bambooClump(seed: number) {
  const p = new Px(70, 124);
  for (let i = 0; i < 6; i++) { const x0 = 16 + i * 7 + hash(i, seed) * 4, lean = (i - 2.5) * 5, tall = 88 + hash(i, seed + 1) * 34; for (let y = 0; y < tall; y++) for (let x = 0; x < 4; x++) p.set(x0 + x + lean * (y / tall) ** 2, 123 - y, pick(JADE, 3.6 - x * 0.7 - (y % 17 === 0 ? 1.6 : 0) - (i % 2) * 0.5)); for (let k = 0; k < 5; k++) { const y = tall * (0.45 + k * 0.13), d = k % 2 ? 1 : -1; for (let n = 0; n < 12; n++) p.rect(Math.round(x0 + 2 + lean * (y / tall) ** 2 + d * n), Math.round(123 - y + n * 0.45), 1, n > 9 ? 1 : 2, JADE[2 + (k % 3)]); } }
  return lit(p, 0.08);
}
function camel() {
  const p = new Px(92, 78), fur: Ramp = ['#7a4a38', '#a8703f', '#d09850', '#ecc078', '#fce0a8'];
  for (const [x, k] of [[22, 1], [30, 2], [56, 1], [64, 2]]) p.rect(x, 44, 5, 34, fur[k]).rect(x - 1, 75, 7, 3, fur[0]);
  p.ball(44, 38, 28, 13, fur, 0.6).ball(34, 25, 9, 11, fur, 0.5).ball(54, 25, 9, 11, fur, 0.5).line(68, 38, 78, 18, fur[2], 8).ball(82, 14, 8, 5.5, fur, 0.4).rect(76, 7, 3, 4, fur[1]).rect(81, 11, 2, 3, '#1c1a30').line(17, 34, 13, 50, fur[1], 2);
  p.poly([[34, 26], [54, 26], [58, 46], [30, 46]], LACQUER, (x, y) => 0.8 - ((x + y) % 10 < 2 ? 0.35 : 0)).rect(30, 45, 29, 3, GOLD[3]).ball(26, 40, 6, 7, R.wood, 0.4).ball(62, 40, 6, 7, TILE, 0.4);
  return finish(p.done(), 0.1);
}
function panda() {
  const p = new Px(50, 46), k: Ramp = ['#14142a', '#24243c', '#3c3c58'];
  p.ball(24, 32, 17, 14, R.cloth, 0.5).ball(10, 40, 8, 5.5, k, 0.3).ball(36, 41, 8, 5.5, k, 0.3).ball(36, 28, 6, 8, k, 0.3).ball(24, 14, 13, 12, R.cloth, 0.4).ball(13, 4, 4.4, 4.4, k, 0.2).ball(35, 4, 4.4, 4.4, k, 0.2).ball(19, 14, 4, 4.4, k, 0.2).ball(30, 14, 4, 4.4, k, 0.2).rect(19, 13, 2, 2, '#ffffff').rect(30, 13, 2, 2, '#ffffff').rect(23, 18, 4, 3, '#14142a');
  return finish(p.line(31, 27, 47, 10, JADE[3], 2).line(44, 12, 49, 6, JADE[4], 2).done(), 0.1);
}
/** Kutija s vatrometom: puna i ispaljena. */
function fireworks(full: boolean) {
  const p = new Px(46, 50);
  if (full) for (const [x, h] of [[8, 14], [19, 6], [30, 11]]) p.rect(x, h, 8, 22, (a, y) => ((y - h) % 9 < 3 ? GOLD[3] : pick(LACQUER, 3.4 - (a - x) * 0.3))).poly([[x - 1, h + 1], [x + 4, h - 6], [x + 9, h + 1]], TILE, () => 0.8);
  p.rect(2, 28, 42, 22, (x, y) => pick(R.wood, (y < 32 || y > 46 || x < 6 || x > 39 ? 3.7 : 2.4) - x * 0.012)).rect(17, 33, 12, 12, LACQUER[2]).ball(23, 39, 4, 4, GOLD, 0.2);
  return finish(p.line(42, 30, 45, 20, '#dcb882').done(), 0.12);
}
function rocketSmall() { const p = new Px(26, 12); return finish(p.rect(6, 3, 13, 6, (x, y) => (x % 6 < 2 ? GOLD[3] : pick(LACQUER, 3.4 - (y - 3) * 0.4))).poly([[19, 2], [25, 6], [19, 10]], TILE, () => 0.8).line(6, 6, 0, 8, '#dcb882').done(), 0.1); }
/** Balkon prijestolne dvorane s kojeg dobacuje onaj koji se ne bori. */
function balcony() {
  const p = new Px(104, 40);
  p.rect(0, 14, 104, 7, (x, y) => pick(LACQUER, 3.6 - (y - 14) * 0.35 - (x % 26 < 1 ? 1 : 0))).rect(0, 12, 104, 2, GOLD[3]);
  for (let x = 2; x < 102; x += 9) p.rect(x, 0, 3, 12, LACQUER[2]); p.rect(0, 0, 104, 3, GOLD[2]);
  return finish(p.poly([[10, 21], [26, 21], [10, 40]], LACQUER, () => 0.45).poly([[94, 21], [78, 21], [94, 40]], LACQUER, () => 0.35).done(), 0.12);
}
/** Niski stol s čajem i voćem. */
function teaTable() { const p = new Px(70, 36); p.rect(4, 14, 62, 5, (x, y) => pick(LACQUER, 3.8 - (y - 14) * 0.5 - x * 0.01)).rect(9, 19, 5, 17, LACQUER[1]).rect(56, 19, 5, 17, LACQUER[1]).ball(22, 9, 8, 6, TILE, 0.3).rect(29, 6, 5, 2, TILE[3]).rect(20, 1, 4, 3, TILE[4]).rect(40, 10, 5, 4, R.cloth[3]).ball(54, 9, 5, 4.6, ['#c4582c', '#f08c3c', '#ffc46c'], 0.2).ball(60, 10, 4, 4, ['#c4582c', '#f08c3c', '#ffc46c'], 0.2); return lit(p, 0.12); }
function throne() { const p = new Px(64, 84); p.poly([[8, 84], [8, 14], [32, 0], [56, 14], [56, 84]], LACQUER, (x) => 0.8 - x * 0.006).rect(14, 20, 36, 34, (x, y) => (Math.hypot(x - 32, y - 36) < 13 ? pick(GOLD, 3.2 - Math.hypot(x - 28, y - 32) * 0.12) : LACQUER[1])).rect(4, 54, 56, 8, (_x, y) => pick(GOLD, 3.2 - (y - 54) * 0.25)).rect(4, 62, 7, 22, GOLD[1]).rect(53, 62, 7, 22, GOLD[1]); return lit(p.ball(8, 13, 4, 4, GOLD, 0.2).ball(56, 13, 4, 4, GOLD, 0.2).ball(32, 2, 5, 4, GOLD, 0.2), 0.1); }

export function eastProps(): Record<string, () => HTMLCanvasElement> {
  return {
    'bambus-clan': () => stalk(), 'bambus-vrh': () => stalkTop(), 'taiko-0': () => taiko(false), 'taiko-1': () => taiko(true), lampion: () => lantern(), raketa: () => rocket(), 'gong-0': () => gong(false), 'gong-1': () => gong(true), crijep: () => roofTiles(),
    pagoda: () => pagoda(), 'lav-kameni': () => guardian(), 'lampa-stup': () => lampPost(), 'bor-0': () => windPine(1), 'bor-1': () => windPine(4), 'bambus-grm-0': () => bambooClump(3), 'bambus-grm-1': () => bambooClump(8), deva: () => camel(), panda: () => panda(),
    'naprava-vatromet-1': () => fireworks(true), 'naprava-vatromet-0': () => fireworks(false), raketica: () => rocketSmall(), balkon: () => balcony(), 'carski-stol': () => teaTable(), prijestolje: () => throne(),
  };
}
