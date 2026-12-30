import { GAMES, TILE } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

interface Box { x: number; y: number; w: number; h: number }
export interface Target extends Box { id: number; key: string; hit: boolean; homeY: number; prevY: number; sway: number; phase: number }
export interface Jelly extends Box { id: number; homeY: number; prevY: number; sway: number; phase: number }
export interface Disk { x: number; y: number; prevX: number; dir: 1 | -1; gone: number }

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Olimpijske discipline: skok udalj u ritmu bubnja, bacanje diska i plivanje. */
export class Games {
  readonly boards: Box[];
  readonly stands: (Box & { id: number; back: number })[];
  readonly targets: Target[];
  readonly pools: Box[];
  readonly jellies: Jelly[];
  /** Diskovi u letu, i drži li junak jedan u ruci. */
  disks: Disk[] = [];
  held = false;
  /** Junak leti nakon odskoka s daske. */
  vault = false;
  /** Vrijeme unutar jednog takta bubnja. */
  beat = 0;
  private wet = false;

  constructor(private world: World, objects: LevelObject[]) {
    const box = (o: LevelObject) => ({ id: o.id, x: o.x, y: o.y, w: o.w, h: o.h });
    const of = (kind: string) => objects.filter((o) => o.kind === kind);
    const moving = (o: LevelObject) => ({ ...box(o), homeY: o.y, prevY: o.y, sway: Number(o.props.dy ?? 0) * TILE, phase: Number(o.props.pomak ?? 0) * Math.PI * 2 });
    this.boards = of('daska').map(box);
    this.stands = of('disk').map((o) => ({ ...box(o), back: 0 }));
    this.targets = of('meta').map((o) => ({ ...moving(o), key: String(o.props.key), hit: false }));
    this.pools = of('bazen').map(box);
    this.jellies = of('meduza').map(moving);
  }

  private say(type: 'drum' | 'drumGood' | 'drumBad' | 'splash' | 'swim' | 'diskTake' | 'diskThrow' | 'diskLand' | 'targetHit' | 'targetsDone', x: number, y: number) { this.world.events.push({ type, x, y }); }

  /** Daska svijetli: sada treba skočiti. */
  get hot() { return this.beat < GAMES.drum.window; }
  /** Bazen u kojem je sredina junakova tijela. */
  get pool() {
    const p = this.world.player, x = p.x + p.w / 2, y = p.y + p.h / 2;
    return this.pools.find((o) => x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h + 4);
  }

  /** Junak je opet na kontrolnoj točki. */
  reset() { this.held = this.vault = this.wet = false; this.disks = []; for (const s of this.stands) s.back = 0; }

  /** Skok s daske u pravom trenutku nosi daleko; inače je to običan skok. */
  launch() {
    const p = this.world.player, x = p.x + p.w / 2, board = this.boards.find((o) => x > o.x - 6 && x < o.x + o.w + 6 && Math.abs(p.y + p.h - o.y - o.h) < 8);
    if (!board) return false;
    if (!this.hot) { this.say('drumBad', x, p.y + p.h); return false; }
    this.vault = true; p.facing = 1; p.vx = GAMES.leap.x; p.vy = -GAMES.leap.y;
    this.say('drumGood', x, p.y + p.h);
    return true;
  }

  stroke(surface: number) {
    const p = this.world.player;
    // Uz površinu zamah izbaci junaka van, dublje ga samo podigne.
    p.vy = p.y < surface + 14 ? -GAMES.water.out : -GAMES.water.stroke;
    this.say('swim', p.x + p.w / 2, p.y + p.h / 2);
  }

  throwIt() {
    const p = this.world.player, x = p.x + p.w / 2 + p.facing * 34;
    this.held = false;
    this.disks.push({ x, prevX: x, y: p.y + p.h - 50, dir: p.facing, gone: 0 });
    this.say('diskThrow', x, p.y);
  }

  update(dt: number) {
    const w = this.world, p = w.player;
    this.beat += dt;
    if (this.beat >= GAMES.drum.every) {
      this.beat -= GAMES.drum.every;
      if (this.boards.some((o) => Math.abs(o.x - p.x) < 620)) this.say('drum', p.x, p.y);
    }
    if (this.vault && (p.grounded || p.vx < 90)) this.vault = false;
    const wet = this.pool !== undefined;
    if (wet !== this.wet) { this.wet = wet; this.say('splash', p.x + p.w / 2, p.y + p.h / 2); }
    for (const m of [...this.targets, ...this.jellies]) { m.prevY = m.y; m.y = m.homeY + Math.sin(w.time * GAMES.sway + m.phase) * m.sway; }
    for (const j of this.jellies) if (w.touches({ x: j.x + 8, y: j.y + 6, w: j.w - 16, h: j.h - 14 })) w.trap(j.x + j.w / 2);
    for (const s of this.stands) {
      if (s.back > 0) { if (!this.held) s.back -= dt; continue; }
      if (this.held || !w.canBeHurt || w.barrel?.held || !overlaps(p, s)) continue;
      this.held = true; s.back = GAMES.disk.back;
      this.say('diskTake', s.x + s.w / 2, s.y);
    }
    this.fly(dt);
  }

  /** Pogodak u metu, diskom ili loptom. */
  hitTarget(box: Box) {
    const target = this.targets.find((o) => !o.hit && overlaps(box, o));
    if (!target) return false;
    target.hit = true;
    const x = target.x + target.w / 2, y = target.y + target.h / 2;
    this.say('targetHit', x, y);
    if (this.targets.every((o) => o.key !== target.key || o.hit)) { this.say('targetsDone', x, y); this.world.activate(target.key); }
    return true;
  }

  private fly(dt: number) {
    const w = this.world, t = GAMES.disk, half = t.size / 2;
    for (const d of this.disks) {
      d.prevX = d.x; d.x += d.dir * t.speed * dt; d.gone += t.speed * dt;
      const box = { x: d.x - half, y: d.y - 9, w: t.size, h: 18 };
      const end = () => { d.gone = Infinity; };
      if (this.hitTarget(box)) { end(); continue; }
      const enemy = w.enemies.list.find((e) => e.alive && e.state !== 'down' && overlaps(box, e));
      if (enemy) { end(); w.enemies.hit(enemy, { damage: w.loadout.damage + t.damage, dir: d.dir, breaksShield: true }); continue; }
      if (w.boss?.disked(box)) { end(); continue; }
      if (!w.isFree(box) || d.gone > t.reach) { end(); this.say('diskLand', d.x, d.y); }
    }
    this.disks = this.disks.filter((d) => d.gone < Infinity);
  }
}
