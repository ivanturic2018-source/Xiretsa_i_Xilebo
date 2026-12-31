import type { HeroId } from '../config/balance';
import { RIGS } from '../config/rigs';

const sources = new Map<string, HTMLCanvasElement>();

export function addSource(name: string, el: HTMLCanvasElement) { sources.set(name, el); }
export const hasSource = (name: string) => sources.has(name) || waiting.has(name);
/** Crteži koji se izrade tek kad ih netko zatraži. */
const waiting = new Map<string, () => HTMLCanvasElement>();
export function addLazy(name: string, draw: () => HTMLCanvasElement) { waiting.set(name, draw); }
/** Izradi crtež ako čeka; vraća false kad takvog nema. */
export function bake(name: string): boolean {
  const draw = waiting.get(name);
  if (!draw) return false;
  waiting.delete(name);
  sources.set(name, draw());
  return true;
}
/** Izradi sljedeći na redu; za pripremu u pozadini dok je igrač u izborniku. */
export function bakeNext() { const next = waiting.keys().next(); return !next.done && bake(next.value); }
export function source(name: string): HTMLCanvasElement {
  bake(name);
  const s = sources.get(name);
  if (!s) throw new Error(`Nema crteža "${name}".`);
  return s;
}

/** `version` se mijenja kad se dio slike ponovno nacrta. */
export interface Rect { x: number; y: number; w: number; h: number; version?: number }

export function canvas(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = Math.max(1, Math.ceil(w));
  el.height = Math.max(1, Math.ceil(h));
  return el;
}

/**
 * Smanjuje sliku tako da svaki novi piksel dobije najčešću boju svog područja.
 * Obično smanjivanje miješa boje pa je mutno; ovako rubovi ostaju oštri.
 * Mreža je poravnata s donjim rubom da likovi čvrsto stoje na tlu.
 */
export function pixelate(from: HTMLCanvasElement, outW: number, outH: number, block: number): HTMLCanvasElement {
  const out = canvas(outW, outH);
  pixelateInto(from, out, block);
  return out;
}

const BINS = 513;
const weight = new Float32Array(BINS), red = new Float32Array(BINS), green = new Float32Array(BINS), blue = new Float32Array(BINS), count = new Float32Array(BINS);

/** Isto kao `pixelate`, ali u postojeće platno (za animaciju bez novog zauzimanja memorije). */
export function pixelateInto(from: HTMLCanvasElement, out: HTMLCanvasElement, blockX: number, blockY = blockX) {
  const { width: w, height: h } = from;
  const src = from.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const g = out.getContext('2d')!;
  const result = g.createImageData(out.width, out.height);
  const offY = h - out.height * blockY;
  const used: number[] = [];
  for (let y = 0; y < out.height; y++) {
    const y0 = Math.round(offY + y * blockY), y1 = Math.max(y0 + 1, Math.round(offY + (y + 1) * blockY));
    for (let x = 0; x < out.width; x++) {
      const x0 = Math.round(x * blockX), x1 = Math.max(x0 + 1, Math.round((x + 1) * blockX));
      let solid = 0, best = -1;
      for (let sy = Math.max(0, y0); sy < Math.min(h, y1); sy++) {
        for (let sx = x0; sx < Math.min(w, x1); sx++) {
          const i = (sy * w + sx) * 4;
          if (src[i + 3] < 128) continue;
          solid++;
          const r = src[i], gr = src[i + 1], b = src[i + 2];
          const key = ((r >> 5) << 6) | ((gr >> 5) << 3) | (b >> 5);
          if (!count[key]) used.push(key);
          count[key]++; red[key] += r; green[key] += gr; blue[key] += b;
          // Tinta ima malu prednost da tanke konture ne nestanu.
          weight[key] += r + gr + b < 190 ? 1.35 : 1;
          if (best < 0 || weight[key] > weight[best]) best = key;
        }
      }
      if (best >= 0 && solid * 2 >= (y1 - y0) * (x1 - x0)) {
        const o = (y * out.width + x) * 4, n = count[best];
        result.data[o] = red[best] / n; result.data[o + 1] = green[best] / n; result.data[o + 2] = blue[best] / n;
        result.data[o + 3] = 255;
      }
      for (const key of used) weight[key] = red[key] = green[key] = blue[key] = count[key] = 0;
      used.length = 0;
    }
  }
  g.putImageData(result, 0, 0);
}

/**
 * Brza inačica za animaciju: 2 × 2 uzorka po pikselu i samo zadani dio slike.
 * Od četiri uzorka bira onaj kojem su ostali najsličniji, a tinta ima prednost.
 */
export function pixelateHalf(from: CanvasRenderingContext2D, out: CanvasRenderingContext2D, r: Rect) {
  const src = new Uint32Array(from.getImageData(r.x * 2, r.y * 2, r.w * 2, r.h * 2).data.buffer);
  const image = out.createImageData(r.w, r.h), dst = new Uint32Array(image.data.buffer), row = r.w * 2;
  const dark = (c: number) => (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255) < 190;
  const same = (a: number, b: number) => ((a ^ b) & 0xe0e0e0) === 0;
  for (let y = 0, o = 0; y < r.h; y++) {
    for (let x = 0; x < r.w; x++, o++) {
      const i = y * 2 * row + x * 2, four = [src[i], src[i + 1], src[i + row], src[i + row + 1]];
      let count = 0, best = 0, score = -1;
      for (const c of four) {
        if (c >>> 24 < 128) continue;
        count++;
        let s = dark(c) ? 0.6 : 0;
        for (const other of four) if (other >>> 24 >= 128 && same(c, other)) s++;
        if (s > score) { score = s; best = c; }
      }
      if (count >= 2) dst[o] = (best | 0xff000000) >>> 0;
    }
  }
  out.putImageData(image, r.x, r.y);
}

// ---------- crtani likovi ----------

interface Figure { img: HTMLImageElement; w: number; h: number }
const figures = new Map<string, Figure>();
export function addFigure(name: string, img: HTMLImageElement) { figures.set(name, { img, w: img.width, h: img.height }); }
export function figure(name: string): Figure {
  const f = figures.get(name);
  if (!f) throw new Error(`Nema lika "${name}".`);
  return f;
}

/** Crta glatko u uvećanoj mreži pa pretvara u čiste piksele s obojenom konturom. */
export function bakeFigure(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const S = 2, big = canvas(w * S, h * S), g = big.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.scale(S, S);
  draw(g);
  return softenInk(pixelate(big, w, h, S));
}

/**
 * Kontura poprimi boju onoga što obrubljuje, a na strani sunca posvijetli.
 * Zato lik izgleda kao dio svijeta koji nema crnih crta.
 */
export function softenInk(el: HTMLCanvasElement, sunRight = false, r: Rect = { x: 0, y: 0, w: el.width, h: el.height }) {
  const g = el.getContext('2d', { willReadFrequently: true })!, { w, h } = r;
  const img = g.getImageData(r.x, r.y, w, h), d = img.data, src = new Uint8ClampedArray(d);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : (y * w + x) * 4);
  const ink = (i: number) => src[i] + src[i + 1] + src[i + 2] < 150;
  const sun = sunRight ? 1 : -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!src[i + 3] || !ink(i)) continue;
      let edge = false, lit = false, inner = -1;
      for (const [dx, dy] of [[0, -1], [sun, 0], [-sun, 0], [0, 1]]) {
        const n = at(x + dx, y + dy);
        if (n < 0 || !src[n + 3]) { edge = true; if (dy < 0 || dx === sun) lit = true; continue; }
        for (let k = 1; k <= 3 && inner < 0; k++) { const far = at(x + dx * k, y + dy * k); if (far >= 0 && src[far + 3] && !ink(far)) inner = far; }
      }
      if (!edge || inner < 0) continue;
      const t = lit ? 0.5 : 0.22;
      for (let c = 0; c < 3; c++) d[i + c] = src[i + c] * (1 - t) + src[inner + c] * t * (lit ? 0.85 : 0.7);
    }
  }
  g.putImageData(img, r.x, r.y);
  return el;
}

// ---------- crteži za sučelje i priču ----------

const urls = new Map<string, string>();
/** Ikona prikazana uvećano cijelim brojem. */
export function setIcon(img: HTMLImageElement, name: string, zoom: number) {
  const s = source(name);
  if (!urls.has(name)) urls.set(name, s.toDataURL());
  img.src = urls.get(name)!;
  img.style.width = `${s.width * zoom}px`;
  img.style.height = `${s.height * zoom}px`;
}

export type Part = (name: string, at: [number, number], pivot: [number, number], scale?: number, rot?: number, sx?: number, sy?: number) => void;
export const partPainter = (g: CanvasRenderingContext2D): Part => (name, at, pivot, scale = 1, rot = 0, sx = 1, sy = 1) => {
  const { img, w, h } = figure(name);
  g.save();
  g.translate(...at);
  g.rotate(rot);
  g.scale(scale * sx, scale * sy);
  g.drawImage(img, -pivot[0], -pivot[1], w, h);
  g.restore();
};

/** Glava s licem; (0, 0) je vrat. */
export function drawHead(g: CanvasRenderingContext2D, hero: HeroId) {
  const s = RIGS[hero], part = partPainter(g);
  for (const layer of ['glava-bez', 'oci', 'zjenice', 'nos']) part(`${hero}-${layer}`, [0, 0], s.headPivot);
  if (hero === 'xiretsa') part('xiretsa-krilo', [-24, -56], [40, 48], 1.15);
}

/** Cijeli junak složen od istih dijelova kao u igri; (0, 0) je tlo pod nogama, mjere su jedinice svijeta. */
export function drawHero(g: CanvasRenderingContext2D, hero: HeroId, [front, back]: [number, number] = [0.1, -0.1]) {
  const s = RIGS[hero], part = partPainter(g);
  const [sx, sy] = s.shoulder, [hx, hy] = s.hip;
  g.scale(s.scale, s.scale);
  part(`${hero}-noga`, [hx, hy], s.legPivot, s.limbScale);
  part(`${hero}-ruka`, [sx, sy], s.armPivot, s.limbScale, back);
  part(`${hero}-noga`, [-hx, hy], s.legPivot, s.limbScale);
  part(`${hero}-trup`, s.torso, s.torsoPivot);
  if (hero === 'xiretsa') part('xiretsa-torbica', [13, -52], [15, 6]);
  g.save();
  g.translate(...s.head);
  g.scale(s.headScale, s.headScale);
  drawHead(g, hero);
  g.restore();
  part(`${hero}-ruka`, [-sx, sy], s.armPivot, s.limbScale, front);
}
