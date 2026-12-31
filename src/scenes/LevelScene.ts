import Phaser from 'phaser';
import { app } from '../app';
import { CAMERA, HEROES, HERO_PIXEL, PHYSICS, PIXEL, TILE, WATER, type HeroId } from '../config/balance';
import { levelInfo } from '../config/worlds';
import { songFor } from '../config/music';
import { themeOf, type Palette } from '../config/theme';
import { ENEMY_FEET, bakeEnemies, enemyFrame } from '../entities/EnemyView';
import { FrostView } from '../entities/FrostView';
import { EastView } from '../entities/EastView';
import { DefenseView } from '../entities/DefenseView';
import { GamesView } from '../entities/GamesView';
import { NightView } from '../entities/NightView';
import { TrialView } from '../entities/TrialView';
import { HeroView } from '../entities/HeroView';
import { parseLevel, type Level, type LevelObject } from '../systems/level';
import { LAYER, TERRAIN_CHUNK, Terrain, makeBackdrops } from '../systems/terrain';
import { bakeNext, source } from '../systems/pixel';
import { NO_INPUT, World, type GameEvent, type Pickup, type Solid } from '../systems/world';

/** Strip-natpisi pri udarcima. */
const WORDS: Partial<Record<Solid['kind'], string>> = { wall: 'TRAS!', floor: 'BUM!', pot: 'KRC!', vine: 'ŠIC!' };
const SOLID_ART: Record<Solid['kind'], string> = {
  wall: 'zid', floor: 'pod', vine: 'trnje', pot: 'vrc', block: 'kamen', lever: 'poluga', gate: 'vrata', rock: 'stijena',
};
const SHARDS: Partial<Record<Solid['kind'], [string, number[]]>> = {
  wall: ['c-krhotina', [0xdcc8a2, 0x8a7270]], floor: ['c-krhotina', [0xdcc8a2, 0x8a7270]],
  pot: ['c-krhotina', [0xe08a55, 0x83393a, 0xf8c386]], vine: ['c-list', [0x7fb552, 0x2d6b4c, 0xc3db6a]],
};

interface Backdrop { key: string; sprite: Phaser.GameObjects.TileSprite; fx: number; fy: number; y: number }

export class LevelScene extends Phaser.Scene {
  world!: World;
  private level!: Level;
  private heroes!: Record<HeroId, HeroView>;
  private buddy?: HeroView;
  private solidViews = new Map<number, Phaser.GameObjects.Image>();
  private flags = new Map<number, Phaser.GameObjects.Image>();
  private signs: LevelObject[] = [];
  private backdrops: Backdrop[] = [];
  private sky!: Phaser.GameObjects.TileSprite;
  private water!: Phaser.GameObjects.TileSprite;
  private clouds: { img: Phaser.GameObjects.Image; x: number; y: number; f: number }[] = [];
  private bursts = new Map<string, Phaser.GameObjects.Particles.ParticleEmitter>();
  private accumulator = 0;
  private cam = { x: 0, y: 0, ahead: 0 };
  private dustTimer = 0;
  private sparkTimer = 0;
  private wasPushing = false;
  /** Dok traje strip-natpis, junaci šute da se tekstovi ne prekriju. */
  private quietUntil = 0;
  private sun!: Phaser.GameObjects.Image;
  private shadows!: Record<'hero' | 'buddy' | 'druid', Phaser.GameObjects.Image>;
  private enemyShadows = new Map<number, Phaser.GameObjects.Image>();
  private pickupViews = new Map<number, { img: Phaser.GameObjects.Image; glow?: Phaser.GameObjects.Image }>();
  private aura!: Phaser.GameObjects.Image;
  /** Likovi uz cilj levela. */
  private people: { name: string; x: number; feet: number; flip: boolean }[] = [];
  private theme!: Palette;
  private terrain!: Terrain;
  private platformViews = new Map<number, Phaser.GameObjects.Image>();
  private machine?: Phaser.GameObjects.Image;
  private stones: Phaser.GameObjects.Image[] = [];
  private marks: Phaser.GameObjects.Image[] = [];
  private streaks: { img: Phaser.GameObjects.Image; x: number; y: number; v: number }[] = [];
  private dust2?: Phaser.GameObjects.Rectangle;
  private gust = 0;
  private moon?: Phaser.GameObjects.Image;
  private stars: Phaser.GameObjects.Image[] = [];
  private pows: Phaser.GameObjects.Image[] = [];
  private shaking = { left: 0, time: 1, power: 0 };
  private motes: { img: Phaser.GameObjects.Image; seed: number; x: number; y: number }[] = [];
  private talks: LevelObject[] = [];
  private talk: { hero: string; text: string; left: number } | null = null;

  constructor() { super('level'); }

  create() {
    // Scena se ponovno koristi kod "Igraj ispočetka".
    this.enemyShadows.clear(); this.pickupViews.clear();
    this.solidViews.clear(); this.flags.clear(); this.bursts.clear();
    this.stars = []; this.moon = undefined;
    this.backdrops = []; this.clouds = []; this.motes = []; this.pows = []; this.accumulator = 0; this.buddy = undefined;

    this.people = []; this.platformViews.clear(); this.stones = []; this.marks = []; this.streaks = []; this.machine = undefined; this.dust2 = undefined; this.gust = 0;
    this.level = parseLevel(this.cache.json.get(app.level));
    this.theme = themeOf(this.level.theme);
    app.ui.setBoss(null);
    app.audio.playSong(app.mode === 'title' ? 'naslov' : songFor(this.level.theme));
    app.ui.curtain(false);
    this.world = new World(this.level, app.progress.loadout, app.progress.collected(app.level));
    this.world.seed = 1 + Math.floor(Math.random() * 2147483000);
    bakeEnemies(new Set(this.world.enemies.list.map((e) => e.kind)), this.level.world === 8 ? 'jez' : ({ britanija: 'jazavac', amerika: 'rakun', grobnica: 'skorpion', sjever: 'lisica', grcka: 'kornjaca', istok: 'rakovica' } as const)[this.theme.set as 'britanija'] ?? 'skarabej');
    this.signs = this.level.objects.filter((o) => o.kind === 'sign');
    this.talks = this.level.objects.filter((o) => o.kind === 'talk');
    this.talk = null;
    this.quietUntil = 0;
    app.ui.talk(null);
    this.buildBackground();
    this.terrain = new Terrain(this, this.level, this.theme, app.level);
    this.shocks = []; this.quakes = []; this.plateViews = []; this.lastPost = -99; this.lastBig = -99; this.vines = [];
    this.buildDecor();
    this.buildObjects();
    this.buildLianas();
    this.buildProps();
    this.trials = new TrialView(this, this.world, this.theme);
    this.nightView = new NightView(this, this.world);
    this.frostView = new FrostView(this, this.world);
    this.gamesView = new GamesView(this, this.world);
    this.eastView = new EastView(this, this.world);
    this.defenseView = new DefenseView(this, this.world, Boolean(this.theme.rain));
    if (this.level.clean && app.mode === 'playing') app.ui.toast('Natjecanje: čarobni napitak je zabranjen!');
    app.ui.setRule(null);
    this.heroes = { xiretsa: new HeroView('xiretsa'), xilebo: new HeroView('xilebo') };
    if (app.mode === 'title') {
      this.buddy = new HeroView('xilebo');
    }
    const shadow = () => this.art('sjena', 0, 0, 3, 0.5, 0.5).setAlpha(0);
    this.shadows = { hero: shadow(), buddy: shadow(), druid: shadow() };
    for (const e of this.world.enemies.list) this.enemyShadows.set(e.id, shadow());
    this.aura = this.art('sjaj-topli', 0, 0, 9, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    this.snapCamera();
    app.ui.setHero(this.world.player.hero);
    app.ui.setHearts(this.world.player.hearts, this.world.loadout.hearts);
    app.ui.setPotion(0);
    app.ui.setPurse();
    app.ui.ready();
  }

  // ---------- gradnja prizora ----------

  private art(name: string, x: number, y: number, depth: number, ox = 0.5, oy = 1) {
    return this.add.image(x, y, name).setScale(PIXEL).setOrigin(ox, oy).setDepth(depth);
  }

  private buildBackground() {
    const layers = makeBackdrops(this, this.theme), { sun } = this.theme;
    this.sky = this.add.tileSprite(0, 0, 16, 300, `${this.theme.name}:nebo`).setOrigin(0).setScale(PIXEL).setScrollFactor(0).setDepth(-100);
    this.sun = this.add.image(0, 0, 'sjaj-sunca').setScale(PIXEL).setScrollFactor(0).setDepth(-96).setBlendMode(Phaser.BlendModes.ADD).setTint(sun.tint).setAlpha(sun.alpha).setScale(PIXEL * (sun.night ? 0.6 : 1));
    if (sun.night) {
      this.moon = this.art('mjesec', 0, 0, -95.5, 0.5, 0.5).setScrollFactor(0);
      for (let i = 0; i < 70; i++) this.stars.push(this.art('c-iskra', 0, 0, -97, 0.5, 0.5).setScrollFactor(0).setAlpha(0.25 + ((i * 37) % 70) / 100));
    }
    for (let i = 0; i < (this.theme.indoor ? 0 : 7); i++) {
      const img = this.art(`oblak-${i % 3}`, 0, 0, -95, 0.5, 0.5).setScrollFactor(0);
      img.setFlipX(i % 2 === 1).setTint(this.theme.clouds);
      this.clouds.push({ img, x: i * 330, y: 50 + ((i * 97) % 190), f: 0.03 + (i % 3) * 0.02 });
    }
    const layer = (key: string, fx: number, fy: number, y: number, depth: number) =>
      this.backdrops.push({ sprite: this.add.tileSprite(0, 0, LAYER.w, LAYER.h, key).setOrigin(0).setScale(PIXEL).setScrollFactor(0).setDepth(depth), key, fx, fy, y });
    layers.forEach((l, i) => layer(l.key, l.fx, l.fy, l.y, -90 + i * 5));
    this.fog = [];
    if (this.level.fog) this.buildFog();
    if (this.level.wind) this.buildStorm();
    this.water = this.add.tileSprite(0, this.level.height - WATER.depth, Math.ceil(this.level.width / PIXEL), 85, `${this.theme.name}:voda`).setOrigin(0).setScale(PIXEL).setDepth(-20);
    // Pelud koja lebdi na jutarnjem svjetlu
    for (let i = 0; i < 26; i++) {
      const img = this.add.image(0, 0, 'c-iskra').setScale(PIXEL).setScrollFactor(0).setDepth(24).setTint(0xffe9a8).setBlendMode(Phaser.BlendModes.ADD);
      this.motes.push({ img, seed: i * 1.7, x: i * 211, y: (i * 137) % 700 });
    }
  }

  /** Toplo svjetlo koje blago titra. */
  private light(x: number, y: number, size: number, depth: number) {
    const img = this.art('sjaj-topli', x, y, depth, 0.5, 0.5).setScale(PIXEL * size).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
    this.tweens.add({ targets: img, alpha: 0.42, duration: 520 + (x % 260), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  private buildDecor() {
    const { cols, rows, cells, back, objects } = this.level;
    const filled = (x: number, y: number) => cells[y * cols + x] === 1 || cells[y * cols + x] === 2;
    const loose = new Set(['coin', 'amulet', 'potion', 'enemy', 'talk']);
    const busy = (x: number) => objects.some((o) => !loose.has(o.kind) && o.x / TILE < x + 1.6 && (o.x + o.w) / TILE > x - 0.6);
    for (let x = 1; x < cols - 1; x++) {
      let y = 0;
      while (y < rows && !filled(x, y)) y++;
      if (y >= rows || !filled(x - 1, y) || !filled(x + 1, y)) continue;
      // Preskoči stupce iznad prolaza da stablo ne bi stajalo na uskom luku.
      const overCave = back.some((c, i) => c && i % cols === x);
      const n = Math.abs(Math.sin(x * 91.7)) % 1;
      const px = (x + 0.5) * TILE, py = y * TILE + 4;
      if (this.theme.set === 'egipat') { this.egyptDecor(x, n, px, py, overCave || busy(x)); continue; }
      if (this.theme.set === 'istok') { if (!overCave && !busy(x)) this.eastDecor(x, n, px, py); continue; }
      if (this.theme.set === 'grcka') { if (!overCave && !busy(x)) this.greeceDecor(x, n, px, py); continue; }
      if (this.theme.set === 'sjever') { if (!overCave && !busy(x)) this.northDecor(x, n, px, py); continue; }
      if (this.theme.set === 'grobnica') { if (!overCave && !busy(x)) this.tombDecor(x, n, px, py); continue; }
      if (this.theme.set === 'amerika') { if (!overCave && !busy(x)) this.americaDecor(x, n, px, py); continue; }
      if (this.level.world === 8 && this.theme.set === 'britanija') { if (!overCave && !busy(x)) this.fallDecor(x, n, px, py); continue; }
      if (this.theme.set === 'britanija') { if (!overCave && !busy(x)) this.britainDecor(x, n, px, py); continue; }
      if (this.theme.set === 'rim') { if (!overCave && !busy(x)) this.romeDecor(x, n, px, py); continue; }
      if (n > 0.8 && !overCave && !busy(x)) this.sway(this.art(`stablo-${x % 3}`, px, py + 6, -15), n, 0.007);
      else if (n > 0.62 && !busy(x)) this.sway(this.art(`grm-${x % 2}`, px, py + 3, -14), n, 0.012);
      else if (n > 0.3 && n < 0.5) this.sway(this.art(`cvijet-${x % 3}`, px + n * 20, py, -13), n, 0.1);
    }
  }

  private egyptDecor(x: number, n: number, px: number, py: number, taken: boolean) {
    if (taken) return;
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE);
    // Široki predmeti traže ravno tlo s obje strane.
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    const t = this.theme.name, wood = t === 'dan' || t === 'sumrak' || t === 'noc';
    if (n > 0.8) {
      const big = !flat ? 'palma' : t === 'trznica' ? 'stand' : wood && x % 2 ? 'drvenarija' : x % 5 === 0 ? 'obelisk' : 'palma';
      if (big === 'palma') this.sway(put(`palma-${x % 3}`, 5, -15), n, 0.01);
      else if (big === 'stand') put(`stand-${x % 2}`, 3, -14);
      else put(big, 3, -16);
    } else if (n > 0.7) { if (t === 'nil') this.sway(put(`trska-${x % 2}`, 3, -13), n, 0.03); else if (flat && x % 3 === 0) put('macka', 3, -14); }
    else if (n > 0.6 && flat && t !== 'oluja') put(`kuca-${x % 2}`, 4, -17);
    else if (n > 0.52 && t === 'nil') this.sway(put(`palma-${x % 3}`, 5, -15), n, 0.01);
  }

  private romeDecor(x: number, n: number, px: number, py: number) {
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE);
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    if (this.theme.indoor) {
      if (n > 0.86) put(`stup-lomljen-${x % 2}`, 3, -14);
      else if (n > 0.72) put('amfore', 3, -13);
      else if (n > 0.66 && flat) put('kip', 3, -14);
      return;
    }
    if (n > 0.82) this.sway(put(`cipres-${x % 2}`, 4, -15), n, 0.006);
    else if (n > 0.74 && flat) put('kip', 3, -14);
    else if (n > 0.62 && flat) put(`rimkuca-${x % 2}`, 4, -17);
    else if (n > 0.54) put(x % 2 ? 'amfore' : `stup-lomljen-${x % 3 ? 0 : 1}`, 3, -13);
  }

  private northDecor(x: number, n: number, px: number, py: number) {
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE), v = this.theme.view;
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    const lone = (name: string, depth: number, gap: number) => { if (x - this.lastBig < gap) return; this.lastBig = x; put(name, 3, depth); };
    if (this.theme.indoor) { if (n > 0.8) lone('runski-kamen', -14, 14); return; }
    if (n > 0.88 && flat) lone(v === 'selo' ? 'brvnara' : v === 'more' || v === 'obala' ? 'drakkar' : 'runski-kamen', -17, v === 'selo' ? 12 : 24);
    else if (n > 0.7 && v !== 'more') this.sway(put(`snjezna-jela-${x % 2}`, 5, -15), n, 0.005);
    else if (n > 0.66) lone('snjesko', -13, 20);
    else if (n > 0.6) lone('runski-kamen', -14, 16);
  }

  private greeceDecor(x: number, n: number, px: number, py: number) {
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE), v = this.theme.view;
    // Ništa u jamama s pijeskom i na dnu bazena.
    if (this.world.games.pools.some((o) => px > o.x && px < o.x + o.w) || this.world.games.boards.some((o) => px > o.x + o.w && px < o.x + o.w + TILE * 10)) return;
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    const lone = (name: string, depth: number, gap: number) => { if (x - this.lastBig < gap) return; this.lastBig = x; put(name, 3, depth); };
    if (this.theme.indoor) { if (n > 0.8) lone('stup-dorski', -15, 11); else if (n > 0.7) lone(x % 2 ? 'kip-atletika' : 'vaza', -13, 9); return; }
    if (n > 0.88 && flat) lone('hramic', -17, 30);
    else if (n > 0.7 && v !== 'stadion') this.sway(put(`maslina-${x % 2}`, 5, -15), n, 0.005);
    else if (n > 0.78) lone('kip-atletika', -14, 16);
    else if (n > 0.64) lone('vaza', -13, 12);
    else if (n > 0.4 && this.theme.blades > 0.5) this.sway(put(`cvijet-${x % 3}`, 0, -13), n, 0.1);
  }

  /** Jesenska Britanija. */
  private fallDecor(x: number, n: number, px: number, py: number) {
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE), t = this.theme.name, city = this.theme.view === 'grad';
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    const lone = (name: string, depth: number, gap: number) => { if (x - this.lastBig < gap) return; this.lastBig = x; put(name, 4, depth); };
    if (n > 0.88 && flat) lone(t === 'obr-tabor' ? 'sator-rim' : t === 'obr-krug' ? 'trilit' : `britkuca-${x % 2}`, -17, 18);
    else if (n > 0.72) { if (city) lone('sanduci', -13, 12); else this.sway(put(`jesen-${x % 2}`, 6, -15), n, 0.006); }
    else if (n > 0.66) lone(city ? 'stup-drveni' : 'plast', -14, 16);
    else if (n > 0.6 && !city) lone(t === 'obr-krug' ? 'ovca' : 'strasilo', -13, 22);
    else if (n > 0.36 && this.theme.blades > 0.5) this.sway(put(`cvijet-${x % 3}`, 0, -13), n, 0.1);
  }

  private eastDecor(x: number, n: number, px: number, py: number) {
    if (this.world.games.pools.some((o) => px > o.x && px < o.x + o.w)) return;
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE), v = this.theme.view;
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    const lone = (name: string, depth: number, gap: number) => { if (x - this.lastBig < gap) return; this.lastBig = x; put(name, 4, depth); };
    if (this.theme.indoor) { if (n > 0.8) lone('lav-kameni', -14, 14); else if (n > 0.7) lone('lampa-stup', -13, 16); return; }
    if (v === 'pustinja') { if (n > 0.86 && flat) lone('deva', -13, 24); else if (n > 0.74) lone('bor-0', -15, 14); return; }
    if (n > 0.9 && flat && v !== 'suma') lone('pagoda', -17, 30);
    else if (n > 0.7) { if (v === 'grad') lone('lampa-stup', -14, 14); else if (v === 'suma') this.sway(put(`bambus-grm-${x % 2}`, 5, -15), n, 0.008); else lone(x % 3 ? `bor-${x % 2}` : 'bambus-grm-0', -15, 6); }
    else if (n > 0.65 && v === 'suma') lone('panda', -13, 34);
    else if (n > 0.62) lone('lav-kameni', -14, 22);
    else if (n > 0.36 && this.theme.blades > 0.5) this.sway(put(`cvijet-${x % 3}`, 0, -13), n, 0.1);
  }

  private tombDecor(x: number, n: number, px: number, py: number) {
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE);
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    // Veliki predmeti stoje pojedinačno, nikad u paru.
    const lone = (name: string, depth: number, gap = 9) => { if (x - this.lastBig < gap) return; this.lastBig = x; put(name, 3, depth); };
    if (this.theme.indoor) {
      if (n > 0.86) lone('stup-lotos', -15);
      else if (n > 0.76) lone('sarkofag', -14);
      else if (n > 0.68 && flat) put('lav-cuvar', 3, -14);
      else if (n > 0.6) lone('amfore', -13, 5);
      return;
    }
    if (n > 0.86) this.sway(put(`palma-${x % 3}`, 5, -15), n, 0.01);
    else if (n > 0.78 && flat) lone(this.theme.name === 'noc-pustinja' ? 'lav-cuvar' : 'drvenarija', -16, 14);
    else if (n > 0.7 && flat) lone(x % 2 ? 'obelisk' : 'stup-lotos', -15, 12);
  }

  private lastBig = -99;
  private americaDecor(x: number, n: number, px: number, py: number) {
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE), v = this.theme.view;
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    // Kuće i šatori rijetko, da svaki nešto znači.
    const big = (name: string) => { if (x - this.lastBig < 26) return; this.lastBig = x; put(name, 4, -17); };
    if (v === 'brod') {
      // Na palubi svaki teret stoji zasebno, nikad u paru.
      if (n > 0.78 && x - this.lastBig >= 9) { this.lastBig = x; put(n > 0.88 ? 'sanduci' : 'uzad', 3, -13); }
      return;
    }
    if (n > 0.86 && flat) big(v === 'prerija' || v === 'kanjon' ? 'sator' : 'duga-kuca');
    else if (n > 0.72) { if (v === 'kanjon') put('kaktus', 3, -14); else if (v === 'prerija') this.sway(put(`grm-${x % 2}`, 3, -14), n, 0.012); else this.sway(put(v === 'suma' && x % 3 === 0 ? 'stablo-0' : `jela-${x % 2}`, 5, -15), n, 0.006); }
    else if (n > 0.66 && flat && v === 'suma') put(x % 2 ? 'kanu' : 'susena-riba', 3, -13);
    else if (n > 0.5 && v !== 'kanjon') this.sway(put(`grm-${x % 2}`, 3, -14), n, 0.012);
    else if (n > 0.36 && this.theme.blades > 0.5) this.sway(put(`cvijet-${x % 3}`, 0, -13), n, 0.1);
  }
  /** Stablo ili jarbol uz svaku lijanu, i samo uže koje se okreće oko grane. */
  private buildLianas() {
    const ship = this.theme.view === 'brod';
    for (const l of this.world.lianas.list) {
      this.add.image(l.x, l.y, ship ? 'jarbol' : 'veliko-stablo').setOrigin(0.5, 32 / 250).setScale(PIXEL).setDepth(-16).setTint(this.theme.light);
      this.pole(ship ? 'jarbol-dolje' : 'deblo-dolje', l.x + (ship ? 20.5 : 29.5) * PIXEL, l.y + 217 * PIXEL, -16, this.theme.light);
      this.vines.push(this.add.image(l.x, l.y, ship ? 'uze' : 'lijana').setOrigin(0.5, 0).setScale(PIXEL, l.length / 128).setDepth(1.9));
    }
  }
  private vines: Phaser.GameObjects.Image[] = [];
  /** Stup od zadane točke do prvog tla ispod nje, a iznad provalije sve do dna; pod vodom potamni. */
  private pole(key: string, x: number, y: number, depth: number, tint = this.theme.light, minimum = 0) {
    const { cells, cols, rows, height } = this.level, tx = Math.floor(x / TILE);
    let ty = Math.max(0, Math.floor((y + 2) / TILE));
    while (ty < rows && cells[ty * cols + tx] !== 1) ty++;
    const end = ty < rows ? ty * TILE + 6 : height, surface = Math.min(end, height - WATER.depth + 14);
    if (end - y < minimum) return;
    const part = (from: number, to: number, color: number) => { if (to > from) this.add.tileSprite(x, from, source(key).width, Math.ceil((to - from) / PIXEL), key).setOrigin(0.5, 0).setScale(PIXEL).setDepth(depth).setTint(color).setTilePosition(0, Math.round((from - y) / PIXEL)); };
    part(y, Math.max(y, surface), tint);
    part(Math.max(y, surface), end, Phaser.Display.Color.HexStringToColor(this.theme.water[3]).color);
  }
  /** Podupirači ispod bambusa, tendi, dasaka, zvona, zrcala i kristala: ništa drveno ne visi u zraku. */
  private buildProps() {
    const deep = TILE * 1.6;
    for (const s of this.world.east.stalks) this.pole('bambus-clan', s.x, s.y - 4, 1.55, 0xffffff);
    for (const f of this.world.platforms.list) {
      if (f.kind !== 'tenda' && f.kind !== 'trosna' && (f.kind !== 'zvono' || this.theme.set === 'sjever')) continue;
      for (const side of [16, f.w - 16]) this.pole('podupirac', f.x + side, f.y + (f.kind === 'tenda' ? 60 : 14), -0.7, this.theme.light, deep);
    }
    for (const o of [...this.world.traps.mirrors, ...this.world.traps.crystals]) this.pole('podupirac', o.x + o.w / 2, o.y + o.h + 6, -0.7, this.theme.light, TILE);
    for (const o of this.world.games.targets) this.pole('podupirac', o.x + o.w / 2, o.homeY - Math.abs(o.sway) + o.h / 2, -0.7, this.theme.light);
  }

  private britainDecor(x: number, n: number, px: number, py: number) {
    const put = (name: string, dy: number, depth: number) => this.art(name, px, py + dy, depth).setTint(this.theme.light);
    const { cells, cols } = this.level, row = Math.round((py - 4) / TILE), { view } = this.theme;
    const flat = [-2, -1, 1, 2].every((d) => cells[row * cols + x + d] && !cells[(row - 1) * cols + x + d]);
    if (this.theme.indoor) {
      if (n > 0.84) put('sanduci', 3, -13);
      else if (n > 0.74) this.post(x, put);
      else if (n > 0.68) put('amfore', 3, -13);
      return;
    }
    if (n > 0.86) { if (view === 'grad') this.post(x, put); else this.sway(put(`stablo-${x % 2 ? 0 : 2}`, 6, -15), n, 0.007); }
    else if (n > 0.76 && flat) put(view === 'grad' || view === 'selo' ? `britkuca-${x % 2}` : x % 2 ? 'trilit' : 'britkuca-0', 4, -17);
    else if (n > 0.66) put(view === 'grad' ? 'sanduci' : 'ovca', 3, -13);
    else if (n > 0.5) this.sway(put(`grm-${x % 2}`, 3, -14), n, 0.012);
    else if (n > 0.36 && this.theme.blades > 0.5) this.sway(put(`cvijet-${x % 3}`, 0, -13), n, 0.1);
  }
  /** Drveni stup: nikad dva blizu, barem 22 pločice razmaka. */
  private post(x: number, put: (name: string, dy: number, depth: number) => void) {
    if (x - this.lastPost < 22) return;
    this.lastPost = x;
    put('stup-drveni', 3, -13);
  }
  private lastPost = -99;
  /** Niski pramenovi magle koji polako plove. */
  private buildFog() {
    for (let i = 0; i < 3; i++) this.fog.push(this.add.tileSprite(0, 0, 16, 96, 'magla').setOrigin(0).setScale(PIXEL * (1.6 + i * 0.5)).setScrollFactor(0).setDepth(21 + i * 0.1).setAlpha(0.8));
  }
  private moveFog(left: number, top: number, w: number, h: number, camLeft: number) {
    this.fog.forEach((f, i) => {
      const scale = PIXEL * (1.6 + i * 0.5);
      f.setPosition(left, top + h * (0.18 + i * 0.22)).setSize(Math.ceil(w / scale), 96);
      f.tilePositionX = Math.round((camLeft * (0.5 + i * 0.25) + this.time.now * (0.012 + i * 0.008)) / scale);
    });
  }

  private buildStorm() {
    for (let i = 0; i < 54; i++) {
      const img = this.add.image(0, 0, 'c-iskra').setScrollFactor(0).setDepth(23).setTint(i % 3 ? 0xfde7b2 : 0xc4935f).setScale(PIXEL * (8 + (i % 5) * 7), PIXEL);
      this.streaks.push({ img, x: i * 173, y: (i * 97) % 760, v: 900 + (i % 7) * 140 });
    }
    this.dust2 = this.add.rectangle(0, 0, 10, 10, 0xd0a064).setScrollFactor(0).setDepth(22).setOrigin(0).setAlpha(0);
  }
  /** Crte pijeska pojačaju se već u najavi, da se nalet vidi prije nego što gurne. */
  private moveStorm(dt: number, left: number, top: number, w: number, h: number) {
    if (!this.dust2) return;
    const { phase } = this.world.gale, goal = phase === 'gust' ? 1 : phase === 'warn' ? 0.45 : 0.1;
    this.gust += (goal - this.gust) * (1 - Math.exp(-dt * 4));
    this.dust2.setPosition(left, top).setSize(w, h).setAlpha(this.gust * 0.3);
    const span = w + 300, dir = Math.sign(this.level.wind);
    for (const s of this.streaks) {
      s.x += dir * s.v * dt * (0.25 + this.gust);
      s.img.setPosition(left - 150 + (((s.x % span) + span) % span), top + (s.y % h)).setAlpha(this.gust * 0.75);
    }
  }

  /** Povjetarac: biljke se jedva primjetno njišu. */
  private sway(img: Phaser.GameObjects.Image, seed: number, angle: number) {
    const duration = 1800 + seed * 900;
    this.tweens.add({ targets: img, rotation: { from: -angle, to: angle }, duration, yoyo: true, repeat: -1, ease: 'Sine.inOut', delay: seed * 700 });
  }

  /** Strip-natpis u zvjezdastom oblaku. */
  private pow(word: string, x: number, y: number) {
    this.quietUntil = this.time.now + 700;
    const img = this.add.image(x, y, `pow:${word}`).setVisible(false).setScale(PIXEL * 0.3);
    this.pows.push(img); // crta ga finiji sloj, da ostane ispred likova
    this.tweens.chain({
      targets: img,
      tweens: [
        { scale: PIXEL, duration: 160, ease: 'Back.out' },
        { y: y - 15, duration: 420 },
        { scaleY: 0, duration: 90, onComplete: () => { this.pows = this.pows.filter((p) => p !== img); img.destroy(); } },
      ],
    });
  }

  private buildObjects() {
    for (const o of this.level.objects) {
      const cx = o.x + o.w / 2, floor = o.y + o.h;
      if (o.kind === 'hut') {
        this.art(`koliba-${o.props.izgled ?? 0}`, cx, floor + 4, -11);
        this.light(cx + 55, floor - 45, 0.55, -10.5);
      }
      if (o.kind === 'sign') this.art('putokaz', cx, floor + 2, -9);
      if (o.kind === 'checkpoint') this.flags.set(o.id, this.art('stijeg', cx, floor + 2, -9, 5 / 30).setTint(0x9a9cb4));
      if (o.kind === 'goal') {
        if (this.theme.set === 'egipat' || this.theme.set === 'grobnica') {
          this.art('stol-nacrti', cx, floor + 3, 1);
          this.people.push({ name: 'nacrtis', x: cx + 100, feet: floor + 2, flip: true });
          if (levelInfo(app.level).boss) this.people.push({ name: 'kleopatra', x: cx + 190, feet: floor + 2, flip: true });
          continue;
        }
        if (this.theme.set === 'sjever') {
          this.art('lomaca', cx, floor + 3, 1);
          this.light(cx, floor - 50, 1.5, 0.9);
          this.people.push({ name: 'sigrun', x: cx + 104, feet: floor + 2, flip: true });
          if (levelInfo(app.level).boss) this.people.push({ name: 'drhtimir', x: cx + 184, feet: floor + 2, flip: true });
          continue;
        }
        if (this.level.world === 8) {
          this.art('stol-gostionica', cx, floor + 3, 1);
          // Od broda nadalje uz cilj stoji i spašeni Keksimir.
          this.people.push({ name: 'cajomir', x: cx + 108, feet: floor + 2, flip: true });
          if (Number(app.level.split('-')[1]) >= 7) this.people.push({ name: 'keksimir', x: cx + 184, feet: floor + 2, flip: true });
          continue;
        }
        if (this.theme.set === 'istok') {
          this.art('carski-stol', cx, floor + 3, 1);
          this.people.push({ name: 'lian', x: cx + 108, feet: floor + 2, flip: true });
          if (levelInfo(app.level).boss || app.level === '9-9') this.people.push({ name: 'carica', x: cx + 196, feet: floor + 2, flip: true });
          continue;
        }
        if (this.theme.set === 'grcka') {
          this.art('postolje_pobjede', cx, floor + 3, 1);
          this.people.push({ name: 'kasnokles', x: cx + 112, feet: floor + 2, flip: true });
          if (levelInfo(app.level).boss) this.people.push({ name: 'talija', x: cx + 196, feet: floor + 2, flip: true });
          continue;
        }
        if (this.theme.set === 'amerika') {
          const boss = levelInfo(app.level).boss;
          this.art('kameni-znak', cx, floor + 3, 1);
          this.people.push({ name: 'vodicica', x: cx + 104, feet: floor + 2, flip: true });
          if (boss) this.people.push({ name: 'druid', x: cx + 190, feet: floor + 2, flip: true });
          continue;
        }
        if (this.theme.set === 'britanija') {
          this.art('stol-gostionica', cx, floor + 3, 1);
          this.people.push({ name: 'cajomir', x: cx + 108, feet: floor + 2, flip: true });
          continue;
        }
        if (this.theme.set === 'rim') {
          this.art('stol-pobjede', cx, floor + 3, 1);
          this.people.push({ name: 'pisar', x: cx + 104, feet: floor + 2, flip: true });
          if (levelInfo(app.level).boss) this.people.push({ name: 'cezar', x: cx + 196, feet: floor + 2, flip: true });
          continue;
        }
        this.art('kotao', cx, floor + 3, 1);
        this.light(cx, floor - 60, 1.5, 0.9);
        this.people.push({ name: 'druid', x: cx + 112, feet: floor + 2, flip: true });
        this.add.particles(cx, floor - 92, 'c-prasina', {
          x: { min: -34, max: 34 }, speedY: { min: -70, max: -30 }, speedX: { min: -12, max: 12 }, lifespan: 1300,
          scale: { start: 1, end: 2.4 }, alpha: { start: 0.8, end: 0 }, tint: [0xffd84a, 0xfff0a8], frequency: 160,
        }).setDepth(0.5);
      }
    }
    this.hangLanterns();
    for (const o of this.level.objects) if (o.kind === 'plate') this.art('postolje', o.x + o.w / 2, o.y + o.h + 5, 1.5);
    for (const f of this.world.platforms.list) {
      if (f.kind === 'krokodil' || f.kind === 'most') continue; // crta ga finiji sloj, kao i druge likove
      const key = f.kind === 'skela' && f.w < 180 ? 'skela-uska' : f.kind === 'zvono' ? this.bellArt(false) : f.kind === 'taiko' ? 'taiko-0' : f.kind === 'voznja' && f.y1 < f.y0 ? 'raketa' : f.kind === 'voznja' ? (f.w < 180 ? 'splav' : 'skela') : f.kind === 'tenda' ? (f.w < 160 ? 'tenda-uska-0' : 'tenda-0') : f.kind;
      // Raketa stoji u svojoj jami, iza ruba zida.
      this.platformViews.set(f.id, this.art(key, f.x + f.w / 2, f.y, key === 'raketa' ? -0.5 : 1.8, 0.5, key.startsWith('skela') ? 58 / 68 : 0));
    }
    if (this.world.boss) this.machine = this.art({ kolos: 'kolos', stroj: 'stroj', carinik: 'gomila', kapetan: 'c-iskra', tvrdjava: 'tvrdjava', ledobrad: 'c-iskra', varalica: 'c-iskra', galija: 'galija', dvojac: 'c-iskra' }[this.world.boss.kind], 0, 0, 4, 0.5, 1);
    for (const k of this.world.pickups) this.addPickup(k);
    for (const s of this.world.solids) {
      const depth = s.kind === 'pot' || s.kind === 'block' || s.kind === 'lever' ? 2 : -10;
      const img = this.add.image(0, 0, SOLID_ART[s.kind]).setOrigin(0.5, 1).setDepth(depth).setScale(PIXEL);
      img.setPosition(s.x + s.w / 2, s.y + s.h);
      this.solidViews.set(s.id, img);
    }
  }

  private addPickup(k: Pickup) {
      const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
      const img = this.art(k.kind === 'coin' ? 'sestercij-0' : k.kind === 'amulet' ? 'amulet' : k.kind === 'kljuc' ? 'kljuc' : 'bocica', cx, cy, 2.5, 0.5, 0.5);
      const glow = k.kind === 'coin' ? undefined : this.art('sjaj-topli', cx, cy, 2.4, 0.5, 0.5).setScale(PIXEL * 0.7).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.7);
      // Već skupljeni ostaju kao blijedi trag, da se vidi što još nedostaje.
      if (k.taken) { img.setAlpha(0.22); glow?.destroy(); return; }
      this.pickupViews.set(k.id, { img, glow });
  }

  /** Svjetiljka na stropu svakog prolaza, a u dužoj špilji svakih nekoliko koraka. */
  private hangLanterns() {
    const { cols, rows, back, cells } = this.level;
    const cave = (x: number, y: number) => back[y * cols + x] === 4 && !cells[y * cols + x];
    for (let y = 1; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!cave(x, y) || cave(x - 1, y) || !cells[(y - 1) * cols + x]) continue;
        let end = x;
        while (cave(end + 1, y)) end++;
        if (!cave(x, y + 1)) continue; // u niskom tunelu nema mjesta
        const n = Math.max(1, Math.round((end - x) / 6));
        for (let i = 0; i < n; i++) {
          const lx = (x + ((end - x + 1) * (i + 0.5)) / n) * TILE + (n === 1 ? TILE * 0.9 : 0), ly = y * TILE;
          this.art('svjetiljka', lx, ly, -9.5, 0.5, 0);
          this.light(lx, ly + 32, 1.1, -9.4);
        }
      }
    }
  }

  private burst(key: string, x: number, y: number, count: number, tint: number[], opts: Partial<{ speed: number; gravity: number; scale: number; life: number }> = {}) {
    const id = `${key}-${tint.join()}`;
    let e = this.bursts.get(id);
    if (!e) {
      const { speed = 260, gravity = 900, scale = 0.6, life = 650 } = opts;
      e = this.add.particles(0, 0, key, {
        speed: { min: speed * 0.3, max: speed }, angle: { min: 200, max: 340 }, gravityY: gravity, lifespan: { min: life * 0.6, max: life },
        scale: { start: scale * 7, end: 0 }, tint, emitting: false,
      }).setDepth(20);
      this.bursts.set(id, e);
    }
    e.explode(count, x, y);
  }
  private dust(x: number, y: number, count: number) {
    this.burst('c-prasina', x, y, count, [0xe9dcc4, 0xb9a184], { speed: 110, gravity: -60, scale: 0.42, life: 420 });
  }
  private shake(ms: number, power: number) {
    if (app.shake) this.shaking = { left: ms / 1000, time: ms / 1000, power: power * 430 };
  }

  /** Na Sjeveru u ritmu zvona trepere mostovi od polarne svjetlosti. */
  private bellArt(on: boolean) { return `${this.theme.set === 'sjever' ? 'svjetlost' : 'zvono'}-${on ? 'da' : 'ne'}`; }
  private drawPlatforms(mix: (a: number, b: number) => number) {
    for (const f of this.world.platforms.list) {
      const v = this.platformViews.get(f.id);
      if (!v) continue;
      if (f.kind === 'zvono') {
        const up = f.state !== 'gone';
        v.setTexture(this.bellArt(up)).setAlpha(!up ? 0.5 : f.state === 'warn' && Math.floor(this.time.now / 80) % 2 ? 0.55 : 1);
        continue;
      }
      const shake = (f.kind === 'trosna' || f.kind === 'santa') && f.state === 'warn' ? (Math.floor(this.time.now / 40) % 2 ? PIXEL : -PIXEL) : 0;
      if (f.kind === 'voznja' && f.y1 < f.y0 && f.y < f.prevY) this.burst('c-iskra', f.x + f.w / 2 + 6, f.y + 168, 2, [0xffd84f, 0xff6a4a, 0xffffff], { speed: 170, gravity: 500, scale: 0.8, life: 420 });
      const sink = (f.kind === 'splav' || f.kind === 'trupac' || f.kind === 'santa') && this.world.standingOn === f ? 5 : 0;
      v.setPosition(mix(f.prevX, f.x) + f.w / 2 + shake, mix(f.prevY, f.y) + sink + ((f.kind === 'trosna' || f.kind === 'santa') && f.state === 'gone' ? Math.min(900, f.time * f.time * (f.kind === 'santa' ? 300 : 1200)) : f.kind === 'trupac' ? (f.state === 'gone' ? 40 : f.state === 'warn' ? 8 + Math.sin(this.time.now / 45) * 4 : 0) : 0));
      v.setAlpha(f.state === 'gone' ? Math.max(0, 1 - f.time * 1.6) : f.kind === 'trosna' && f.time < 0.3 && f.state === 'calm' ? 0.5 + f.time * 1.6 : 1);
    }
  }

  /** Cijela slika se blago nagne s brodom; tko isključi trešnju kamere, nema ni nagiba. */
  private tiltShip() {
    const on = this.level.sway && app.shake && app.mode === 'playing', area = document.getElementById('igra')!;
    const next = on ? `rotate(${(this.world.tilt * 1.3).toFixed(2)}deg) scale(1.045)` : '';
    if (area.style.transform !== next) area.style.transform = next;
  }

  private drawBoss(mix: (a: number, b: number) => number) {
    const b = this.world.boss;
    if (!b || !this.machine) return;
    const t = this.time.now, shake = b.state === 'warn' ? Math.round(Math.sin(t / 22)) * PIXEL * 1.5 : b.state === 'ram' ? Math.round(Math.sin(t / 30)) * PIXEL : 0;
    const kolos = b.kind === 'kolos';
    this.machine.setPosition(mix(b.prevX, b.x) + shake, b.floor + 3 + (b.state === 'tired' && !kolos ? 5 : 0) - mix(b.prevLift, b.lift)).setFlipX(b.dir > 0 ? false : true);
    if (b.kind === 'galija') this.machine.setTexture(b.state === 'tired' || b.state === 'broken' ? 'galija-stoji' : 'galija').setFlipX(false).setOrigin(0.27, 1).setY(b.floor + 12 + Math.sin(t / 600) * 3);
    if (b.kind === 'tvrdjava') this.machine.setTexture(b.state === 'tired' || b.state === 'broken' ? 'tvrdjava-stoji' : 'tvrdjava').setFlipX(false);
    if (kolos) this.machine.setTexture(b.state === 'tired' || b.state === 'broken' ? 'kolos-umoran' : 'kolos').setScale(PIXEL, PIXEL * (b.state === 'warn' ? 0.94 : 1));
    if (b.kind === 'kapetan' || b.kind === 'ledobrad' || b.kind === 'varalica' || b.kind === 'dvojac') this.machine.setAlpha(0);
    while (this.plateViews.length < b.plates.length) this.plateViews.push(this.art('ploca-leda', 0, 0, 0.6, 0.5, 0.5));
    b.plates.forEach((o, i) => this.plateViews[i].setPosition(o.x, b.floor + 5).setTexture(o.broken > 0 ? 'ploca-rupa' : 'ploca-leda').setAlpha(o.broken > 0 ? 1 : 0.85 + Math.sin(this.time.now / 180 + i) * 0.15));
    this.machine.setTint(b.state === 'warn' || b.state === 'ram' ? 0xffb0a0 : 0xffffff);
    if (b.state === 'broken') this.machine.setAngle(Math.min(14, b.time * 20)).setTint(0x9a8f9a);
    const sync = (list: Phaser.GameObjects.Image[], n: number, make: () => Phaser.GameObjects.Image) => { while (list.length < n) list.push(make()); list.forEach((img, i) => img.setVisible(i < n)); };
    sync(this.marks, b.marks.length, () => this.art('meta', 0, 0, 6, 0.5, 0.5));
    b.marks.forEach((m, i) => this.marks[i].setPosition(m.x, b.floor - 2).setScale(PIXEL * (0.8 + Math.abs(Math.sin(t / 90)) * 0.4), PIXEL).setAlpha(1));
    sync(this.stones, b.stones.length, () => this.art(kolos ? 'kolos-saka' : 'kamen-pada', 0, 0, 7));
    const customs = b.kind === 'carinik', rolls = customs || b.kind === 'kapetan' || b.kind === 'varalica';
    if (b.kind === 'ledobrad') b.stones.forEach((s, i) => this.stones[i].setTexture('komad-leda').setAngle(s.landed ? 0 : t / 4));
    if (b.kind === 'kapetan') b.stones.forEach((s, i) => this.stones[i].setTexture('kugla').setAngle(s.landed ? 0 : t / 2));
    if (b.kind === 'dvojac') b.stones.forEach((s, i) => this.stones[i].setTexture('raketica').setAngle(s.landed ? 90 : 90 + Math.sin(t / 40) * 8));
    if (b.kind === 'galija') b.stones.forEach((s, i) => this.stones[i].setTexture(`roba-${s.look ?? 0}`).setAngle(s.landed ? 0 : t / 3));
    if (b.kind === 'varalica') { b.stones.forEach((s, i) => this.stones[i].setTexture('vaza').setAngle(s.landed ? 0 : t / 3)); }
    if (customs) b.stones.forEach((s, i) => this.stones[i].setTexture(`roba-${s.look ?? 0}`).setAngle(s.landed ? 0 : t / 3));
    sync(this.shocks, b.shocks.length, () => this.art(customs ? 'sir' : rolls ? 'kugla' : 'udarni-val', 0, 0, 6));
    b.shocks.forEach((s, i) => (rolls ? this.shocks[i].setOrigin(0.5, 0.5).setPosition(mix(s.prevX, s.x), b.floor - 32).setRotation(s.x / 34) : this.shocks[i].setPosition(mix(s.prevX, s.x), b.floor + 2).setScale(PIXEL, PIXEL * (0.85 + Math.sin(t / 40) * 0.15))));
    b.stones.forEach((s, i) => this.stones[i].setPosition(mix(s.prevX ?? s.x, s.x), mix(s.prevY, s.y) + 2).setAlpha(s.landed ? Math.min(1, s.left * 3) : 1));
    if (b.state === 'tired' && Math.random() < 0.25) this.burst('c-prasina', b.x + (Math.random() - 0.5) * 120, b.floor - 200, 1, [0xffffff, 0xd9dcea], { speed: 90, gravity: -160, scale: 0.7, life: 700 });
  }

  /** Novčići se vrte, a amuleti i bočice lebde. */
  private drawPickups() {
    const t = this.time.now / 1000;
    // Napitak ispao iz vrča dobije sličicu čim se pojavi, a nakon poraza nestane.
    for (const k of this.world.pickups) if (k.dropped && !k.taken && !this.pickupViews.has(k.id)) { this.addPickup(k); app.ui.toast('Iz vrča je ispao čarobni napitak!'); }
    for (const [id, v] of this.pickupViews) if (id < 0 && !this.world.pickups.some((k) => k.id === id)) { v.img.destroy(); v.glow?.destroy(); this.pickupViews.delete(id); }
    for (const k of this.world.pickups) {
      const v = this.pickupViews.get(k.id);
      if (!v) continue;
      const shown = !k.taken && !k.inside?.active;
      v.img.setVisible(shown);
      v.glow?.setVisible(shown);
      if (!shown) continue;
      const cx = k.x + k.w / 2;
      if (k.kind === 'coin') {
        const turn = Math.floor(t * 9 + cx / 90) % 8;
        v.img.setTexture(`sestercij-${[0, 0, 0, 1, 2, 1, 0, 0][turn]}`);
      } else {
        const y = k.y + k.h / 2 + Math.round(Math.sin(t * 2.6 + cx) * 2) * PIXEL;
        v.img.setY(y);
        v.glow?.setY(y);
      }
    }
  }

  // ---------- upravljanje igrom ----------

  startPlaying() {
    app.audio.playSong(songFor(this.level.theme));
    if (this.buddy) {
      const { x, feet: y } = this.buddy;
      this.burst('c-zvijezda', x, y - 60, 12, [0xffc62b, 0xffffff], { gravity: 300 });
      app.audio.play('swap', true);
      this.buddy = undefined;
    }
  }
  update(_time: number, ms: number) {
    // U izborniku se u pozadini pripremaju crteži za ostale svjetove, po jedan u sličici.
    if (app.mode !== 'playing') bakeNext();
    const dt = Math.min(ms / 1000, 0.1);
    if (app.mode !== 'paused' && app.mode !== 'defeated') {
      this.accumulator += dt;
      while (this.accumulator >= PHYSICS.step) {
        this.accumulator -= PHYSICS.step;
        this.world.step(app.mode === 'playing' ? app.input.consume() : NO_INPUT);
      }
      for (const e of this.world.events.splice(0)) this.react(e);
      this.drawWorld(dt);
    }
    this.moveCamera(app.mode === 'paused' || app.mode === 'defeated' ? 0 : dt);
  }

  private react(e: GameEvent) {
    const p = this.world.player;
    const view = this.heroes[p.hero];
    const big = p.hero === 'xilebo';
    app.audio.play(e.type, big);
    switch (e.type) {
      case 'jump': view.punch(-0.16); this.dust(e.x, e.y, 5); break;
      case 'airJump': view.spin(); this.dust(e.x, e.y, 7); break;
      case 'land': view.punch(big ? 0.2 : 0.14); this.dust(e.x, e.y, big ? 8 : 4); break;
      case 'attack': this.slash(); break;
      case 'swap':
        view.punch(-0.25);
        this.burst('c-zvijezda', e.x, e.y - 50, 9, [0xffc62b, 0xffffff], { gravity: 300 });
        app.ui.setHero(p.hero);
        break;
      case 'noRoom': app.ui.toast('Ovdje je pretijesno za Xilebu.'); break;
      case 'bump': this.pow('TUP!', e.x + p.facing * 60, e.y - 110); view.punch(-0.2); this.dust(e.x + p.facing * 40, e.y - 40, 6); this.shake(90, 0.003); break;
      case 'poundHit': this.pow('BUM!', e.x + 85, e.y - 165); this.dust(e.x - 30, e.y, 8); this.dust(e.x + 30, e.y, 8); this.shake(180, 0.007); break;
      case 'resist': app.ui.toast(e.solid.kind === 'rock' ? 'Žilavi kamen puca samo kad Xiretsa popije čarobni napitak.' : big ? 'Za ovaj zid treba jači zamah. Upotrijebi posebnu moć.' : 'Mač ne može probiti ovaj zid. Možda Xilebo?'); break;
      case 'blockLand': this.dust(e.x, e.y + 60, 10); this.shake(120, 0.004); break;
      case 'broken': {
        const [key, tint] = SHARDS[e.solid.kind] ?? ['c-krhotina', [0xffffff]];
        this.pow(WORDS[e.solid.kind] ?? 'TRAS!', e.x, e.solid.y - (e.solid.kind === 'pot' ? 40 : 75));
        const heavy = e.solid.kind === 'wall' || e.solid.kind === 'floor';
        for (let i = 0; i < 3; i++) this.burst(key, e.x, e.solid.y + (e.solid.h * (i + 0.5)) / 3, heavy ? 9 : 5, tint, { speed: 380, scale: heavy ? 0.9 : 0.6 });
        this.solidViews.get(e.solid.id)?.setVisible(false);
        this.shake(heavy ? 200 : 60, heavy ? 0.007 : 0.002);
        break;
      }
      case 'lever': this.time.delayedCall(420, () => this.pow('ŠKLJOC!', e.x - 90, e.y - 190)); this.solidViews.get(e.solid.id)?.setScale(PIXEL, 0.4 * PIXEL); break;
      case 'gateOpen':
        this.tweens.add({ targets: this.solidViews.get(e.solid.id), y: `-=${e.solid.h - 12}`, duration: 700, ease: 'Back.in' });
        if (this.trials.collapse(e.solid.key)) { this.pow('TRES!', e.x - 260, e.y - 300); this.shake(700, 0.01); app.ui.toast('Opsadna kula se ruši!'); } else app.ui.toast('Vrata su otvorena.');
        break;
      case 'checkpoint': {
        const flag = this.flags.get(e.id)!;
        flag.setTint(0xffc62b);
        this.tweens.add({ targets: flag, scaleY: { from: 0.6 * PIXEL, to: PIXEL }, duration: 500, ease: 'Back.out' });
        app.ui.setHearts(p.hearts, this.world.loadout.hearts);
        this.burst('c-zvijezda', e.x + 24, e.y - 100, 10, [0xffc62b, 0xffffff], { gravity: 300 });
        app.ui.toast('Kontrolna točka! Srca su opet puna.');
        break;
      }
      case 'fell':
        this.pow('PLJUS!', e.x, this.level.height - WATER.depth - 60);
        this.burst('c-prasina', e.x, this.level.height - WATER.depth + 16, 22, [0xc6efe0, 0x5cb4bd], { speed: 520, gravity: 1300, scale: 0.5, life: 800 });
        app.ui.setPotion(0);
        if (p.hearts > 0) app.ui.curtain(true);
        break;
      case 'respawn': this.snapCamera(); app.ui.curtain(false); break;
      case 'hurt':
        app.ui.setHearts(p.hearts, this.world.loadout.hearts);
        if (this.world.respawnIn <= 0 && p.y < this.level.height - WATER.depth) this.pow('JAO!', e.x - p.facing * 40, e.y - 170);
        this.shake(160, 0.006);
        break;
      case 'armor':
        this.pow('DONG!', e.x, e.y - 170);
        app.ui.toast('Oklop je zaustavio udarac.');
        break;
      case 'defeat':
        app.mode = 'defeated';
        app.ui.setHearts(0, this.world.loadout.hearts);
        app.ui.setPotion(0);
        window.setTimeout(() => app.ui.show('defeat'), 500);
        break;
      case 'helmet': view.punch(-0.2); this.pow('DONG!', e.x, e.y - 60); this.burst('c-iskra', e.x, e.y, 7, [0xffffff, 0xffe07a], { speed: 220 }); if (!this.toldHelmet) { this.toldHelmet = true; app.ui.toast('Šljem ga štiti! Skok na glavu mu ne može ništa.'); } break;
      case 'goalBlocked': { const n = this.world.leftovers.length; app.ui.toast(`Cilj još ne vrijedi: ${n === 1 ? 'ostao je još 1 neprijatelj' : `ostalo je još ${n} neprijatelja`}!${this.world.trials.wave ? ' Potjera je stala, vrati se.' : ''}`); break; }
      case 'stomp': view.punch(-0.2); this.dust(e.x, e.y, 6); break;
      case 'enemyHurt': this.burst('c-zvijezda', e.x, e.y - 20, 6, [0xffe07a, 0xffffff], { gravity: 300 }); this.pow('BAM!', e.x, e.y - 145); break;
      case 'enemyDown':
        this.burst('c-zvijezda', e.x, e.y - 20, 12, [0xffe07a, 0xffffff], { gravity: 300 });
        this.pow(this.world.potent ? 'FIJU!' : 'BAM!', e.x, e.y - 160);
        this.shake(90, 0.004);
        break;
      case 'shieldBlock': this.pow('DONG!', e.x, e.y - 145); this.burst('c-iskra', e.x, e.y, 8, [0xffffff, 0xffe07a], { speed: 300 }); break;
      case 'shieldBreak': this.pow('TRAS!', e.x, e.y - 145); this.burst('c-krhotina', e.x, e.y, 14, [0xc23a42, 0x8a2339, 0xf0bb3e], { speed: 380, scale: 0.8 }); this.shake(120, 0.005); break;
      case 'javelinHit': this.burst('c-krhotina', e.x, e.y, 4, [0xc4925f, 0x97684c], { speed: 160, scale: 0.4 }); break;
      case 'coin':
      case 'amulet':
        if (app.progress.collect(e.type === 'coin' ? 'coins' : 'amulets', app.level, e.pickup.id)) app.ui.setPurse(e.type);
        this.burst('c-iskra', e.x, e.y, e.type === 'coin' ? 5 : 18, [0xffe07a, 0xfff7c8], { speed: 190, gravity: 260 });
        if (e.type === 'amulet') app.ui.toast(`Pronađen amulet! ${app.progress.amuletsIn(app.level)} od 3`);
        break;
      case 'potion':
        this.burst('c-zvijezda', e.x, e.y, 20, [0xffd84f, 0xfff7b8], { speed: 420, gravity: 200, scale: 0.8 });
        app.ui.toast('Čarobni napitak! 12 sekundi goleme snage.');
        break;
      case 'potionEnd': app.ui.setPotion(0); app.ui.toast('Napitak je prestao djelovati.'); break;
      case 'bounce': view.punch(-0.24); this.squashTent(); break;
      case 'crumble': this.burst('c-krhotina', e.x, e.y, 10, [0xb3937a, 0x5f4640], { speed: 220, scale: 0.6 }); break;
      case 'snap': this.pow('HAP!', e.x + 60, e.y - 90); this.burst('c-prasina', e.x + 50, e.y + 20, 10, [0xc6efe0, 0x5cb4bd], { speed: 300, gravity: 900 }); break;
      case 'plate':
        this.pow('TUP!', e.x, e.y - 190); this.shake(140, 0.005);
        this.burst('c-iskra', e.x, e.y - 20, 22, [0xffe07a, 0x7fe3d2], { speed: 320, gravity: 300 });
        app.ui.toast('Kamen je na svom mjestu.');
        break;
      case 'kljuc': this.burst('c-zvijezda', e.x, e.y, 14, [0xffd84f, 0xffffff], { gravity: 260 }); app.ui.toast('Ključ! Vrata su otključana.'); break;
      case 'tileGood': this.burst('c-iskra', e.x, e.y - 10, 12, [0xffe07a, 0xffffff], { speed: 230, gravity: 300 }); break;
      case 'tileBad': this.shake(110, 0.003); app.ui.toast('Pogrešna ploča. Kreni od prvog znaka.'); break;
      case 'mosaicDone': this.pow('ŠKLJOC!', e.x, e.y - 190); break;
      case 'goose': this.pow(this.theme.set === 'sjever' ? 'HOP!' : 'GA-GA!', e.x, e.y - 80); this.burst('c-prasina', e.x, e.y + 20, 12, [0xffffff, 0xdfe3f0], { speed: 260, gravity: 200, scale: 0.6 }); break;
      case 'gooseFlap': this.burst('c-prasina', e.x, e.y + 20, 4, [0xffffff], { speed: 140, gravity: 200, scale: 0.5 }); break;
      case 'geeseDone': app.ui.toast(this.theme.set === 'sjever' ? 'Svi su sobovi na broju!' : 'Sve su guske na broju!'); break;
      case 'waveStart': app.ui.toast(this.level.rule === 'fitilj' ? 'Fitilj gori! Trči!' : this.level.rule === 'dvokolica' ? 'Varalikos kreće za tobom! Galopom!' : this.level.rule === 'plivanje' ? 'Varalikos pliva za tobom!' : this.level.rule === 'lavina' ? 'Lavina! Trči!' : this.level.rule === 'kugla' ? 'Kugla se kotrlja! Trči!' : this.level.rule === 'stampedo' ? 'Stado juri! Trči!' : this.level.rule === 'potjera' ? 'Roj pčela! Trči!' : 'Voda dolazi. Trči!'); break;
      case 'lampLit': this.burst('c-iskra', e.x, e.y + 20, 12, [0xffd84f, 0xff9a3c], { speed: 160, gravity: -120 }); break;
      case 'swept': case 'lampOut':
        if (e.type === 'swept' && (this.level.rule === 'plivanje' || this.level.rule === 'dvokolica')) { this.pow('FIJU!', e.x, e.y - 90); this.shake(200, 0.006); app.ui.toast('Varalikos vas je prestigao. I gurnuo!'); }
        else if (e.type === 'swept' && this.level.rule === 'fitilj') { this.pow('KABUM!', e.x, e.y - 90); this.shake(400, 0.011); this.burst('c-zvijezda', e.x, e.y, 26, [0xffd84f, 0xff6a4a, 0x7fe3d2], { speed: 520, gravity: 300, scale: 0.8 }); app.ui.toast('Vatromet je krenuo prerano. S vama.'); }
        else if (e.type === 'swept' && this.level.rule === 'lavina') { this.pow('PUF!', e.x, e.y - 90); this.shake(400, 0.011); app.ui.toast('Lavina vas je zatrpala.'); }
        else if (e.type === 'swept' && this.level.rule === 'kugla') { this.pow('TRES!', e.x, e.y - 90); this.shake(400, 0.011); app.ui.toast('Kugla vas je spljoštila.'); }
        else if (e.type === 'swept' && this.level.rule === 'stampedo') { this.pow('TRES!', e.x, e.y - 90); this.shake(400, 0.011); app.ui.toast('Stado vas je pregazilo. Srećom, meko.'); }
        else if (e.type === 'swept' && this.level.rule === 'potjera') { this.pow('JAO!', e.x, e.y - 90); app.ui.toast('Pčele su vas sustigle.'); }
        else if (e.type === 'swept') { this.pow('PLJUS!', e.x, e.y - 90); this.burst('c-prasina', e.x, e.y, 26, [0xc6efe0, 0x5cb4bd], { speed: 480, gravity: 900, life: 800 }); }
        else { this.pow('PSSST!', e.x, e.y - 60); app.ui.toast('Vjetar je ugasio svjetiljku.'); }
        app.ui.setPotion(0);
        if (p.hearts > 0) app.ui.curtain(true);
        break;
      case 'taiko': { this.pow('DUM!', e.x, e.y - 95); view.punch(-0.24); const drum = this.world.platforms.list.find((f) => f.kind === 'taiko' && Math.abs(f.x + f.w / 2 - e.x) < f.w), v = drum && this.platformViews.get(drum.id); if (v) { v.setTexture('taiko-1'); this.time.delayedCall(130, () => v.active && v.setTexture('taiko-0')); } break; }
      case 'bambooGrab': view.punch(0.12); this.burst('c-list', e.x, e.y, 5, [0x5cb47c, 0xa8dc94], { speed: 140 }); break;
      case 'bambooFling': this.pow('ŠUUU!', e.x, e.y - 60); view.spin(); this.burst('c-list', e.x, e.y, 9, [0x5cb47c, 0xa8dc94], { speed: 260 }); break;
      case 'gong': this.pow('GONGGG!', e.x, e.y - 130); this.shake(260, 0.006); break;
      case 'smoke': this.burst('c-prasina', e.x, e.y + 20, 18, [0xc4c8dc, 0x8c94b4, 0xffffff], { speed: 200, gravity: -90, scale: 1, life: 620 }); break;
      case 'bossSwap': this.burst('c-prasina', e.x, e.y + 40, 22, [0xc4c8dc, 0xffffff], { speed: 280, gravity: -90, scale: 1, life: 620 }); break;
      case 'bossGong': this.shake(300, 0.009); app.ui.toast('Zvoni mu u ušima! Udaraj!'); break;
      case 'ballKick': this.pow('HOP!', e.x, e.y - 70); this.dust(e.x, e.y + 20, 4); break;
      case 'ballBounce': this.dust(e.x, e.y, 2); break;
      case 'ballBack': this.burst('c-iskra', e.x, e.y - 20, 8, [0xffe07a, 0xffffff], { speed: 150 }); break;
      case 'device': this.pow('ŠKLJOC!', e.x, e.y - 170); this.shake(140, 0.004); break;
      case 'deviceWait': app.ui.toast('Naprava se još puni.'); break;
      case 'cabbage': this.pow('GNJEC!', e.x, e.y - 70); this.burst('c-list', e.x, e.y, 14, [0x74b85c, 0xb4dc84, 0x3c8a50], { speed: 300, scale: 0.7 }); break;
      case 'logBreak': this.burst('c-krhotina', e.x, e.y, 9, [0xc4925f, 0x6d4640], { speed: 260, scale: 0.6 }); break;
      case 'horn': this.pow('TUTUUU!', e.x, e.y - 95); if (!this.toldHorn) { this.toldHorn = true; app.ui.toast('Rog ih je razbjesnio! Sredi trubača.'); } break;
      case 'bossShield': this.pow('TRAS!', e.x, e.y - 80); this.shake(180, 0.006); this.burst('c-krhotina', e.x, e.y, 14, [0xc93d44, 0xe8b13c], { speed: 340, scale: 0.8 }); app.ui.toast(`Štit je pao! Još ${this.world.boss!.shields}.`); break;
      case 'bossLand': this.dust(e.x - 130, e.y + 120, 8); app.ui.toast('Posada se iskrcava!'); break;
      case 'drumGood': this.pow('BUM-BUM!', e.x, e.y - 170); this.burst('c-iskra', e.x, e.y, 16, [0xffe07a, 0xffffff], { speed: 320 }); view.spin(); break;
      case 'drumBad': if (!this.toldDrum) { this.toldDrum = true; app.ui.toast('Prerano! Pričekaj da daska zasja.'); } break;
      case 'splash': this.burst('c-prasina', e.x, e.y - 20, 14, [0xe8fff8, 0x64ccd4], { speed: 330, gravity: 1000, scale: 0.5, life: 600 }); break;
      case 'swim': this.burst('c-prasina', e.x, e.y + 24, 4, [0xe8fff8, 0xa4ecec], { speed: 90, gravity: -240, scale: 0.4, life: 700 }); break;
      case 'diskTake': this.burst('c-iskra', e.x, e.y, 8, [0xffe07a, 0xffffff], { speed: 160 }); if (!this.toldDisk) { this.toldDisk = true; app.ui.toast('Disk! Udarac ga baca.'); } break;
      case 'diskLand': this.burst('c-iskra', e.x, e.y, 6, [0xffe07a, 0xffffff], { speed: 200 }); break;
      case 'targetHit': this.pow('TUP!', e.x, e.y - 90); this.burst('c-krhotina', e.x, e.y, 14, [0xf7f4ea, 0xc93d44, 0xe8b13c], { speed: 320, scale: 0.6 }); break;
      case 'bossWheel': this.pow('KRAK!', e.x, e.y - 130); this.shake(380, 0.011); this.burst('c-krhotina', e.x, e.y + 50, 24, [0xffd84f, 0xb87a32, 0xffffff], { speed: 460, scale: 0.9 }); app.ui.toast('Kotač je otpao! Udaraj!'); break;
      case 'kiteTake': this.burst('c-zvijezda', e.x, e.y + 40, 12, [0xffd84f, 0xffffff], { gravity: 200 }); app.ui.toast('Zmaj! Skoči i drži skok.'); break;
      case 'kiteOpen': this.dust(e.x, e.y + 60, 5); break;
      case 'icicleFall': this.pow('PUK!', e.x, e.y - 90); this.burst('c-krhotina', e.x, e.y - 10, 14, [0xccf0f6, 0x94d0e4, 0xffffff], { speed: 300, scale: 0.6 }); break;
      case 'bossStuck': this.pow('KRC-KRC!', e.x, e.y - 160); this.shake(380, 0.011); this.burst('c-krhotina', e.x, e.y + 70, 24, [0xccf0f6, 0x94d0e4, 0xffffff], { speed: 460, scale: 0.9 }); app.ui.toast('Propao je! Udaraj dok je zaglavljen!'); break;
      case 'torch': this.burst('c-iskra', e.x, e.y, 18, [0xffd84f, 0xff9a3c], { speed: 200, gravity: -120, scale: 0.7, life: 600 }); break;
      case 'mirror': this.burst('c-iskra', e.x, e.y, 8, [0xffffff, 0xd4f4fa], { speed: 200 }); break;
      case 'crystal': this.burst('c-zvijezda', e.x, e.y, 20, [0xb8fff0, 0xffffff], { speed: 380, gravity: 200 }); app.ui.toast('Kristal svijetli! Vrata su otvorena.'); break;
      case 'rockLand': this.dust(e.x, e.y, 9); this.shake(90, 0.004); break;
      case 'siteStart': app.ui.toast(this.level.world === 8 ? 'Obrani barikadu!' : 'Obrani gradilište!'); break;
      case 'siteHit': this.pow('KVRC!', e.x, e.y - 40); this.burst('c-krhotina', e.x, e.y + 60, 10, [0xc4925f, 0x6d4640], { speed: 280, scale: 0.6 }); break;
      case 'siteLost': this.pow('KRAK!', e.x, e.y - 40); this.shake(400, 0.01); app.ui.toast(this.level.world === 8 ? 'Barikada je pala. Pokušaj ponovno!' : 'Gradilište je srušeno. Pokušaj ponovno!'); app.ui.setPotion(0); if (p.hearts > 0) app.ui.curtain(true); break;
      case 'siteSaved': app.ui.toast(this.level.world === 8 ? 'Barikada je izdržala!' : 'Gradilište je spašeno!'); this.burst('c-zvijezda', e.x, e.y, 22, [0xffd84f, 0x8ff0c8], { speed: 420, gravity: 300 }); break;
      case 'mummyPile': this.pow('PUF!', e.x, e.y - 90); this.burst('c-prasina', e.x, e.y, 14, [0xe8dcbc, 0xb8a684], { speed: 220, gravity: 100, scale: 0.7 }); break;
      case 'mummyRise': this.pow('UUUU!', e.x, e.y - 150); break;
      case 'bossShot': this.dust(e.x, e.y, 9); this.shake(90, 0.004); break;
      case 'grab': view.punch(0.12); this.burst('c-list', e.x, e.y, 5, [0x7fb552, 0x2d6b4c], { speed: 140 }); break;
      case 'swingOff': view.spin(); this.dust(e.x, e.y, 4); break;
      case 'explode': this.pow('KABUM!', e.x, e.y - 110); this.burst('c-prasina', e.x, e.y, 18, [0xffd84f, 0xff9a3c, 0x6a5a68], { speed: 420, gravity: -60, scale: 0.9, life: 620 }); this.shake(240, 0.009); break;
      case 'bombKick': this.pow('BAM!', e.x, e.y - 90); break;
      case 'leap': this.dust(e.x, e.y, 7); break;
      case 'quake': this.pow('BUM!', e.x, e.y - 150); this.dust(e.x - 26, e.y, 7); this.dust(e.x + 26, e.y, 7); this.shake(190, 0.007); break;
      case 'trapSafe': this.burst('c-iskra', e.x, e.y - 40, 16, [0xffd84f, 0xfff7b8], { speed: 260, gravity: 60 }); if (!this.toldTrap) { this.toldTrap = true; app.ui.toast('Napitak te štiti od zamki!'); } break;
      case 'barrelUp': this.heroes.xilebo.punch(0.14); break;
      case 'barrelThrow': this.heroes.xilebo.punch(-0.16); break;
      case 'barrelDown': this.dust(e.x, e.y, 4); break;
      case 'barrelLand': this.pow('TUP!', e.x, e.y - 130); this.dust(e.x, e.y, 7); this.shake(80, 0.003); break;
      case 'barrelHit': this.pow('KVRC!', e.x, e.y - 130); this.burst('c-krhotina', e.x, e.y - 30, 9, [0xb9753c, 0x8a4d30, 0xdc9f58], { speed: 260, scale: 0.6 }); app.ui.toast('Čuvaj bačvu!'); break;
      case 'barrelBroken': case 'barrelLost':
        if (e.type === 'barrelBroken') { this.pow('KRAK!', e.x, e.y - 130); this.burst('c-krhotina', e.x, e.y - 30, 24, [0xb9753c, 0x8a4d30, 0xffd84f], { speed: 460, scale: 0.9 }); app.ui.toast('Bačva je razbijena!'); }
        else { this.pow('PLJUS!', e.x, this.level.height - WATER.depth - 60); app.ui.toast('Bačva je pala. Natrag po novu!'); }
        app.ui.setPotion(0);
        if (p.hearts > 0) app.ui.curtain(true);
        break;
      case 'needBarrel': app.ui.toast('Bez bačve ne ide dalje. Xilebo je mora donijeti!'); break;
      case 'waveCall': app.ui.toast('Dolazi novi val!'); this.shake(160, 0.004); break;
      case 'bossBarrel': app.ui.toast('Bačva! Neka je Xilebo baci natrag.'); break;
      case 'cart': this.shake(140, 0.003); break;
      case 'bossSlam': this.pow('TRES!', e.x, e.y - 60); this.shake(300, 0.011); for (const dx of [-60, 0, 60]) this.dust(e.x + dx, e.y, 7); break;
      case 'arenaClear': app.ui.toast('Prolaz je slobodan!'); break;
      case 'windWarn': if (!this.toldWind) { this.toldWind = true; app.ui.toast('Dolazi nalet vjetra!'); } break;
      case 'bossWake': app.audio.playSong('boss'); app.ui.toast(this.world.boss!.kind === 'dvojac' ? 'Sivi Zmaj: Prvače, pometi ih!' : this.world.boss!.kind === 'galija' ? 'Naredbius: Naređujem vam da izgubite!' : this.world.boss!.kind === 'varalica' ? 'Varalikos: Pravila? Ja ih pišem uljem!' : this.world.boss!.kind === 'ledobrad' ? 'Ledobrad: Moj led, moja pravila!' : this.world.boss!.kind === 'tvrdjava' ? 'Tvrđava kreće! Vrati joj bombe.' : this.world.boss!.kind === 'kapetan' ? 'Crnozub: Druid ostaje, a vi idete u more!' : this.world.boss!.kind === 'carinik' ? 'Grabežije: Porez na skakanje! Porez na brkove!' : this.world.boss!.kind === 'kolos' ? 'Kolos se budi. Preskoči udarne valove!' : 'Zavidotep: Ova palača nikad neće biti gotova!'); break;
      case 'bossRam': if (this.world.boss!.kind !== 'stroj') { this.shake(120, 0.003); break; } this.pow('VRUUM!', e.x, e.y - 170); this.shake(300, 0.004); break;
      case 'bossTired': app.ui.toast(this.world.boss!.kind === 'galija' ? 'General je bez štitova. Udaraj!' : this.world.boss!.kind === 'tvrdjava' ? 'Pun pogodak! Udaraj dok stoji!' : this.world.boss!.kind === 'kapetan' ? 'Kapetan se zadihao. Udaraj!' : this.world.boss!.kind === 'carinik' ? 'Pogodak! Udaraj dok mu se vrti!' : this.world.boss!.kind === 'kolos' ? 'Kotao se pregrijao. Udaraj!' : 'Stroj se zadihao. Udaraj!'); break;
      case 'bossHit': this.pow('BAM!', e.x, e.y - 90); this.burst('c-krhotina', e.x, e.y, 9, [0xc4925f, 0x6d4640, 0xffe07a], { speed: 340, scale: 0.7 }); this.shake(90, 0.004); break;
      case 'bossGuard': this.pow('DONG!', e.x, e.y - 90); break;
      case 'bossPhase': this.pow('KRAK!', e.x, e.y - 190); this.shake(420, 0.009); this.burst('c-krhotina', e.x, e.y, 26, [0xc4925f, 0x6d4640, 0xc2413f], { speed: 480, scale: 0.9 }); app.ui.toast(this.world.boss!.kind === 'dvojac' ? (this.world.boss!.phase === 2 ? 'Vojskovođa silazi! Preskoči udarne valove.' : 'Sada se izmjenjuju. Zadnja faza!') : this.world.boss!.kind === 'galija' ? (this.world.boss!.phase === 2 ? 'Tri štita! I posada na obali.' : 'Posljednje naredbe. Zadnja faza!') : this.world.boss!.kind === 'varalica' ? (this.world.boss!.phase === 2 ? 'Sada juri dvaput zaredom!' : 'Kotrlja i kotače. Zadnja faza!') : this.world.boss!.kind === 'ledobrad' ? (this.world.boss!.phase === 2 ? 'Sada udara dvaput. Preskoči oba vala!' : 'Pada i led s neba. Zadnja faza!') : this.world.boss!.kind === 'tvrdjava' ? (this.world.boss!.phase === 2 ? 'Sada puca i strelice. Preskači!' : 'Tri bombe zaredom. Zadnja faza!') : this.world.boss!.kind === 'kapetan' ? (this.world.boss!.phase === 2 ? 'Topovi! Preskači kugle!' : 'Juri dvaput zaredom. Zadnja faza!') : this.world.boss!.kind === 'carinik' ? (this.world.boss!.phase === 2 ? 'Sada kotrlja i sireve!' : 'Baca sve što ima. Zadnja faza!') : this.world.boss!.kind === 'kolos' ? (this.world.boss!.phase === 2 ? 'Sada gađa i šakama!' : 'Kolos pari na sve strane. Zadnja faza!') : this.world.boss!.phase === 2 ? 'Pazi, sada i juri!' : 'Zavidotep je bijesan. Zadnja faza!'); break;
      case 'bossDown': app.audio.playSong(songFor(this.level.theme)); this.pow('TRAS!', e.x, e.y - 190); this.shake(900, 0.012); for (let i = 0; i < 4; i++) this.burst('c-krhotina', e.x + (i - 1.5) * 50, e.y + 40, 20, [0xc4925f, 0x6d4640, 0xc2413f], { speed: 480, scale: 0.9 }); app.ui.toast(this.world.boss!.kind === 'dvojac' ? 'Obojica su na podu! Carstvo je slobodno!' : this.world.boss!.kind === 'galija' ? 'Galija je potopljena! Otok je obranjen.' : this.world.boss!.kind === 'varalica' ? 'Zlatna kola su u komadima! Pošten pobjednik slavi.' : this.world.boss!.kind === 'ledobrad' ? 'Ledobrad je na hlađenju! Rođak je slobodan.' : this.world.boss!.kind === 'tvrdjava' ? 'Tvrđava se raspala! Palača je obranjena.' : this.world.boss!.kind === 'kapetan' ? 'Kapetan je u moru, a druid je slobodan!' : this.world.boss!.kind === 'carinik' ? 'Carinik je ostao bez robe i bez riječi!' : this.world.boss!.kind === 'kolos' ? 'Kolos je pao! Cijela arena kliče.' : 'Stroj je razbijen! Put do palače je slobodan.'); break;
      case 'stoneLand': this.pow('BUM!', e.x, e.y - 120); this.dust(e.x - 30, e.y, 8); this.dust(e.x + 30, e.y, 8); this.shake(150, 0.007); break;
      case 'potionRefused': app.ui.toast('Napitak može popiti samo Xiretsa.'); break;
      case 'win':
        app.mode = 'won';
        this.burst('c-zvijezda', e.x, e.y - 90, 26, [0xffc62b, 0xe2382e, 0x36b5a8], { speed: 480, gravity: 600, scale: 0.8, life: 1300 });
        const reward = app.progress.reward(app.level, this.level.reward);
        app.progress.finish(app.level, this.world.time);
        app.ui.setPurse();
        app.ui.setPotion(0);
        this.time.delayedCall(1300, () => app.ui.levelDone(this.world.time, reward));
        break;
    }
  }

  private toldWind = false;
  private hoofTimer = 0;
  private toldTrap = false;
  private toldHelmet = false;
  private toldDrum = false;
  private toldHorn = false;
  private toldDisk = false;
  private trials!: TrialView;
  private plateViews: Phaser.GameObjects.Image[] = [];
  private nightView!: NightView;
  private frostView!: FrostView;
  private gamesView!: GamesView;
  private defenseView!: DefenseView;
  private eastView!: EastView;
  private fog: Phaser.GameObjects.TileSprite[] = [];
  private shocks: Phaser.GameObjects.Image[] = [];
  private quakes: Phaser.GameObjects.Image[] = [];
  /** Tenda na koju se skočilo ulegne se pa vrati. */
  private squashTent() {
    const p = this.world.player, x = p.x + p.w / 2;
    const f = this.world.platforms.list.find((t) => t.kind === 'tenda' && x > t.x - 20 && x < t.x + t.w + 20 && Math.abs(p.y + p.h - t.y) < 60);
    const v = f && this.platformViews.get(f.id);
    if (!v) return;
    const base = v.texture.key.replace(/-\d$/, '');
    v.setTexture(`${base}-1`);
    this.time.delayedCall(170, () => v.active && v.setTexture(`${base}-0`));
  }

  private slash() {
    const p = this.world.player;
    if (p.hero === 'xilebo') {
      const hit = this.art('udarac', p.x + p.w / 2 + p.facing * 84, p.y + p.h * 0.45, 12, 0.5, 0.5).setScale(0.3 * PIXEL).setAngle(Math.floor(Math.random() * 4) * 90);
      this.tweens.add({ targets: hit, scale: PIXEL, alpha: { from: 1, to: 0 }, delay: 50, duration: 230, ease: 'Quad.out', onComplete: () => hit.destroy() });
      return;
    }
    const img = this.art('rez', p.x + p.w / 2 + p.facing * 34, p.y + p.h / 2, 12, 0.5, 0.5);
    img.setFlipX(p.facing < 0).setScale(0.6 * PIXEL).setAlpha(0.9);
    this.tweens.add({ targets: img, scale: PIXEL, x: img.x + p.facing * 22, alpha: 0, duration: 190, ease: 'Quad.out', onComplete: () => img.destroy() });
  }

  private drawWorld(dt: number) {
    const w = this.world, p = w.player;
    const a = this.accumulator / PHYSICS.step;
    const mix = (from: number, to: number) => from + (to - from) * a;
    for (const s of w.solids) {
      if (s.kind === 'block') this.solidViews.get(s.id)!.setPosition(mix(s.prevX, s.x) + s.w / 2, mix(s.prevY, s.y) + s.h);
    }
    const x = mix(p.prevX, p.x) + p.w / 2;
    const feet = mix(p.prevY + p.prevH, p.y + p.h);
    for (const id of ['xiretsa', 'xilebo'] as const) {
      this.heroes[id].visible = id === p.hero && w.respawnIn <= 0;
      if (id === p.hero) this.heroes[id].update(dt, p, x, feet, w.won ? 'win' : 'play');
    }
    this.heroes[p.hero].hangs = w.lianas.held !== null || w.east.held !== null || w.frost.flying;
    this.heroes[p.hero].drives = w.frost.drives;
    this.heroes.xilebo.carries = Boolean(w.barrel?.held);
    this.heroes[p.hero].shade += ((this.inCave(x, feet - 40) ? 1 : this.theme.gloom) - this.heroes[p.hero].shade) * (1 - Math.exp(-dt * 7));
    this.buddy?.update(dt, { ...p, hero: 'xilebo' }, x + 104, feet);

    this.drawPickups();
    this.drawPlatforms(mix);
    this.drawBoss(mix);
    this.nightView.update(mix);
    this.frostView.update(mix);
    this.gamesView.update(mix, dt, x, feet);
    this.defenseView.update();
    this.eastView.update(mix);
    this.vines.forEach((v, i) => { const l = w.lianas.list[i]; v.setRotation(-mix(l.prev, l.angle)); });
    this.tiltShip();
    const waves = w.enemies.quakes;
    while (this.quakes.length < waves.length) this.quakes.push(this.art('udarni-val', 0, 0, 6));
    this.quakes.forEach((img, i) => { const q = waves[i]; img.setVisible(Boolean(q)); if (q) img.setPosition(mix(q.prevX, q.x), q.y + 2).setScale(PIXEL * 0.85, PIXEL * (0.65 + q.left * 0.35)); });
    this.trials.update(mix, dt);
    app.ui.setRule(app.mode === 'playing' ? this.nightView.rule ?? this.trials.rule ?? this.nightView.toClear : null);
    // Napitak: sjaj, trag iskri, melodija i mjerač
    const hero = this.heroes[p.hero], potent = w.potent;
    hero.glow += ((potent ? 1 : 0) - hero.glow) * (1 - Math.exp(-dt * 8));
    this.aura.setPosition(x, feet - p.h * 0.5).setScale(PIXEL * 1.15).setAlpha(potent ? 0.65 + Math.sin(this.time.now / 90) * 0.15 : 0);
    if (app.mode === 'playing') app.audio.duck(potent ? 0.25 : 1);
    if (p.potion > 0) {
      app.ui.setPotion(p.potion);
      if (potent) {
        app.audio.potionNote(p.potion);
        this.sparkTimer -= dt;
        if (this.sparkTimer <= 0) { this.sparkTimer = 0.05; this.burst('c-iskra', x - p.facing * 16 + (Math.random() - 0.5) * 26, feet - Math.random() * 80, 2, [0xffd84f, 0xfff7b8], { speed: 60, gravity: -90, scale: 0.7, life: 620 }); }
      }
    }

    // Prašina pod nogama
    this.dustTimer -= dt;
    const fast = p.action === 'slide' || p.action === 'charge';
    if (p.grounded && this.dustTimer <= 0 && (fast || p.pushing || Math.abs(p.vx) > HEROES[p.hero].maxSpeed * 0.9)) {
      this.dust(x - p.facing * 14, feet, fast ? 3 : 1);
      this.dustTimer = fast ? 0.04 : 0.16;
    }
    // Ispod kopita i kotača frca pijesak.
    if (w.frost.drives && p.grounded && Math.abs(p.vx) > 120 && (this.hoofTimer -= dt) <= 0) { this.hoofTimer = 0.055; this.dust(x + p.facing * 70, feet, 2); this.dust(x - p.facing * 26, feet, 2); }
    if (p.pushing && !this.wasPushing) app.audio.play('slide');
    this.wasPushing = p.pushing;

    if (app.mode === 'playing') {
      const sign = this.signs.find((s) => Math.abs(s.x + s.w / 2 - x) < 150 && Math.abs(s.y + s.h - feet) < 200);
      app.ui.hint(sign ? String(sign.props.tekst) : null);
      const i = this.talks.findIndex((t) => x > t.x && x < t.x + t.w && feet > t.y && feet <= t.y + t.h + 4);
      if (i >= 0) {
        const [t] = this.talks.splice(i, 1);
        this.talk = { hero: String(t.props.tko), text: String(t.props.tekst), left: 4 };
      }
    }
    const boss = w.boss;
    app.ui.setBoss(boss?.active ? { hp: boss.hp / boss.maxHp, phase: boss.phase, name: boss.name } : null);
    const quiet = this.time.now < this.quietUntil;
    if (this.talk && !quiet) {
      this.talk.left -= dt;
      if (this.talk.left <= 0 || w.won || w.respawnIn > 0) this.talk = null;
    }
    const cam = this.cameras.main;
    app.ui.talk(quiet ? null : this.talk, ((x - cam.worldView.x) * cam.zoom) / cam.width, ((feet - 150 - cam.worldView.y) * cam.zoom) / cam.height);
  }

  // ---------- kamera i pozadina ----------

  private view() {
    const cam = this.cameras.main;
    return { w: (cam.width / app.density) * PIXEL, h: (cam.height / app.density) * PIXEL };
  }
  private cameraTarget() {
    const p = this.world.player, v = this.view(), boss = this.world.boss;
    let x = p.x + p.w / 2 + this.cam.ahead;
    // U borbi s bossom kadar drži i junaka i stroj.
    if (boss?.active) {
      const half = v.w / 2, middle = (p.x + p.w / 2 + boss.x) / 2;
      x = boss.right - boss.left <= v.w ? (boss.left + boss.right) / 2 : Math.max(boss.left + half, Math.min(boss.right - half, middle));
    }
    const y = p.y + p.h - (app.mode === 'title' ? 120 : app.input.device === 'touch' ? 55 : 150); // na mobitelu gumbi prekrivaju dno
    return {
      x: Phaser.Math.Clamp(x, v.w / 2, Math.max(v.w / 2, this.level.width - v.w / 2)),
      y: Math.min(y, this.level.height - v.h / 2),
    };
  }
  snapCamera() {
    this.cam.ahead = 0;
    Object.assign(this.cam, this.cameraTarget());
    this.moveCamera(0);
  }
  private inCave(x: number, y: number) {
    const { cols, back } = this.level;
    return back[Math.floor(y / TILE) * cols + Math.floor(x / TILE)] === 4;
  }

  /** Vlati ispred nogu: isti pikseli terena nacrtaju se još jednom preko čizama. */
  private grassOver(x: number, feet: number, half: number, left: number, top: number) {
    const sx = x - left;
    if (sx < -half || sx > this.view().w + half) return;
    const chunk = Math.floor((x - half) / TERRAIN_CHUNK);
    for (const i of new Set([chunk, Math.floor((x + half) / TERRAIN_CHUNK)])) {
      if (!this.textures.exists(`teren-${i}`)) continue;
      const img = this.textures.get(`teren-${i}`).getSourceImage() as HTMLCanvasElement;
      const from = i * TERRAIN_CHUNK, x0 = Math.max(0, Math.floor((x - half - from) / PIXEL)), x1 = Math.min(img.width, Math.ceil((x + half - from) / PIXEL));
      const y0 = Math.max(0, Math.floor(feet / PIXEL) - 5), cut = y0 - Terrain.top(i);
      if (x1 > x0 && cut >= 0) app.fine.crop(img, x0, cut, x1 - x0, 7, from + x0 * PIXEL - left, y0 * PIXEL - top);
    }
  }

  private drawCrocodiles(left: number, top: number) {
    for (const f of this.world.platforms.list) {
      if (f.kind !== 'krokodil') continue;
      const img = source(f.state === 'snap' ? 'krokodil-ugriz' : 'krokodil-mir');
      const shake = f.state === 'warn' ? Math.sin(this.time.now / 20) * 4 : 0, bob = f.state === 'calm' ? Math.sin(this.time.now / 500 + f.x) * 2 : 0;
      app.fine.draw(img, f.x + f.w / 2 + 18 + shake - left, f.y + 32 + bob - top, img.width / 2, img.height);
    }
  }
  /** Nadzornik stoji na stroju i bijesni. */
  private drawForeman(left: number, top: number) {
    const b = this.world.boss;
    if (!b || !this.machine || b.kind === 'kolos' || b.kind === 'tvrdjava') return;
    if (b.kind === 'ledobrad') {
      const t = this.time.now, img = source(b.stuck ? 'ledobrad-pas' : 'ledobrad'), a = this.accumulator / PHYSICS.step, x = b.prevX + (b.x - b.prevX) * a, lift = b.prevLift + (b.lift - b.prevLift) * a;
      const sunk = b.stuck ? 4 : b.state === 'broken' ? Math.min(230, b.time * 260) : 0, crouch = b.state === 'warn' ? 0.9 : 1;
      const lean = b.stuck ? Math.sin(t / 110) * 0.04 : b.state === 'leap' ? b.dir * 0.12 : Math.sin(t / 420) * 0.02;
      app.fine.draw(img, x - left, b.floor + 3 - lift + sunk - top, img.width / 2, img.height, (b.state === 'leap' ? b.dir : this.world.player.x < b.x ? -1 : 1) < 0, HERO_PIXEL, 1, crouch, undefined, lean, b.state === 'broken' ? Math.max(0, 1 - b.time) : 1);
      // Rub rupe i snijeg ispred nogu, da stvarno stoji u ledu.
      if (b.stuck) this.grassOver(x, b.floor, 110, left, top);
      return;
    }
    if (b.kind === 'kapetan') {
      const t = this.time.now, img = source('kapetan'), dizzy = b.state === 'tired', gone = b.state === 'broken' ? Math.min(1, b.time * 0.7) : 0, run = b.state === 'ram';
      const a = this.accumulator / PHYSICS.step, x = b.prevX + (b.x - b.prevX) * a, hop = dizzy ? 0 : Math.abs(Math.sin(t / (run ? 55 : 240))) * (run ? 12 : 6);
      const lean = dizzy ? Math.sin(t / 130) * 0.14 : run ? b.dir * 0.2 : b.state === 'warn' ? -b.dir * 0.16 : gone * 1.4;
      app.fine.draw(img, x - left, b.floor + 2 - hop + gone * 260 - top, img.width / 2, img.height, (run || b.state === 'warn' ? b.dir : this.world.player.x < b.x ? -1 : 1) < 0, HERO_PIXEL, 1, dizzy ? 0.92 : 1, undefined, lean);
      return;
    }
    if (b.kind === 'dvojac') { this.eastView.drawDuo(left, top, this.accumulator / PHYSICS.step); return; }
    if (b.kind === 'galija') {
      const t = this.time.now, img = source('general'), dizzy = b.state === 'tired', gone = b.state === 'broken' ? Math.min(1, b.time * 0.7) : 0;
      const hop = dizzy ? 0 : Math.abs(Math.sin(t / (b.state === 'aim' ? 100 : 260))) * 9;
      app.fine.draw(img, b.x - 22 - gone * 60 - left, b.floor - 156 - hop - Math.sin(gone * 3.1) * 150 + gone * 190 + (dizzy ? 60 : 0) - top, img.width / 2, img.height, true, HERO_PIXEL, 1, dizzy ? 0.9 : 1, undefined, dizzy ? Math.sin(t / 130) * 0.12 : -gone * 5, 1 - gone * 0.4);
      return;
    }
    if (b.kind === 'varalica') {
      this.gamesView.drawBoss(left, top);
      return;
    }
    if (b.kind === 'carinik') {
      const t = this.time.now, img = source('carinik'), dizzy = b.state === 'tired', gone = b.state === 'broken' ? Math.min(1, b.time * 0.8) : 0;
      const hop = dizzy ? 0 : Math.abs(Math.sin(t / (b.state === 'aim' ? 110 : 260))) * 9;
      app.fine.draw(img, b.x + gone * 90 - left, b.floor - 158 - hop + gone * 150 - top, img.width / 2, img.height, true, HERO_PIXEL, 1, dizzy ? 0.9 : 1, undefined, dizzy ? Math.sin(t / 130) * 0.12 : gone * 1.2);
      return;
    }
    const img = source('nadzornik'), t = this.time.now;
    const hop = b.state === 'tired' ? 0 : Math.abs(Math.sin(t / (b.state === 'warn' ? 70 : 240))) * 8;
    const fall = b.state === 'broken' ? Math.min(224, b.time * b.time * 420) : 0;
    app.fine.draw(img, this.machine.x + (b.state === 'broken' ? Math.min(120, b.time * 90) : 0) - left, b.floor - 226 - hop + fall - top, img.width / 2, img.height, b.dir < 0, HERO_PIXEL, 1, b.state === 'tired' ? 0.92 : 1);
  }

  private drawEnemies(left: number, top: number) {
    const { fine } = app, a = this.accumulator / PHYSICS.step, mark = source('usklicnik'), spear = source('koplje');
    for (const e of this.world.enemies.list) {
      const shadow = this.enemyShadows.get(e.id)!;
      if (!e.alive || Math.abs(e.x - left - this.view().w / 2) > this.view().w / 2 + 260) { shadow.setAlpha(0); continue; }
      const x = e.prevX + (e.x - e.prevX) * a + e.w / 2, feet = e.prevY + (e.y - e.prevY) * a + e.h;
      if (e.state === 'pile') {
        // Hrpa zavoja; pred ustajanje se trese.
        const heap = source('hrpa-zavoja'), shake = e.time > 2 ? Math.sin(e.time * 60) * 4 : 0;
        fine.draw(heap, x + shake - left, feet - top, heap.width / 2, heap.height - 1, false, PIXEL, 1, Math.min(1, 0.6 + e.time * 2));
        this.castShadow(shadow, x, feet, 0.8);
        continue;
      }
      if (e.kind === 'hrvac' && e.state === 'strike') {
        const ball = source('hrvac-lopta');
        fine.draw(ball, x - left, feet - 35 - top, ball.width / 2, ball.height / 2, false, HERO_PIXEL, 1, 1, undefined, x / 35);
        this.castShadow(shadow, x, feet, 0.85);
        if (Math.random() < 0.3) this.dust(x - e.facing * 26, feet, 1);
        continue;
      }
      const down = e.state === 'down';
      // U magli se lik razaznaje tek izbliza; uskličnik se vidi uvijek.
      const seen = this.level.fog ? Math.max(0, Math.min(1, (430 - Math.abs(x - this.world.player.x)) / 170)) : 1;
      // Oboren neprijatelj prevrće se oko sredine tijela.
      const oy = down ? ENEMY_FEET.y - 34 : ENEMY_FEET.y;
      fine.draw(enemyFrame(e), x - left, feet - top - (down ? 46 : 0), ENEMY_FEET.x, oy, e.facing < 0, HERO_PIXEL, 1, 1, undefined, down ? e.time * 9 : 0, down ? Math.max(0, Math.min(1, (1.4 - e.time) * 2)) : seen);
      if (e.rage > 0 && !down && Math.random() < 0.12) this.burst('c-iskra', x + (Math.random() - 0.5) * 30, feet - e.h - 8, 1, [0xff6a4a, 0xffb040], { speed: 60, gravity: -160, scale: 0.6, life: 480 });
      if (e.state === 'windup') fine.draw(mark, x - left, feet - e.h - 44 - (e.kind === 'grmalj' ? 26 : 0) - Math.abs(Math.sin(e.time * 12)) * 8 - top, mark.width / 2, mark.height, false, PIXEL);
      if (down || seen < 0.6) shadow.setAlpha(0);
      else { this.grassOver(x, feet, 46, left, top); this.castShadow(shadow, x, feet, 0.85); }
    }
    const axe = this.world.enemies.axes.length ? source('sjekira') : null;
    for (const o of this.world.enemies.axes) fine.draw(axe!, o.prevX + (o.x - o.prevX) * a - left, o.y - top, axe!.width / 2, axe!.height / 2, false, HERO_PIXEL, 1, 1, undefined, (this.time.now / 45) * (o.back ? -o.dir : o.dir));
    const bomb = this.world.enemies.bombs.length ? source('bomba') : null;
    for (const o of this.world.enemies.bombs) {
      const x = o.prevX + (o.x - o.prevX) * a, y = o.prevY + (o.y - o.prevY) * a, hot = o.fuse < 0.6 && Math.floor(o.fuse * 14) % 2;
      fine.draw(bomb!, x - left, y - top + 2, bomb!.width / 2, bomb!.height, false, HERO_PIXEL, hot ? 1.16 : 1, hot ? 1.16 : 1);
      if (Math.random() < 0.5) this.burst('c-iskra', x + 14, y - 40, 1, [0xffd84f, 0xff9a3c], { speed: 90, gravity: 200, scale: 0.4, life: 260 });
    }
    for (const j of this.world.enemies.javelins) {
      if (j.look === 'zvuk') { const w = source('zvuk'), grow = 1 + Math.sin(this.time.now / 45) * 0.12; fine.draw(w, j.prevX + (j.x - j.prevX) * a + j.w / 2 - left, j.y + j.h / 2 - top, w.width / 2, w.height / 2, j.vx < 0, PIXEL, grow, grow); continue; }
      const x = j.prevX + (j.x - j.prevX) * a + j.w / 2, y = j.prevY + (j.y - j.prevY) * a + j.h / 2;
      fine.draw(spear, x - left, y - top, spear.width / 2, spear.height / 2, j.vx < 0, PIXEL, 1, 1, undefined, Math.atan2(j.vy, Math.abs(j.vx)));
    }
  }

  /** Sjena leži na prvom tlu ispod lika i nestaje što je lik više. */
  private castShadow(img: Phaser.GameObjects.Image, x: number, feet: number, size: number) {
    if (!size) { img.setAlpha(0); return; }
    const { cols, rows, cells } = this.level;
    const tx = Math.floor(x / TILE);
    let ground = Infinity;
    for (let ty = Math.max(0, Math.floor((feet + 1) / TILE)); ty < rows && ground === Infinity; ty++) if (cells[ty * cols + tx]) ground = ty * TILE;
    for (const s of this.world.solids) if (s.active && x > s.x && x < s.x + s.w && s.y >= feet - 8) ground = Math.min(ground, s.y);
    const high = (ground - feet) / 260;
    if (high > 1) { img.setAlpha(0); return; }
    img.setPosition(x, ground + 1).setScale(PIXEL * size * (1 - high * 0.45), PIXEL).setAlpha(0.45 * (1 - high));
  }

  /** Likovi i strip-natpisi na finijem sloju, iznad svijeta. */
  private drawFigures(centerX: number, left: number, top: number, half: number) {
    const { fine } = app;
    fine.clear();
    const breath = 1 + Math.sin(this.time.now / 700) * 0.008;
    for (const who of this.people) {
      const img = source(who.name);
      fine.draw(img, who.x - left, who.feet - top, img.width / 2, img.height, who.flip, HERO_PIXEL, 1, breath);
      this.grassOver(who.x, who.feet, 60, left, top);
    }
    const npc = this.people[0];
    this.castShadow(this.shadows.druid, npc?.x ?? 0, npc?.feet ?? 0, npc ? 1.25 : 0);
    this.drawCrocodiles(left, top);
    this.drawForeman(left, top);
    const a = this.accumulator / PHYSICS.step;
    this.trials.drawFigures(left, top, (from, to) => from + (to - from) * a, (x, feet) => this.grassOver(x, feet, 40, left, top));
    this.defenseView.drawFigures(left, top, (from, to) => from + (to - from) * a, (x, feet) => this.grassOver(x, feet, 26, left, top));
    this.castShadow(this.shadows.buddy, 0, 0, 0);
    this.castShadow(this.shadows.hero, 0, 0, 0);
    this.drawEnemies(left, top);
    const safe = this.world.player.safe;
    for (const h of [this.buddy, this.heroes.xiretsa, this.heroes.xilebo]) {
      if (!h?.visible) continue;
      // Nakon udarca lik treperi dok je neranjiv.
      const blink = h !== this.buddy && safe > 0 && this.world.player.stun <= 0 && Math.floor(safe * 14) % 2 === 0 ? 0.35 : 1;
      // Vodoravno se prati glatka kamera (bez podrhtavanja), okomito tlo pod nogama.
      const x = h.x - centerX + half, car = h !== this.buddy && this.world.respawnIn <= 0 ? this.gamesView.chariot : null;
      if (car) car.drawBack(x, h.feet - top);
      fine.draw(h.small, x, h.feet - (car ? car.floor : 0) - top, HeroView.origin.x, HeroView.origin.y, h.flipX, HERO_PIXEL, 1, 1, h.region, 0, blink);
      if (h !== this.buddy) { this.frostView.drawGear(x, h.feet - top, h.flipX); this.gamesView.drawGear(x, h.feet - top, h.flipX); }
      if (h.hero === 'xilebo' && h !== this.buddy) this.trials.drawBarrel(left, top, (from, to) => from + (to - from) * a, undefined, true);
      this.grassOver(h.x, h.feet, 56, left, top);
      this.castShadow(h === this.buddy ? this.shadows.buddy : this.shadows.hero, h.x, h.feet, h.hero === 'xilebo' ? 1.1 : 0.8);
    }
    this.gamesView.drawOver(left, top, (from, to) => from + (to - from) * a);
    this.nightView.drawDark(left, top, a);
    for (const p of this.pows) {
      const img = p.texture.getSourceImage() as HTMLCanvasElement;
      fine.draw(img, p.x - left, p.y - top, img.width / 2, img.height / 2, false, PIXEL, p.scaleX / PIXEL, p.scaleY / PIXEL);
    }
  }
  /**
   * Sve što je daleko od kamere preskače se pri crtanju. Koristi se filtar
   * kamere, a ne vidljivost, jer nju mijenjaju i sami predmeti.
   */
  private cull(viewX: number, half: number) {
    if (this.cullIn-- > 0 && Math.abs(viewX - this.culledAt) < 90) return;
    this.cullIn = 8; this.culledAt = viewX;
    const cam = this.cameras.main.id, reach = half + 260;
    for (const o of this.children.list as Phaser.GameObjects.Image[]) {
      if ((o.type !== 'Image' && o.type !== 'TileSprite') || o.scrollFactorX !== 1) continue;
      const wide = Math.max(o.displayWidth, o.type === 'Image' ? o.displayHeight : 0);
      o.cameraFilter = o.x + wide < viewX - reach || o.x - wide > viewX + reach ? cam : 0;
    }
  }
  private cullIn = 0; private culledAt = 0;
  private moveCamera(dt: number) {
    const cam = this.cameras.main, p = this.world.player, c = this.cam;
    const moving = Math.abs(p.vx) > 40 ? p.facing * CAMERA.lookAhead : 0;
    c.ahead += (moving - c.ahead) * (1 - Math.exp(-dt * 2.2));
    const t = this.cameraTarget(), v = this.view();
    c.x += (t.x - c.x) * (1 - Math.exp(-dt * CAMERA.follow * 1.6));
    c.y += (t.y - c.y) * (1 - Math.exp(-dt * CAMERA.follow));
    const snap = (n: number) => Math.round(n / PIXEL) * PIXEL;
    const cx = Phaser.Math.Clamp(c.x, v.w / 2, Math.max(v.w / 2, this.level.width - v.w / 2));
    const cy = Math.min(c.y, this.level.height - v.h / 2);
    const quake = this.shaking;
    quake.left = Math.max(0, quake.left - dt);
    const jolt = () => Math.round((Math.random() * 2 - 1) * quake.power * (quake.left / quake.time)) * PIXEL;
    const viewX = snap(cx) + jolt(), viewY = snap(cy) + jolt();
    cam.setZoom(app.density / PIXEL).centerOn(viewX, viewY);
    this.cull(viewX, v.w / 2);
    // Vidljivi teren mora biti gotov; ostatak se crta unaprijed, po malo.
    this.terrain.ensure(viewX - v.w / 2 - 60, viewX + v.w / 2 + 60);
    this.terrain.work(cx + v.w, app.mode === 'playing' ? 3.5 : 9);
    this.drawFigures(cx + viewX - snap(cx), viewX - v.w / 2, viewY - v.h / 2, v.w / 2);

    // Slojevi bez pomicanja kamere: zumiraju se oko središta zaslona.
    const left = cam.width / 2 - v.w / 2, top = cam.height / 2 - v.h / 2;
    this.sky.setPosition(left, top).setSize(Math.ceil(v.w / PIXEL), 300);
    const camLeft = cx - v.w / 2, camTop = cy - v.h / 2;
    const bottomTop = this.level.height - CAMERA.viewHeight;
    this.sun.setPosition(left + snap(v.w * this.theme.sun.x), top + snap(this.theme.sun.y));
    this.moon?.setPosition(this.sun.x, this.sun.y);
    this.stars.forEach((s, i) => s.setPosition(left + snap(((i * 0.6180339) % 1) * v.w), top + snap(((i * 0.7548776) % 1) * 330)));
    this.moveStorm(dt, left, top, v.w, v.h);
    this.defenseView.moveRain(dt, left, top, v.w, v.h, camLeft);
    this.moveFog(left, top, v.w, v.h, camLeft);
    for (const m of this.motes) {
      m.img.setVisible(!app.lite);
      if (app.lite) continue;
      const t = this.time.now / 1000 + m.seed;
      const wrap = (n: number, span: number) => ((n % span) + span) % span;
      m.img.setPosition(left + snap(wrap(m.x + t * 13 - camLeft * 0.9, v.w)), top + snap(wrap(m.y + Math.sin(t * 0.8) * 26 - camTop * 0.9, v.h)));
      m.img.setAlpha(0.35 + Math.sin(t * 1.9) * 0.35);
    }
    for (const b of this.backdrops) {
      if (b.key.endsWith(':gledaliste')) b.sprite.setTexture(Math.floor(this.time.now / 260) % 2 ? `${b.key}-1` : b.key);
      b.sprite.setPosition(left, top + snap(b.y - (camTop - bottomTop) * b.fy - (CAMERA.viewHeight - v.h) * 0.8));
      b.sprite.setSize(Math.ceil(v.w / PIXEL), LAYER.h);
      b.sprite.tilePositionX = Math.round((Math.max(0, camLeft) * b.fx) / PIXEL);
    }
    for (const cloud of this.clouds) {
      cloud.x += dt * 7;
      const span = v.w + 400;
      cloud.img.x = left + snap(-200 + ((((cloud.x - camLeft * cloud.f) % span) + span) % span));
      cloud.img.y = top + snap(cloud.y);
    }
    this.water.tilePositionX = Math.floor(this.time.now / 110);
  }
}
