import { FROST, GAMES, PHYSICS, TILE } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

interface Box { x: number; y: number; w: number; h: number }
export interface KiteStand extends Box { id: number; taken: boolean; back: number }
/** Siga visi, zatrese se kad je junak ispod, padne i opet naraste. */
export interface Icicle extends Box { id: number; state: 'hang' | 'warn' | 'fall' | 'gone'; time: number; vy: number; homeY: number; prevY: number }

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Sjever: sklizak led, zmajevi od platna i sige. Vodi i dvokolicu koja vozi sama. */
export class Frost {
  readonly ice: Box[];
  readonly stands: KiteStand[];
  readonly icicles: Icicle[];
  /** Junak ima zmaja; `flying` je true dok na njemu lebdi. */
  kite = false; flying = false;
  private flown = 0;
  /** Stanka prije nego dvokolica krene. */
  private push: number = GAMES.chariot.wait;

  constructor(private world: World, objects: LevelObject[]) {
    const box = (o: LevelObject) => ({ id: o.id, x: o.x, y: o.y, w: o.w, h: o.h });
    const of = (kind: string) => objects.filter((o) => o.kind === kind);
    this.ice = of('led').map(box);
    this.stands = of('zmaj').map((o) => ({ ...box(o), taken: false, back: 0 }));
    this.icicles = of('siga').map((o) => ({ ...box(o), state: 'hang', time: 0, vy: 0, homeY: o.y, prevY: o.y }));
  }

  get drives() { return this.world.level.rule === 'dvokolica'; }
  /** Dvokolica vozi sama, osim prve sekunde nakon starta ili pada. */
  get rolling() { return this.drives && this.push <= 0 && !this.world.mopUp; }
  get slippery() {
    const p = this.world.player, x = p.x + p.w / 2;
    return p.grounded && (this.ice.some((i) => x > i.x && x < i.x + i.w && Math.abs(p.y + p.h - i.y) < 6) || Boolean(this.world.boss?.oily(x, p.y + p.h)));
  }

  reset() {
    this.kite = this.flying = false; this.push = GAMES.chariot.wait;
    for (const s of this.stands) s.taken = false;
    for (const i of this.icicles) Object.assign(i, { state: 'hang', time: 0, vy: 0, y: i.homeY, prevY: i.homeY });
  }
  private say(type: 'kiteTake' | 'kiteOpen' | 'icicleWarn' | 'icicleFall', x: number, y: number) { this.world.events.push({ type, x, y }); }

  update(dt: number) {
    const w = this.world, p = w.player;
    if (this.drives) this.push -= dt;
    for (const s of this.stands) {
      if (s.taken) { if (!this.kite && (s.back -= dt) <= 0) s.taken = false; continue; }
      if (this.kite || !w.canBeHurt || w.barrel?.held || !overlaps(p, s)) continue;
      s.taken = true; s.back = FROST.kite.back;
      this.kite = true; this.flown = 0;
      this.say('kiteTake', s.x + s.w / 2, s.y);
    }
    // Zmaj se složi čim junak nakon leta opet stane na tlo.
    if (this.flying) this.flown += dt;
    if (p.grounded) { if (this.kite && this.flown > 0.35) this.kite = false; this.flying = false; this.flown = this.kite ? this.flown : 0; }
    for (const i of this.icicles) this.drip(i, dt);
  }

  /** Dok igrač drži skok, zmaj usporava pad. */
  glide(holdsJump: boolean, dt: number) {
    const p = this.world.player, was = this.flying;
    this.flying = this.kite && holdsJump && !p.grounded && p.vy > -60 && p.action === 'none' && p.stun <= 0;
    if (!this.flying) return;
    if (!was) this.say('kiteOpen', p.x + p.w / 2, p.y);
    p.vy = Math.min(p.vy, FROST.kite.fall);
    p.vx += (p.facing * FROST.kite.speed - p.vx) * (1 - Math.exp(-dt * 2.5));
  }

  private drip(i: Icicle, dt: number) {
    const w = this.world, p = w.player, t = FROST.icicle;
    i.time += dt; i.prevY = i.y;
    if (i.state === 'hang') {
      const px = p.x + p.w / 2 + p.vx * 0.25;
      if (w.canBeHurt && Math.abs(px - i.x - i.w / 2) < t.near && p.y > i.y && p.y - i.y < 460) { i.state = 'warn'; i.time = 0; this.say('icicleWarn', i.x + i.w / 2, i.y); }
    } else if (i.state === 'warn') {
      if (i.time > t.warn * w.hard.windup) { i.state = 'fall'; i.vy = 0; i.time = 0; }
    } else if (i.state === 'fall') {
      i.vy = Math.min(i.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
      const next = { x: i.x + 6, y: i.y + i.vy * dt, w: i.w - 12, h: i.h };
      if (w.touches(next)) w.trap(i.x + i.w / 2);
      if (!w.isFree(next) || i.time > 3) { this.say('icicleFall', i.x + i.w / 2, Math.round((i.y + i.h) / TILE) * TILE); i.state = 'gone'; i.time = 0; } else i.y = next.y;
    } else if (i.time > t.back) { i.state = 'hang'; i.time = 0; i.y = i.prevY = i.homeY; }
  }
}
