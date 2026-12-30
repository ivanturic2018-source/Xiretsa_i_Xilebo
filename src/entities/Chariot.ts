import { app } from '../app';
import { GAIT, HORSE, type Coat } from '../art/horse';
import { HERO_PIXEL, TILE } from '../config/balance';
import { source } from '../systems/pixel';
import type { World } from '../systems/world';

/** Prvo tlo uz zadanu visinu stopala; konj prije kola vidi preponu ili stepenicu. */
function groundAt(world: World, x: number, feet: number) {
  const { cells, cols, rows } = world.level, tx = Math.max(0, Math.min(cols - 1, Math.floor(x / TILE)));
  for (let ty = Math.max(0, Math.floor((feet - 3.2 * TILE) / TILE)); ty < rows; ty++) if (cells[ty * cols + tx] === 1) return ty * TILE;
  return feet;
}

const LOOK = {
  junak: { car: 'kola-trup', size: 0.92, coats: ['dorat', 'sivac'] as Coat[], horse: 96, floor: 25 },
  varalikos: { car: 'kola-zlatna', size: 1.12, coats: ['bijelac'] as Coat[], horse: 88, floor: 30 },
};

/**
 * Živa dvokolica: konji galopiraju u koraku s brzinom, preskaču prepone prije
 * kola, kotač se vrti koliko je stvarno prijeđeno, a kola poskakuju i naginju se.
 */
export class Chariot {
  x = 0; feet = 0; facing: 1 | -1 = 1;
  /** Bez kotača: kola se prevale unatrag. */
  wreck = false;
  private gait = 0; private roll = 0; private speed = 0;
  private hoof = 0; private pitch = 0; private bounce = 0; private airborne = false; private time = 0;
  private fresh = true;

  constructor(private kind: keyof typeof LOOK, private world: World) {}

  /** Koliko je pod kola iznad tla: toliko više stoji onaj tko vozi. */
  get floor() { return LOOK[this.kind].floor + this.bounce; }

  update(dt: number, x: number, feet: number, speed: number, dir: 1 | -1, airborne: boolean) {
    const look = LOOK[this.kind], ahead = x + dir * look.horse;
    const front = Math.min(groundAt(this.world, ahead, feet), groundAt(this.world, ahead + dir * 44, feet)), goal = airborne ? Math.min(feet, front) : front;
    if (this.fresh || Math.abs(x - this.x) > 400) { this.fresh = false; this.hoof = goal; this.pitch = 0; }
    this.time += dt; this.x = x; this.feet = feet; this.facing = dir; this.speed = Math.abs(speed); this.airborne = airborne;
    this.hoof += (goal - this.hoof) * (1 - Math.exp(-dt * (goal < this.hoof ? 17 : 11)));
    this.gait = (this.gait + (this.speed * dt * GAIT) / 215) % GAIT;
    if (!airborne) this.roll += (this.speed * dt) / (23 * look.size);
    this.bounce = airborne || this.speed < 40 ? this.bounce * Math.exp(-dt * 12) : Math.abs(Math.sin(this.roll * 1.5)) * 4;
    const slope = Math.max(-0.3, Math.min(0.3, (this.hoof - feet) / 190));
    this.pitch += (slope + (this.speed > 30 && !airborne ? Math.sin(this.time * 21) * 0.02 : 0) - this.pitch) * (1 - Math.exp(-dt * 14));
  }

  private horse(i: number, x: number, y: number, dx: number, dy: number) {
    const coat = LOOK[this.kind].coats[i], step = (Math.floor(this.gait) + i * 3) % GAIT;
    const flying = this.airborne || groundAt(this.world, this.x + this.facing * LOOK[this.kind].horse, this.feet) - this.hoof > 16;
    const img = source(`konj-${coat}-${flying ? 'skok' : this.speed > 40 ? step : 'stoji'}`), k = HORSE.size / HERO_PIXEL;
    app.fine.draw(img, x + this.facing * (LOOK[this.kind].horse + dx), y + this.hoof - this.feet + dy + 2, HORSE.x * k, HORSE.y * k, this.facing < 0, HERO_PIXEL, 1, 1, undefined, this.pitch * 0.8);
  }
  /** Točka (x, y) na zaslonu je tlo ispod kola. Dalji konj ide iza vozača. */
  drawBack(x: number, y: number) { if (LOOK[this.kind].coats.length > 1) this.horse(1, x, y, 13, -7); }

  drawFront(x: number, y: number, hands: number) {
    const look = LOOK[this.kind], dir = this.facing, c = look.size / HERO_PIXEL, r = 23 * look.size, tip = this.wreck ? -0.24 : 0;
    const hx = x + dir * look.horse, hy = y + this.hoof - this.feet;
    // Rudo od kola do konjskih prsa.
    for (const [color, w] of [['#1c1a30', 9], ['#c4925f', 4]] as const) app.fine.rope(x + dir * 26, y - 26, hx + dir * 14, hy - 38, 0, color, w);
    app.fine.draw(source(look.car), x, y - r - this.bounce, 46 * c, 58 * c, dir < 0, HERO_PIXEL, 1, 1, undefined, this.pitch + tip);
    app.fine.draw(source(`${look.car}-kotac`), x - dir * (this.wreck ? 74 : 2), y - r + 1, 25 * c, 25 * c, dir < 0, HERO_PIXEL, 1, 1, undefined, this.roll);
    this.horse(0, x, y, 0, 0);
    const pull = this.speed > 40 ? 5 + Math.sin(this.time * 19) * 3 : 11;
    app.fine.rope(x + dir * 24, y - this.floor - hands, hx + dir * 45, hy - 62, pull, '#5a2a34', 3);
  }
}
