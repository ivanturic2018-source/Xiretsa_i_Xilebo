import type { Palette } from '../config/theme';
import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

const MARBLE: Ramp = ['#5a5478', '#8d88a6', '#c0bccc', '#e6e1e2', '#fffaf0'];
const BRONZE: Ramp = ['#3a1f2e', '#6b3a34', '#a8652f', '#dc9a3e', '#ffd36a', '#fff2b8'];
const TERRA: Ramp = ['#5a2333', '#8f3a38', '#c2603f', '#e6925a', '#ffc58a'];
const CYPRESS: Ramp = ['#14303a', '#1d4540', '#2c6146', '#4a8250', '#86ab5e'];
/** Veličina sloja pozadine; ista kao LAYER, koji se zbog kružnog uvoza ovdje još ne može pročitati. */
const W = 384, H = 190;
const wrap = (x: number) => ((Math.round(x) % W) + W) % W;
const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);

// ---------- pozadina ----------

/** Akvadukt u dva kata lukova preko cijelog obzora. */
export function paintAqueduct(c: Palette) {
  const p = new Px(W, H), m = c.mountains, bay = 32;
  const hill = (x: number) => 96 - smooth((x / W) * 4, 31, 4) * 34;
  return p.each((x, y) => {
    if (y > hill(x) + 10) return pick(m, 1.8 - (y - hill(x)) * 0.012 + dither(x, y) * 0.5);
    if (y < 22) return null;
    if (y < 29) return pick(m, 3.2 - (y - 22) * 0.35);
    const lower = y >= 58, step = lower ? bay : bay / 2, half = step / 2, ix = (x % step) - half + 0.5, top = lower ? 64 : 34, radius = half - (lower ? 5 : 3);
    const dy = y - (top + radius), open = Math.abs(ix) < radius && (dy > 0 || Math.hypot(ix, dy) < radius) && (lower || y < 55);
    if (open) return null;
    return pick(m, 1.7 + (ix < -radius ? -0.9 : ix > radius ? 0.7 : 0.4) - (y % 6 === 0 ? 0.5 : 0) + (hash(Math.floor(x / 5), Math.floor(y / 6)) - 0.5) * 0.6 + dither(x, y) * 0.4);
  }).done();
}
/** Krovovi, hramovi i kupole grada. */
export function paintCity(colors: string[], seed: number) {
  const p = new Px(W, H), base = (x: number) => 74 - smooth((x / W) * 4, seed, 4) * 22;
  const block = (cx: number, top: number, w: number, bottom: number) => {
    for (let y = top; y < bottom; y++) for (let x = 0; x < w; x++) {
      const window = x % 6 > 2 && x % 6 < 5 && (y - top) % 9 > 3 && (y - top) % 9 < 7 && x > 2 && x < w - 2;
      p.set(wrap(cx + x), y, window ? colors[0] : colors[x < w * 0.35 ? 2 : 1]);
    }
    for (let y = 0; y < 5; y++) for (let x = -2 + y; x < w + 2 - y; x++) p.set(wrap(cx + x), top - y, colors[y > 2 ? 2 : 0]);
  };
  for (let i = 0; i < 17; i++) { const x = (i / 17) * W + hash(i, seed) * 10, w = 16 + Math.floor(hash(i, seed + 1) * 16); block(x, Math.round(base(wrap(x)) - 14 - hash(i, seed + 2) * 24), w, H); }
  for (const cx of [70, 262]) {
    const y0 = Math.round(base(cx)) - 46;
    for (let y = 0; y < 13; y++) for (let x = -Math.round(y * 2.4); x <= y * 2.4; x++) p.set(wrap(cx + x), y0 - 13 + y, colors[x < 0 ? 2 : 1]);
    for (let y = 0; y < 60; y++) for (let x = -31; x <= 31; x++) if (y < 4 || (x + 31) % 10 < 5) p.set(wrap(cx + x), y0 + y, colors[y < 4 ? 2 : (x + 31) % 10 < 2 ? 2 : 1]); else p.set(wrap(cx + x), y0 + y, colors[0]);
  }
  const dome = Math.round(base(168)) - 30;
  for (let y = -20; y < 40; y++) for (let x = -21; x <= 21; x++) if (y > 0 || Math.hypot(x / 21, y / 20) < 1) p.set(wrap(168 + x), dome + y, colors[x < -6 ? 2 : x < 9 ? 1 : 0]);
  return p.each((x, y) => (y > 128 && dither(x, y) > 0.5 - (y - 128) / 40 ? colors[3] : null)).done();
}
/** Red čempresa i pinija. */
export function paintCypresses(colors: string[], seed: number) {
  const p = new Px(W, H), ground = (x: number) => 66 - smooth((x / W) * 4, seed, 4) * 18;
  for (let i = 0; i < 26; i++) {
    const cx = ((i + hash(i, seed) * 0.8) / 26) * W, foot = ground(wrap(cx)) + 8, pine = hash(i, seed + 3) > 0.72, tall = 28 + hash(i, seed + 1) * 26;
    for (let y = 0; y < tall; y++) {
      const t = y / tall, half = pine ? (t < 0.32 ? Math.sin((t / 0.32) * Math.PI) * 13 : 1) : Math.sin(Math.min(1, t * 1.15 + 0.06) * Math.PI * 0.62) * 5.2;
      for (let x = -Math.round(half); x <= half; x++) p.set(wrap(cx + x), Math.round(foot - tall + y), pick(colors.slice(0, 3), (x < -half * 0.2 ? 2 : 0.8) + (hash(wrap(cx + x), y + i) - 0.5) * 1.1));
    }
  }
  return p.each((x, y) => (y > ground(x) && !p.has(x, y) ? pick([colors[1], colors[3]], (y - ground(x)) / 26 + dither(x, y)) : null)).done();
}
/** Unutrašnjost: redovi stupova i lukova, dalji red je manji i tamniji. */
export function paintHall(colors: string[], bay: number, height: number) {
  return new Px(W, H).each((x, y) => {
    const ix = (x % bay) - bay / 2 + 0.5, r = bay / 2 - 6, dy = y - (H - height + r);
    if (Math.abs(ix) < r && (dy > 0 || Math.hypot(ix, dy) < r)) return null;
    const side = Math.abs(ix) - r;
    if (y > H - height + r - 3 && y < H - height + r + 1) return colors[2];
    return pick(colors, (ix > 0 ? 2.1 : 1.1) - (side < 1 ? 0.8 : 0) - (y % 9 === 0 ? 0.6 : 0) + (smooth(x / 5, Math.floor(y / 9)) - 0.5) * 0.8 + dither(x, y) * 0.4);
  }).done();
}

// ---------- predmeti ----------

function cypress(seed: number) {
  const p = new Px(34, 118);
  p.rect(15, 104, 5, 14, (x) => pick(R.wood, 3 - (x - 15) * 0.5));
  for (let y = 2; y < 108; y++) {
    const t = (y - 2) / 106, half = Math.sin(Math.min(1, t * 1.05 + 0.03) * Math.PI * 0.72) * 14.5 + (hash(y, seed) - 0.5) * 2.4;
    for (let x = Math.round(17 - half); x <= 17 + half; x++) p.set(x, y, pick(CYPRESS, 2.4 - ((x - 17) / 15) * 1.5 + (hash(x * 3 + seed, y) - 0.5) * 1.5 - (Math.sin(y * 0.55 + x * 0.35) > 0.72 ? 1 : 0)));
  }
  return lit(p, 0.12);
}
function brokenColumn(tall: number, seed: number) {
  const p = new Px(36, tall + 8);
  for (let y = 0; y < tall; y++) for (let x = 8; x < 28; x++) {
    if (y < 6 + Math.sin(x * 0.9 + seed) * 3 + hash(x, seed) * 3) continue;
    p.set(x, y, pick(MARBLE, 3.7 - (x - 8) * 0.14 - ((x - 8) % 5 === 0 ? 1 : 0) - (y % 26 === 25 ? 1 : 0) + dither(x, y) * 0.4));
  }
  p.rect(3, tall, 30, 8, (x, y) => pick(MARBLE, 3.9 - (y - tall) * 0.35 - x * 0.02));
  return lit(p);
}
/** Kip junaka s kopljem na postolju. */
function statue() {
  const p = new Px(44, 104), s = (v: number) => (x: number, y: number) => pick(MARBLE, v - (x - 12) * 0.06 + dither(x, y) * 0.4);
  p.rect(6, 78, 32, 26, (x, y) => pick(MARBLE, (y < 82 ? 4 : 3) - (x - 6) * 0.045 - (y > 99 ? 1 : 0)));
  p.rect(12, 88, 20, 2, MARBLE[1]).rect(14, 92, 16, 2, MARBLE[1]);
  p.rect(15, 58, 6, 20, s(3.4)).rect(24, 58, 6, 20, s(3));
  p.poly([[12, 30], [32, 30], [34, 60], [11, 60]], MARBLE, (x, y) => 0.95 - (x - 11) * 0.022 - ((x + y) % 7 < 2 ? 0.2 : 0));
  p.ball(22, 20, 7, 8, MARBLE, 0.3).rect(15, 11, 14, 4, MARBLE[3]).rect(18, 6, 8, 6, MARBLE[2]);
  p.rect(33, 32, 5, 5, MARBLE[3]).line(37, 6, 37, 78, MARBLE[2], 2).poly([[35, 7], [38, 0], [41, 7]], MARBLE, () => 0.9);
  p.ball(12, 46, 9, 11, MARBLE, 0.4).ball(12, 46, 3, 3, MARBLE, 0.2);
  return lit(p);
}
function romanHouse(plaster: Ramp, seed: number) {
  const p = new Px(104, 84);
  p.rect(8, 28, 88, 56, (x, y) => pick(plaster, 3.6 - (x - 8) * 0.016 - (y > 70 ? 1.6 : 0) + (smooth(x / 8, Math.floor(y / 5) + seed) - 0.5) * 0.8 + dither(x, y) * 0.4));
  for (let y = 0; y < 22; y++) for (let x = 2 + Math.max(0, 14 - y); x < 102 - Math.max(0, 14 - y); x++) if (y > 2) p.set(x, y + 8, pick(TERRA, 3.4 - y * 0.05 - (x % 6 < 1 ? 1.2 : x % 6 < 3 ? 0.4 : 0) - (y % 7 === 0 ? 0.9 : 0)));
  p.rect(43, 50, 20, 34, (x, y) => (Math.hypot(x - 52.5, Math.min(0, y - 60)) > 10 ? null : pick(R.wood, 2.4 - ((x - 43) % 5 === 0 ? 1.2 : 0))));
  for (const x of [18, 76]) { p.rect(x, 48, 12, 14, '#2b2440').rect(x + 1, 49, 10, 12, (a, b) => pick(['#d8853c', '#ffc65a', '#fff0b0'], 1.6 - Math.hypot(a - x - 6, b - 55) * 0.18)).rect(x + 5, 48, 2, 14, '#3f2a3c').rect(x - 1, 62, 14, 2, plaster[4]); }
  return lit(p);
}
function amphorae() {
  const p = new Px(50, 34);
  for (const [cx, s, d] of [[12, 1, 0], [38, 0.9, 0.4], [25, 1.12, 0]] as const) {
    p.ball(cx, 34 - 13 * s, 8 * s, 12.5 * s, R.clay.map((_, i) => R.clay[Math.max(0, i - Math.round(d))]), 0.5);
    p.rect(Math.round(cx - 2), Math.round(34 - 31 * s), 5, Math.round(8 * s), R.clay[3]).rect(Math.round(cx - 4), Math.round(34 - 32 * s), 9, 2, R.clay[4]);
  }
  return lit(p, 0.1);
}
/** Brončano zvono pod gredom; ploča ispod nosi junaka. */
function bell(on: boolean) {
  const p = new Px(57, 44), ramp = on ? BRONZE : ['#23233f', '#32355a', '#464b78', '#5d6494', '#7b84b0', '#98a2c8'];
  p.rect(0, 0, 57, 8, (x, y) => pick(on ? R.wood : ramp, 4 - y * 0.4 - (x % 14 === 0 ? 1.4 : 0))).rect(0, 0, 3, 8, ramp[3]).rect(54, 0, 3, 8, ramp[3]);
  p.rect(26, 8, 5, 5, ramp[2]);
  for (let y = 0; y < 23; y++) { const half = 6 + (y > 17 ? (y - 17) * 1.3 : 0) + y * 0.24; for (let x = Math.round(28 - half); x <= 28 + half; x++) p.set(x, 12 + y, pick(ramp, 4.2 - ((x - 28 + half) / (half * 2)) * 3 - (y === 15 || y === 17 ? 1 : 0))); }
  return finish(p.ball(28, 37, 3.4, 3.4, ramp, 0.2).done(), 0.15);
}
function brazier() {
  const p = new Px(40, 30);
  p.line(10, 29, 16, 12, R.iron[2], 2).line(29, 29, 23, 12, R.iron[1], 2).rect(17, 14, 5, 14, R.iron[1]);
  p.poly([[3, 6], [37, 6], [30, 16], [10, 16]], BRONZE, (x, y) => 0.9 - (x - 3) * 0.016 - (y - 6) * 0.03).rect(2, 4, 36, 3, BRONZE[4]);
  return finish(p.done(), 0.1);
}
const FLAME = [['...r....', '..rr..r.', '..rorr..', '.rrooor.', '.royoor.', 'rroyyorr', 'royywyor', '.oywwyo.'], ['....r...', '.r..rr..', '..rror..', '.rooorr.', '.rooyor.', 'rroyyorr', 'royywyor', '.oywwyo.']];
function flame(i: number) { return new Px(8, 8).text(FLAME[i], { r: '#e2553a', o: '#ff9a3c', y: '#ffd84f', w: '#fff7c8' }).done(); }

/** Znakovi mozaika: sunce, riba, grozd i lira; oblik ih razlikuje i bez boje. */
const SIGNS: Record<number, [string, string[]]> = {
  1: ['#ffc62b', ['....#....', '.#..#..#.', '..#####..', '..#####..', '###...###', '..#####..', '..#####..', '.#..#..#.', '....#....']],
  2: ['#4fb8e8', ['.........', '...###..#', '.######.#', '##.######', '#########', '#########', '.######.#', '...###..#', '.........']],
  3: ['#b06ad8', ['....##...', '...#.....', '.##.##.##', '.##.##.##', '...##.##.', '...##.##.', '....##...', '....##...', '.........']],
  4: ['#f0705a', ['#.......#', '##.....##', '.#######.', '.#.#.#.#.', '.#.#.#.#.', '.#.#.#.#.', '..#####..', '...###...', '...###...']],
};
function mosaicTile(sign: number, on: boolean) {
  const p = new Px(36, 14), [color] = SIGNS[sign];
  p.rect(0, 0, 36, 7, (x, y) => (x % 4 === 3 || y % 4 === 3 ? '#4a3a4e' : on ? color : pick(MARBLE, 2.6 + (hash(Math.floor(x / 4), Math.floor(y / 4) + sign) - 0.5) * 1.5)));
  p.rect(0, 7, 36, 7, (x, y) => pick(MARBLE, 2 - (y - 7) * 0.2 - x * 0.02));
  return finish(p.done(), 0.2);
}
function signIcon(sign: number, on: boolean) {
  const [color, rows] = SIGNS[sign], p = new Px(23, 23);
  p.each((x, y) => (x < 1 || y < 1 || x > 21 || y > 21 ? '#1c1a30' : x < 3 || y < 3 || x > 19 || y > 19 ? (on ? '#ffe07a' : MARBLE[1]) : pick(on ? ['#5a4a2a', '#7a6636'] : ['#332c50', '#40385f'], (x + y) % 4 ? 0 : 1)));
  rows.forEach((row, y) => [...row].forEach((k, x) => { if (k === '#') p.set(7 + x, 7 + y, color); }));
  return p.done();
}
function key() {
  const p = new Px(20, 26);
  p.ball(10, 7, 6.6, 6.6, BRONZE, 0.3).ball(10, 7, 2.8, 2.8, ['#1c1a30'], 0);
  return finish(p.rect(8, 13, 4, 12, (x) => BRONZE[x < 10 ? 4 : 3]).rect(12, 18, 4, 2, BRONZE[3]).rect(12, 22, 5, 3, BRONZE[3]).done(), 0.1);
}
/** Rešetka iz koje izlazi para. */
function grate(hot: boolean) {
  const p = new Px(hot ? 34 : 62, 8);
  return finish(p.each((x, y) => (y < 2 ? (hot ? '#f0705a' : R.steel[3]) : x % 5 < 2 ? pick(R.iron, 2.6 - y * 0.2) : '#120f22')).done(), 0);
}
function siegeTower() {
  const p = new Px(222, 214);
  const beam = (x0: number, y0: number, x1: number, y1: number, size = 6) => p.line(x0, y0, x1, y1, R.wood[1], size + 2).line(x0 + 1, y0 + 1, x1 + 1, y1 + 1, R.wood[3], size - 2);
  p.rect(12, 40, 198, 174, (x, y) => pick(R.wood, 2.4 - (x % 17 === 0 ? 1.4 : 0) - (y % 58 < 4 ? 1.2 : 0) - (x - 12) * 0.004 + (hash(Math.floor(x / 17), Math.floor(y / 29)) - 0.5) * 0.9 + dither(x, y) * 0.3));
  for (const y of [40, 98, 156]) { beam(14, y + 4, 204, y + 50); beam(204, y + 4, 14, y + 50); p.rect(6, y, 210, 7, (x) => pick(R.wood, 4 - (x % 21 === 0 ? 1.5 : 0))); }
  for (let i = 0; i < 9; i++) p.rect(8 + i * 24, 18, 15, 22, (x, y) => pick(R.wood, 3.4 - (y - 18) * 0.04 - ((x + 8) % 5 === 0 ? 0.9 : 0)));
  p.rect(84, 60, 54, 34, (_x, y) => pick(R.red, 2.6 - (y - 60) * 0.03)).rect(84, 60, 54, 3, R.gold[3]).ball(111, 78, 10, 10, R.gold, 0.3);
  return finish(p.done(), 0.15);
}
/** Mehanički kolos: brončani div s kotlom u trbuhu. Između nogu ostaje prolaz. */
function colossus(tired: boolean) {
  const p = new Px(118, 128), sink = tired ? 5 : 0, plate = (x0: number, w: number, v = 4) => (x: number, y: number) => pick(BRONZE, v - ((x - x0) / w) * 2.6 - (y % 13 === 0 ? 1 : 0) + dither(x, y) * 0.35);
  for (const x of [30, 71]) {
    p.rect(x, 74, 17, 42, plate(x, 17, 3.8)).ball(x + 8, 92, 10, 9, BRONZE, 0.3).ball(x + 8, 92, 4, 4, R.iron, 0.2);
    p.rect(x - 5, 114, 27, 14, (a, b) => pick(BRONZE, 4 - (b - 114) * 0.14 - (a - x) * 0.05)).rect(x - 5, 124, 27, 4, R.iron[1]);
  }
  p.rect(28, 64 + sink, 62, 14, (x, y) => (x % 9 < 7 ? pick(R.red, 2.8 - (y - 64) * 0.1 - (x % 9) * 0.1) : R.gold[2]));
  p.poly([[22, 32 + sink], [96, 32 + sink], [88, 68 + sink], [30, 68 + sink]], BRONZE, (x, y) => 0.92 - (x - 22) * 0.0085 - (y % 14 === 0 ? 0.2 : 0));
  p.ball(59, 51 + sink, 15, 14, R.iron, 0.3).ball(59, 51 + sink, 11.5, 10.5, tired ? ['#fff7c8', '#ffd84f', '#ff9a3c'] : ['#5a1a24', '#b8402c', '#ff8a3c', '#ffd84f'], 0.8);
  for (let i = -1; i <= 1; i++) p.rect(58 + i * 7, 40 + sink, 2, 22, R.iron[1]);
  for (const x of [28, 90, 34, 84]) p.ball(x, 37 + sink, 2, 2, R.gold, 0.1);
  for (const [x, d] of [[12, -1], [94, 1]] as const) {
    p.ball(x + 6, 38 + sink, 11, 10, BRONZE, 0.3).rect(x + 1, 44 + sink, 11, 26, plate(x, 12, 3.4));
    p.ball(x + 6 + d * 2, 76 + sink, 10.5, 10, BRONZE, 0.3).rect(x + d * 2, 74 + sink, 13, 2, BRONZE[1]).rect(x + d * 2, 79 + sink, 13, 2, BRONZE[1]);
  }
  const hx = tired ? 63 : 59, hy = tired ? 26 : 18;
  p.rect(hx - 6, hy + 9, 12, 7, R.iron[2]).ball(hx, hy, 15, 13, BRONZE, 0.3).rect(hx - 15, hy + 1, 30, 10, plate(hx - 15, 30, 3.8));
  p.rect(hx - 11, hy - 1, 22, 7, '#1c1a30');
  if (tired) { for (const x of [-7, 4]) p.line(hx + x, hy, hx + x + 4, hy + 4, '#ffd84f').line(hx + x + 4, hy, hx + x, hy + 4, '#ffd84f'); } else for (const x of [-9, 3]) p.rect(hx + x, hy, 6, 5, '#ff5a3a').rect(hx + x + 2, hy + 1, 3, 3, '#ffe07a');
  p.rect(hx - 2, hy + 6, 4, 9, BRONZE[4]);
  for (let i = 0; i < 22; i++) p.rect(hx - 16 + i, Math.round(hy - 13 - Math.sin((i / 21) * Math.PI) * 4), 2, 7, pick(R.red, 3.2 - i * 0.1));
  return finish(p.done(), 0.2);
}
function bronzeFist() {
  const p = new Px(34, 40);
  p.rect(10, 0, 14, 16, (x, y) => pick(BRONZE, 3.6 - (x - 10) * 0.16 - (y % 6 === 0 ? 1.2 : 0))).ball(17, 27, 15, 12, BRONZE, 0.4);
  for (const x of [6, 13, 20, 27]) p.rect(x, 25, 2, 12, BRONZE[1]);
  return finish(p.rect(4, 22, 26, 2, BRONZE[5]).done(), 0.2);
}
function shockwave() {
  const p = new Px(26, 20);
  return p.each((x, y) => { const d = Math.hypot((x - 13) / 13, (y - 20) / 19); return d > 1 || d < 0.35 ? null : pick(['#fff7c8', '#ffd84f', '#ff9a3c', '#c2603f'], (d - 0.35) * 5 + dither(x, y)); }).done();
}
/** Snop svjetla straže: širi se prema tlu. */
function beam() {
  const p = new Px(72, 120);
  for (let y = 0; y < 120; y++) for (let x = 0; x < 72; x++) { const half = 5 + (y / 120) * 30, d = Math.abs(x - 35.5) / half; if (d < 1 && dither(x, y) + 0.5 > d * 0.5) p.set(x, y, d < 0.6 ? '#ffe9a0' : '#ffc85a', Math.round(190 - d * 80)); }
  return p.done();
}
/** Pobjednički stol: lovorov vijenac i svitak. */
function podium() {
  const p = new Px(56, 40);
  p.rect(4, 14, 48, 26, (x, y) => pick(MARBLE, (y < 18 ? 4 : 3) - (x - 4) * 0.02 - ((x - 4) % 12 === 0 && y > 18 ? 1 : 0))).rect(2, 12, 52, 4, MARBLE[4]).rect(20, 22, 16, 11, R.red[2]).rect(20, 22, 16, 2, R.gold[3]);
  for (let a = 0; a < 26; a++) { const t = 0.7 + (a / 25) * 4.9; p.ball(28 + Math.sin(t) * 9, 6 - Math.cos(t) * -5, 2.2, 1.7, ['#8a6a1e', '#e8b13c', '#ffe07a'], 0.5); }
  return lit(p, 0.1);
}

export function romeProps(): Record<string, () => HTMLCanvasElement> {
  const signs = [1, 2, 3, 4].flatMap((n) => [[`znak-${n}`, () => signIcon(n, false)], [`znak-${n}-da`, () => signIcon(n, true)], [`ploca-${n}`, () => mosaicTile(n, false)], [`ploca-${n}-da`, () => mosaicTile(n, true)]] as const);
  return {
    'cipres-0': () => cypress(3), 'cipres-1': () => cypress(8), 'stup-lomljen-0': () => brokenColumn(52, 2), 'stup-lomljen-1': () => brokenColumn(78, 5), kip: () => statue(), amfore: () => amphorae(),
    'rimkuca-0': () => romanHouse(['#6a4450', '#9a6a62', '#cf9a78', '#efc79a', '#ffe6bd'], 3), 'rimkuca-1': () => romanHouse(['#4d3a52', '#8a4a4e', '#c06a54', '#e39a70', '#ffcfa0'], 8),
    'zvono-da': () => bell(true), 'zvono-ne': () => bell(false), zeravnik: () => brazier(), 'plamen-0': () => flame(0), 'plamen-1': () => flame(1), kljuc: () => key(),
    'resetka-peci': () => grate(true), 'resetka-dizi': () => grate(false), kula: () => siegeTower(), kolos: () => colossus(false), 'kolos-umoran': () => colossus(true), 'kolos-saka': () => bronzeFist(), 'udarni-val': () => shockwave(), 'stol-pobjede': () => podium(), snop: () => beam(),
    ...Object.fromEntries(signs),
  };
}
