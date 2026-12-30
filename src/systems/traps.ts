import { PHYSICS, TILE, TRAPS } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

interface Box { x: number; y: number; w: number; h: number }
export interface Torch extends Box { id: number; key: string; lit: boolean }
/** Zrcalo stoji ukoso kao "/" ili "\"; udarac ga okrene. */
export interface Mirror extends Box { id: number; slash: boolean; good: boolean; turned: number }
export interface Crystal extends Box { id: number; key: string; lit: boolean }
export interface Site extends Box { id: number; key: string; hp: number; safe: number; state: 'wait' | 'under' | 'saved' }
export interface Rock { x: number; y: number; prevY: number; vy: number; left: number; landed: boolean; wait: number; floor: number }

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Noćni Egipat: baklje, svjetlosne zagonetke, strelice, kiša kamenja i gradilište koje treba obraniti. */
export class Traps {
  readonly torches: Torch[]; readonly mirrors: Mirror[]; readonly crystals: Crystal[]; readonly sites: Site[];
  private readonly sources: Box[];
  private readonly shooters: (Box & { dir: 1 | -1; time: number })[];
  darts: { x: number; prevX: number; y: number; dir: 1 | -1; left: number }[] = [];
  rocks: Rock[] = [];
  /** Dijelovi zrake za crtanje, u jedinicama svijeta. */
  beams: { x0: number; y0: number; x1: number; y1: number }[] = [];
  private nextRock = TRAPS.rain.first;
  private rainSide = 1;

  constructor(private world: World, objects: LevelObject[]) {
    const box = (o: LevelObject) => ({ id: o.id, x: o.x, y: o.y, w: o.w, h: o.h, key: String(o.props.key ?? '') });
    const of = (kind: string) => objects.filter((o) => o.kind === kind);
    this.torches = of('baklja').map((o) => ({ ...box(o), lit: Number(o.props.gori ?? 0) > 0 }));
    this.mirrors = of('zrcalo').map((o) => ({ ...box(o), slash: o.props.cilj !== '/', good: o.props.cilj === '/', // na početku uvijek krivo okrenuto
      turned: 0 }));
    this.crystals = of('kristal').map((o) => ({ ...box(o), lit: false }));
    this.sources = of('izvor').map(box);
    this.sites = of('gradnja').map((o) => ({ ...box(o), hp: TRAPS.site.hp, safe: 0, state: 'wait' }));
    this.shooters = of('strijelac').map((o) => ({ ...box(o), dir: Number(o.props.smjer ?? -1) as 1 | -1, time: Number(o.props.pomak ?? 0) * TRAPS.dart.every }));
  }

  /** Prva zraka se izračuna kad svijet već postoji. */
  start() { this.trace(); }
  right(m: Mirror) { return m.slash === m.good; }

  /** Junak je opet na kontrolnoj točki. */
  reset() {
    this.darts = []; this.rocks = []; this.nextRock = TRAPS.rain.first;
    for (const s of this.sites) if (s.state !== 'saved') { s.state = 'wait'; s.hp = TRAPS.site.hp; }
  }

  private say(type: 'torch' | 'mirror' | 'crystal' | 'dart' | 'rockLand' | 'siteHit' | 'siteLost' | 'siteSaved' | 'siteStart', x: number, y: number) { this.world.events.push({ type, x, y }); }

  update(dt: number) {
    const w = this.world, p = w.player;
    for (const t of this.torches) {
      if (t.lit || !w.canBeHurt || !overlaps(p, t)) continue;
      t.lit = true;
      this.say('torch', t.x + t.w / 2, t.y);
      if (t.key && this.torches.every((o) => o.key !== t.key || o.lit)) w.activate(t.key);
    }
    for (const m of this.mirrors) m.turned -= dt;
    this.updateDarts(dt);
    if (w.level.rule === 'kisa') this.rain(dt);
    this.updateRocks(dt);
    this.updateSites(dt);
  }

  // ---------- svjetlo ----------

  strike(m: Mirror) { m.slash = !m.slash; m.turned = 0.25; this.say('mirror', m.x + m.w / 2, m.y + m.h / 2); this.trace(); }
  private trace() {
    this.beams = [];
    const { cells, cols, rows } = this.world.level, at = (b: Box, x: number, y: number) => Math.floor((b.x + b.w / 2) / TILE) === x && Math.floor((b.y + b.h / 2) / TILE) === y;
    for (const s of this.sources) {
      let x = Math.floor((s.x + s.w / 2) / TILE), y = Math.floor((s.y + s.h / 2) / TILE), dx = 1, dy = 0, fromX = x, fromY = y;
      const mid = (n: number) => (n + 0.5) * TILE, cut = () => { this.beams.push({ x0: mid(fromX), y0: mid(fromY), x1: mid(x), y1: mid(y) }); fromX = x; fromY = y; };
      for (let i = 0; i < 70; i++) {
        x += dx; y += dy;
        if (x < 0 || y < 0 || x >= cols || y >= rows || cells[y * cols + x] === 1 || cells[y * cols + x] === 2) break;
        const c = this.crystals.find((o) => at(o, x, y));
        if (c) { if (!c.lit) { c.lit = true; this.say('crystal', mid(x), mid(y)); this.world.activate(c.key); } break; }
        const m = this.mirrors.find((o) => at(o, x, y));
        if (!m) continue;
        cut();
        [dx, dy] = m.slash ? [-dy, -dx] : [dy, dx];
      }
      cut();
    }
  }

  // ---------- zamke ----------

  private updateDarts(dt: number) {
    const w = this.world, p = w.player, t = TRAPS.dart;
    for (const s of this.shooters) {
      if (Math.abs(s.x - p.x) > 1000) continue;
      s.time += dt;
      if (s.time < t.every * w.hard.croc) continue;
      s.time = 0;
      const x = s.x + s.w / 2 + s.dir * 40;
      this.darts.push({ x, prevX: x, y: s.y + s.h / 2, dir: s.dir, left: t.life });
      this.say('dart', x, s.y);
    }
    for (const d of this.darts) {
      d.prevX = d.x; d.x += d.dir * t.speed * dt; d.left -= dt;
      const box = { x: d.x - t.w / 2, y: d.y - t.h / 2, w: t.w, h: t.h };
      if (!w.isFree(box)) d.left = 0;
      else if (w.touches(box)) { d.left = 0; w.trap(d.x - d.dir * 30); }
    }
    this.darts = this.darts.filter((d) => d.left > 0);
  }

  private surface(x: number, from = 0) {
    const { cells, cols, rows } = this.world.level, tx = Math.max(0, Math.min(cols - 1, Math.floor(x / TILE)));
    let y = Math.max(0, Math.floor(from / TILE));
    while (y < rows && !cells[y * cols + tx]) y++;
    return y * TILE;
  }
  /** Kamen se najavi oznakom na tlu; tko je pod krovom, miran je. */
  private rain(dt: number) {
    const w = this.world, p = w.player, t = TRAPS.rain;
    if (!w.canBeHurt || p.x < w.checkpoint.x + 4 * TILE || (this.nextRock -= dt) > 0) return;
    this.nextRock = t.every * w.hard.croc;
    this.rainSide = -this.rainSide;
    const x = p.x + p.w / 2 + p.vx * t.warn * 0.75 + this.rainSide * 50, floor = this.surface(x);
    if (floor >= w.level.height) return;
    this.rocks.push({ x, y: floor - t.height, prevY: floor - t.height, vy: 0, left: t.stays, landed: false, wait: t.warn, floor });
  }
  private updateRocks(dt: number) {
    const w = this.world, t = TRAPS.rain;
    for (const r of this.rocks) {
      r.prevY = r.y;
      if (r.wait > 0) { r.wait -= dt; continue; }
      if (r.landed) { r.left -= dt; continue; }
      r.vy += PHYSICS.gravity * dt; r.y += r.vy * dt;
      if (w.touches({ x: r.x - t.size / 2 + 6, y: r.y - t.size, w: t.size - 12, h: t.size })) w.trap(r.x);
      if (r.y >= r.floor) { r.y = r.floor; r.landed = true; this.say('rockLand', r.x, r.y); }
    }
    this.rocks = this.rocks.filter((r) => r.left > 0);
  }

  // ---------- obrana ----------

  get target(): (Box & { target: boolean; hurt(): void }) | null {
    const s = this.sites.find((o) => o.state === 'under');
    return s ? { x: s.x, y: s.y, w: s.w, h: s.h, target: true, hurt: () => this.hurtSite(s) } : null;
  }
  private hurtSite(s: Site) {
    if (s.safe > 0 || s.state !== 'under') return;
    s.safe = TRAPS.site.safe;
    if (--s.hp > 0) { this.say('siteHit', s.x + s.w / 2, s.y); return; }
    this.say('siteLost', s.x + s.w / 2, s.y);
    this.world.enemies.revive(this.world.checkpoint.x);
    this.world.carryOff();
  }
  private updateSites(dt: number) {
    const p = this.world.player;
    for (const s of this.sites) {
      s.safe -= dt;
      if (s.state === 'wait' && Math.abs(p.x - s.x) < TRAPS.site.wake * TILE && Math.abs(p.y - s.y) < 300) { s.state = 'under'; this.say('siteStart', s.x + s.w / 2, s.y); }
    }
  }
  /** Borba oko gradilišta je dobivena. */
  save(key: string) { for (const s of this.sites) if (s.key === key && s.state !== 'saved') { s.state = 'saved'; this.say('siteSaved', s.x + s.w / 2, s.y); } }
}
