import { Px, dither, hash, pick, smooth } from '../art/px';
import { R } from '../art/palette';
import { HERO_PIXEL, PIXEL } from '../config/balance';
import { PANEL, type Panel } from '../config/story';
import { VILLAGE, themeOf } from '../config/theme';
import { paintSea } from '../art/america';
import { paintPeaks } from '../art/east';
import { paintAcropolis, paintGroves } from '../art/greece';
import { paintCliffs, paintDowns, paintRoofs } from '../art/britain';
import { paintAqueduct, paintCity, paintHall } from '../art/rome';
import { paintDunes, paintPyramids } from '../art/egypt';
import { bakeFigure, drawHero, source, canvas } from '../systems/pixel';
import { paintForest, paintMountains, paintSky, paintWater } from '../systems/terrain';

const { w: W, h: H, floor: FLOOR } = PANEL;
const PEOPLE = new Set(['druid', 'cezar', 'nacrtis', 'kleopatra', 'nadzornik', 'pisar', 'guska', 'cajomir', 'carinik', 'bacva', 'vodicica', 'kapetan', 'sigrun', 'drhtimir', 'ledobrad', 'varalikos', 'varalikos-stoji', 'kasnokles', 'talija', 'general', 'keksimir', 'lian', 'carica', 'vojskovodja', 'brutalius']);
type Draw = (g: CanvasRenderingContext2D) => void;

function desert(g: CanvasRenderingContext2D, theme: string) {
  const c = themeOf(theme);
  g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
  if (c.sun.night) g.drawImage(source('mjesec'), 164, 8);
  else { g.globalCompositeOperation = 'lighter'; g.drawImage(source('sjaj-sunca'), 60, -70); g.globalCompositeOperation = 'source-over'; }
  g.drawImage(paintPyramids(c), -70, 8);
  g.drawImage(paintDunes(c.forests[1], 5, 30), -40, 32);
  g.drawImage(new Px(W, H).each((x, y) => (y >= FLOOR ? pick(c.grass, 4 - (y - FLOOR) * 0.22 + (smooth(x / 7, y) - 0.5) * 1.2 + dither(x, y) * 0.6) : null)).done(), 0, 0);
}

function roman(g: CanvasRenderingContext2D, theme: string, paved: boolean) {
  const c = themeOf(theme);
  g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
  g.globalCompositeOperation = 'lighter'; g.drawImage(source('sjaj-sunca'), 40, -60); g.globalCompositeOperation = 'source-over';
  g.drawImage(paintAqueduct(c), -30, -12);
  g.drawImage(paintCity(c.forests[paved ? 1 : 0], 11), -50, 12);
  if (!paved) g.drawImage(new Px(W, 40).each((x, y) => (y < 3 ? c.soil[5] : pick(c.soil, 3.4 - y * 0.05 - (y % 9 < 2 ? 1 : 0) + (hash(Math.floor(x / 3), Math.floor(y / 9)) - 0.5) * 2.2))).done(), 0, 58);
  g.drawImage(new Px(W, H).each((x, y) => (y >= FLOOR - 4 ? pick(c.grass, 3.8 - (y - FLOOR) * 0.14 - (paved && (Math.floor((x + (y - 92) * (x - 108) * 0.03) / 22) + Math.floor((y - 92) / 7)) % 2 ? 0.8 : 0) + dither(x, y) * 0.6) : null)).done(), 0, 0);
}

function meadow(g: CanvasRenderingContext2D, theme: string) {
  const c = themeOf(theme);
  g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
  g.globalCompositeOperation = 'lighter'; g.drawImage(source('sjaj-sunca'), 30, -60); g.globalCompositeOperation = 'source-over';
  g.drawImage(c.view === 'more' ? paintCliffs(c) : paintDowns(c.mountains, 31, 34), -60, 4);
  g.drawImage(c.view === 'more' ? paintDowns(c.forests[1], 17, 30, true) : paintRoofs(c.forests[1], 11, '#ffd27a'), -40, 26);
  g.drawImage(new Px(W, H).each((x, y) => { const up = y - FLOOR + 1; return up < 0 ? (-up < hash(x, 7) ** 3 * 5 ? c.grass[3] : null) : pick(c.grass, 3.6 - up * 0.16 + (hash(x, y) - 0.5) + dither(x, y) * 0.4); }).done(), 0, 0);
}

/** Pozadine se nacrtaju jednom, kad ih priča prvi put zatreba. */
const BACK: Record<Panel['scene'], Draw> = {
  selo(g) {
    const c = VILLAGE;
    g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(source('sjaj-sunca'), -40, -50);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(paintMountains(c), -60, 14);
    g.drawImage(paintForest(c.forests[0], 30, 15), -20, 34);
    g.drawImage(paintForest(c.forests[1], 37, 24), -90, 48);
    g.drawImage(new Px(W, H).each((x, y) => {
      const up = y - FLOOR + 1;
      if (up < 0) return -up < hash(x, 7) ** 3 * 5 ? c.grass[3] : null;
      const turf = 5 + smooth(x / 5, 3) * 4;
      return up < turf ? pick(c.grass, 4.1 - (up / turf) * 3 + (hash(x, y) - 0.5)) : pick(c.soil, 3.6 - (up - turf) * 0.12 + (hash(Math.floor(x / 5), Math.floor(y / 3)) - 0.5) * 1.5 + dither(x, y));
    }).done(), 0, 0);
  },
  rim(g) {
    const wall = ['#1d1433', '#33204a', '#542f5c', '#81465f', '#b46a62'], tile = ['#2a1a3a', '#4a2f4e', '#7a4f60', '#b07f74'];
    g.drawImage(new Px(W, H).each((x, y) => {
      if (y >= FLOOR - 6) return pick(tile, 2.4 - (y - FLOOR + 6) * 0.05 + ((Math.floor((x + (y - 92) * (x - 108) * 0.03) / 18) + Math.floor((y - 92) / 7)) % 2 ? 0.7 : -0.3) + dither(x, y) * 0.5);
      const glow = 3.6 - Math.hypot(x - 108, (y - 52) * 1.3) / 34;
      return pick(wall, glow - (y % 12 === 0 || (x + (Math.floor(y / 12) % 2) * 12) % 24 === 0 ? 0.8 : 0) + dither(x, y) * 0.8);
    }).done(), 0, 0);
  },
  karta(g) {
    g.drawImage(new Px(W, H).each((x, y) => pick(R.wood, 1.9 - Math.hypot(x - 108, y - 50) / 90 + (smooth(x / 22, Math.floor(y / 3)) - 0.5) * 1.3 - (y % 19 === 0 ? 1 : 0) + dither(x, y) * 0.5)).done(), 0, 0);
  },
  istok(g) {
    const c = themeOf('ist-put');
    g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
    g.globalCompositeOperation = 'lighter'; g.drawImage(source('sjaj-sunca'), 30, -50); g.globalCompositeOperation = 'source-over';
    g.drawImage(paintPeaks(c.forests[0], 5, 74), -60, -8);
    g.drawImage(paintPeaks(c.forests[1], 19, 48), -140, 6);
    g.drawImage(new Px(W, H).each((x, y) => { const up = y - FLOOR + 1; return up < 0 ? (-up < hash(x, 7) ** 3 * 5 ? c.grass[3] : null) : pick(c.grass, 3.7 - up * 0.16 + (hash(x, y) - 0.5) + dither(x, y) * 0.4); }).done(), 0, 0);
  },
  dvorana(g) {
    const c = themeOf('ist-dvorana');
    g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
    g.drawImage(paintHall(c.forests[1], 48, 150), -10, -60);
    g.drawImage(new Px(W, H).each((x, y) => (y >= FLOOR - 5 ? pick(c.soil, 4.4 - (y - FLOOR) * 0.1 - ((x + (y - 92) * (x - 108) * 0.03) % 26 < 1.5 ? 1.4 : 0) + dither(x, y) * 0.5) : null)).done(), 0, 0);
  },
  olimpija(g) {
    const c = themeOf('gr-maslinik');
    g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
    g.globalCompositeOperation = 'lighter'; g.drawImage(source('sjaj-sunca'), 20, -60); g.globalCompositeOperation = 'source-over';
    g.drawImage(paintAcropolis(c), -90, 6);
    g.drawImage(paintGroves(c.forests[1], 5), -40, 26);
    g.drawImage(new Px(W, H).each((x, y) => (y >= FLOOR - 4 ? pick(themeOf('gr-stadion').grass, 3.6 - (y - FLOOR) * 0.13 + (smooth(x / 9, y) - 0.5) + dither(x, y) * 0.5) : null)).done(), 0, 0);
  },
  snijeg(g) {
    const c = themeOf('sj-obala');
    g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
    g.globalCompositeOperation = 'lighter'; g.drawImage(source('sjaj-sunca'), 80, -40); g.globalCompositeOperation = 'source-over';
    g.drawImage(paintMountains(c), -120, 2);
    g.drawImage(paintForest(c.forests[1], 37, 26), -90, 38);
    g.drawImage(new Px(W, H).each((x, y) => (y >= FLOOR - 3 - smooth(x / 14, 3) * 4 ? pick(c.grass, 4 - (y - FLOOR) * 0.13 + (hash(x, y) > 0.93 ? -1 : 0) + dither(x, y) * 0.5) : null)).done(), 0, 0);
  },
  grobnica(g) {
    const c = themeOf('grob-zlatni');
    g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
    g.drawImage(paintHall(c.forests[1], 48, 150), -10, -60);
    g.drawImage(new Px(W, H).each((x, y) => (y >= FLOOR - 5 ? pick(c.grass, 3.6 - (y - FLOOR) * 0.13 - ((x + (y - 92) * (x - 108) * 0.03) % 28 < 1.5 ? 1.5 : 0) + dither(x, y) * 0.5) : null)).done(), 0, 0);
  },
  obala(g) {
    const c = themeOf('am-obala');
    g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
    g.globalCompositeOperation = 'lighter'; g.drawImage(source('sjaj-sunca'), 80, -60); g.globalCompositeOperation = 'source-over';
    g.drawImage(paintMountains(c), -90, 8);
    g.drawImage(paintForest(c.forests[0], 30, 22), -20, 24);
    g.drawImage(paintForest(c.forests[1], 37, 30), -90, 42);
    g.drawImage(new Px(W, H).each((x, y) => { const up = y - FLOOR + 1; return up < 0 ? (-up < hash(x, 7) ** 3 * 5 ? c.grass[3] : null) : pick(c.grass, 3.8 - up * 0.17 + (hash(x, y) - 0.5) + dither(x, y) * 0.4); }).done(), 0, 0);
  },
  paluba(g) {
    const c = themeOf('am-brod');
    g.drawImage(paintSky(W, H, c.sky, 92), 0, 0);
    g.drawImage(paintSea(c), -40, -2);
    g.drawImage(new Px(W, H).each((x, y) => (y >= FLOOR - 5 ? pick(c.grass, 3.4 - (y - FLOOR) * 0.1 - ((x + (y - 92) * (x - 108) * 0.03) % 24 < 1.5 ? 1.5 : 0) + dither(x, y) * 0.5) : y > 70 && y < 74 ? c.grass[2] : y >= 74 && Math.floor(x) % 18 < 4 ? c.grass[1] : null)).done(), 0, 0);
  },
  litice(g) { meadow(g, 'brit-more'); },
  britselo(g) { meadow(g, 'brit-selo'); },
  forum(g) { roman(g, 'rim-forum', true); },
  arena(g) { roman(g, 'rim-arena', false); },
  pustinja(g) { desert(g, 'dan'); },
  gradiliste(g) { desert(g, 'noc'); },
  palaca(g) {
    const wall = ['#5a3a4a', '#8a5a50', '#bd8a5e', '#e3b878', '#f8dda0'], tile = ['#1f5f63', '#2f8a86', '#5cb8a4', '#a8e0c4'];
    g.drawImage(new Px(W, H).each((x, y) => {
      if (y >= FLOOR - 6) return pick(tile, 2.6 - (y - FLOOR + 6) * 0.06 + ((Math.floor((x + (y - 92) * (x - 108) * 0.03) / 18) + Math.floor((y - 92) / 7)) % 2 ? 0.6 : -0.4) + dither(x, y) * 0.4);
      if (y > 14 && y < 20) return Math.floor(x / 6) % 2 ? '#3f7ad4' : '#f0bb3e';
      const window = Math.abs(x - 108) < 22 && y > 30 && y < 74;
      if (window) return pick(['#5fb0cf', '#a8d8cf', '#f6e3ae'], (y - 30) / 20 + dither(x, y) * 0.5);
      return pick(wall, 3.4 - Math.abs(x - 108) / 60 - (y % 16 === 0 || (x + (Math.floor(y / 16) % 2) * 15) % 30 === 0 ? 0.7 : 0) + dither(x, y) * 0.4);
    }).done(), 0, 0);
  },
  more(g) {
    g.drawImage(paintSky(W, H, ['#4b5fa0', '#b98aa8', '#f5a97c', '#ffd98f'], 96), 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(source('sjaj-sunca'), 20, -14);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(source('oblak-1'), 8, 40);
    g.drawImage(source('oblak-2'), 128, 52);
  },
};
const sea: Draw = (g) => { const water = paintWater(VILLAGE, 72, 30); for (let x = 0; x < W; x += 72) g.drawImage(water, x, 92); };

/** Likovi u sitnijim pikselima: crtaju se u svojoj mreži pa uvećaju bez zamućenja. */
const DETAIL = PIXEL / HERO_PIXEL, UP = 3;
function fineLayer(draw: Draw) {
  const small = canvas(W * DETAIL, H * DETAIL), g = small.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  draw(g);
  return enlarge(small);
}
function enlarge(small: HTMLCanvasElement) {
  const el = canvas(small.width * UP, small.height * UP), b = el.getContext('2d')!;
  b.imageSmoothingEnabled = false;
  b.drawImage(small, 0, 0, el.width, el.height);
  el.className = 'sloj fino';
  return el;
}

function layer(draw: Draw) {
  const el = canvas(W, H);
  const g = el.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = false;
  draw(g);
  el.className = 'sloj';
  return el;
}

/** Prikazuje priču sličicu po sličicu; može se preskočiti u svakom trenutku. */
export class Story {
  private panels: Panel[] = [];
  private index = 0;
  private lastLabel = '';
  private done: () => void = () => {};
  private backs = new Map<Panel['scene'], HTMLCanvasElement>();

  constructor(private root: HTMLElement) {
    root.innerHTML = `
      <div class="slicica" data-act="next"></div>
      <p class="natpis" aria-live="polite"></p>
      <div class="redak"><button class="tekst-gumb" data-act="skip">Preskoči priču</button><span class="broj"></span><button class="daska glavna" data-act="next">Dalje</button></div>`;
    addEventListener('resize', () => { if (!root.hidden && this.panels.length) this.fit(); });
  }

  start(panels: Panel[], lastLabel: string, done: () => void) {
    this.panels = panels;
    this.lastLabel = lastLabel;
    this.done = done;
    this.index = 0;
    this.render();
  }
  next() {
    if (++this.index < this.panels.length) this.render();
    else this.finish();
  }
  finish() {
    const done = this.done;
    this.done = () => {};
    done();
  }

  /** Svaki piksel sličice zauzima cijeli broj piksela uređaja kad god stane. */
  private fit() {
    const room = (Math.min(innerWidth * 0.92, innerHeight * 0.68 * (W / H)) * devicePixelRatio) / W;
    const width = (W * (room >= 2 ? Math.floor(room) : room)) / devicePixelRatio;
    this.root.style.setProperty('--sirina', `${width}px`);
    this.root.style.setProperty('--mjera', String(width / W));
  }

  private render() {
    this.fit();
    const p = this.panels[this.index];
    const items: HTMLCanvasElement[] = (p.art ?? []).map((a) => {
      const person = PEOPLE.has(a.name), d = person ? DETAIL : 1;
      return (person ? fineLayer : layer)((g) => {
      const el = source(a.name);
      g.translate(Math.round(a.x * d), Math.round((a.y ?? FLOOR + 1) * d));
      if (a.flip) g.scale(-1, 1);
      g.drawImage(el, -Math.floor(el.width / 2), -el.height);
      });
    });
    const figures: Draw[] = (p.heroes ?? []).map((h) => (g) => { g.translate(Math.round(h.x * DETAIL), Math.round((h.y ?? FLOOR + 1) * DETAIL)); if (h.flip) g.scale(-1, 1); g.scale(1 / HERO_PIXEL, 1 / HERO_PIXEL); drawHero(g, h.hero, h.arms); });
    let back = this.backs.get(p.scene);
    if (!back) this.backs.set(p.scene, (back = layer(BACK[p.scene])));
    const nodes: HTMLElement[] = [back];
    let order = 0;
    const pop = (el: HTMLElement) => {
      el.classList.add('iskoci');
      el.style.setProperty('--n', String(order++));
      nodes.push(el);
    };
    items.forEach(pop);
    figures.forEach((draw) => pop(enlarge(bakeFigure(W * DETAIL, H * DETAIL, draw))));
    if (p.scene === 'more') nodes.push(layer(sea));
    for (const s of p.speech ?? []) {
      const bubble = document.createElement('div');
      bubble.className = 'oblacic';
      bubble.textContent = s.text;
      bubble.style.cssText = `left:${(s.x / W) * 100}%;top:${(s.y / H) * 100}%;width:${(s.w / W) * 100}%;--rep:${s.tail * 100}%`;
      pop(bubble);
    }
    this.root.querySelector('.slicica')!.replaceChildren(...nodes);
    this.root.querySelector('.natpis')!.textContent = p.caption;
    this.root.querySelector('.broj')!.textContent = `${this.index + 1} od ${this.panels.length}`;
    this.root.querySelector('.glavna')!.textContent = this.index === this.panels.length - 1 ? this.lastLabel : 'Dalje';
  }
}
