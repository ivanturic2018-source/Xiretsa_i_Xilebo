import { GAMES, PHYSICS, TILE, TRIALS } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

interface Box { x: number; y: number; w: number; h: number }
/** Para koja diže, vrela para i svjetlo straže: isto područje, različit učinak. */
export interface Vent extends Box { id: number; kind: 'dizi' | 'peci' | 'straza' | 'siljci'; phase: 'calm' | 'warn' | 'on'; time: number }
export interface MosaicTile extends Box { id: number; key: string; sign: number; lit: boolean }
export interface Mosaic extends Box { id: number; key: string; order: number[]; at: number; done: boolean }
export interface Goose extends Box { id: number; key: string; prevX: number; prevY: number; homeX: number; vx: number; vy: number; facing: 1 | -1; caught: boolean; tired: number }
export interface Pen extends Box { id: number; key: string; done: boolean }

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Posebna pravila rimskih kušnji. Sve što radi određeno je objektima u levelu. */
export class Trials {
  vents: Vent[] = [];
  tiles: MosaicTile[] = [];
  mosaics: Mosaic[] = [];
  geese: Goose[] = [];
  pens: Pen[] = [];
  braziers: Box[] = [];
  /** Val koji juri za junakom; null izvan utrke. */
  wave: { x: number; prevX: number; on: boolean } | null;
  /** Plamen svjetiljke od 0 do 1; null kad je junak ne nosi. */
  flame: number | null;
  private onTile = -1;

  constructor(private world: World, objects: LevelObject[]) {
    const box = (o: LevelObject) => ({ id: o.id, x: o.x, y: o.y, w: o.w, h: o.h, key: String(o.props.key ?? '') });
    const of = (kind: string) => objects.filter((o) => o.kind === kind);
    this.vents = of('para').map((o) => ({ ...box(o), kind: o.props.vrsta as Vent['kind'], phase: o.props.vrsta === 'dizi' ? 'on' : 'calm', time: Number(o.props.pomak ?? 0) * TRIALS.vent.calm }));
    this.tiles = of('ploca').map((o) => ({ ...box(o), sign: Number(o.props.znak), lit: false }));
    this.mosaics = of('mozaik').map((o) => ({ ...box(o), order: String(o.props.niz).split(',').map(Number), at: 0, done: false }));
    this.pens = of('tor').map((o) => ({ ...box(o), done: false }));
    const { w, h } = TRIALS.goose;
    this.geese = of('guska').map((o) => {
      const x = o.x + o.w / 2 - w / 2, y = o.y + o.h - h;
      return { ...box(o), x, y, w, h, prevX: x, prevY: y, homeX: x, vx: 0, vy: 0, facing: -1, caught: false, tired: 0 };
    });
    this.braziers = of('zeravnik').map(box);
    this.wave = ['utrka', 'potjera', 'stampedo', 'kugla', 'lavina', 'plivanje', 'dvokolica', 'fitilj'].includes(world.level.rule) ? { x: 0, prevX: 0, on: false } : null;
    this.flame = world.level.rule === 'svjetiljka' ? 1 : null;
  }

  /** Junak je opet na kontrolnoj točki. */
  reset() {
    if (this.wave) this.wave.on = false;
    if (this.flame !== null) this.flame = 1;
    this.onTile = -1;
  }

  get goose() { const near = this.pens.find((p) => !p.done && this.world.player.x > p.x - 200); return near ? { left: this.geese.filter((g) => g.key === near.key && !g.caught).length, all: this.geese.filter((g) => g.key === near.key).length } : null; }

  update(dt: number) {
    this.updateVents(dt);
    this.updateMosaic();
    this.updateGeese(dt);
    if (this.wave) this.updateWave(dt, this.wave);
    if (this.flame !== null) this.updateFlame(dt, this.flame);
  }

  private say(type: 'steam' | 'tileGood' | 'tileBad' | 'mosaicDone' | 'goose' | 'geeseDone' | 'waveStart' | 'swept' | 'lampOut' | 'lampLit' | 'gooseFlap', x: number, y: number) { this.world.events.push({ type, x, y }); }

  // ---------- para i straža ----------

  private updateVents(dt: number) {
    const p = this.world.player, t = TRIALS.vent, hard = this.world.hard;
    for (const v of this.vents) {
      if (v.kind === 'dizi') {
        if (overlaps(p, v) && p.action !== 'pound' && p.action !== 'poundHang' && p.vy > -t.lift) { p.vy = Math.max(-t.lift, p.vy - (PHYSICS.gravity + t.push) * dt); p.grounded = false; }
        continue;
      }
      v.time += dt;
      if (v.phase === 'calm' && v.time > t.calm * hard.croc) { v.phase = 'warn'; v.time = 0; }
      else if (v.phase === 'warn' && v.time > t.warn * hard.windup) { v.phase = 'on'; v.time = 0; if (Math.abs(v.x - p.x) < 800) this.say('steam', v.x + v.w / 2, v.y + v.h); }
      else if (v.phase === 'on' && v.time > t.on) { v.phase = 'calm'; v.time = 0; }
      if (v.phase === 'on' && this.world.touches({ x: v.x + 8, y: v.y, w: v.w - 16, h: v.h })) this.world.trap(v.x + v.w / 2);
    }
  }

  // ---------- mozaik ----------

  private updateMosaic() {
    const p = this.world.player, cx = p.x + p.w / 2, feet = p.y + p.h;
    const tile = p.grounded ? this.tiles.find((t) => cx > t.x && cx < t.x + t.w && Math.abs(feet - t.y - t.h) < 6) : undefined;
    if (!tile) { if (p.grounded) this.onTile = -1; return; }
    if (tile.id === this.onTile) return;
    this.onTile = tile.id;
    const m = this.mosaics.find((o) => o.key === tile.key);
    if (!m || m.done || tile.lit) return;
    const x = tile.x + tile.w / 2, y = tile.y + tile.h;
    if (tile.sign !== m.order[m.at]) {
      m.at = 0;
      for (const t of this.tiles) if (t.key === m.key) t.lit = false;
      this.say('tileBad', x, y);
      return;
    }
    tile.lit = true;
    this.say('tileGood', x, y);
    if (++m.at < m.order.length) return;
    m.done = true;
    this.say('mosaicDone', x, y);
    this.world.activate(m.key);
  }

  // ---------- guske ----------

  private updateGeese(dt: number) {
    const w = this.world, p = w.player, t = TRIALS.goose;
    for (const g of this.geese) {
      g.prevX = g.x; g.prevY = g.y;
      if (g.caught || Math.abs(g.x - p.x) > 1600) continue;
      const pen = this.pens.find((o) => o.key === g.key)!;
      if (w.canBeHurt && overlaps(p, g)) {
        g.caught = true;
        this.say('goose', g.x + g.w / 2, g.y);
        if (!pen.done && this.geese.every((o) => o.key !== g.key || o.caught)) { pen.done = true; this.say('geeseDone', g.x, g.y); w.activate(g.key); }
        continue;
      }
      g.tired -= dt;
      const dx = g.x + g.w / 2 - (p.x + p.w / 2), scared = Math.abs(dx) < t.sight && Math.abs(g.y + g.h - p.y - p.h) < 180;
      if (scared && g.tired <= 0) g.facing = dx < 0 ? -1 : 1;
      const speed = g.tired > 0 ? 0 : scared ? t.run : t.walk;
      g.vx = g.facing * speed;
      g.vy = Math.min(g.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
      const down = { x: g.x, y: g.y + g.vy * dt, w: g.w, h: g.h };
      let grounded = false;
      if (w.isFree(down)) g.y = down.y;
      else { if (g.vy > 0) { grounded = true; g.y = Math.round((g.y + g.h) / 2) * 2 - g.h; } g.vy = 0; }
      const next = { x: g.x + g.vx * dt, y: g.y - 1, w: g.w, h: g.h - 1 }, front = g.vx > 0 ? next.x + g.w : next.x;
      const stop = next.x < pen.x || next.x + g.w > pen.x + pen.w || !w.isFree(next) || (grounded && w.isFree({ x: front - 2, y: g.y + g.h + 2, w: 4, h: 12 }));
      if (!stop) { g.x = next.x; continue; }
      if (scared && grounded && speed) {
        // Stjerana u kut zalepeće na mjestu, pa je tada najlakše uhvatiti.
        g.vy = -t.flap; g.tired = t.rest;
        this.say('gooseFlap', g.x + g.w / 2, g.y);
      } else if (!scared) g.facing = -g.facing as 1 | -1;
    }
  }

  // ---------- utrka ----------

  private updateWave(dt: number, v: NonNullable<Trials['wave']>) {
    const w = this.world, p = w.player, t = TRIALS.wave, from = w.checkpoint.x;
    v.prevX = v.x;
    if (w.mopUp) { v.on = false; return; }
    if (!v.on) {
      if (p.x < from + t.startAfter * TILE || w.won) return;
      v.on = true;
      v.x = v.prevX = from - t.behind * TILE;
      this.say('waveStart', p.x, p.y);
    }
    // Val ne zaostane previše, pa napetost ostaje i kad je junak brz.
    const rival = w.level.rule === 'plivanje' ? GAMES.rival.swim : w.level.rule === 'dvokolica' ? GAMES.rival.drive : 0;
    v.x = Math.max(v.x + (rival || t.speed) * w.hard.platform * dt, p.x - (rival ? GAMES.rival.lead : t.maxLead) * TILE);
    // Napitak štiti i od vala: dok djeluje, val ne može preteći junaka.
    if (w.potent) v.x = Math.min(v.x, p.x - TILE * 2);
    if (w.canBeHurt && p.x + p.w * 0.4 < v.x) { this.say('swept', p.x + p.w / 2, p.y + p.h / 2); w.carryOff(); }
  }

  // ---------- svjetiljka ----------

  private updateFlame(dt: number, flame: number) {
    const w = this.world, p = w.player, t = TRIALS.flame;
    if (!w.canBeHurt) return;
    const near = this.braziers.some((b) => overlaps(p, b));
    if (near && flame < 0.9) this.say('lampLit', p.x + p.w / 2, p.y);
    const blown = w.gale.phase === 'gust' && !w.sheltered() && !w.potent;
    this.flame = near ? 1 : Math.max(0, Math.min(1, flame + (blown ? -t.loss : t.gain) * dt));
    if (this.flame <= 0) { this.say('lampOut', p.x + p.w / 2, p.y); w.carryOff(); }
  }
}
