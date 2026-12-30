import type { Palette } from '../config/theme';
import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

/** Veličina sloja pozadine; ista kao LAYER u terrain.ts. */
const W = 384, H = 190;
const wrap = (x: number) => ((Math.round(x) % W) + W) % W;
const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);
const NEEDLE: Ramp = ['#12303a', '#1a4644', '#2a6350', '#46855a', '#86b46a'];

// ---------- pozadina ----------

/** More do obzora s dalekim jedrima. */
export function paintSea(c: Palette) {
  const p = new Px(W, H);
  p.each((x, y) => (y < 58 ? null : pick(c.water, 3.4 - (y - 58) * 0.03 + (smooth((x / W) * (18 - (y - 58) * 0.08), Math.floor((y - 58) / (1 + (y - 58) * 0.05)), 0) > 0.72 ? 1.2 : 0) + dither(x, y) * 0.6)));
  for (const [cx, s] of [[70, 1], [214, 0.7], [320, 1.25]] as const) {
    const base = 60 + s * 3;
    for (let y = 0; y < 9 * s; y++) for (let x = -Math.round((15 - y) * s); x <= (15 - y) * s; x++) p.set(wrap(cx + x), base - 5 * s + y, c.forests[2][0]);
    for (const m of [-7, 5]) for (let y = 0; y < 22 * s; y++) { p.set(wrap(cx + m * s), base - 6 * s - y, c.forests[2][0]); if (y > 3) for (let x = 0; x < (y < 13 * s ? 8 : 6) * s; x++) p.set(wrap(cx + m * s - 3 + x), base - 6 * s - y, c.mountains[y % 9 === 0 ? 1 : 3]); }
  }
  return p.done();
}
/** Stolovi i kameni tornjevi kanjona u vodoravnim slojevima. */
export function paintMesas(c: Palette, seed: number, height: number) {
  const top = [...Array(W)].map((_, x) => {
    const n = smooth((x / W) * 7, seed, 7), step = Math.floor(n * 4) / 4;
    return 78 - step * height - smooth((x / W) * 40, seed + 2, 40) * 3 + (n * 4 - Math.floor(n * 4) < 0.12 ? 9 : 0);
  });
  return new Px(W, H).each((x, y) => {
    const d = y - top[x];
    if (d < 0) return null;
    const layer = Math.floor((y + smooth((x / W) * 12, seed + 5, 12) * 5) / 8), edge = top[(x + 3) % W] - top[(x + W - 3) % W];
    return pick(c.mountains, 1.9 + (hash(layer, seed) - 0.5) * 1.5 + (d < 2 ? 1 : 0) + (edge < -6 ? 0.9 : edge > 6 ? -1.1 : 0) - (smooth(x / 4, 3) > 0.74 ? 0.7 : 0) + dither(x, y) * 0.5);
  }).done();
}
/** Golema debla prašume, s krošnjama pri vrhu. */
export function paintTrunks(colors: string[], seed: number, count: number, wide: number) {
  const p = new Px(W, H);
  for (let i = 0; i < count; i++) {
    const cx = ((i + hash(i, seed) * 0.7) / count) * W, w = wide * (0.7 + hash(i, seed + 1) * 0.7);
    for (let y = 0; y < H; y++) { const half = w / 2 + (y > 120 ? (y - 120) * 0.08 : 0); for (let x = -Math.round(half); x <= half; x++) p.set(wrap(cx + x), y, pick(colors.slice(0, 3), 1.2 - (x / half) * 0.9 + (hash(Math.round(cx + x), Math.floor(y / 11)) - 0.5) * 0.8)); }
  }
  for (let i = 0; i < count * 7; i++) { const cx = hash(i, seed + 4) * W, cy = hash(i, seed + 5) * 34, r = 9 + hash(i, seed + 6) * 13; for (let y = -r * 0.6; y <= r * 0.6; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x / r, y / (r * 0.6)) + (hash(Math.round(cx + x), Math.round(cy + y)) - 0.5) * 0.4 < 1) p.set(wrap(cx + x), Math.round(cy + y), pick(colors.slice(0, 3), 1.6 - y * 0.12 - x * 0.03)); }
  return p.each((x, y) => (y > 128 && dither(x, y) > 0.5 - (y - 128) / 40 ? colors[3] : null)).done();
}

// ---------- predmeti ----------

/** Stablo uz provaliju: o njegovoj grani visi lijana (vrh grane je na sredini slike). */
function giantTree() {
  const p = new Px(150, 250);
  for (let y = 26; y < 250; y++) { const half = 9 + (y > 200 ? (y - 200) * 0.1 : 0) + Math.sin(y * 0.05) * 1.5; for (let x = -Math.round(half); x <= half; x++) p.set(104 + x, y, pick(R.wood, 2.4 - (x / half) * 1.5 + (hash(x, Math.floor(y / 13)) - 0.5) * 1.3)); }
  p.line(104, 52, 70, 34, R.wood[1], 6).line(104, 50, 70, 33, R.wood[2], 4);
  for (let i = 0; i < 95; i++) { const a = hash(i, 3) * 6.28, r = Math.sqrt(hash(i, 5)), cx = 84 + Math.cos(a) * r * 56, cy = 24 + Math.sin(a) * r * 15, s = 6 + hash(i, 7) * 6; for (let y = -s * 0.7; y <= s * 0.7; y++) for (let x = -s; x <= s; x++) if (Math.hypot(x / s, y / (s * 0.7)) + (hash(Math.round(cx + x), Math.round(cy + y)) - 0.5) * 0.45 < 1) p.set(cx + x, cy + y, pick(R.leaf, 1.6 + i / 45 - (x + y * 2) / s * 0.8 + (hash(Math.round(cx + x) * 3, Math.round(cy + y)) - 0.5))); }
  return lit(p, 0.1);
}
/** Nastavak debla i jarbola: ponavlja se okomito, sve do dna provalije. */
function trunkBelow() { const p = new Px(31, 52); for (let y = 0; y < 52; y++) for (let x = -14; x <= 14; x++) p.set(15 + x, y, pick(R.wood, 2.4 - (x / 14) * 1.5 + (hash(x, Math.floor(y / 13)) - 0.5) * 1.3)); return lit(p, 0); }
function mastBelow() { const p = new Px(9, 40); p.rect(1, 0, 7, 40, (x, y) => pick(R.wood, 3.4 - (x - 1) * 0.42 - (y < 2 ? 1.2 : 0))); return lit(p, 0); }
/** Drveni podupirač za sve što bi inače visjelo u zraku. */
function prop() { const p = new Px(7, 32); p.rect(1, 0, 5, 32, (x, y) => pick(R.wood, 3.2 - (x - 1) * 0.55 - (y % 16 === 0 ? 1.3 : 0))); for (let y = 0; y < 32; y++) p.set(0, y, R.wood[0]).set(6, y, R.wood[0]); return p.done(); }
/** Jarbol s križem i smotanim jedrom; uže visi sa sredine slike. */
function mast() {
  const p = new Px(150, 250);
  p.rect(92, 4, 7, 246, (x, y) => pick(R.wood, 3.4 - (x - 92) * 0.42 - (y % 40 < 2 ? 1.2 : 0)));
  p.rect(24, 30, 122, 5, (x, y) => pick(R.wood, 3.6 - (y - 30) * 0.5 - (x % 24 === 0 ? 1 : 0)));
  for (let x = 28; x < 142; x++) { const h = 9 + Math.abs(Math.sin(x * 0.22)) * 5; p.rect(x, 35, 1, Math.round(h), (_a, y) => pick(R.cloth, 3 - (y - 35) * 0.17 - (x % 14 === 0 ? 1.3 : 0))); }
  for (const x of [48, 72, 120]) p.rect(x, 34, 2, 14, '#b98a5a');
  p.line(92, 8, 26, 30, '#8a6a4a').line(98, 8, 144, 30, '#8a6a4a').rect(99, 6, 22, 11, R.red[2]).rect(99, 6, 22, 2, R.red[3]);
  return lit(p, 0.1);
}
function fir(seed: number) {
  const p = new Px(66, 130);
  p.rect(30, 104, 7, 26, (x) => pick(R.wood, 3 - (x - 30) * 0.4));
  for (let y = 0; y < 112; y++) { const tier = (y % 19) / 19, half = (y / 112) * 30 * (0.62 + tier * 0.5); for (let x = -Math.round(half); x <= half; x++) p.set(33 + x + Math.round((hash(y, seed) - 0.5) * 1.5), y + 2, pick(NEEDLE, 2.7 - (x / (half + 1)) * 1.2 - tier * 1.2 + (hash(x + seed * 9, y) - 0.5) * 1.3)); }
  return lit(p, 0.12);
}
function cactus() {
  const p = new Px(40, 70), g: Ramp = ['#1f4a48', '#2f7050', '#4d9850', '#8cc05c'];
  const limb = (x: number, y: number, w: number, h: number) => p.rect(x, y, w, h, (a, b) => (Math.hypot(a - x - w / 2 + 0.5, Math.min(0, b - y - w / 2)) > w / 2 ? null : pick(g, 2.7 - ((a - x) / w) * 2 - ((a - x) % 4 === 3 ? 0.8 : 0))));
  limb(15, 2, 11, 68); limb(3, 20, 8, 24); limb(31, 12, 8, 26); p.rect(8, 38, 9, 7, g[1]).rect(25, 32, 9, 7, g[1]);
  return lit(p.ball(20, 3, 3, 2.4, ['#c95a86', '#f59ab0'], 0.2));
}
/** Duga kuća od drvene građe i kore: dom šumskih saveznika. */
function longhouse() {
  const p = new Px(150, 78), bark: Ramp = ['#4a3238', '#6d4c42', '#97704c', '#c49a68', '#e8c890'];
  p.each((x, y) => { const d = Math.hypot((x - 75) / 73, (y - 78) / 72); return d > 1 || y < 6 ? null : pick(bark, 3.3 - (x - 75) * 0.012 - (y % 12 === 0 ? 1.4 : 0) - (x % 19 === 0 ? 0.9 : 0) + (hash(Math.floor(x / 19), Math.floor(y / 12)) - 0.5) * 0.9 - (d > 0.95 ? 0.8 : 0)); });
  for (const x of [38, 75, 112]) { const top = 78 - Math.sqrt(Math.max(0, 1 - ((x - 75) / 73) ** 2)) * 72; p.rect(x - 1, Math.round(top) - 5, 3, 83, (_a, y) => pick(R.wood, 2.6 + (hash(3, y) - 0.5))); }
  p.rect(64, 44, 22, 34, (x, y) => (Math.hypot(x - 74.5, Math.min(0, y - 54)) > 11 ? null : pick(['#241828', '#3a2430', '#c9743c'], 0.4 + (y > 70 ? 1.2 : 0) + dither(x, y) * 0.5)));
  p.rect(60, 40, 30, 3, '#2f8a86').rect(60, 37, 30, 2, '#c9543c');
  return lit(p);
}
/** Šator ravnica od kože i kolja, s jednostavnom geometrijskom šarom. */
function tipi() {
  const p = new Px(76, 92), hide: Ramp = ['#8a6a58', '#b8937a', '#dcbc98', '#f3dfbc', '#fff4dc'];
  for (const [x0, x1] of [[34, 26], [38, 40], [42, 52]]) p.line(38, 14, x0 + (x1 - x0), 0, R.wood[2], 2);
  for (let y = 12; y < 92; y++) { const half = 3 + (y - 12) * 0.43; for (let x = Math.round(38 - half); x <= 38 + half; x++) p.set(x, y, y > 70 && y < 78 ? ((x + (y % 8)) % 10 < 5 ? '#c9543c' : '#2f8a86') : pick(hide, 3.4 - ((x - 38) / half) * 1.3 - (x % 13 === 0 ? 0.7 : 0) + dither(x, y) * 0.4)); }
  p.poly([[38, 48], [47, 92], [29, 92]], ['#3a2430', '#5c3a3c'], () => 0.4);
  return lit(p);
}
function canoe() {
  const p = new Px(92, 30);
  p.each((x, y) => { const e = Math.abs(x - 45.5) / 45.5, top = 10 - e ** 3 * 10, bottom = 27 - e ** 4 * 17; return y < top || y > bottom ? null : y < top + 2 ? '#e8c890' : pick(['#5a3630', '#8a5a40', '#b9854e', '#dcae72'], 2.5 - (y - top) * 0.1 - (x % 15 === 0 ? 0.9 : 0)); });
  for (const x of [26, 46, 66]) p.poly([[x, 14], [x + 4, 18], [x, 22], [x - 4, 18]], ['#2f8a86', '#5cc0a8'], () => 0.8);
  return lit(p.line(8, 2, 34, 22, R.wood[3], 2), 0.1);
}
function log() {
  const p = new Px(57, 20);
  p.rect(4, 1, 49, 15, (x, y) => pick(R.wood, 3.7 - (y - 1) * 0.2 - (hash(Math.floor(x / 9), y) > 0.75 ? 1.1 : 0) + (y < 3 ? 0.4 : 0)));
  for (const x of [4, 52]) p.ball(x, 8.5, 4.4, 7.6, ['#6d4640', '#b98a5a', '#dcb882', '#f3dcb0'], 0.2).ball(x, 8.5, 2, 3.6, ['#97684c', '#c4925f'], 0.2);
  p.rect(20, 0, 6, 2, R.leaf[4]).rect(36, 0, 9, 1, R.leaf[3]);
  return lit(p, 0.1);
}
function ropeCoil() {
  const p = new Px(34, 20);
  for (let i = 0; i < 4; i++) p.ball(17, 16 - i * 3.6, 14 - i * 1.4, 4, ['#7a5a3c', '#b98a5a', '#dcb882', '#f3dcb0'], 0.7);
  return lit(p.ball(17, 5, 6, 2, ['#3a2a30'], 0), 0.1);
}
function driedFish() {
  const p = new Px(60, 52);
  for (const x of [5, 52]) p.rect(x, 4, 4, 48, (a) => R.wood[a === x ? 3 : 1]);
  p.rect(2, 8, 56, 3, R.wood[3]);
  for (let i = 0; i < 5; i++) p.ball(14 + i * 9, 21, 3.4, 8, ['#8a5048', '#c97a60', '#eaa888'], 0.4).poly([[14 + i * 9, 27], [17 + i * 9, 34], [11 + i * 9, 34]], ['#8a5048', '#c97a60'], () => 0.7);
  return lit(p, 0.1);
}
/** Lijana s listovima ili brodsko uže; okreće se oko gornjeg kraja. */
function vine(ship: boolean) {
  const p = new Px(17, 130);
  for (let y = 0; y < 130; y++) {
    const cx = 8 + (ship ? 0 : Math.round(Math.sin(y * 0.16) * 1.2));
    for (let x = -1; x <= 1; x++) p.set(cx + x, y, ship ? pick(['#7a5a3c', '#b98a5a', '#e8c890'], 1.6 - x * 0.7 - ((y + x) % 5 === 0 ? 1.2 : 0)) : pick(R.leaf, 2.6 - x * 0.9 + (hash(x, Math.floor(y / 4)) - 0.5)));
    if (!ship && y % 13 === 6) { const s = y % 2 ? 1 : -1; p.ball(cx + s * 4, y, 3.4, 2, R.leaf, 0.4); }
  }
  return finish(ship ? p.ball(8, 124, 4, 4.6, ['#7a5a3c', '#b98a5a', '#e8c890'], 0.5).done() : p.ball(8, 125, 3.4, 4, R.leaf, 0.5).done(), 0.1);
}
/** Bomba i topovska kugla kapetana. */
function ball() {
  const p = new Px(28, 32);
  return finish(p.ball(14, 20, 11, 11, R.iron, 0.4).ball(10, 15, 3, 2.4, ['#8a90b8', '#c4c8e0'], 0.2).rect(12, 6, 5, 4, R.iron[3]).line(15, 5, 19, 1, '#b98a5a').rect(19, 0, 3, 3, '#ffd84f').done(), 0.1);
}
function goalStone() {
  const p = new Px(60, 44);
  p.ball(16, 34, 14, 11, R.stone, 0.6, 43).ball(42, 35, 16, 10, R.stone, 0.6, 43).ball(28, 22, 13, 9, R.stone, 0.6).ball(30, 9, 8, 6, R.stone, 0.5);
  return lit(p.rect(23, 20, 12, 2, '#c9543c').rect(23, 24, 12, 2, '#2f8a86'), 0.15);
}

export function americaProps(): Record<string, () => HTMLCanvasElement> {
  return {
    'veliko-stablo': () => giantTree(), jarbol: () => mast(), 'deblo-dolje': () => trunkBelow(), 'jarbol-dolje': () => mastBelow(), podupirac: () => prop(), 'jela-0': () => fir(2), 'jela-1': () => fir(7), kaktus: () => cactus(), 'duga-kuca': () => longhouse(), sator: () => tipi(), kanu: () => canoe(), trupac: () => log(), uzad: () => ropeCoil(), 'susena-riba': () => driedFish(), 'kameni-znak': () => goalStone(), lijana: () => vine(false), uze: () => vine(true), kugla: () => ball(),
  };
}
