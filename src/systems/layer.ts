import { HERO_PIXEL, PIXEL } from '../config/balance';
import { canvas, type Rect } from './pixel';

/**
 * Sloj za likove iznad platna igre, u punoj razlučivosti uređaja. Svijet ostaje
 * u krupnim pikselima, a likovi dobivaju sitnije.
 */
export class FineLayer {
  readonly el = canvas(1, 1);
  private g = this.el.getContext('2d')!;
  /** Piksela uređaja po jedinici svijeta. */
  private scale = 1;
  /** Uvećana slika junaka; obnavlja se samo kad se on ponovno nacrta. */
  private enlarged = new WeakMap<HTMLCanvasElement, { el: HTMLCanvasElement; version: number; up: number }>();
  /** Nepomične sličice (neprijatelji, druid, natpisi) već uvećane na veličinu zaslona. */
  private ready = new WeakMap<HTMLCanvasElement, { size: number; el: HTMLCanvasElement }>();

  resize(width: number, height: number, scale: number) {
    this.el.width = width;
    this.el.height = height;
    this.scale = scale;
  }
  clear() {
    this.g.setTransform(1, 0, 0, 1, 0, 0);
    this.g.clearRect(0, 0, this.el.width, this.el.height);
  }

  private night = canvas(1, 1);
  /** Mrak u krupnim pikselima svijeta, s krugovima svjetla u tri stupnja. */
  darkness(alpha: number, holes: { x: number; y: number; r: number }[]) {
    const cell = PIXEL * this.scale, w = Math.ceil(this.el.width / cell), h = Math.ceil(this.el.height / cell), n = this.night;
    if (n.width !== w || n.height !== h) { n.width = w; n.height = h; }
    const d = n.getContext('2d')!;
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, w, h);
    d.fillStyle = `rgba(8,8,30,${alpha})`;
    d.fillRect(0, 0, w, h);
    d.globalCompositeOperation = 'destination-out';
    for (const o of holes) {
      const x = Math.round(o.x / PIXEL), y = Math.round(o.y / PIXEL), r = o.r / PIXEL;
      if (x < -r || x > w + r || y < -r || y > h + r) continue;
      for (const [part, a] of [[1, 0.35], [0.84, 0.45], [0.66, 1]] as const) { d.fillStyle = `rgba(0,0,0,${a})`; d.beginPath(); d.arc(x, y, r * part, 0, 7); d.fill(); }
    }
    const { g } = this;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(n, 0, 0, w * cell, h * cell);
  }
  /** Uže ili uzda između dvije točke zaslona; `sag` je koliko visi u sredini. */
  rope(x0: number, y0: number, x1: number, y1: number, sag: number, color: string, width: number, alpha = 1) {
    const { g } = this, s = this.scale;
    g.setTransform(s, 0, 0, s, 0, 0);
    g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = width; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); g.stroke();
    g.globalAlpha = 1;
  }
  /** Sjajne oči; svaka je točka sredina jednog oka. */
  eyes(spots: { x: number; y: number }[], color: string) {
    const { g } = this, s = this.scale, u = PIXEL * s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = color;
    const w = Math.ceil(u * 2), h = Math.ceil(u * 2);
    for (const o of spots) g.fillRect(Math.round(o.x * s - w / 2), Math.round(o.y * s - h / 2), w, h);
  }

  /** Isječak slike svijeta, u pikselima svijeta, točno preko istog mjesta na platnu igre. */
  crop(img: HTMLCanvasElement, sx: number, sy: number, w: number, h: number, x: number, y: number) {
    const { g } = this, s = this.scale;
    // Bez pomoćnog platna: prebacivanje s platna na platno mobitelima je najskuplje.
    if ((x + w * PIXEL) * s < 0 || x * s > this.el.width || (y + h * PIXEL) * s < 0 || y * s > this.el.height) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(img, sx, sy, w, h, x * s, y * s, w * PIXEL * s, h * PIXEL * s);
  }

  private scaled(img: HTMLCanvasElement, size: number) {
    const old = this.ready.get(img);
    if (old && old.size === size) return old.el;
    const up = Math.ceil(size) + 1, mid = canvas(img.width * up, img.height * up), m = mid.getContext('2d')!;
    m.imageSmoothingEnabled = false;
    m.drawImage(img, 0, 0, mid.width, mid.height);
    const el = canvas(img.width * size, img.height * size), g = el.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(mid, 0, 0, img.width * size, img.height * size);
    this.ready.set(img, { size, el });
    return el;
  }

  /**
   * Lik koji se svaki čas mijenja (junak) šalje i dio slike u kojem je
   * nacrtan (`moving`); sve ostalo crta se iz već uvećanih sličica. x i y su položaj na
   * zaslonu u jedinicama svijeta; (ox, oy) je točka crteža koja ondje stoji.
   */
  draw(img: HTMLCanvasElement, x: number, y: number, ox: number, oy: number, flip = false, pixel = HERO_PIXEL, sx = 1, sy = 1, moving?: Rect, angle = 0, alpha = 1) {
    const { g } = this, size = pixel * this.scale;
    if (x * this.scale < -img.width * size || x * this.scale > this.el.width + img.width * size) return;
    g.setTransform(flip ? -sx : sx, 0, 0, sy, Math.round(x * this.scale), Math.round(y * this.scale));
    if (angle) g.rotate(angle);
    g.globalAlpha = alpha;
    if (!moving) {
      g.imageSmoothingEnabled = angle !== 0 || sx !== 1 || sy !== 1;
      const el = this.scaled(img, size);
      g.drawImage(el, Math.round(-ox * size), Math.round(-oy * size));
      g.globalAlpha = 1;
      return;
    }
    const part = moving;
    // Kad piksel ne zauzima cijeli broj piksela zaslona, uvećaj pa blago izgladi: bez toga bi bili nejednaki.
    const whole = Math.abs(size - Math.round(size)) < 0.02;
    let source = img, from = part;
    if (!whole) {
      const up = Math.ceil(size) + 1;
      let big = this.enlarged.get(img);
      if (!big) this.enlarged.set(img, (big = { el: canvas(1, 1), version: -1, up: 0 }));
      if (big.version !== part.version || big.up !== up) {
        big.version = part.version ?? -1; big.up = up;
        if (big.el.width < part.w * up || big.el.height < part.h * up) { big.el.width = Math.max(big.el.width, part.w * up); big.el.height = Math.max(big.el.height, part.h * up); }
        const b = big.el.getContext('2d')!;
        b.clearRect(0, 0, part.w * up + 2, part.h * up + 2);
        b.imageSmoothingEnabled = false;
        b.drawImage(img, part.x, part.y, part.w, part.h, 0, 0, part.w * up, part.h * up);
      }
      source = big.el;
      from = { x: 0, y: 0, w: part.w * up, h: part.h * up };
    }
    g.imageSmoothingEnabled = !whole;
    g.imageSmoothingQuality = 'high';
    g.drawImage(source, from.x, from.y, from.w, from.h, (part.x - ox) * size, (part.y - oy) * size, part.w * size, part.h * size);
    g.globalAlpha = 1;
  }
}
