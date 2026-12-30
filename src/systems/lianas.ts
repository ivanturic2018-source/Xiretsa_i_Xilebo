import { LIANA, TILE } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

/** Lijana ili brodsko uže: njiše se stalno, a junak se uhvati čim je dotakne u zraku. */
export interface Liana { id: number; x: number; y: number; length: number; phase: number; angle: number; prev: number }

export class Lianas {
  readonly list: Liana[];
  /** Lijana na kojoj junak visi. */
  held: number | null = null;
  /** Nakon puštanja ne hvata odmah istu. */
  private rest = 0;
  private last = -1; private lastFor = 0;
  private time = 0;

  constructor(private world: World, objects: LevelObject[]) {
    this.list = objects.filter((o) => o.kind === 'lijana').map((o) => {
      const phase = Number(o.props.pomak ?? 0) * Math.PI * 2;
      return { id: o.id, x: o.x + o.w / 2, y: o.y, length: o.h, phase, angle: this.angleAt(o.h, phase, 0), prev: 0 };
    });
  }

  private rate(length: number) { return Math.sqrt(LIANA.gravity / length); }
  private angleAt(length: number, phase: number, t: number) { return Math.sin(t * this.rate(length) + phase) * LIANA.swing; }
  tip(l: Liana, part = 1) { return { x: l.x + Math.sin(l.angle) * l.length * part, y: l.y + Math.cos(l.angle) * l.length * part }; }
  /** Brzina kraja lijane, za zamah pri puštanju. */
  speed(l: Liana) { return Math.cos(this.time * this.rate(l.length) + l.phase) * LIANA.swing * this.rate(l.length) * l.length; }
  get current() { return this.list.find((l) => l.id === this.held); }

  update(dt: number) {
    const p = this.world.player;
    this.time += dt; this.rest -= dt; this.lastFor -= dt;
    for (const l of this.list) { l.prev = l.angle; l.angle = this.angleAt(l.length, l.phase, this.time); }
    if (this.held !== null || this.rest > 0 || p.grounded || p.stun > 0 || p.action !== 'none' || !this.world.canBeHurt || this.world.barrel?.held) return;
    for (const l of this.list) {
      if (Math.abs(l.x - p.x) > l.length + 2 * TILE || (l.id === this.last && this.lastFor > 0)) continue;
      for (let part = 0.3; part <= 1.01; part += 0.1) {
        const t = this.tip(l, part);
        // Ruke dosežu malo ispred i iznad glave: bolje da uhvati prerano nego da promaši.
        if (t.x < p.x - LIANA.reach || t.x > p.x + p.w + LIANA.reach || t.y < p.y - LIANA.reach * 1.3 || t.y > p.y + p.h) continue;
        this.held = l.id;
        this.world.events.push({ type: 'grab', x: t.x, y: t.y });
        return;
      }
    }
  }
  release() { if (this.held !== null) { this.last = this.held; this.lastFor = 1.3; } this.held = null; this.rest = LIANA.rest; }
}
