/** Mali alat za crtanje piksel po piksel: oblici se sjenčaju po rampi boja, bez kontura. */
export type Ramp = string[];
type RGB = [number, number, number];

const cache = new Map<string, RGB>();
export function rgb(hex: string): RGB {
  let c = cache.get(hex);
  if (!c) cache.set(hex, (c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB));
  return c;
}
export const hash = (x: number, y = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + 74.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Glatki šum; `wrap` ga ponavlja bez spoja. */
export function smooth(x: number, seed = 0, wrap = 0) {
  const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f);
  const at = (n: number) => hash(wrap ? ((n % wrap) + wrap) % wrap : n, seed);
  return at(i) * (1 - t) + at(i + 1) * t;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dither = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
export const pick = (ramp: Ramp, v: number) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(v)))];

export class Px {
  readonly el: HTMLCanvasElement;
  private img: ImageData;
  /** Pomak redova: slika može pokrivati samo dio visine levela. */
  oy = 0;
  constructor(readonly w: number, readonly h: number) {
    this.el = document.createElement('canvas');
    this.el.width = w; this.el.height = h;
    this.img = new ImageData(w, h);
  }
  set(x: number, y: number, color: string | null, alpha = 255): this {
    x = Math.round(x); y = Math.round(y) - this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const i = (y * this.w + x) * 4;
    if (!color) { this.img.data[i + 3] = 0; return this; }
    const c = rgb(color);
    this.img.data[i] = c[0]; this.img.data[i + 1] = c[1]; this.img.data[i + 2] = c[2]; this.img.data[i + 3] = alpha;
    return this;
  }
  has(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.img.data[(y * this.w + x) * 4 + 3] > 0; }
  each(fn: (x: number, y: number) => string | null | undefined) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = fn(x, y); if (c) this.set(x, y, c); }
    return this;
  }
  rect(x: number, y: number, w: number, h: number, color: string | ((x: number, y: number) => string | null)) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      const c = typeof color === 'string' ? color : color(i, j);
      if (c) this.set(i, j, c);
    }
    return this;
  }
  /** Zaobljeno tijelo osvijetljeno odozgo slijeva. */
  ball(cx: number, cy: number, rx: number, ry: number, ramp: Ramp, grain = 0.7, maxY = Infinity) {
    for (let y = Math.floor(cy - ry); y <= Math.min(maxY, cy + ry); y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny > 1) continue;
      const light = 0.5 - nx * 0.32 - ny * 0.42;
      this.set(x, y, pick(ramp, light * (ramp.length - 1) + dither(x, y) * grain));
    }
    return this;
  }
  poly(points: [number, number][], ramp: Ramp, shade: (x: number, y: number) => number, grain = 0.6) {
    const ys = points.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const hits: number[] = [];
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length], c = y + 0.5;
        if ((a[1] <= c) !== (b[1] <= c)) hits.push(a[0] + ((c - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      });
      hits.sort((a, b) => a - b);
      for (let i = 0; i + 1 < hits.length; i += 2) for (let x = Math.round(hits[i]); x < Math.round(hits[i + 1]); x++) {
        this.set(x, y, pick(ramp, shade(x, y) * (ramp.length - 1) + dither(x, y) * grain));
      }
    }
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, color: string, size = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), size, size, color);
    return this;
  }
  text(rows: string[], colors: Record<string, string>, ox = 0, oy = 0) {
    rows.forEach((row, y) => [...row].forEach((k, x) => { if (colors[k]) this.set(ox + x, oy + y, colors[k]); }));
    return this;
  }
  done() { this.el.getContext('2d')!.putImageData(this.img, 0, 0); return this.el; }
}

/**
 * Završni sloj: topli odsjaj na gornjem rubu i taman, obojen rub od jednog piksela.
 * Tako se lik jasno odvaja od pozadine, bez crne konture.
 */
export function finish(el: HTMLCanvasElement, rim = 0.22, edge = true) {
  const g = el.getContext('2d', { willReadFrequently: true })!, { width: w, height: h } = el;
  const img = g.getImageData(0, 0, w, h), d = img.data, src = d.slice();
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (src[i + 3]) {
      if (rim && !solid(x, y - 1)) [255, 236, 190].forEach((c, k) => { d[i + k] = src[i + k] + (c - src[i + k]) * rim; });
      continue;
    }
    if (!edge) continue;
    const n = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, b]) => solid(x + a, y + b));
    if (!n) continue;
    const j = ((y + n[1]) * w + x + n[0]) * 4;
    [24, 22, 46].forEach((c, k) => { d[i + k] = c * 0.75 + src[j + k] * 0.2; });
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return el;
}
/** Dodaje rub i oko crteža koji dodiruje granicu slike. */
export function padded(el: HTMLCanvasElement, bottom = 0) {
  const out = document.createElement('canvas');
  out.width = el.width + 2; out.height = el.height + 1 + bottom;
  out.getContext('2d')!.drawImage(el, 1, 1);
  return out;
}
