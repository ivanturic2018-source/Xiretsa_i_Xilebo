import { R } from './palette';
import { Px, dither, finish, hash, padded, pick, smooth, type Ramp } from './px';

const lit = (px: Px, rim = 0.2) => finish(px.done(), rim, false);
/** Kamena ploča od nepravilnih blokova. */
function masonry(w: number, h: number, bw: number, bh: number, ramp: Ramp, seed: number) {
  return new Px(w, h).each((x, y) => {
    const row = Math.floor(y / bh), off = (row % 2) * (bw / 2), col = Math.floor((x + off) / bw);
    const ix = (x + off) - col * bw, iy = y - row * bh;
    let v = 2 + hash(col + seed, row) * 0.9;
    if (iy === 0 || ix < 1) v += 0.9;
    if (iy === bh - 1 || ix >= bw - 1) v -= 1.7;
    if (x === 0) v += 0.4; if (x >= w - 2) v -= 0.8; if (y >= h - 2) v -= 0.8;
    return pick(ramp, v + dither(x, y) * 0.7 + (hash(x, y + seed) > 0.93 ? -1 : 0));
  });
}
function crack(p: Px, points: [number, number][]) {
  for (let i = 0; i + 1 < points.length; i++) {
    p.line(...points[i], ...points[i + 1], '#1a1830');
    p.line(points[i][0] + 1, points[i][1] + 1, points[i + 1][0] + 1, points[i + 1][1] + 1, '#a9b0bd');
    p.line(...points[i], ...points[i + 1], '#1a1830');
  }
}

export function tree(seed: number, warm: boolean) {
  const p = new Px(92, 104), ramp = warm ? R.leafWarm : R.leaf;
  // Deblo se širi prema korijenu
  for (let y = 48; y < 104; y++) {
    const t = (y - 48) / 56, cx = 46 + Math.sin(t * 2.4 + seed) * 3, half = 3 + t * t * 3 + (y > 98 ? (y - 98) * 1.1 : 0);
    for (let x = Math.floor(cx - half); x <= cx + half; x++) {
      const n = (x - cx) / half;
      p.set(x, y, pick(R.wood, 2.1 - n * 1.5 + (hash(x, Math.floor(y / 5)) - 0.5) * 1.4 - (y < 66 ? 1.2 : 0)));
    }
  }
  p.line(46, 66, 30, 50, R.wood[1], 2).line(47, 62, 63, 46, R.wood[1], 2);
  // Krošnja od mnogo malih grozdova: straga tamni, sprijeda osvijetljeni
  const clumps = [...Array(74)].map((_, i) => {
    const a = hash(i, seed) * 6.28, r = Math.sqrt(hash(i, seed + 9));
    return { x: 46 + Math.cos(a) * r * 35, y: 36 + Math.sin(a) * r * 25, z: hash(i, seed + 5) + (i / 74) * 1.2, s: 6 + hash(i, seed + 3) * 5 };
  }).sort((a, b) => a.z - b.z);
  for (const c of clumps) {
    const base = (c.z / 2.2) * 2.4 + (46 - c.x) * 0.018 + (36 - c.y) * 0.035;
    for (let y = -c.s; y <= c.s; y++) for (let x = -c.s; x <= c.s; x++) {
      const px = Math.round(c.x + x), py = Math.round(c.y + y * 0.8);
      const d = Math.hypot(x, y) / c.s + (hash(px, py) - 0.5) * 0.42;
      if (d > 1) continue;
      p.set(px, py, pick(ramp, base + 0.7 - (x + y * 1.5) / c.s * 0.8 + (hash(px * 3, py) - 0.5) * 0.9));
    }
  }
  return lit(p, 0.12);
}

export function bush(seed: number) {
  const p = new Px(46, 25);
  for (let i = 0; i < 26; i++) {
    const cx = 6 + hash(i, seed) * 34, s = 4 + hash(i, seed + 1) * 4, top = 9 + Math.abs(cx - 23) * 0.35;
    const cy = top + hash(i, seed + 2) * (24 - top);
    for (let y = -s; y <= s; y++) for (let x = -s; x <= s; x++) {
      const px = Math.round(cx + x), py = Math.round(cy + y);
      if (Math.hypot(x, y) / s + (hash(px, py) - 0.5) * 0.4 > 1) continue;
      p.set(px, py, pick(R.leaf, 2.4 + (i / 26) * 1.2 - (x + y * 1.4) / s * 0.8 + (hash(px, py * 3) - 0.5) - (py - 10) * 0.05));
    }
  }
  for (let i = 0; i < 7; i++) { const x = 9 + hash(i, seed + 7) * 28, y = 13 + hash(i, seed + 8) * 9; if (p.has(Math.round(x), Math.round(y))) p.rect(Math.round(x), Math.round(y), 2, 2, R.red[2]).set(x, y, R.red[3]); }
  return lit(p, 0.12);
}

function flower(petal: string, light: string) {
  const p = new Px(9, 15);
  p.line(4, 5, 4, 14, R.leaf[2]).line(4, 11, 2, 9, R.leaf[3]).line(5, 12, 7, 10, R.leaf[4]);
  p.rect(3, 1, 3, 5, petal).rect(2, 2, 5, 3, petal).set(3, 1, light).set(2, 2, light).set(4, 1, light).set(4, 3, '#ffe07a').set(4, 4, '#b87a32');
  return p.done();
}

function hut(accent: Ramp, seed: number) {
  const p = new Px(82, 88);
  const roof = (x: number) => 4 + Math.pow(Math.abs(x - 41) / 38, 0.86) * 43;
  p.rect(12, 44, 58, 44, (x, y) => {
    const plaster = 3.1 - (x - 12) * 0.028 + dither(x, y) * 0.6 + (smooth(x / 5, y / 4) - 0.5) - (y < 56 ? 1.5 - (y - 44) * 0.09 : 0);
    if (y > 80) return pick(R.stone, 2.4 + (hash(Math.floor((x + (y > 84 ? 3 : 0)) / 7), y > 84 ? 1 : 0) - 0.4) * 1.5 - ((x + (y > 84 ? 3 : 0)) % 7 === 0 || y === 84 ? 1.5 : 0));
    return pick(R.wall, plaster);
  });
  for (const x of [12, 26, 53, 67]) p.rect(x, 46, 3, 35, (i, y) => pick(R.wood, 3 - (i - x) * 0.9 - (y < 56 ? 1 : 0)));
  p.rect(12, 62, 15, 3, (_, y) => pick(R.wood, 3.2 - (y - 62))).rect(53, 62, 17, 3, (_, y) => pick(R.wood, 2.8 - (y - 62)));
  // Vrata u niši i prozor iz kojeg sja ognjište
  p.rect(32, 58, 18, 30, (x, y) => (Math.hypot(x - 40.5, Math.min(0, y - 66)) > 8.6 ? null : '#241a2c'));
  p.rect(34, 60, 14, 28, (x, y) => (Math.hypot(x - 40.5, Math.min(0, y - 67)) > 6.8 ? null : pick(accent, 2.3 - (x - 34) * 0.08 - ((x - 34) % 4 === 0 ? 1 : 0) - (y < 64 ? 0.8 : 0))));
  p.rect(34, 70, 14, 1, R.iron[2]).rect(34, 81, 14, 1, R.iron[2]).rect(45, 75, 2, 2, R.gold[3]);
  p.rect(57, 66, 9, 10, '#2a1c2c').rect(58, 67, 7, 8, (x, y) => pick(['#e08a3c', '#ffc65c', '#fff0b0'], 1.4 - Math.hypot(x - 61, y - 71) * 0.3 + dither(x, y))).rect(61, 67, 1, 8, '#6d4640').rect(58, 70, 7, 1, '#6d4640');
  // Slamnati krov: snopovi u redovima, svaki sa svojom sjenom
  p.rect(0, 0, 82, 60, (x, y) => {
    const top = roof(x), low = 49 + Math.abs(x - 41) * 0.05 + hash(x, seed) * 4;
    if (y < top || y > low || x < 2 || x > 79) return null;
    const layer = (y + Math.abs(x - 41) * 0.28 + hash(x, 3) * 3) % 12;
    let v = 2.9 - (x - 41) * 0.035 - (layer < 2 ? 1.6 : 0) + (layer > 9 ? 0.6 : 0) + (hash(x, Math.floor(y / 6) + seed) - 0.5) * 1.5;
    if (y > low - 2) v -= 1.2;
    return pick(R.thatch, v);
  });
  p.rect(38, 1, 7, 6, (x, y) => pick(R.wood, 3 - (x - 38) * 0.4 - (y - 1) * 0.1));
  return lit(p, 0.25);
}

function cauldron() {
  const p = new Px(46, 42);
  p.line(6, 41, 18, 34, R.wood[2], 2).line(38, 41, 26, 34, R.wood[1], 2).line(12, 40, 32, 40, R.wood[0], 2);
  p.rect(13, 31, 19, 10, (x, y) => {
    const f = (y - 31) / 10 - Math.abs(x - 22.5) / 13 + hash(x, 2) * 0.35;
    return f < 0.05 ? null : pick(['#b9382f', '#ee7a35', '#ffc65c', '#fff3b8'], f * 4.2);
  });
  p.ball(23, 20, 19, 15, R.iron, 0.5);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 46; x++) p.set(x, y, null);
  p.rect(3, 9, 40, 4, (x, y) => pick(R.steel, 2.6 - (x - 3) * 0.05 - (y - 9) * 0.8)).rect(5, 12, 36, 1, R.iron[0]);
  p.rect(6, 7, 34, 3, (x, y) => pick(['#b87a32', '#ffc65c', '#fff3b8'], 1.4 + Math.sin(x * 0.9 + y) * 0.9));
  p.rect(10, 26, 24, 2, (x) => pick(['#7a4a2a', '#ee8a45'], x % 5 ? 0.9 : 0)).rect(1, 14, 3, 6, R.steel[2]).rect(42, 14, 3, 6, R.steel[1]);
  return lit(p, 0);
}

function ship() {
  const p = new Px(120, 92), deck = 62;
  p.rect(58, 6, 4, 60, (x) => pick(R.wood, 3 - (x - 58)));
  p.poly([[26, 14], [94, 14], [100, 34], [92, 52], [28, 52], [33, 34]], R.cloth, (x, y) => 0.95 - Math.abs(((x - 26) % 17) - 6) * 0.045 - (y - 14) * 0.004);
  p.rect(26, 14, 76, 38, (x, y) => (p.has(x, y) && Math.floor((x - 26 + Math.sin(y / 12) * 3) / 11) % 2 ? pick(R.red, 2.7 - Math.abs(((x - 26) % 17) - 6) * 0.13) : null));
  p.rect(24, 12, 74, 3, (_, y) => pick(R.wood, 3.4 - (y - 12)));
  p.poly([[4, 40], [10, 44], [18, deck], [102, deck], [110, 42], [117, 36], [113, 60], [100, 88], [22, 88], [9, 66]], R.wood, (x, y) => 0.95 - (y - 48) * 0.013 - ((y - 40) % 7 === 0 ? 0.35 : 0) - (hash(Math.floor(x / 13), Math.floor((y - 40) / 7)) - 0.5) * 0.2);
  p.rect(18, deck, 84, 2, R.wood[4]);
  for (const x of [32, 50, 68, 86]) p.ball(x, 70, 6, 6, R.red, 0.4).ball(x, 70, 2.5, 2.5, R.gold, 0.3);
  return lit(p, 0.2);
}

function map() {
  const paper: Ramp = ['#7a5840', '#b18a5a', '#d9b57c', '#eed29c', '#f8e6bd'];
  const p = new Px(190, 98).each((x, y) => {
    const ex = Math.min(x, 189 - x), ey = Math.min(y, 97 - y), e = Math.min(ex, ey) - hash(Math.floor((ex < ey ? y : x) / 3), ex < ey ? 1 : 2) * 3;
    if (e < 0) return null;
    return pick(paper, 1.6 + Math.min(2, e * 0.3) + (smooth(x / 9, Math.floor(y / 6)) - 0.5) * 0.8 + dither(x, y) * 0.5);
  });
  const land: Ramp = ['#5f7a4a', '#7f9a55', '#a3b765'];
  const blobs: [number, number, number, number][] = [[44, 34, 24, 17], [36, 47, 14, 10], [108, 30, 30, 15], [140, 34, 30, 17], [92, 40, 14, 9], [108, 74, 18, 12], [34, 78, 13, 10]];
  p.each((x, y) => {
    const m = Math.max(...blobs.map(([a, b, c, d]) => 1 - Math.hypot((x - a) / c, (y - b) / d))) + (smooth(x / 4, Math.floor(y / 3) + 40) - 0.5) * 0.22;
    return m > 0.05 ? pick(land, 1.2 + (hash(Math.floor(x / 2), Math.floor(y / 2)) - 0.5) * 1.2 - (m < 0.11 ? 1.4 : 0)) : m > 0 ? '#8a6a4a' : null;
  });
  const stops: [number, number][] = [[90, 34], [104, 76], [84, 26], [36, 78], [112, 22], [106, 42], [158, 38]];
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i], stops[i + 1]], n = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = 4; t < n - 3; t += 5) p.rect(Math.round(a[0] + ((b[0] - a[0]) * t) / n), Math.round(a[1] + ((b[1] - a[1]) * t) / n), 2, 1, R.red[1]);
  }
  stops.forEach(([x, y], i) => p.ball(x, y, 3.4, 3.4, i ? R.red : R.gold, 0.2));
  return p.done();
}

function letter() {
  const p = new Px(38, 28), paper: Ramp = ['#b18a5a', '#d9b57c', '#f1dba8', '#fff3d0'];
  p.rect(4, 4, 30, 20, (x, y) => pick(paper, 2.6 - (x - 4) * 0.03 + dither(x, y) * 0.5));
  for (const y of [1, 22]) p.rect(1, y, 36, 5, (_, j) => pick(paper, 3 - (j - y) * 0.6));
  p.rect(9, 9, 18, 1, '#7a5840').rect(9, 12, 14, 1, '#7a5840').rect(9, 15, 16, 1, '#7a5840').ball(28, 19, 4, 4, R.red, 0.2);
  return finish(padded(p.done(), 1), 0.1);
}

function sign() {
  const p = new Px(26, 27);
  p.rect(10, 12, 4, 15, (x) => pick(R.wood, 3 - (x - 10)));
  p.poly([[1, 3], [19, 3], [25, 8.5], [19, 14], [1, 14]], R.wood, (_, y) => 1 - (y - 3) * 0.045 - (y === 8 ? 0.35 : 0));
  p.rect(4, 6, 12, 1, R.wood[1]).rect(4, 10, 9, 1, R.wood[1]).set(2, 4, R.steel[3]).set(2, 12, R.steel[3]);
  return finish(padded(p.done()), 0.25);
}

function flag() {
  const p = new Px(30, 47);
  p.rect(4, 3, 2, 44, (x) => pick(R.wood, 4 - (x - 4) * 2)).ball(5, 2.5, 2.5, 2.5, R.gold, 0.2);
  p.rect(6, 6, 22, 15, (x, y) => {
    const wave = Math.sin(x * 0.45) * 1.5, notch = 22 - Math.max(0, 7 - Math.abs(y - 13 - wave)) * 0.8;
    if (y < 6 + wave + 1 || y > 19 + wave || x - 6 > notch) return null;
    return pick(['#a7a9b8', '#d2d3dc', '#ffffff'], 1.5 + Math.cos(x * 0.45) * 0.9);
  });
  return p.done();
}

function pot() {
  const p = new Px(22, 22);
  p.line(4, 7, 3, 12, R.clay[2]).line(18, 7, 19, 12, R.clay[1]).line(4, 7, 8, 6, R.clay[3]).line(18, 7, 14, 6, R.clay[1]);
  p.ball(11, 14, 7.6, 8, R.clay, 0.5).rect(8, 3, 6, 5, (x) => pick(R.clay, 3.4 - (x - 8) * 0.4)).rect(7, 1, 8, 2, (x) => pick(R.clay, 4 - (x - 7) * 0.35));
  for (let x = 5; x < 18; x++) p.set(x, 12 + (x % 4 < 2 ? 0 : 1), x < 13 ? '#f8e6bd' : '#d9b57c');
  return finish(p.done(), 0.2, false);
}

function thorns() {
  const p = new Px(24, 48);
  for (const [phase, ramp] of [[0, R.leaf.slice(0, 4)], [2.6, R.leaf.slice(1, 6)], [4.4, R.leaf.slice(1, 5)]] as const) {
    for (let y = 0; y < 48; y++) {
      const x = 12 + Math.sin(y * 0.16 + phase) * 6;
      for (let i = -2; i <= 2; i++) p.set(x + i, y, pick(ramp, 2.4 - i * 0.7 + dither(Math.round(x + i), y)));
      if (y % 8 === Math.floor(phase)) { const s = Math.cos(y) > 0 ? 1 : -1; p.line(x + s * 2, y, x + s * 6, y - 3, R.clay[4]).set(x + s * 6, y - 3, '#ffffff'); }
    }
  }
  return p.done();
}

function gate() {
  const p = new Px(24, 48);
  p.rect(0, 0, 24, 48, (x, y) => (y < 3 - (x % 7 === 3 ? 3 : x % 7 === 2 || x % 7 === 4 ? 1.5 : 0) ? null : pick(R.wood, 3 - (x % 7) * 0.35 - (x % 7 === 6 ? 1.2 : 0) + (hash(x, Math.floor(y / 7)) - 0.5))));
  for (const y of [9, 31]) { p.rect(0, y, 24, 4, (_, j) => pick(R.steel, 2.8 - (j - y) * 0.7)); for (const x of [3, 11, 19]) p.rect(x, y + 1, 2, 2, R.steel[4]); }
  return p.done();
}

/** Teški kamen s uklesanom spiralom koja slabo svijetli. */
function boulder() {
  const p = new Px(47, 47).each((x, y) => {
    const cx = Math.min(x, 46 - x), cy = Math.min(y, 46 - y);
    if (cx + cy < 4) return null;
    let v = 2.6 - (x - 21) * 0.025 - (y - 21) * 0.03 + (smooth(x / 5, Math.floor(y / 4)) - 0.5) * 1.1;
    if (cy < 3 && y < 21) v += 1; if (cx < 3 && x < 21) v += 0.6; if (x > 42 || y > 42) v -= 1.2;
    return pick(R.stone, v + dither(x, y) * 0.6);
  });
  for (let a = 0; a < 15; a += 0.08) { const r = 1.5 + a * 0.82; p.set(23 + Math.cos(a) * r, 23 + Math.sin(a) * r, a > 11 ? '#3c8f98' : '#7fe3d2'); }
  return p.done();
}

function column() {
  const p = new Px(30, 92), m: Ramp = ['#4b3f63', '#7d6c8c', '#b7a5ae', '#e6d6c6', '#fff3dc'];
  p.rect(5, 9, 20, 74, (x, y) => pick(m, 3.4 - (x - 5) * 0.14 - (x % 4 === 0 ? 1 : 0) + dither(x, y) * 0.5));
  for (const [x, y, w, h] of [[2, 4, 26, 5], [0, 0, 30, 4], [2, 83, 26, 4], [0, 87, 30, 5]]) p.rect(x, y, w, h, (i, j) => pick(m, 3.8 - (i - x) * 0.09 - (j - y) * 0.35));
  return p.done();
}

function cloud(seed: number, w: number, h: number) {
  const p = new Px(w, h);
  for (let i = 0; i < 26; i++) {
    const t = hash(i, seed), cx = w * (0.14 + t * 0.72), s = h * (0.16 + hash(i, seed + 1) * 0.24) * (1 - Math.abs(t - 0.5) * 0.9);
    p.ball(cx, h * 0.8 - s * (0.4 + hash(i, seed + 2) * 1.1), s * 1.7, s, R.cloud, 0.9);
  }
  return p.each((x, y) => (p.has(x, y) && y > h * 0.76 ? R.cloud[dither(x, y) > 0 ? 0 : 1] : null)).done();
}

/** Mekani sjaj u stupnjevima, koristi se zbrajanjem boja. */
function glow(size: number, color: string) {
  const p = new Px(size, size), c = size / 2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.max(0, 1 - Math.hypot(x + 0.5 - c, y + 0.5 - c) / c);
    const a = Math.round(Math.max(0, d * d * 9 + dither(x, y) * 0.9)) / 9;
    if (a > 0) p.set(x, y, color, a * 210);
  }
  return p.done();
}

function slash() {
  const p = new Px(34, 38);
  p.each((x, y) => {
    const d = Math.hypot(x - 6, y - 19), a = Math.atan2(y - 19, x - 6);
    const thick = 8 * Math.cos(a * 1.05);
    if (Math.abs(a) > 1.4 || d > 24 || d < 24 - thick) return null;
    return d > 22.5 ? '#ffffff' : d > 24 - thick * 0.6 ? '#bdf0ee' : '#56b9c4';
  });
  return p.done();
}
function impact() {
  const p = new Px(29, 29);
  p.each((x, y) => {
    const dx = x - 14, dy = y - 14, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), ray = 5 + 9 * Math.pow(Math.abs(Math.cos(a * 4)), 5);
    return d > ray ? null : d < 4 ? '#ffffff' : d < 7 ? '#ffe07a' : '#f58a42';
  });
  return p.done();
}

function lever() {
  const p = new Px(22, 14);
  p.rect(5, 5, 12, 9, (x, y) => pick(R.stone, 2.8 - (x - 5) * 0.12 - (y - 5) * 0.1)).rect(1, 1, 20, 5, (x, y) => pick(R.red, 3.3 - (x - 1) * 0.06 - (y - 1) * 0.5)).rect(3, 3, 16, 1, '#ffb48a');
  return p.done();
}
function lantern() {
  const p = new Px(9, 17);
  p.rect(4, 0, 1, 5, R.iron[3]).rect(2, 5, 5, 2, R.steel[1]).rect(2, 7, 5, 6, (x, y) => pick(['#ee8a45', '#ffc65c', '#fff6c8'], 2.4 - Math.hypot(x - 4, y - 10) * 0.6)).rect(1, 13, 7, 2, R.steel[1]);
  return p.done();
}
function fist() {
  const rows = ['...SSsSSsd....', '..SSssSSsSSd..', '.SSSsSSssSSsd.', '.SSSsSSssSssd.', '.SSSdSSdsSdsd.', '.SSSSSSSSsssd.', '.SssssssSSssd.', '..sddddddsssd.', '..LLLLlllllm..', '..LYLLlYlllm..', '..LLLLlllllm..'];
  const c: Record<string, string> = { S: R.skin[3], s: R.skin[2], d: R.skin[1], L: R.wood[4], l: R.wood[3], m: R.wood[1], Y: R.gold[3] };
  return new Px(14, rows.length).text(rows, c).done();
}
/** Meka sjena pod nogama. */
function shadow() {
  const p = new Px(34, 7);
  return p.each((x, y) => (Math.hypot((x - 16.5) / 17, (y - 3) / 3.6) + dither(x, y) * 0.35 < 0.86 ? '#141a2e' : null)).done();
}
function coin(width: number) {
  const p = new Px(11, 11), c = 5.5;
  return p.each((x, y) => {
    const nx = (x + 0.5 - c) / (5.4 * width), ny = (y + 0.5 - c) / 5.4, d = nx * nx + ny * ny;
    if (d > 1) return null;
    if (d > 0.62) return pick(R.gold, 2.1 - (nx + ny) * 1.1);
    if (width > 0.6 && Math.abs(x + 0.5 - c) < 1.2 && Math.abs(ny) < 0.55) return '#a8642e';
    return pick(R.gold, 3 - (nx + ny) * 0.6);
  }).done();
}
function amulet() {
  const p = new Px(17, 20);
  for (let i = 0; i < 16; i++) { const a = (i / 15) * Math.PI; p.set(8 - Math.cos(a) * 6, 7 - Math.sin(a) * 6, i % 2 ? R.gold[3] : R.gold[1]); }
  p.ball(8.5, 13, 6, 6, R.gold, 0.3).ball(8.5, 13, 3.6, 3.6, ['#17645f', '#2a978c', '#6fe0c6', '#e8fff4'], 0.2);
  return finish(p.done(), 0);
}
/** Glinena bočica čarobnog napitka. */
function bottle() {
  const p = new Px(16, 21);
  p.rect(6, 1, 4, 3, R.wood[3]).rect(5, 4, 6, 3, (x) => pick(R.clay, 3.4 - (x - 5) * 0.4)).ball(8, 13, 6.5, 6.6, R.clay, 0.4);
  p.rect(3, 12, 10, 3, (x, y) => (p.has(x, y) ? pick(['#d89a2c', '#ffd84f', '#fff7b8'], 1.9 - (x - 3) * 0.12 + ((x + y) % 3 ? 0 : 0.6)) : null));
  return finish(p.done(), 0);
}
/** Žilavi kamen sa zlatnim žilama: puca samo pred napitkom. */
function toughRock() {
  const p = masonry(24, 48, 24, 16, ['#1d2140', '#2f3558', '#474f78', '#66709a', '#8c97bd'], 5);
  for (const pts of [[[2, 6], [9, 12], [7, 20], [15, 27], [12, 36], [20, 46]], [[9, 12], [18, 9]], [[15, 27], [22, 24]], [[12, 36], [4, 40]]] as [number, number][][]) {
    for (let i = 0; i + 1 < pts.length; i++) p.line(...pts[i], ...pts[i + 1], i % 2 ? '#ffe07a' : '#e8a93c');
  }
  return p.done();
}
function javelin() {
  const p = new Px(17, 5);
  return finish(p.rect(1, 2, 12, 1, R.wood[4]).rect(12, 1, 2, 3, R.steel[3]).rect(14, 2, 2, 1, R.steel[4]).done(), 0);
}
const HEART = ['.rr...rr.', 'rRRr.rrrq', 'rRrrrrrrq', 'rrrrrrrrq', '.rrrrrrq.', '..rrrrq..', '...rrq...', '....q....'];
const heart = (colors: Record<string, string>) => finish(padded(new Px(9, 8).text(HEART, colors).done(), 1), 0);
function armorIcon() {
  const p = new Px(22, 24);
  p.poly([[2, 3], [8, 1], [11, 4], [14, 1], [20, 3], [21, 10], [18, 12], [18, 22], [4, 22], [4, 12], [1, 10]], R.steel, (x, y) => 1 - (x - 1) * 0.035 - (y % 5 === 0 ? 0.3 : 0), 0);
  p.rect(4, 18, 14, 2, R.wood[3]).rect(10, 17, 3, 4, R.gold[3]).line(11, 5, 11, 16, R.steel[1]);
  return finish(p.done(), 0);
}
function exclaim() {
  const p = new Px(7, 14);
  return finish(p.rect(2, 1, 3, 7, '#ffd84f').rect(2, 10, 3, 3, '#ffd84f').rect(2, 1, 1, 7, '#fff7b8').done(), 0);
}
const small = (rows: string[]) => new Px(rows[0].length, rows.length).text(rows, { w: '#ffffff', g: '#d5d5df' }).done();

export function buildProps(): Record<string, () => HTMLCanvasElement> {
  const wall = masonry(24, 48, 12, 8, R.wall, 3);
  crack(wall, [[12, 1], [8, 9], [13, 15], [7, 22], [12, 28], [9, 35], [14, 47]]);
  crack(wall, [[8, 9], [2, 12]]); crack(wall, [[13, 15], [19, 12]]); crack(wall, [[12, 28], [19, 32]]);
  const floor = masonry(48, 24, 12, 8, R.wall, 8);
  crack(floor, [[2, 7], [10, 10], [15, 5], [22, 12], [28, 7], [34, 13], [46, 9]]);
  crack(floor, [[10, 10], [8, 18]]); crack(floor, [[22, 12], [20, 20]]); crack(floor, [[34, 13], [36, 20]]);
  return {
    'stablo-0': () => tree(1, false), 'stablo-1': () => tree(4, true), 'stablo-2': () => tree(8, false), 'grm-0': () => bush(2), 'grm-1': () => bush(6),
    'cvijet-0': () => flower('#e9e4f5', '#ffffff'), 'cvijet-1': () => flower('#c95a86', '#f59ab0'), 'cvijet-2': () => flower('#6f86d6', '#aebcf5'),
    'koliba-0': () => hut(['#16383f', '#1f5f63', '#2c8a84', '#5ec0a8'], 1), 'koliba-1': () => hut(R.red, 5),
    kotao: () => cauldron(), brod: () => ship(), karta: () => map(), pismo: () => letter(), stup: () => column(),
    putokaz: () => sign(), stijeg: () => flag(), vrc: () => pot(), trnje: () => thorns(), vrata: () => gate(), kamen: () => boulder(), poluga: () => lever(), svjetiljka: () => lantern(),
    zid: () => wall.done(), pod: () => floor.done(), saka: () => fist(), sjena: () => shadow(), rez: () => slash(),
    'sestercij-0': () => coin(1), 'sestercij-1': () => coin(0.72), 'sestercij-2': () => coin(0.3), amulet: () => amulet(), bocica: () => bottle(), stijena: () => toughRock(), koplje: () => javelin(), usklicnik: () => exclaim(),
    srce: () => heart({ r: '#e04a4a', R: '#ff9a88', q: '#932640' }), 'srce-prazno': () => heart({ r: '#3a4066', R: '#3a4066', q: '#3a4066' }), 'ikona-oklop': () => armorIcon(), udarac: () => impact(),
    'oblak-0': () => cloud(3, 96, 34), 'oblak-1': () => cloud(11, 70, 24), 'oblak-2': () => cloud(21, 120, 38),
    'sjaj-topli': () => glow(96, '#ff9a4a'), 'sjaj-sunca': () => glow(220, '#ffa860'),
    'c-prasina': () => small(['.ww.', 'wwww', 'wwwg', '.gg.']), 'c-krhotina': () => small(['ww.', 'wwg', '.gg']), 'c-list': () => small(['ww.', '.wg']), 'c-zvijezda': () => small(['.w.', 'www', '.w.']), 'c-iskra': () => small(['w']),
  };
}
