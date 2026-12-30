import type Phaser from 'phaser';
import { PIXEL, TILE } from '../config/balance';
import type { Palette } from '../config/theme';
import { Px, dither, hash as softHash, pick, smooth as softSmooth } from '../art/px';
import { paintDunes, paintOasis, paintPyramids } from '../art/egypt';
import { paintAurora, paintBergs } from '../art/north';
import { paintBambooGrove, paintGreatWall, paintPagodas, paintPeaks } from '../art/east';
import { paintAcropolis, paintGroves, paintIslands, paintStands } from '../art/greece';
import { paintMesas, paintSea, paintTrunks } from '../art/america';
import { paintCliffs, paintDowns, paintRoofs } from '../art/britain';
import { paintAqueduct, paintCity, paintCypresses, paintHall } from '../art/rome';
import { Cell, type Level } from './level';

/** Djeljivo i s pločicom (64) i s pikselom (2,7) da na spojevima nema crte. */
const CHUNK = 1728;
const T = TILE / PIXEL;

/** Koliko jedinica svijeta pokriva jedna slika terena. */
export const TERRAIN_CHUNK = CHUNK;

/** Brzi šum za teren: cjelobrojno miješanje umjesto sinusa. */
function hash(x: number, y = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul((y | 0) + 101, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function smooth(x: number, seed = 0, wrap = 0) {
  const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f), w = (n: number) => (wrap ? ((n % wrap) + wrap) % wrap : n);
  return hash(w(i), seed) * (1 - t) + hash(w(i + 1), seed) * t;
}

interface Chunk { index: number; x0: number; w: number; row: number; end: number; front: Px; rear: Px; hasCave: boolean; paint: (row: number) => void }

/**
 * Crta teren iz podataka levela komad po komad. Ono što se vidi nacrta se
 * odmah, ostatak u kratkim odsječcima tijekom igre, a kod ponovnog pokušaja
 * istog levela koriste se već gotove slike.
 */
export class Terrain {
  private static drawn = { level: '', chunks: new Set<number>(), caves: new Set<number>(), tops: new Map<number, number>() };
  private todo: Chunk[] = [];
  private readonly rows: number;
  private readonly count: number;
  private shown = new Set<number>();

  constructor(private scene: Phaser.Scene, private level: Level, private c: Palette, id: string) {
    this.rows = Math.ceil(level.height / PIXEL);
    this.count = Math.ceil(level.width / CHUNK);
    const old = Terrain.drawn;
    if (old.level !== id) {
      for (const i of old.chunks) scene.textures.remove(`teren-${i}`);
      for (const i of old.caves) scene.textures.remove(`spilja-${i}`);
      Terrain.drawn = { level: id, chunks: new Set(), caves: new Set(), tops: new Map() };
    }
    const painter = this.painter();
    for (let i = 0; i < this.count; i++) {
      if (Terrain.drawn.chunks.has(i)) { this.show(i); continue; }
      const x0 = Math.round((i * CHUNK) / PIXEL), w = Math.ceil(Math.min(CHUNK, level.width - i * CHUNK) / PIXEL);
      const [top, end] = this.span(i), h = end - top;
      const chunk: Chunk = { index: i, x0, w, row: top, end, front: new Px(w, h), rear: new Px(w, h), hasCave: false, paint: () => {} };
      chunk.front.oy = chunk.rear.oy = top;
      Terrain.drawn.tops.set(i, top);
      chunk.paint = painter(chunk);
      this.todo.push(chunk);
    }
  }

  /**
   * Redovi koje kamera može vidjeti: od najviše pločice do 13 pločica ispod
   * najniže površine u blizini. Dublje podzemlje visokih levela ne crta se.
   */
  private span(i: number): [number, number] {
    const { cols, rows, cells, back } = this.level, from = Math.max(0, Math.floor((i * CHUNK) / TILE) - 16), to = Math.min(cols - 1, Math.ceil(((i + 1) * CHUNK) / TILE) + 16);
    let high = rows, low = 0;
    for (let x = from; x <= to; x++) for (let y = 0; y < rows; y++) {
      if (!cells[y * cols + x] && !back[y * cols + x]) continue;
      high = Math.min(high, y);
      if (cells[y * cols + x] && (y === 0 || !cells[(y - 1) * cols + x])) low = Math.max(low, y);
    }
    return [Math.max(0, Math.floor((high - 1) * T)), Math.min(this.rows, Math.ceil((low + 13) * T))];
  }
  /** Prvi nacrtani red komada, za isječke trave preko nogu. */
  static top(i: number) { return Terrain.drawn.tops.get(i) ?? 0; }

  get finished() { return !this.todo.length; }

  /** Odmah dovrši sve što dira zadani raspon (u jedinicama svijeta). */
  ensure(left: number, right: number) {
    for (const c of [...this.todo]) {
      if ((c.index + 1) * CHUNK < left || c.index * CHUNK > right) continue;
      while (c.row < c.end) c.paint(c.row++);
      this.finish(c);
    }
  }
  /** Radi najviše `budget` milisekundi na komadu najbližem igraču. */
  work(x: number, budget: number) {
    if (!this.todo.length) return;
    const end = performance.now() + budget;
    const distance = (c: Chunk) => { const d = (c.index + 0.5) * CHUNK - x; return d < 0 ? -d * 1.6 : d; };
    const c = this.todo.reduce((best, n) => (distance(n) < distance(best) ? n : best));
    while (c.row < c.end && performance.now() < end) c.paint(c.row++);
    if (c.row >= c.end) this.finish(c);
  }

  private finish(c: Chunk) {
    this.todo.splice(this.todo.indexOf(c), 1);
    this.scene.textures.addCanvas(`teren-${c.index}`, c.front.done());
    if (c.hasCave) { this.scene.textures.addCanvas(`spilja-${c.index}`, c.rear.done()); Terrain.drawn.caves.add(c.index); }
    Terrain.drawn.chunks.add(c.index);
    this.show(c.index);
  }
  private show(i: number) {
    if (this.shown.has(i)) return;
    this.shown.add(i);
    const add = (key: string, depth: number) => this.scene.add.image(i * CHUNK, Terrain.top(i) * PIXEL, key).setOrigin(0).setScale(PIXEL).setDepth(depth);
    if (Terrain.drawn.caves.has(i)) add(`spilja-${i}`, -12);
    add(`teren-${i}`, 0);
  }

  /** Boja svakog piksela: stijena, trava, rubovi i sjene, red po red. */
  private painter() {
    const { level, c } = this;
    const { cols, rows } = level;
    const clampCol = (x: number) => Math.max(0, Math.min(cols - 1, x));
    const cell = (x: number, y: number) => level.cells[Math.max(0, Math.min(rows - 1, y)) * cols + clampCol(x)];
    const solid = (x: number, y: number) => y >= 0 && (cell(x, y) === Cell.Ground || cell(x, y) === Cell.Stone);
    const cave = (x: number, y: number) => y >= 0 && y < rows && level.back[y * cols + clampCol(x)] === Cell.Cave;
    const run = (x: number, y: number, dx: number, dy: number, max: number) => {
      let n = 0;
      while (n < max && solid(x + dx * (n + 1), y + dy * (n + 1))) n++;
      return n;
    };
    /** Najviša polica u stupcu: ispod nje nosači idu do tla ili do dna provalije. */
    const shelves = new Map<number, number>();
    const shelfTop = (x: number) => {
      let y = shelves.get(x);
      if (y === undefined) { y = 0; while (y < rows && cell(x, y) !== Cell.OneWay) y++; shelves.set(x, y); }
      return y;
    };
    /** Visina tla iznad susjednih stupaca: [pomak, udaljenost do površine]. */
    const sides = (x: number, y: number) => {
      const list: [number, number][] = [];
      for (const dir of [-1, 1]) for (let i = 1; i <= 4 && solid(x + dir * i, y); i++) list.push([dir * i, run(x + dir * i, y, 0, -1, 8) * T]);
      return list;
    };
  
    return (chunk: Chunk) => {
      const { x0, w, front, rear } = chunk;
      const tiles = new Map<number, { up: number; near: [number, number][]; down: number; left: number; right: number }>();
      return (py: number) => {
        const ty = Math.floor((py + 0.5) / T), iy = py + 0.5 - ty * T;
        for (let lx = 0; lx < w; lx++) {
          const px = x0 + lx, tx = Math.floor((px + 0.5) / T), ix = px + 0.5 - tx * T;
          if (cave(tx, ty)) { chunk.hasCave = true; rear.set(lx, py, caveColor(px, py, iy + (cave(tx, ty - 1) ? T : 0), c)); }
          // Zid prolaza zalazi malo pod stijenu, da kroz njezin nazubljeni rub ne proviri nebo.
          else if (solid(tx, ty) && ((T - iy < 5 && cave(tx, ty + 1)) || (ix < 4 && cave(tx - 1, ty)) || (T - ix < 4 && cave(tx + 1, ty)))) rear.set(lx, py, c.cave[0]);
          if (!solid(tx, ty)) {
            if (cell(tx, ty) === Cell.OneWay && ty >= 0) plank(front, lx, py, ix, iy, cell(tx - 1, ty) !== Cell.OneWay, cell(tx + 1, ty) !== Cell.OneWay, c);
            else for (let up = ty - 1; up >= shelfTop(tx) && up >= 0; up--) {
              // Nosivi stupovi polica
              if (solid(tx, up)) break;
              if (cell(tx, up) === Cell.OneWay) { post(front, lx, py, ix, cell(tx - 1, up) !== Cell.OneWay, cell(tx + 1, up) !== Cell.OneWay, c); break; }
            }
            // Vlati iznad površine
            if (solid(tx, ty + 1)) {
              const rise = T - iy, tall = c.blades * (Math.pow(hash(px, 7), 3) * 5 + smooth(px / 9, 4) * 1.6);
              if (rise < tall) front.set(lx, py, pick(c.grass, (cave(tx, ty) ? 0.4 : 2.4) + rise * 0.5 + hash(px, 9)));
            }
            continue;
          }
          const id = ty * 4096 + tx + 8;
          let t = tiles.get(id);
          if (!t) tiles.set(id, (t = { up: run(tx, ty, 0, -1, 8) * T, near: sides(tx, ty), down: ty > rows - 4 ? 99 : run(tx, ty, 0, 1, 3) * T, left: run(tx, ty, -1, 0, 2) * T, right: run(tx, ty, 1, 0, 2) * T }));
          const up = t.up + iy, down = t.down + T - iy, left = t.left + ix, right = t.right + T - ix;
          // Nepravilan rub i odlomljeni kutovi
          const rough = smooth(py / 4, tx) * 1.7;
          if ((up > 4 && Math.min(left, right) < rough) || down < smooth(px / 3, ty + 50) * 2.2 || Math.min(left, right) + down < 4) continue;
          const inside = cave(tx, ty - Math.floor(t.up / T) - 1);
          const turf = (inside ? 1.5 : 4) + smooth(px / 5, ty + 3) * 3 + Math.pow(hash(px, ty), 2) * (inside ? 2 : 6) * c.blades;
          if (up < turf) {
            front.set(lx, py, pick(c.grass, (inside ? 1.6 : 4.1) - (up / turf) * 3 + (hash(px, py) - 0.5) * 0.9 - (right < 3 ? 1 : 0)));
            continue;
          }
          // Dubina se mjeri i ukoso, pa stepenice u terenu nemaju okomit rez u boji.
          let depth = up;
          for (const [dx, rise] of t.near) depth = Math.min(depth, rise + iy + (dx < 0 ? ix - (dx + 1) * T : T - ix + (dx - 1) * T) * 1.6);
          let v = 4.6 - depth * 0.034 + (c.bricks ? bricks(px, py) : rock(px, py));
          if (up < turf + 3) v -= 1.5;
          if (left < 4) v += 0.9;
          if (right < 7) v -= 1.1;
          if (down < 7) v -= 1.2;
          front.set(lx, py, pick(c.soil, Math.max(0.4, v) + dither(px, py) * 0.8));
        }
      };
    };
  }
}

/** Slojevito kamenje: ploče različitih veličina s osvijetljenim gornjim bridom. */
function rock(x: number, y: number) {
  const CW = 15, CH = 9;
  const gx = Math.floor(x / CW), gy = Math.floor(y / CH);
  let d1 = 99, d2 = 99, id = 0, rx = 0, ry = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = gx + i, cy = gy + j;
    const dx = x - (cx + 0.15 + hash(cx, cy) * 0.7) * CW, dy = (y - (cy + 0.15 + hash(cx + 50, cy) * 0.7) * CH) * 1.7;
    const d = Math.hypot(dx, dy);
    if (d < d1) { d2 = d1; d1 = d; id = hash(cx * 3, cy * 5); rx = dx; ry = dy; } else if (d < d2) d2 = d;
  }
  if (d2 - d1 < 1.5) return -1.3;
  return (id - 0.5) * 1.3 - (rx * 0.03 + ry * 0.075) + (hash(x, y) > 0.95 ? 0.8 : 0);
}

/** Klesani pješčenjak: pravilni redovi, tu i tamo s urezanim znakom. */
function bricks(x: number, y: number) {
  const BH = 12, BW = 26, row = Math.floor(y / BH), off = (row % 2) * 13, col = Math.floor((x + off) / BW), ix = x + off - col * BW, iy = y - row * BH;
  if (ix === 0 || iy === BH - 1) return -1.4;
  let v = (hash(col, row) - 0.5) * 1.1;
  if (iy === 0 || ix === 1) v += 0.7;
  if (iy === BH - 2 || ix === BW - 1) v -= 0.5;
  // Urezani znakovi na rijetkim blokovima
  if (hash(col + 9, row + 4) > 0.9 && iy > 2 && iy < 9 && ix > 5 && ix < 21 && hash(Math.floor(ix / 2) + col, Math.floor(iy / 2) + row) > 0.52) v -= 1.1;
  return v + (smooth(x / 7, y) - 0.5) * 0.5;
}

function caveColor(x: number, y: number, fromTop: number, c: Palette) {
  const row = Math.floor(y / 8), off = (row % 2) * 7, col = Math.floor((x + off) / 14), ix = (x + off) - col * 14, iy = y - row * 8;
  let v = 1.6 + (hash(col, row) - 0.5) * 1.1 + Math.min(1, fromTop * 0.03);
  if (ix === 0 || iy === 7) v -= 1.2; else if (iy === 0) v += 0.6;
  if (fromTop < 5) v -= 1.3;
  return pick(c.cave, v + dither(x, y) * 0.6);
}
function plank(p: Px, x: number, y: number, ix: number, iy: number, first: boolean, last: boolean, c: Palette) {
  if (iy >= 7) { post(p, x, y, ix, first, last, c); return; }
  if ((first && ix < 1) || (last && ix > T - 1)) return;
  p.set(x, y, pick(c.plank, (iy < 1 ? 5 : 4 - iy * 0.4) - (Math.floor(ix) === 10 ? 1.5 : 0) - (iy > 5 ? 1 : 0) + (hash(Math.floor(x / 4), y) - 0.5)));
}
function post(p: Px, x: number, y: number, ix: number, first: boolean, last: boolean, c: Palette) {
  const at = first ? 5 : last ? 13 : -9;
  if (ix >= at && ix < at + 4) p.set(x, y, pick(c.plank, 3 - (ix - at) * 0.7 + (hash(x, Math.floor(y / 6)) - 0.5)));
}

// ---------- pozadina ----------

export const LAYER = { w: 384, h: 190 };

/** Nebo s prijelazom u stupnjevima. */
export function paintSky(w: number, h: number, colors: string[], reach = 200) {
  const steps = 4, p = new Px(w, h);
  return p.each((x, y) => {
    const t = Math.min(1, y / reach) * (colors.length - 1) + (dither(x, y) * 0.9) / steps;
    const s = Math.max(0, Math.min(colors.length - 1, Math.round(t * steps) / steps)), k = Math.min(colors.length - 2, Math.floor(s));
    return mix(colors[k], colors[k + 1], s - k);
  }).done();
}
function mix(a: string, b: string, t: number) {
  const part = (i: number) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0');
  return `#${part(1)}${part(3)}${part(5)}`;
}

export function paintMountains(c: Palette) {
  const { w, h } = LAYER;
  const top = [...Array(w)].map((_, x) => 78 - Math.pow(softSmooth((x / w) * 5, 21, 5), 1.4) * 78 - softSmooth((x / w) * 17, 5, 17) * 17 - softSmooth((x / w) * 60, 8, 60) * 5);
  return new Px(w, h).each((x, y) => {
    if (y < top[x]) return null;
    // Svjetlo dolazi slijeva; grebeni se spuštaju ukoso, pa se i sjena lomi s njima.
    const depth = y - top[x], bent = (Math.round(x - depth * 0.35 + (softSmooth(y / 9, 6) - 0.5) * 9) % w + w) % w;
    const slope = top[(bent + 6) % w] - top[(bent + w - 6) % w];
    const fold = softSmooth((x + depth * 0.7) / 7, 3) - 0.5;
    let v = 1.2 + Math.max(-1, Math.min(1, -slope / 7)) * 0.9 + fold * 1.3 - depth * 0.008;
    if (top[x] < 42 && depth < 13 + fold * 14) v += 1.7;
    return pick(c.mountains, v + dither(x, y) * 0.45);
  }).done();
}

/** Red crnogorice; svako stablo ima osvijetljenu lijevu stranu, a podnožje tone u maglu. */
export function paintForest(colors: string[], seed: number, size: number) {
  const { w, h } = LAYER, p = new Px(w, h);
  const ground = (x: number) => 52 - softSmooth((x / w) * 4, seed, 4) * 26 - softSmooth((x / w) * 11, seed + 1, 11) * 9;
  p.each((x, y) => (y > ground(x) ? pick([colors[1], colors[3]], (y - ground(x)) / 34 + dither(x, y)) : null));
  const count = Math.round(w / (size * 0.42));
  for (const pass of [0, 1]) for (let i = 0; i < count; i++) {
    const cx = ((i + softHash(i, seed + pass) * 0.9) / count) * w, tall = size * (0.7 + softHash(i, seed + 3 + pass) * 0.75), foot = ground(((cx % w) + w) % w) + pass * 7 + 3;
    for (let y = 0; y < tall; y++) {
      const tier = (y % (size * 0.24)) / (size * 0.24), half = (y / tall) * size * 0.27 * (0.62 + tier * 0.5);
      for (let x = -Math.round(half); x <= half; x++) {
        const px = ((Math.round(cx + x) % w) + w) % w, py = Math.round(foot - tall + y);
        const v = (x < -half * 0.25 ? 1.7 : x < half * 0.4 ? 1 : 0.2) - tier * 0.5 + (softHash(px, py) - 0.5) * 0.7;
        p.set(px, py, y > tall * 0.8 && dither(px, py) > 0.1 ? colors[3] : pick(colors.slice(0, 3), v));
      }
    }
  }
  return p.done();
}

export function paintWater(c: Palette, w: number, h: number) {
  return new Px(w, h).each((x, y) => {
    const wave = Math.round(1.5 + Math.sin((x / w) * Math.PI * 8) * 1.2);
    if (y < wave) return null;
    if (y === wave) return c.water[4];
    const streak = softSmooth((x / w) * 16, Math.floor(y / 2), 16);
    return pick(c.water, 2.7 - y * 0.045 + (streak > 0.72 ? 1.2 : 0) + dither(x, y) * 0.7);
  }).done();
}

export interface BackLayer { key: string; fx: number; fy: number; y: number }

/** Nebo, slojevi i voda teme; nacrtaju se jednom i ostaju u memoriji. */
export function makeBackdrops(scene: Phaser.Scene, c: Palette): BackLayer[] {
  const add = (key: string, paint: () => HTMLCanvasElement) => {
    const full = `${c.name}:${key}`;
    if (!scene.textures.exists(full)) scene.textures.addCanvas(full, paint());
    return full;
  };
  add('nebo', () => paintSky(16, 300, c.sky));
  add('voda', () => paintWater(c, 64, 85));
  if (c.set === 'egipat' || (c.set === 'grobnica' && !c.indoor)) return [
    { key: add('piramide', () => paintPyramids(c)), fx: 0.05, fy: 0.04, y: 215 },
    { key: add('dine-0', () => paintDunes(c.forests[0], 5, 34)), fx: 0.12, fy: 0.09, y: 330 },
    { key: add('dine-1', () => paintDunes(c.forests[1], 17, 42)), fx: 0.22, fy: 0.16, y: 390 },
    { key: add('oaza', () => paintOasis(c.forests[2], 23)), fx: 0.38, fy: 0.26, y: 430 },
  ];
  if (c.indoor) return [
    { key: add('dvorana-0', () => paintHall(c.forests[1], 48, 150)), fx: 0.1, fy: 0.05, y: 170 },
    { key: add('dvorana-1', () => paintHall(c.forests[0], 96, 186)), fx: 0.24, fy: 0.14, y: 190 },
  ];
  if (c.set === 'sjever' && !c.indoor) {
    const v = c.view, L = (key: string, paint: () => HTMLCanvasElement, fx: number, fy: number, y: number) => ({ key: add(key, paint), fx, fy, y });
    const sky = c.aurora ? [L('svjetlost', () => paintAurora(c.aurora!), 0.02, 0.02, 20)] : [];
    if (v === 'more') return [L('bregovi', () => paintBergs(c), 0.06, 0.05, 215)];
    if (v === 'obala') return [L('planine', () => paintMountains(c), 0.05, 0.04, 140), L('bregovi', () => paintBergs(c), 0.13, 0.1, 285)];
    const woods = c.forests.map((f, n) => L(`suma-${n}`, () => paintForest(f, 30 + n * 7, [17, 26, 38][n]), [0.14, 0.24, 0.4][n], [0.09, 0.16, 0.27][n], [255, 315, 385][n]));
    return [...sky, L('planine', () => paintMountains(c), 0.06, 0.04, v === 'planina' ? 110 : 150), ...(v === 'planina' ? woods.slice(1) : woods)];
  }
  if (c.set === 'istok') {
    const v = c.view, L = (key: string, paint: () => HTMLCanvasElement, fx: number, fy: number, y: number) => ({ key: add(key, paint), fx, fy, y }), far = L('vrhovi-0', () => paintPeaks(c.forests[0], 5, 78), 0.05, 0.04, 175);
    if (v === 'pustinja') return [L('dine-0', () => paintDunes(c.forests[0], 5, 34), 0.1, 0.08, 300), L('dine-1', () => paintDunes(c.forests[1], 17, 42), 0.22, 0.16, 370), L('dine-2', () => paintDunes(c.forests[2], 31, 30), 0.38, 0.26, 450)];
    if (v === 'suma') return [far, L('gaj-0', () => paintBambooGrove(c.forests[0], 5, 46), 0.14, 0.05, 150), L('gaj-1', () => paintBambooGrove(c.forests[1], 11, 34), 0.26, 0.09, 170), L('gaj-2', () => paintBambooGrove(c.forests[2], 23, 17), 0.42, 0.14, 190)];
    if (v === 'grad') return [far, L('pagode-0', () => paintPagodas(c.forests[0], 7, '#ffc070'), 0.13, 0.09, 275), L('pagode-1', () => paintPagodas(c.forests[1], 19, '#ffd890'), 0.25, 0.17, 355)];
    if (v === 'zid') return [far, L('zid', () => paintGreatWall(c), 0.14, 0.09, 270), L('suma', () => paintForest(c.forests[2], 44, 24), 0.36, 0.25, 430)];
    return [far, L('vrhovi-1', () => paintPeaks(c.forests[1], 19, 56), 0.14, 0.1, 290), L('suma', () => paintForest(c.forests[2], 44, 26), 0.36, 0.25, 425)];
  }
  if (c.set === 'grcka') {
    const v = c.view, L = (key: string, paint: () => HTMLCanvasElement, fx: number, fy: number, y: number) => ({ key: add(key, paint), fx, fy, y });
    if (v === 'more') return [L('otoci', () => paintIslands(c), 0.06, 0.05, 215), L('gajevi', () => paintGroves(c.forests[2], 7), 0.34, 0.24, 450)];
    if (v === 'stadion') {
      const crowd = (cheer: 0 | 1) => paintStands(c.forests[0], ['#c8505c', '#e8b13c', '#4c94b4', '#f4f0e0', '#7c5c94', '#5c9468'].map((x) => (c.sun.night ? c.forests[1][x < '#8' ? 1 : 2] : x)), cheer);
      add('gledaliste-1', () => crowd(1));
      return [L('akropola', () => paintAcropolis(c), 0.05, 0.04, 105), L('gajevi', () => paintGroves(c.forests[1], 5), 0.12, 0.09, 235), L('gledaliste', () => crowd(0), 0.24, 0.17, 215)];
    }
    return [L('akropola', () => paintAcropolis(c), 0.05, 0.04, 160), L('gajevi-0', () => paintGroves(c.forests[0], 11), 0.13, 0.09, 270), L('gajevi-1', () => paintGroves(c.forests[1], 5), 0.23, 0.16, 330), L('gajevi-2', () => paintGroves(c.forests[2], 7), 0.38, 0.26, 380)];
  }
  if (c.set === 'amerika') {
    const v = c.view, L = (key: string, paint: () => HTMLCanvasElement, fx: number, fy: number, y: number) => ({ key: add(key, paint), fx, fy, y });
    if (v === 'brod') return [L('more', () => paintSea(c), 0.05, 0.05, 235)];
    if (v === 'kanjon') return [L('stolovi-0', () => paintMesas({ ...c, mountains: c.forests[0] }, 9, 34), 0.05, 0.04, 200), L('stolovi-1', () => paintMesas(c, 23, 46), 0.13, 0.09, 290), L('stolovi-2', () => paintMesas({ ...c, mountains: c.forests[1] }, 41, 38), 0.26, 0.17, 390)];
    if (v === 'prerija') return [L('daljina', () => paintMesas(c, 9, 20), 0.05, 0.04, 220), L('trava-0', () => paintDunes(c.forests[0], 5, 22), 0.12, 0.09, 325), L('trava-1', () => paintDunes(c.forests[1], 17, 26), 0.22, 0.16, 395), L('trava-2', () => paintDunes(c.forests[2], 31, 20), 0.38, 0.26, 460)];
    if (v === 'suma') return [L('planine', () => paintMountains(c), 0.05, 0.04, 150), L('suma-0', () => paintForest(c.forests[0], 30, 22), 0.12, 0.08, 270), L('debla-1', () => paintTrunks(c.forests[1], 5, 7, 15), 0.22, 0.05, 60), L('suma-2', () => paintForest(c.forests[2], 44, 30), 0.38, 0.26, 420)];
    return [L('planine', () => paintMountains(c), 0.06, 0.04, 130), ...c.forests.map((f, n) => L(`suma-${n}`, () => paintForest(f, 30 + n * 7, [17, 26, 38][n]), [0.14, 0.24, 0.4][n], [0.09, 0.16, 0.27][n], [250, 310, 380][n]))];
  }
  if (c.set === 'britanija') {
    const far = c.view === 'more' || c.view === 'polja';
    return [
      { key: add('daljina', () => (c.view === 'more' ? paintCliffs(c) : paintDowns(c.mountains, 31, 34))), fx: 0.06, fy: 0.04, y: c.view === 'more' ? 235 : 250 },
      { key: add('bregovi', () => paintDowns(c.forests[0], 5, 36, far)), fx: 0.13, fy: 0.09, y: 330 },
      far ? { key: add('polja', () => paintDowns(c.forests[1], 17, 42, true)), fx: 0.23, fy: 0.16, y: 400 } : { key: add('krovovi', () => paintRoofs(c.forests[1], 11, '#ffd27a')), fx: 0.23, fy: 0.16, y: c.view === 'grad' ? 285 : 325 },
      { key: add('sumarak', () => paintForest(c.forests[2], 44, 26)), fx: 0.38, fy: 0.26, y: 430 },
    ];
  }
  if (c.set === 'rim') return [
    { key: add('akvadukt', () => paintAqueduct(c)), fx: 0.06, fy: 0.04, y: 215 },
    { key: add('grad-0', () => paintCity(c.forests[0], 11)), fx: 0.12, fy: 0.09, y: 330 },
    { key: add('grad-1', () => paintCity(c.forests[1], 23)), fx: 0.22, fy: 0.16, y: 395 },
    { key: add('cipresi', () => paintCypresses(c.forests[2], 7)), fx: 0.38, fy: 0.26, y: 430 },
  ];
  return [
    { key: add('planine', () => paintMountains(c)), fx: 0.06, fy: 0.04, y: 130 },
    ...c.forests.map((colors, n) => ({ key: add(`suma-${n}`, () => paintForest(colors, 30 + n * 7, [15, 24, 36][n])), fx: [0.14, 0.24, 0.4][n], fy: [0.09, 0.16, 0.27][n], y: [250, 300, 370][n] })),
  ];
}
