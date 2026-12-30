import { app } from '../app';
import { COINS } from '../config/economy';
import { themeOf, VILLAGE } from '../config/theme';
import { LEVELS, isOpen, levelInfo, shopIsOpen, worldOf, type LevelInfo } from '../config/worlds';
import { paintBergs } from '../art/north';
import { paintPeaks } from '../art/east';
import { paintAcropolis, paintGroves, paintIslands } from '../art/greece';
import { paintMesas, paintSea } from '../art/america';
import { paintCliffs, paintDowns } from '../art/britain';
import { paintAqueduct, paintCity, paintCypresses } from '../art/rome';
import { Px, dither, hash, pick, smooth } from '../art/px';
import { paintDunes, paintOasis, paintPyramids } from '../art/egypt';
import { canvas, setIcon, source } from '../systems/pixel';
import { paintForest, paintMountains, paintSky } from '../systems/terrain';

const W = 320, H = 118;
/** Karta ima stranice: svaka pokriva jedan dio puta oko svijeta. */
interface Page { name: string; worlds: string[]; paint: (levels: LevelInfo[]) => HTMLCanvasElement }
const PAGES: Page[] = [
  { name: 'Egipat', worlds: ['prolog', 'egipat'], paint: paintEgypt },
  { name: 'Rim', worlds: ['rim'], paint: paintRome },
  { name: 'Britanija', worlds: ['britanija'], paint: paintBritain },
  { name: 'Amerika', worlds: ['amerika'], paint: paintAmerica },
  { name: 'Noć', worlds: ['noc'], paint: paintNight },
  { name: 'Sjever', worlds: ['sjever'], paint: paintNorth },
  { name: 'Grčka', worlds: ['grcka'], paint: paintGreece },
  { name: 'Obrana', worlds: ['obrana'], paint: paintDefense },
  { name: 'Istok', worlds: ['istok'], paint: paintEast },
];
const levelsOf = (page: Page) => LEVELS.filter((l) => page.worlds.includes(worldOf(l.id).id));
const pageOf = (id: string) => PAGES.findIndex((p) => p.worlds.includes(worldOf(id).id));
/** Položaj postaje na slici: put vijuga slijeva nadesno. */
const spot = (i: number, count: number) => ({ x: 20 + (i / (count - 1)) * 280, y: 70 + Math.sin(i * 1.15 + 0.4) * 17 });

/** Karta: put kroz levele, otključani se mogu izabrati, a trgovine stoje uz put. */
export class WorldMap {
  private selected = LEVELS[0].id;
  private page = -1;
  private pictures = new Map<number, HTMLCanvasElement>();

  constructor(private root: HTMLElement) {
    root.innerHTML = `
      <div class="zaglavlje"><h2>Karta</h2><div class="svjetovi" role="group" aria-label="Svijet">${PAGES.map((p, i) => `<button class="daska" data-page="${i}">${p.name}</button>`).join('')}</div><p class="novcanik"><img alt="" /><b></b><span class="samo-citac"> sestercija</span></p></div>
      <div class="put"><div class="platno"></div><div class="postaje"></div></div>
      <div class="opis-levela">
        <div><h3></h3><p class="svijet"></p></div>
        <dl class="rezultat"><div><dt>Sesterciji</dt><dd data-m="coins"></dd></div><div><dt>Amuleti</dt><dd data-m="amulets"></dd></div><div><dt>Najbolje vrijeme</dt><dd data-m="time"></dd></div></dl>
      </div>
      <nav><button class="daska" data-act="title">Naslov</button><button class="daska" data-act="shop">Trgovina</button><button class="daska" data-act="story">Priča</button><button class="daska glavna" data-act="go">Igraj level</button></nav>`;
    root.addEventListener('click', (e) => {
      const page = (e.target as HTMLElement).closest<HTMLElement>('[data-page]')?.dataset.page;
      if (page) {
        // Na otključanoj stranici ponudi zadnji dostupni level, inače prvi.
        const list = levelsOf(PAGES[Number(page)]), { done } = app.progress.data;
        this.selected = ([...list].reverse().find((l) => isOpen(l.id, done)) ?? list[0]).id;
        this.render();
        return;
      }
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-level]')?.dataset.level;
      if (!id) return;
      if (id === this.selected && isOpen(id, app.progress.data.done)) this.root.querySelector<HTMLElement>('[data-act="go"]')!.click();
      else { this.selected = id; this.render(); }
    });
    root.addEventListener('focusin', (e) => {
      const id = (e.target as HTMLElement).dataset.level;
      if (id && id !== this.selected) { this.selected = id; this.render(); }
    });
  }

  get level() { return this.selected; }

  open(select?: string) {
    const { done } = app.progress.data;
    // Ponudi zadnji otključani level.
    this.selected = select ?? [...LEVELS].reverse().find((l) => isOpen(l.id, done))!.id;
    setIcon(this.root.querySelector<HTMLImageElement>('.novcanik img')!, 'sestercij-0', 3);
    this.render();
  }

  private turn(page: number) {
    this.page = page;
    const list = levelsOf(PAGES[page]);
    let picture = this.pictures.get(page);
    if (!picture) this.pictures.set(page, (picture = PAGES[page].paint(list)));
    this.root.querySelector('.platno')!.replaceChildren(picture);
    this.root.querySelector('.postaje')!.innerHTML = list.map((l, i) => {
      const p = spot(i, list.length);
      return `<button class="postaja${l.boss ? ' boss' : ''}" data-level="${l.id}" style="left:${(p.x / W) * 100}%;top:${(p.y / H) * 100}%"><span>${l.mark}</span></button>`;
    }).join('');
    this.root.querySelectorAll<HTMLElement>('[data-page]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.page) === page)));
    // Na uskom zaslonu izabrani svijet uvijek ostane vidljiv.
    this.root.querySelector(`[data-page="${page}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  private render() {
    const page = pageOf(this.selected);
    if (page !== this.page) this.turn(page);
    const { progress } = app, { done } = progress.data, info = levelInfo(this.selected), open = isOpen(info.id, done);
    this.root.querySelector('.novcanik b')!.textContent = String(progress.wallet);
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-level]')) {
      const l = levelInfo(el.dataset.level!), ready = isOpen(l.id, done), finished = l.id in done;
      el.classList.toggle('prijeden', finished);
      el.classList.toggle('zakljucan', !ready);
      el.classList.toggle('izabran', l.id === this.selected);
      el.setAttribute('aria-label', `${l.name}: ${finished ? `prijeđen, amuleti ${progress.amuletsIn(l.id)} od 3` : ready ? 'otključan' : 'zaključan'}`);
      el.dataset.amuleti = l.boss || !finished ? '' : '●'.repeat(progress.amuletsIn(l.id)) + '○'.repeat(3 - progress.amuletsIn(l.id));
    }
    this.root.querySelector('h3')!.textContent = info.boss ? `Boss: ${info.name}` : info.name;
    this.root.querySelector('.svijet')!.textContent = open ? worldOf(info.id).name : 'Zaključano: najprije prijeđi prethodni level.';
    const cell = (name: string, text: string) => { this.root.querySelector(`[data-m="${name}"]`)!.textContent = text; };
    const best = done[info.id];
    cell('coins', info.boss ? 'nema' : `${progress.coinsIn(info.id)} od ${COINS.perLevel}`);
    cell('amulets', info.boss ? 'nema' : `${progress.amuletsIn(info.id)} od ${COINS.amulets}`);
    cell('time', best ? `${Math.floor(best / 60)}:${String(best % 60).padStart(2, '0')}` : '–');
    this.root.querySelector<HTMLButtonElement>('[data-act="go"]')!.disabled = !open;
    this.root.querySelector<HTMLElement>('[data-act="shop"]')!.hidden = !shopIsOpen(done);
  }
}

/** Slika karte: selo lijevo, more, pa Egipat s piramidama i palačom u gradnji. */
function paintEgypt(levels: LevelInfo[]) {
  const c = themeOf('dan'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  g.drawImage(paintPyramids(c), -10, -30);
  g.drawImage(paintDunes(c.forests[0], 5, 26), -30, -12);
  g.drawImage(paintOasis(c.forests[2], 23), -40, -6);
  const river = (x: number) => 97 + Math.sin(x / 34) * 6;
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 44 + smooth(x / 18, 3) * 5;
    if (y < shore) return null;
    if (Math.abs(y - river(x)) < 6) return pick(c.water, 2.4 + (hash(Math.floor(x / 5), y) > 0.8 ? 1.4 : 0) + dither(x, y) * 0.5);
    const green = x < 34 || Math.abs(y - river(x)) < 9 + smooth(x / 6, 8) * 4;
    return pick(green ? VILLAGE.grass : c.grass, (green ? 2.6 : 3) + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.3 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#7a4f45');
  const put = putter(g);
  put('koliba-0', 0, 62, 0.4); put('kotao', 26, 58, 0.34);
  put('palma-0', 66, 60, 0.4); put('obelisk', 128, 58, 0.42); put('palma-1', 176, 60, 0.4); put('kuca-1', 206, 58, 0.4); put('drvenarija', 270, 62, 0.44); put('stup', 300, 60, 0.36);
  el.className = 'sloj';
  return el;
}

/** Utaban put između postaja. */
function trail(g: CanvasRenderingContext2D, count: number, color: string) {
  const path = new Px(W, H);
  for (let i = 0; i + 1 < count; i++) {
    const a = spot(i, count), b = spot(i + 1, count);
    for (let t = 0; t <= 1; t += 0.012) if (Math.floor(t * 9) % 2 === 0) path.rect(Math.round(a.x + (b.x - a.x) * t), Math.round(a.y + (b.y - a.y) * t), 2, 2, color);
  }
  g.drawImage(path.done(), 0, 0);
}
const putter = (g: CanvasRenderingContext2D) => (name: string, x: number, y: number, k: number) => { const s = source(name); g.imageSmoothingEnabled = false; g.drawImage(s, x, y - s.height * k, s.width * k, s.height * k); };

/** Rim: akvadukt i krovovi u daljini, popločan put do arene i Tiber u prvom planu. */
function paintRome(levels: LevelInfo[]) {
  const c = themeOf('rim'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  g.drawImage(paintAqueduct(c), -20, -16);
  g.drawImage(paintCity(c.forests[1], 23), -30, -22);
  g.drawImage(paintCypresses(c.forests[2], 7), -50, -14);
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 47 + smooth(x / 20, 4) * 5;
    if (y < shore) return null;
    if (y > 107 + Math.sin(x / 30) * 3) return pick(c.water, 2.4 + (hash(Math.floor(x / 5), y) > 0.8 ? 1.4 : 0) + dither(x, y) * 0.5);
    return pick(c.grass, 2.7 + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.4 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#f8e8cc');
  const put = putter(g);
  put('rimkuca-0', 28, 58, 0.32); put('cipres-0', 66, 60, 0.3); put('kip', 92, 58, 0.3); put('rimkuca-1', 126, 57, 0.32); put('cipres-1', 172, 60, 0.3); put('stup-lomljen-1', 196, 58, 0.34); put('kula', 226, 60, 0.18); put('kolos', 272, 52, 0.36);
  el.className = 'sloj';
  return el;
}

/** Britanija: od litica na obali, preko polja i kamenog kruga, do sela i carinske luke. */
function paintBritain(levels: LevelInfo[]) {
  const c = themeOf('brit-more'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  g.drawImage(paintCliffs(c), -30, -20);
  g.drawImage(paintDowns(c.forests[0], 5, 30, true), -40, -14);
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 46 + smooth(x / 24, 6) * 6, coast = 22 + Math.sin(y / 7) * 4;
    if (y < shore) return null;
    if (x < coast || Math.hypot(x - 206, (y - 99) * 2.4) < 34 + smooth(x / 9, 2) * 5) return pick(c.water, 2.4 + (hash(Math.floor(x / 5), y) > 0.8 ? 1.4 : 0) + dither(x, y) * 0.5);
    if (x < coast + 5) return pick(c.soil, 5 + dither(x, y));
    return pick(c.grass, 2.4 + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.5 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#f4e2c4');
  const put = putter(g);
  put('brod', 0, 60, 0.3); put('ovca', 58, 57, 0.4); put('trilit', 84, 60, 0.38); put('britkuca-0', 124, 59, 0.32); put('stablo-0', 166, 60, 0.3); put('britkuca-1', 196, 58, 0.32); put('ovca', 240, 58, 0.4); put('gomila', 268, 58, 0.36);
  el.className = 'sloj';
  return el;
}

/** Amerika: more i obala slijeva, zatim šuma, prerija i kanjon, pa snježne planine i tabor. */
function paintAmerica(levels: LevelInfo[]) {
  const c = themeOf('am-obala'), dry = themeOf('am-prerija'), snow = themeOf('am-planina'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  const part = (img: HTMLCanvasElement, x0: number, x1: number, dx: number, dy: number) => { g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, H); g.clip(); g.drawImage(img, dx, dy); g.restore(); };
  part(paintForest(c.forests[0], 30, 20), 50, 180, -20, -14);
  part(paintMesas(themeOf('am-kanjon'), 23, 30), 172, 262, 60, -22);
  part(paintForest(c.forests[1], 37, 24), 250, W, -60, -14);
  part(paintSea(c), 0, 56, 0, -18);
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 47 + smooth(x / 22, 6) * 5, coast = 50 + Math.sin(y / 6) * 5, edge = smooth(y / 9, 3) * 16;
    if (y < shore) return null;
    if (x < coast || Math.abs(y - 92 - Math.sin(x / 13) * 5) < 5 && x > 118 && x < 176) return pick(c.water, 2.4 + (hash(Math.floor(x / 5), y) > 0.8 ? 1.4 : 0) + dither(x, y) * 0.5);
    const ramp = x < 158 + edge ? c.grass : x < 236 + edge ? dry.grass : snow.grass;
    return pick(ramp, 2.5 + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.5 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#7a4f45');
  const put = putter(g);
  put('brod', 4, 60, 0.3); put('jela-0', 74, 60, 0.26); put('duga-kuca', 92, 58, 0.26); put('jela-1', 138, 60, 0.26); put('sator', 176, 58, 0.3); put('kaktus', 214, 60, 0.34); put('jela-0', 262, 60, 0.26); put('sator', 288, 57, 0.28);
  el.className = 'sloj';
  return el;
}

/** Noćni Egipat: pustinja pod mjesecom, piramida u sredini i palača s upaljenim svjetlima. */
function paintNight(levels: LevelInfo[]) {
  const c = themeOf('noc-pustinja'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  const stars = new Px(W, 50);
  for (let i = 0; i < 70; i++) stars.set(Math.floor(hash(i, 3) * W), Math.floor(hash(i, 7) * 40), i % 4 ? '#c8d8f0' : '#ffffff');
  g.drawImage(stars.done(), 0, 0);
  g.drawImage(source('mjesec'), 262, 2);
  g.drawImage(paintPyramids(c), 20, -26);
  g.drawImage(paintDunes(c.forests[0], 5, 26), -30, -10);
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 46 + smooth(x / 18, 3) * 5;
    if (y < shore) return null;
    if (Math.abs(y - 100 - Math.sin(x / 30) * 4) < 4) return pick(c.water, 2.4 + (hash(Math.floor(x / 5), y) > 0.8 ? 1.6 : 0) + dither(x, y) * 0.5);
    return pick(c.grass, 1.5 + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.3 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#ffd27a');
  const put = putter(g);
  put('palma-0', 4, 60, 0.36); put('lav-cuvar', 40, 58, 0.4); put('sarkofag', 90, 60, 0.36); put('baklja', 112, 60, 0.5); put('stup-lotos', 142, 60, 0.3); put('palma-1', 178, 60, 0.36); put('drvenarija', 212, 60, 0.4); put('gradnja-5', 246, 60, 0.4); put('tvrdjava', 278, 60, 0.34);
  el.className = 'sloj';
  return el;
}

/** Sjever: ledeno more slijeva, šuma i vikinško selo, pa planina s tvrđavom. */
function paintNorth(levels: LevelInfo[]) {
  const c = themeOf('sj-obala'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  g.drawImage(paintMountains(c), 0, -28);
  g.drawImage(paintForest(c.forests[1], 37, 20), 40, -12);
  g.save(); g.beginPath(); g.rect(0, 0, 74, H); g.clip(); g.drawImage(paintBergs(c), 0, -26); g.restore();
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 47 + smooth(x / 20, 4) * 5, coast = 62 + Math.sin(y / 6) * 6;
    if (y < shore) return null;
    if (x < coast || Math.abs(y - 99 - Math.sin(x / 18) * 4) < 4 && x > 214) return pick(c.water, 2.6 + (hash(Math.floor(x / 5), y) > 0.78 ? 1.6 : 0) + dither(x, y) * 0.5);
    return pick(c.grass, 3 + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.5 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#6d4640');
  const put = putter(g);
  put('drakkar', 2, 62, 0.3); put('snjezna-jela-0', 78, 60, 0.28); put('snjezna-jela-1', 100, 60, 0.28); put('brvnara', 116, 60, 0.32); put('snjesko', 166, 60, 0.36); put('runski-kamen', 190, 60, 0.36); put('zmaj-stalak', 218, 60, 0.4); put('snjezna-jela-0', 248, 60, 0.28); put('brvnara', 270, 60, 0.36);
  el.className = 'sloj';
  return el;
}

/** Grčka: more s otocima slijeva, maslinici, pa stadion pod velikim hramom. */
function paintGreece(levels: LevelInfo[]) {
  const c = themeOf('gr-obala'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  g.drawImage(paintAcropolis(c), 0, -21);
  g.drawImage(paintGroves(c.forests[1], 5), 40, -6);
  g.save(); g.beginPath(); g.rect(0, 0, 78, H); g.clip(); g.drawImage(paintIslands(c), 0, -24); g.restore();
  const track = themeOf('gr-stadion').grass;
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 47 + smooth(x / 20, 4) * 5, coast = 58 + Math.sin(y / 6) * 6;
    if (y < shore) return null;
    if (x < coast) return pick(c.water, 2.6 + (hash(Math.floor(x / 5), y) > 0.78 ? 1.6 : 0) + dither(x, y) * 0.5);
    const lane = Math.hypot((x - 206) / 62, (y - 97) / 13);
    return pick(lane < 1 && lane > 0.55 ? track : c.grass, 2.6 + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.5 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#a05c44');
  const put = putter(g);
  put('brod', 2, 60, 0.3); put('maslina-0', 68, 60, 0.3); put('maslina-1', 98, 60, 0.3); put('kip-atletika', 132, 58, 0.32); put('bubanj-1', 160, 58, 0.4); put('hramic', 180, 60, 0.32); put('maslina-0', 232, 60, 0.28); put('postolje_pobjede', 266, 58, 0.42);
  el.className = 'sloj';
  return el;
}

/** Druga obrana Britanije: rimska flota pred obalom, jesenska polja, tabor i Temza s mostom. */
function paintDefense(levels: LevelInfo[]) {
  const c = themeOf('obr-polja'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  g.drawImage(paintCliffs(themeOf('obr-obala')), -30, -20);
  g.drawImage(paintDowns(c.forests[0], 5, 30, true), -40, -14);
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 46 + smooth(x / 24, 6) * 6, coast = 46 + Math.sin(y / 7) * 5, river = Math.abs(x - 222 - Math.sin(y / 13) * 9);
    if (y < shore) return null;
    if (x < coast || river < 9) return pick(c.water, 2.4 + (hash(Math.floor(x / 5), y) > 0.8 ? 1.4 : 0) + dither(x, y) * 0.5);
    if (x < coast + 4 || river < 11) return pick(c.soil, 5 + dither(x, y));
    return pick(c.grass, 2.4 + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.6 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#5c3c38');
  const put = putter(g);
  put('galija', -8, 62, 0.3); put('jesen-0', 54, 60, 0.28); put('plast', 82, 58, 0.34); put('trilit', 104, 60, 0.34); put('jesen-1', 138, 60, 0.28); put('sator-rim', 166, 60, 0.34); put('jesen-0', 240, 60, 0.28); put('barikada-5', 264, 60, 0.4); put('britkuca-0', 286, 60, 0.3);
  el.className = 'sloj';
  return el;
}

/** Daleki istok: pustinja, bambus, rižina polja i grad, a na kraju dvor pod planinama. */
function paintEast(levels: LevelInfo[]) {
  const c = themeOf('ist-put'), sand = themeOf('ist-pustinja'), el = canvas(W, H), g = el.getContext('2d')!;
  g.drawImage(paintSky(W, H, c.sky, 60), 0, 0);
  g.drawImage(paintPeaks(c.forests[0], 5, 66), -20, -40);
  g.drawImage(paintPeaks(c.forests[1], 19, 44), -50, -34);
  g.drawImage(new Px(W, H).each((x, y) => {
    const shore = 47 + smooth(x / 20, 4) * 5, edge = 74 + smooth(y / 8, 3) * 18;
    if (y < shore) return null;
    if (x > 138 && x < 196 && y > 84 && (y - 84) % 9 > 2 && Math.abs(x - 167) < 26 - Math.abs(y - 100) * 0.5) return pick(c.water, 2.8 + (hash(Math.floor(x / 4), y) > 0.8 ? 1 : 0) + dither(x, y) * 0.5);
    return pick(x < edge ? sand.grass : c.grass, 2.5 + (smooth(x / 7, Math.floor(y / 3)) - 0.5) * 1.5 + dither(x, y) * 0.5);
  }).done(), 0, 0);
  trail(g, levels.length, '#a83438');
  const put = putter(g);
  put('deva', 22, 58, 0.34); put('bambus-grm-0', 82, 60, 0.28); put('bambus-grm-1', 100, 60, 0.28); put('panda', 122, 58, 0.36); put('lampa-stup', 156, 60, 0.36); put('pagoda', 176, 60, 0.3); put('bor-0', 222, 60, 0.28); put('lav-kameni', 250, 58, 0.34); put('pagoda', 274, 60, 0.36);
  el.className = 'sloj';
  return el;
}
