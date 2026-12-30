import { EAST } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

interface Box { x: number; y: number; w: number; h: number }
/** Stabljika raste iz podnožja (x, y); `angle` je otklon vrha. */
export interface Bamboo { id: number; x: number; y: number; length: number; angle: number; prev: number }
export interface Slope extends Box { dir: 1 | -1 }

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Daleki istok: bambus koji se savija, kosi krovovi, niz odskoka na bubnjevima i gong. */
export class East {
  readonly stalks: Bamboo[];
  readonly slopes: Slope[];
  readonly gongs: (Box & { id: number; wait: number })[];
  /** Stabljika za koju se junak drži, i dokle se po njoj popeo. */
  held: number | null = null;
  private part = 1;
  private rest = 0;
  private last = -1; private lastFor = 0;
  /** Uzastopni odskoci s bubnja; svaki je viši, dok igrač drži skok. */
  combo = 0;

  constructor(private world: World, objects: LevelObject[]) {
    const of = (kind: string) => objects.filter((o) => o.kind === kind);
    this.stalks = of('bambus').map((o) => ({ id: o.id, x: o.x + o.w / 2, y: o.y + o.h, length: o.h, angle: 0, prev: 0 }));
    this.slopes = of('kosina').map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, dir: Number(o.props.smjer ?? 1) as 1 | -1 }));
    this.gongs = of('gong').map((o) => ({ id: o.id, x: o.x, y: o.y, w: o.w, h: o.h, wait: 0 }));
  }

  private say(type: 'bambooGrab' | 'bambooFling' | 'gong' | 'taiko', x: number, y: number) { this.world.events.push({ type, x, y }); }
  get current() { return this.stalks.find((s) => s.id === this.held); }
  tip(s: Bamboo, part = 1) { return { x: s.x + Math.sin(s.angle * part) * s.length * part, y: s.y - Math.cos(s.angle * part) * s.length * part }; }
  /** Položaj ruku junaka na stabljici. */
  get hands() { return this.tip(this.current!, this.part); }
  /** Kosina krova pod nogama vuče junaka prema rubu. */
  get slide() {
    const p = this.world.player, x = p.x + p.w / 2;
    if (!p.grounded) return 0;
    return this.slopes.find((s) => x > s.x && x < s.x + s.w && Math.abs(p.y + p.h - s.y) < 6)?.dir ?? 0;
  }

  reset() { this.release(); this.combo = 0; this.rest = 0; for (const s of this.stalks) s.angle = s.prev = 0; for (const g of this.gongs) g.wait = 0; }
  release() { if (this.held !== null) { this.last = this.held; this.lastFor = 1.2; this.rest = 0.35; } this.held = null; }

  /** Savija stabljiku prema smjeru koji igrač drži. */
  bend(dir: number, dt: number) {
    const s = this.current!;
    this.part = Math.min(1, this.part + dt * 1.8);
    s.angle += (dir * EAST.bamboo.bend - s.angle) * (1 - Math.exp(-dt * EAST.bamboo.give));
  }
  /** Što je stabljika više savijena, to dalje odbaci. */
  fling() {
    const s = this.current!, k = s.angle / EAST.bamboo.bend, t = this.tip(s);
    this.say('bambooFling', t.x, t.y);
    this.release();
    return { vx: k * EAST.bamboo.x, vy: -(EAST.bamboo.y0 + Math.abs(k) * EAST.bamboo.y) };
  }

  /** Doskok na bubanj: vraća brzinu uvis. */
  drum(holds: boolean, x: number, y: number) {
    const v = EAST.taiko[Math.min(this.combo, EAST.taiko.length - 1)];
    this.combo = holds ? this.combo + 1 : 0;
    this.say('taiko', x, y);
    return v;
  }

  strike(blade: Box, seen: Set<number>) {
    for (const g of this.gongs) {
      if (g.wait > 0 || seen.has(g.id) || !overlaps(blade, g)) continue;
      seen.add(g.id);
      g.wait = EAST.gong.wait;
      this.say('gong', g.x + g.w / 2, g.y + g.h / 2);
      this.world.boss?.gonged(g.x + g.w / 2);
    }
  }

  update(dt: number) {
    const w = this.world, p = w.player;
    this.rest -= dt; this.lastFor -= dt;
    if (p.grounded) this.combo = 0;
    for (const g of this.gongs) g.wait -= dt;
    for (const s of this.stalks) { s.prev = s.angle; if (s.id !== this.held) s.angle *= Math.exp(-dt * 5); }
    if (this.held !== null || this.rest > 0 || p.grounded || p.stun > 0 || p.action !== 'none' || !w.canBeHurt || w.barrel?.held) return;
    for (const s of this.stalks) {
      if (Math.abs(s.x - p.x) > 500 || (s.id === this.last && this.lastFor > 0)) continue;
      for (let part = 0.45; part <= 1.01; part += 0.07) {
        const t = this.tip(s, part);
        if (t.x < p.x - EAST.bamboo.reach || t.x > p.x + p.w + EAST.bamboo.reach || t.y < p.y - 30 || t.y > p.y + p.h * 0.7) continue;
        this.held = s.id; this.part = part;
        this.say('bambooGrab', t.x, t.y);
        return;
      }
    }
  }
}
