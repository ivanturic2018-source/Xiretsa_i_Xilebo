import { BARREL, PHYSICS, POWER, TILE } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

/**
 * Bačva napitka. Xilebo je podigne čim je dotakne, udarcem je baci, a posebnom
 * moći spusti. Bačena obara neprijatelje i ruši napukle zidove. Dok stoji na
 * tlu, neprijatelji je pokušavaju razbiti.
 */
export class Barrel {
  x: number; y: number; readonly w = BARREL.size; readonly h = BARREL.size;
  prevX: number; prevY: number;
  vx = 0; vy = 0;
  state: 'ground' | 'held' | 'air' | 'gone' = 'ground';
  hp = BARREL.hp;
  /** Kratka neranjivost nakon udarca. */
  safe = 0;
  /** Kut kotrljanja, za prikaz. */
  turn = 0;
  /** Junaci su je već imali u rukama; tek tada je uvjet za kontrolnu točku i cilj. */
  found = false;
  readonly homeX: number; private readonly homeY: number;
  /** Nakon bacanja ili spuštanja Xilebo se najprije mora odmaknuti. */
  private armed = true;
  private on: number | null = null;

  /** `prop` = bačva u borbi s carinikom: ne može se razbiti ni izgubiti. */
  constructor(private world: World, o: LevelObject | null, readonly prop = false) {
    this.x = this.prevX = this.homeX = o ? o.x + o.w / 2 - this.w / 2 : 0;
    this.y = this.prevY = this.homeY = o ? o.y + o.h - this.h : 0;
    if (!o) this.state = 'gone';
  }

  get held() { return this.state === 'held'; }
  get centerX() { return this.x + this.w / 2; }
  /** Dovoljno blizu da se broji kontrolna točka ili cilj. */
  get near() { const p = this.world.player; return this.held || Math.abs(this.centerX - p.x - p.w / 2) < BARREL.near * TILE; }
  /** Meta za neprijatelje. */
  get target() { return this.state === 'ground' && !this.prop; }

  private say(type: 'barrelUp' | 'barrelThrow' | 'barrelDown' | 'barrelLand' | 'barrelHit' | 'barrelBroken' | 'barrelLost') { this.world.events.push({ type, x: this.centerX, y: this.y + this.h }); }

  /** Junak je opet na kontrolnoj točki, i bačva s njim. */
  recall() {
    const c = this.world.checkpoint;
    if (this.prop) { this.state = 'gone'; return; }
    this.vx = this.vy = 0; this.hp = BARREL.hp; this.safe = 0; this.on = null; this.armed = true; this.state = 'ground';
    if (this.found) { this.x = c.x - this.w / 2; this.y = c.y - this.h; } else { this.x = this.homeX; this.y = this.homeY; }
    this.prevX = this.x; this.prevY = this.y;
  }

  throwIt() {
    const p = this.world.player;
    if (!this.free(p.x + p.w / 2 + p.facing * 20, p.y + 6)) { this.putDown(); return; }
    this.x = p.x + p.w / 2 + p.facing * 20 - this.w / 2; this.y = p.y + 6;
    this.vx = p.facing * BARREL.throwX + p.vx * 0.25; this.vy = BARREL.throwY;
    this.state = 'air'; this.armed = false;
    this.say('barrelThrow');
  }
  /** Spušta je do nogu; na uskom rubu ostane točno ispod Xilebe. */
  putDown() {
    const p = this.world.player, y = p.y + p.h - this.h;
    const front = p.x + p.w / 2 + p.facing * 14;
    this.x = (this.free(front, y) ? front : p.x + p.w / 2) - this.w / 2; this.y = y;
    this.vx = 0; this.vy = 0; this.state = 'ground'; this.armed = false;
    this.say('barrelDown');
  }
  private free(cx: number, y: number) { return this.world.isFree({ x: cx - this.w / 2, y, w: this.w, h: this.h }); }

  /** Carinik baci bačvu u arenu. */
  launch(x: number, y: number, vx: number, vy: number) {
    Object.assign(this, { x: x - this.w / 2, y, prevX: x - this.w / 2, prevY: y, vx, vy, state: 'air', armed: true });
  }

  hurt() {
    if (this.prop || this.safe > 0 || this.held || this.state === 'gone') return;
    this.safe = BARREL.safe;
    this.hp--;
    if (this.hp > 0) { this.say('barrelHit'); return; }
    this.say('barrelBroken');
    this.state = 'gone';
    this.world.carryOff();
  }

  update(dt: number) {
    const w = this.world, p = w.player;
    this.prevX = this.x; this.prevY = this.y;
    this.safe -= dt;
    if (this.state === 'gone') return;
    if (this.state === 'held') {
      this.x = p.x + p.w / 2 + p.facing * 30 - this.w / 2; this.y = p.y + p.h - 34 - this.h;
      return;
    }
    const touching = p.x < this.x + this.w && p.x + p.w > this.x && p.y < this.y + this.h && p.y + p.h > this.y;
    if (!touching && this.state === 'ground') this.armed = true;
    if (touching && this.armed && p.hero === 'xilebo' && p.action === 'none' && p.stun <= 0 && w.canBeHurt) {
      this.state = 'held'; this.found = true; this.on = null;
      this.say('barrelUp');
      return;
    }
    // Vožnja na platformi
    const ride = this.on === null ? null : w.platforms.list.find((f) => f.id === this.on)!;
    if (ride && w.platforms.solidTop(ride)) { this.x += ride.x - ride.prevX; this.y = ride.y - this.h; }
    this.on = null;
    this.vy = Math.min(this.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
    this.moveX(dt);
    this.moveY(dt);
    if (this.state === 'air' || Math.abs(this.vx) > 90) this.strike();
    if (this.y > w.level.height - 150) {
      if (this.prop) { this.state = 'gone'; return; }
      this.say('barrelLost');
      this.state = 'gone';
      if (w.canBeHurt) w.sendBack();
    }
  }

  private moveX(dt: number) {
    const w = this.world, dx = this.vx * dt;
    if (!dx) return;
    this.turn += dx / (this.w / 2);
    const box = { x: this.x + dx, y: this.y, w: this.w, h: this.h - 2 };
    const wall = w.solids.find((s) => s.active && (s.kind === 'wall' || s.kind === 'pot' || s.kind === 'vine') && box.x < s.x + s.w && box.x + box.w > s.x && box.y < s.y + s.h && box.y + box.h > s.y);
    if (wall && this.state === 'air') { w.smash(wall); this.vx *= -0.2; return; }
    if (w.isFree(box)) this.x = box.x; else this.vx *= -0.3;
  }
  private moveY(dt: number) {
    const w = this.world, bottom = this.y + this.h, next = this.y + this.vy * dt;
    let floor = Infinity;
    if (this.vy >= 0) {
      const ty = Math.floor((next + this.h - 0.01) / TILE);
      for (let tx = Math.floor((this.x + 4) / TILE); tx <= Math.floor((this.x + this.w - 4) / TILE); tx++) if (w.level.cells[ty * w.level.cols + tx] === 3 && bottom <= ty * TILE + 1) floor = ty * TILE;
      for (const f of w.platforms.list) if (w.platforms.solidTop(f) && this.x + this.w > f.x + 6 && this.x < f.x + f.w - 6 && bottom <= f.y + 8 && next + this.h >= f.y && f.y < floor) { floor = f.y; this.on = f.id; }
    }
    if (floor < Infinity) this.y = floor - this.h;
    else if (w.isFree({ x: this.x, y: next, w: this.w, h: this.h })) { this.y = next; if (this.vy > 260) this.state = 'air'; return; }
    else if (this.vy < 0) { this.vy = 0; return; }
    else this.y = Math.round((this.y + this.h) / 2) * 2 - this.h;
    // Pod nogama je tlo: jedan mali odskok, a zatim se otkotrlja i stane.
    if (this.vy > 420) { this.vy = -150; this.vx *= 0.45; this.say('barrelLand'); return; }
    this.vy = 0;
    this.state = 'ground';
    this.vx = Math.abs(this.vx) < 12 ? 0 : this.vx - Math.sign(this.vx) * BARREL.friction * dt;
  }

  /** Bačena bačva pogađa neprijatelje i bossa. */
  private strike() {
    const w = this.world;
    for (const e of w.enemies.list) {
      if (!e.alive || e.state === 'down' || e.state === 'hurt') continue;
      if (this.x > e.x + e.w || this.x + this.w < e.x || this.y > e.y + e.h || this.y + this.h < e.y) continue;
      w.enemies.hit(e, { damage: w.loadout.damage + POWER.pound, dir: this.vx < 0 ? -1 : 1, breaksShield: true, fromAbove: true });
      this.vx *= -0.25; this.vy = -220;
      return;
    }
    if (this.prop && this.state === 'air' && !this.armed) w.boss?.struck(this);
  }
}
