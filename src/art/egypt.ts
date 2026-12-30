import type { Palette } from '../config/theme';
import { LAYER } from '../systems/terrain';
import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

const SAND: Ramp = ['#7a4f45', '#a87552', '#d09c62', '#edc582', '#fde7b2'];
const PALM: Ramp = ['#1d3f3e', '#2c6148', '#4a8a4c', '#84b352', '#cddc70'];
const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);

// ---------- pozadina ----------

/** Piramide s osvijetljenom i sjenovitom stranom te vodoravnim redovima kamena. */
export function paintPyramids(c: Palette) {
  const { w, h } = LAYER, p = new Px(w, h);
  const shapes = [{ x: 70, y: 22, s: 92 }, { x: 168, y: 52, s: 58 }, { x: 292, y: 8, s: 112 }, { x: 372, y: 58, s: 48 }];
  for (const { x: cx, y: top, s } of shapes) {
    for (let y = top; y < h; y++) {
      const half = (y - top) * 0.98;
      if (half > s) break;
      for (let x = Math.round(cx - half); x <= cx + half; x++) {
        const px = ((x % w) + w) % w, ridge = cx + (y - top) * 0.22;
        const v = (x < ridge ? 2.5 : 0.6) - (Math.floor((y - top) / 5) !== Math.floor((y - top + 1) / 5) ? 0.55 : 0) + (hash(Math.floor(x / 9), Math.floor((y - top) / 5)) - 0.5) * 0.5;
        p.set(px, y, y - top < 9 ? c.mountains[x < ridge ? 3 : 2] : pick(c.mountains, v + dither(px, y) * 0.4));
      }
    }
  }
  const dune = (x: number) => 108 - smooth((x / w) * 4, 14, 4) * 22;
  return p.each((x, y) => (y > dune(x) ? pick(c.mountains, 2.3 - (y - dune(x)) * 0.02 + dither(x, y) * 0.5) : null)).done();
}

/** Dine: oštar greben dijeli osvijetljenu i sjenovitu stranu. */
export function paintDunes(colors: string[], seed: number, height: number) {
  const { w, h } = LAYER;
  const top = [...Array(w)].map((_, x) => 58 - Math.pow(smooth((x / w) * 5, seed, 5), 1.3) * height - smooth((x / w) * 13, seed + 1, 13) * 5);
  return new Px(w, h).each((x, y) => {
    if (y < top[x]) return null;
    const depth = y - top[x], bent = (Math.round(x - depth * 0.8 + smooth(y / 8, seed) * 6) % w + w) % w;
    const slope = top[(bent + 5) % w] - top[(bent + w - 5) % w];
    const v = 1.4 + Math.max(-1, Math.min(1, -slope / 5)) * 0.9 - (y % 7 === 0 ? 0.25 : 0);
    return depth > 44 && dither(x, y) > 0.5 - (depth - 44) / 40 ? colors[3] : pick(colors.slice(0, 3), v + dither(x, y) * 0.5);
  }).done();
}

/** Obala s palmama, hramovima i obeliscima. */
export function paintOasis(colors: string[], seed: number) {
  const { w, h } = LAYER, p = new Px(w, h);
  const ground = (x: number) => 60 - smooth((x / w) * 4, seed, 4) * 14;
  const wrap = (x: number) => ((Math.round(x) % w) + w) % w;
  for (const [cx, kind] of [[52, 0], [196, 1], [318, 0]] as const) {
    const base = ground(cx) + 6;
    if (kind) for (let y = base - 46; y < base; y++) for (let x = -3; x <= 3; x++) { if (Math.abs(x) < 1.5 + (y - base + 46) * 0.05) p.set(wrap(cx + x), y, colors[x < 0 ? 2 : 0]); }
    else for (let i = 0; i < 6; i++) for (let y = base - 26; y < base; y++) for (let x = 0; x < 5; x++) p.set(wrap(cx + i * 10 + x), y, y < base - 22 ? colors[2] : colors[x < 2 ? 2 : x < 4 ? 1 : 0]);
    if (!kind) for (let x = -3; x < 60; x++) for (let y = 0; y < 5; y++) p.set(wrap(cx + x), Math.round(base - 31 + y), colors[y < 2 ? 2 : 1]);
  }
  for (let i = 0; i < 22; i++) {
    const cx = ((i + hash(i, seed) * 0.8) / 22) * w, tall = 24 + hash(i, seed + 2) * 26, foot = ground(wrap(cx)) + 8, lean = (hash(i, seed + 4) - 0.5) * 12;
    for (let y = 0; y < tall; y++) for (let x = 0; x < 2; x++) p.set(wrap(cx + lean * (y / tall) ** 2 + x), Math.round(foot - y), colors[x ? 0 : 1]);
    for (let f = 0; f < 7; f++) {
      const a = -0.5 + f * 0.7, len = 9 + hash(i * 7 + f, seed) * 5;
      for (let t = 0; t < len; t++) for (let k = 0; k < 2; k++) p.set(wrap(cx + lean + Math.cos(a) * t), Math.round(foot - tall - Math.sin(a) * t * 0.5 + (t / len) ** 2 * 7 + k), colors[f < 3 ? 1 : 2]);
    }
  }
  return p.each((x, y) => (y > ground(x) && !p.has(x, y) ? pick([colors[1], colors[3]], (y - ground(x)) / 26 + dither(x, y)) : null)).done();
}

// ---------- biljke i građevine ----------

function palm(seed: number, lean: number) {
  const p = new Px(92, 112), topX = 46 + lean, topY = 34;
  for (let y = topY; y < 112; y++) {
    const t = (y - topY) / (112 - topY), cx = topX - lean * t * t * (2 - t), half = 2.4 + t * 1.8 + (y > 106 ? 1.5 : 0);
    for (let x = Math.floor(cx - half); x <= cx + half; x++) p.set(x, y, pick(R.wood, 2.8 - ((x - cx) / half) * 1.3 - ((y + Math.abs(x - cx)) % 6 < 1.5 ? 1.2 : 0)));
  }
  for (let f = 0; f < 13; f++) {
    const a = -0.55 + (f / 12) * 4.24, len = 32 + hash(f, seed) * 10, back = f % 2;
    for (let t = 0; t < len; t += 0.5) {
      const k = t / len, x = topX + Math.cos(a) * t, y = topY - Math.sin(a) * t * 0.62 + k * k * 26;
      const leaf = Math.sin(k * 3.1) * 6 + 1;
      for (let i = 0; i < leaf; i++) if ((Math.floor(t * 1.4) + i) % 4) p.set(x - Math.cos(a) * i * 0.4, y + i, pick(PALM, (back ? 1.3 : 2.8) - i * 0.32 + (hash(Math.round(x), i) - 0.5) * 0.8));
      p.set(x, y, PALM[back ? 2 : 4]);
    }
  }
  for (const [x, y] of [[-4, 4], [1, 6], [5, 3]]) p.ball(topX + x, topY + y, 2.6, 2.6, ['#5f3a30', '#a8652f', '#e8a93c'], 0.2);
  return lit(p, 0.1);
}
function reeds(seed: number) {
  const p = new Px(38, 40);
  for (let i = 0; i < 15; i++) {
    const x = 5 + hash(i, seed) * 28, tall = 16 + hash(i, seed + 1) * 20, lean = (hash(i, seed + 2) - 0.5) * 8;
    for (let y = 0; y < tall; y++) p.set(x + lean * (y / tall) ** 2, 39 - y, pick(PALM, 1 + (i / 15) * 2.4 + y * 0.03));
    if (i % 3 === 0) p.rect(Math.round(x + lean), Math.round(39 - tall - 3), 2, 6, i % 2 ? '#a8652f' : '#83523a');
  }
  return p.done();
}
/** Kuća od opeke s ravnim krovom i platnenom sjenicom. */
function mudhouse(cloth: string, dark: string, seed: number) {
  const p = new Px(86, 78);
  p.rect(6, 14, 74, 64, (x, y) => {
    const slope = (y - 14) * 0.05;
    if (x < 9 - slope || x > 77 + slope) return null;
    return pick(SAND, 3.3 - (x - 6) * 0.018 + (smooth(x / 6, Math.floor(y / 5) + seed) - 0.5) * 0.9 - (y > 70 ? 0.8 : 0) - (y % 9 === 0 && hash(Math.floor(x / 6), y + seed) > 0.4 ? 0.7 : 0) + dither(x, y) * 0.5);
  });
  p.rect(4, 9, 78, 7, (x, y) => pick(SAND, 4.2 - (y - 9) * 0.35 - (x - 4) * 0.012)).rect(6, 16, 74, 2, SAND[1]);
  for (const x of [14, 28, 44, 58, 70]) p.rect(x, 18, 4, 3, (_, y) => R.wood[y < 19 ? 3 : 1]);
  p.rect(16, 40, 18, 38, (_, y) => (y < 43 ? R.wood[3] : '#2a1a30')).rect(18, 46, 14, 32, (x, y) => pick(['#4a2d3a', '#7a4a3c', '#a86f48'], 1.8 - (x - 18) * 0.1 - ((x - 18) % 5 === 0 ? 0.9 : 0) + dither(x, y) * 0.3));
  p.rect(52, 34, 16, 14, '#2a1a30').rect(54, 36, 12, 10, (x, y) => pick(['#c0602f', '#ffb54a', '#fff0b0'], 1.5 - Math.hypot(x - 60, y - 42) * 0.24)).rect(59, 36, 1, 10, R.wood[2]);
  for (let y = 26; y < 36; y++) for (let x = 10 - (y - 26) * 0.6; x < 42 + (y - 26) * 0.6; x++) p.set(x, y, Math.floor((x + 40) / 5) % 2 ? cloth : '#f7efdc');
  for (let x = 4; x < 48; x++) if (Math.floor((x + 40) / 5) % 2) p.rect(x, 36, 1, 2, dark);
  return lit(p, 0.25);
}
function obelisk() {
  const p = new Px(26, 98);
  p.rect(3, 4, 20, 94, (x, y) => {
    if (y > 88) return pick(SAND, 3 - (x - 3) * 0.12 - (y === 89 ? -1 : 0));
    const half = y < 14 ? (y - 4) * 0.6 : 6 + (y - 14) * 0.03, d = x - 12.5;
    if (Math.abs(d) > half) return null;
    if (y < 14) return pick(R.gold, 2.8 - (d + 5) * 0.16);
    const glyph = Math.abs(d) < 3.6 && (y - 18) % 9 < 6 && hash(Math.round(d), Math.floor(y / 1.5)) > 0.55;
    return pick(SAND, 3.4 - (d + 6) * 0.2 - (glyph ? 1.6 : 0) + dither(x, y) * 0.4);
  });
  return p.done();
}
/** Kip mačke na postolju. */
function catStatue() {
  const p = new Px(38, 56);
  p.rect(3, 44, 32, 12, (x, y) => pick(SAND, 3.6 - (x - 3) * 0.05 - (y - 44) * 0.12 - (y === 47 ? 1 : 0)));
  const stone: Ramp = ['#2a2f52', '#3f4a74', '#5d6d96', '#8b9cbb'];
  p.poly([[11, 44], [12, 28], [18, 18], [26, 24], [29, 44]], stone, (x, y) => 0.95 - (x - 11) * 0.04 - (y - 18) * 0.006);
  p.ball(19, 14, 7, 7, stone, 0.3).poly([[13, 10], [13, 2], [18, 8]], stone, () => 0.9).poly([[21, 8], [25, 2], [26, 10]], stone, () => 0.5);
  p.rect(13, 20, 13, 3, (x) => pick(R.gold, 3 - (x - 13) * 0.16)).set(16, 13, R.gold[3]).set(22, 13, R.gold[3]).line(29, 43, 34, 36, stone[1], 2);
  return lit(p, 0.2);
}
/** Građevinska skela u pozadini. */
function timberFrame() {
  const p = new Px(98, 128);
  for (const x of [6, 48, 90]) p.rect(x, 4, 4, 124, (i, y) => pick(R.wood, 2.4 - (i - x) * 0.7 + (hash(i, Math.floor(y / 7)) - 0.5)));
  for (const y of [14, 54, 94]) p.rect(0, y, 98, 5, (x, j) => pick(R.wood, 3.4 - (j - y) * 0.6 + (hash(Math.floor(x / 9), y) - 0.5)));
  p.line(8, 54, 50, 17, R.wood[1], 2).line(50, 94, 92, 57, R.wood[1], 2).line(8, 126, 50, 97, R.wood[1], 2);
  return p.done();
}
function marketStall(a: string, b: string) {
  const p = new Px(80, 64);
  for (const x of [6, 70]) p.rect(x, 14, 4, 50, (i) => R.wood[i === x ? 3 : 1]);
  for (let y = 4; y < 20; y++) for (let x = 2 - (y > 12 ? 1 : 0); x < 78; x++) if (y < 16 || (x % 10 < 8 && y < 16 + Math.sin(((x % 10) / 8) * 3.1) * 4)) p.set(x, y, Math.floor(x / 10) % 2 ? a : b);
  p.rect(4, 42, 72, 22, (x, y) => pick(R.wood, 3 - (y - 42) * 0.08 - (x % 12 === 0 ? 1 : 0)));
  for (let i = 0; i < 9; i++) p.ball(11 + i * 7, 39 + (i % 2), 4, 4, [R.red, PALM, R.gold, R.clay][i % 4], 0.3);
  return lit(p, 0.15);
}

// ---------- pokretni dijelovi ----------

const boards = (w: number, h: number, ramp: Ramp = R.wood) => new Px(w, h + 14).rect(0, 0, w, h, (x, y) => pick(ramp, 3.7 - y * 0.35 - (x % 14 === 13 ? 1.6 : 0) + (hash(Math.floor(x / 14), 3) - 0.5) - (x === 0 || x === w - 1 ? 0.6 : 0)));
/** Skela visi na užetima. */
function hoist(w: number) {
  const p = new Px(w, 68);
  for (let y = 0; y < 58; y++) { const k = y / 58; for (const s of [k * (w / 2 - 4), -k * (w / 2 - 4)]) p.set(w / 2 + s, y, y % 4 < 2 ? '#d9b57c' : '#8a6a4a'); }
  p.rect(Math.round(w / 2) - 3, 0, 6, 5, R.steel[2]);
  return p.rect(0, 58, w, 8, (x, y) => pick(R.wood, 4 - (y - 58) * 0.4 - (x % 14 === 13 ? 1.6 : 0) + (hash(Math.floor(x / 14), 3) - 0.5))).done();
}
function lift(w: number) {
  const p = boards(w, 8);
  p.rect(0, 0, w, 2, R.gold[2]).rect(0, 2, w, 1, R.gold[1]);
  for (const x of [4, w - 10]) p.rect(x, 8, 6, 6, (_, y) => R.steel[y < 10 ? 3 : 1]);
  return p.rect(Math.round(w / 2) - 2, 8, 4, 14, R.wood[1]).done();
}
function raft(w: number) {
  const p = new Px(w, 18);
  // Poprečna debla ispod palube nose splav i vire iz vode.
  for (const cx of [7, w / 2, w - 8]) p.ball(cx, 13, 5.5, 4.8, R.wood, 0.5).ball(cx, 13, 2.4, 2, ['#6d4640', '#97684c'], 0.2);
  for (let i = 0; i * 6 < w; i++) p.rect(i * 6, 0, 6, 9, (x, y) => pick(['#4a5a3a', '#7a8a4a', '#b5b860', '#e2dc8c'], 2.9 - (x % 6) * 0.35 - y * 0.12));
  return p.rect(0, 2, w, 1, '#86563a').rect(0, 6, w, 1, '#86563a').done();
}
function brittle(w: number) {
  const p = boards(w, 6, ['#3a2a30', '#5f4640', '#8a6a55', '#b3937a', '#d6bb98']);
  for (const x of [9, 22, 36]) p.line(x, 0, x + 3, 5, '#2a1c2c');
  return p.done();
}
function awning(w: number, a: string, b: string, sag: number) {
  const p = new Px(w, 40);
  for (const x of [1, w - 4]) p.rect(x, 4, 3, 36, (i) => R.wood[i === x ? 3 : 1]);
  for (let x = 0; x < w; x++) {
    const y = Math.round(Math.sin((x / (w - 1)) * Math.PI) * sag);
    p.rect(x, y, 1, 7, (_, j) => (j - y > 5 ? '#8a3a40' : Math.floor(x / 7) % 2 ? a : b)).set(x, y, '#fff6dc');
  }
  return p.done();
}
function pedestal() {
  const p = new Px(50, 12);
  p.rect(1, 2, 48, 10, (x, y) => pick(SAND, 3.6 - (y - 2) * 0.25 - (x % 12 === 0 ? 1 : 0))).rect(0, 0, 50, 3, SAND[4]);
  for (let x = 6; x < 46; x += 8) p.rect(x, 6, 4, 2, '#3ab0a2');
  return p.done();
}
/** Drveni stroj nadzornika: visoka platforma na kotačima s krakom i vitlom. */
function machine() {
  const p = new Px(104, 140), bottom = 139;
  const beam = (x0: number, y0: number, x1: number, y1: number, size = 5) => {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
    for (let i = 0; i <= n; i++) for (let k = 0; k < size; k++) p.set(x0 + ((x1 - x0) * i) / n + (Math.abs(x1 - x0) < Math.abs(y1 - y0) ? k : 0), y0 + ((y1 - y0) * i) / n + (Math.abs(x1 - x0) >= Math.abs(y1 - y0) ? k : 0), pick(R.wood, 3.6 - k * 0.6 + (hash(Math.floor(i / 9), x0) - 0.5) * 0.8));
  };
  beam(26, 116, 30, 60); beam(74, 116, 70, 60); beam(24, 114, 74, 64, 4); beam(76, 114, 28, 64, 4);
  p.rect(14, 108, 76, 9, (x, y) => pick(R.wood, 3.8 - (y - 108) * 0.3 - (x % 15 === 0 ? 1.4 : 0)));
  p.rect(18, 54, 68, 8, (x, y) => pick(R.wood, 4 - (y - 54) * 0.35 - (x % 13 === 0 ? 1.4 : 0)));
  p.rect(20, 40, 64, 14, (x, y) => (x % 16 < 3 || y < 43 ? pick(R.wood, 3.2 - (y - 40) * 0.1) : null));
  p.rect(20, 76, 64, 24, (x, y) => pick(['#4a1a34', '#8a2a40', '#c2413f', '#ee7a4e'], 2.6 - (x - 20) * 0.02 - (y - 76) * 0.05)).rect(20, 76, 64, 2, R.gold[3]).rect(20, 98, 64, 2, R.gold[1]);
  p.ball(52, 88, 8, 8, R.gold, 0.3).ball(52, 88, 4, 4, ['#1c3a80', '#3f7fdc', '#9fd0ff'], 0.2);
  beam(76, 52, 98, 6, 4); beam(98, 6, 62, 14, 3);
  for (const cx of [26, 78]) {
    p.ball(cx, bottom - 14, 14.5, 14.5, R.wood, 0.4).ball(cx, bottom - 14, 10.5, 10.5, ['#2a1c2c', '#472d36'], 0.2);
    for (let a = 0; a < 6; a++) p.line(cx, bottom - 14, Math.round(cx + Math.cos(a * 1.047) * 10), Math.round(bottom - 14 + Math.sin(a * 1.047) * 10), R.wood[3], 2);
    p.ball(cx, bottom - 14, 3.5, 3.5, R.steel, 0.2);
  }
  return finish(p.done(), 0.2, false);
}
function fallingStone() {
  const p = new Px(28, 28);
  p.each((x, y) => {
    const cx = Math.min(x, 27 - x), cy = Math.min(y, 27 - y);
    return cx + cy < 3 ? null : pick(SAND, 3 - (x + y) * 0.045 + (smooth(x / 4, Math.floor(y / 4)) - 0.5) * 1.2 + (cy < 2 && y < 14 ? 1 : 0) - (y > 24 || x > 24 ? 1.2 : 0));
  });
  return finish(p.line(8, 8, 12, 14, SAND[0]).line(12, 14, 10, 20, SAND[0]).done(), 0);
}
/** Oznaka na tlu gdje će pasti kamen. */
function target() {
  const p = new Px(34, 12);
  return p.each((x, y) => {
    const d = Math.hypot((x - 16.5) / 17, (y - 5.5) / 6);
    return d > 1 ? null : d > 0.76 ? '#ff5a4a' : d > 0.5 ? null : d > 0.26 ? '#ff5a4a' : '#ffd84f';
  }).done();
}
function moon() {
  const p = new Px(34, 34);
  p.ball(17, 17, 14, 14, ['#a9b8dc', '#d5def2', '#f7f8ff'], 0.5);
  for (const [x, y, r] of [[12, 13, 3], [21, 19, 4], [14, 23, 2]]) p.ball(x, y, r, r, ['#b4c0de', '#c6d0ea'], 0.3);
  return p.done();
}
function drawingTable() {
  const p = new Px(52, 34);
  p.line(8, 33, 14, 14, R.wood[2], 3).line(42, 33, 36, 14, R.wood[1], 3);
  p.poly([[2, 14], [46, 8], [50, 12], [6, 19]], R.wood, () => 0.85).poly([[7, 13], [42, 8], [45, 11], [11, 17]], ['#d9b57c', '#f3e2b0', '#fff6dc'], () => 0.95);
  p.line(16, 14, 24, 11, '#3f7ad4').line(24, 11, 32, 13, '#3f7ad4').line(18, 15, 36, 12, '#3f7ad4').rect(44, 2, 3, 8, R.clay[3]);
  return lit(p, 0.1);
}

export function egyptProps(): Record<string, () => HTMLCanvasElement> {
  return {
    'palma-0': () => palm(2, 10), 'palma-1': () => palm(7, -12), 'palma-2': () => palm(12, 4), 'trska-0': () => reeds(3), 'trska-1': () => reeds(9),
    'kuca-0': () => mudhouse('#c23a42', '#8a2339', 2), 'kuca-1': () => mudhouse('#2f8a92', '#1c5f68', 7), obelisk: () => obelisk(), macka: () => catStatue(), drvenarija: () => timberFrame(),
    'stand-0': () => marketStall('#c23a42', '#fdf0d0'), 'stand-1': () => marketStall('#3f7ad4', '#fdf0d0'),
    skela: () => hoist(71), 'skela-uska': () => hoist(62), dizalo: () => lift(71), splav: () => raft(62), trosna: () => brittle(47),
    'tenda-0': () => awning(60, '#d8453f', '#fdf0d0', 2), 'tenda-1': () => awning(60, '#d8453f', '#fdf0d0', 9), 'tenda-uska-0': () => awning(57, '#3f7ad4', '#fdf0d0', 2), 'tenda-uska-1': () => awning(57, '#3f7ad4', '#fdf0d0', 9),
    postolje: () => pedestal(), stroj: () => machine(), 'kamen-pada': () => fallingStone(), meta: () => target(), mjesec: () => moon(), 'stol-nacrti': () => drawingTable(),
  };
}
