import { DEFENSE, PHYSICS, POTION, TILE } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

interface Box { x: number; y: number; w: number; h: number }
/** Lopta: `x` je sredina, `y` donji rub. */
export interface Ball { id: number; x: number; y: number; prevX: number; prevY: number; vx: number; vy: number; homeX: number; homeY: number; turn: number; still: number; grounded: boolean; lastFoe: number; foeIn: number }
export interface Device extends Box { id: number; kind: 'balvani' | 'kupus' | 'vatromet'; dir: 1 | -1; /** Vrijeme do ponovne pripravnosti. */ wait: number }
export interface Shot { kind: 'balvan' | 'kupus'; x: number; y: number; prevX: number; prevY: number; vx: number; vy: number; delay: number; left: number; turn: number; hits: number[] }

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Obrana Britanije: lopta za loptanje u neprijatelje, naprave i blato. */
export class Defense {
  readonly balls: Ball[];
  readonly devices: Device[];
  readonly mud: Box[];
  shots: Shot[] = [];

  constructor(private world: World, objects: LevelObject[]) {
    const box = (o: LevelObject) => ({ id: o.id, x: o.x, y: o.y, w: o.w, h: o.h });
    const of = (kind: string) => objects.filter((o) => o.kind === kind);
    this.balls = of('lopta').map((o) => { const x = o.x + o.w / 2, y = o.y + o.h; return { id: o.id, x, y, prevX: x, prevY: y, vx: 0, vy: 0, homeX: x, homeY: y, turn: 0, still: 0, grounded: true, lastFoe: -1, foeIn: 0 }; });
    this.devices = of('naprava').map((o) => ({ ...box(o), kind: o.props.vrsta as Device['kind'], dir: Number(o.props.smjer ?? 1) as 1 | -1, wait: 0 }));
    this.mud = of('blato').map(box);
  }

  private say(type: 'ballKick' | 'ballBounce' | 'ballBack' | 'device' | 'deviceWait' | 'cabbage' | 'logBreak', x: number, y: number) { this.world.events.push({ type, x, y }); }

  /** Junak gaca po blatu. Klizanje i napitak ga izvuku. */
  get muddy() {
    const p = this.world.player, x = p.x + p.w / 2;
    return p.grounded && p.action === 'none' && !this.world.potent && this.mudAt(x, p.y + p.h);
  }
  private mudAt(x: number, feet: number) { return this.mud.some((m) => x > m.x && x < m.x + m.w && Math.abs(feet - m.y) < 6); }

  private home(b: Ball) { Object.assign(b, { x: b.homeX, y: b.homeY, prevX: b.homeX, prevY: b.homeY, vx: 0, vy: 0, still: 0, grounded: true }); }
  reset() { for (const b of this.balls) this.home(b); this.shots = []; for (const d of this.devices) d.wait = 0; }

  private box(b: Ball) { const r = DEFENSE.ball.size; return { x: b.x - r / 2, y: b.y - r, w: r, h: r }; }

  /** Zamah junaka: udari loptu ili pokrene napravu. `seen` pamti što je ovaj zamah već pogodio. */
  strike(blade: Box, dir: 1 | -1, seen: Set<number>) {
    const p = this.world.player, t = DEFENSE.ball;
    for (const b of this.balls) {
      if (seen.has(b.id) || !overlaps(blade, this.box(b))) continue;
      seen.add(b.id);
      const power = this.world.potent ? POTION.speed : 1, kick = p.hero === 'xilebo' ? t.xilebo : t.xiretsa;
      this.kick(b, dir * kick.x * power, -kick.y);
    }
    for (const d of this.devices) {
      if (seen.has(d.id) || !overlaps(blade, d)) continue;
      seen.add(d.id);
      if (d.wait > 0) this.say('deviceWait', d.x + d.w / 2, d.y); else this.fire(d);
    }
  }
  private kick(b: Ball, vx: number, vy: number) {
    b.vx = vx; b.vy = vy; b.grounded = false; b.still = 0; b.lastFoe = -1;
    this.say('ballKick', b.x, b.y - 20);
  }

  private fire(d: Device) {
    d.wait = DEFENSE.device.wait;
    const x = d.x + d.w / 2 + d.dir * 30, floor = d.y + d.h;
    this.say('device', x, floor);
    for (let i = 0; i < 3; i++) {
      const base = { x, prevX: x, delay: i * 0.3, turn: 0, hits: [] };
      if (d.kind === 'balvani') this.shots.push({ ...base, kind: 'balvan', y: floor, prevY: floor, vx: d.dir * DEFENSE.log.speed, vy: 0, left: DEFENSE.log.life });
      else {
        // Kupus gađa najbliže napadače ispred sebe, a bez njih samo raste po livadi.
        const foes = this.world.enemies.list.filter((e) => e.alive && e.state !== 'down' && (e.x - d.x) * d.dir > 60 && Math.abs(e.x - d.x) < DEFENSE.device.range).sort((a, b) => Math.abs(a.x - d.x) - Math.abs(b.x - d.x));
        const foe = foes[i % Math.max(1, foes.length)], to = foe ? foe.x + foe.w / 2 : x + d.dir * (260 + i * 170), air = 0.95, y = d.y;
        this.shots.push({ ...base, kind: 'kupus', y, prevY: y, vx: (to - x) / air, vy: (floor - 20 - y - (PHYSICS.gravity * air * air) / 2) / air, left: 3 });
      }
    }
  }

  update(dt: number) {
    const w = this.world, p = w.player;
    for (const d of this.devices) d.wait -= dt;
    for (const b of this.balls) if (Math.abs(b.x - p.x) < 1500) this.roll(b, dt); else if (b.x !== b.homeX) this.home(b);
    for (const s of this.shots) this.fly(s, dt);
    this.shots = this.shots.filter((s) => s.left > 0);
    if (p.action === 'charge') this.strike(p, p.facing, w.struck);
  }

  private roll(b: Ball, dt: number) {
    const w = this.world, p = w.player, t = DEFENSE.ball, size = t.size;
    b.prevX = b.x; b.prevY = b.y; b.foeIn -= dt;
    // Dribling: junak u trku loptu gura pred sobom.
    if (w.canBeHurt && p.action !== 'charge' && overlaps(p, this.box(b)) && Math.abs(p.vx) > 60 && (b.x - p.x - p.w / 2) * p.vx > 0 && Math.abs(b.vx) < Math.abs(p.vx) * 1.25) {
      b.still = 0;
      if (p.action === 'slide') this.kick(b, Math.sign(p.vx) * t.slide, -90); else b.vx = p.vx * 1.25;
    }
    b.vy = Math.min(b.vy + t.gravity * dt, PHYSICS.maxFall);
    const side = { x: b.x + b.vx * dt - size / 2, y: b.y - size, w: size, h: size - 3 };
    if (w.isFree(side)) b.x += b.vx * dt;
    else { if (Math.abs(b.vx) > 160) this.say('ballBounce', b.x, b.y - 20); b.vx *= -t.wall; }
    const next = b.y + b.vy * dt, down = { x: b.x - size / 2 + 3, y: next - size, w: size - 6, h: size };
    b.grounded = false;
    if (b.vy < 0 ? w.isFree(down) : w.isFree(down) && !w.ledgeAt(b.x, b.y, next)) b.y = next;
    else if (b.vy < 0) b.vy = 0;
    else {
      b.y = Math.round(next / TILE) * TILE; b.grounded = true;
      if (b.vy > 170) { this.say('ballBounce', b.x, b.y); b.vy *= -t.bounce; } else b.vy = 0;
      const drag = (this.mudAt(b.x, b.y) ? t.mud : t.friction) * dt;
      b.vx = Math.abs(b.vx) < drag ? 0 : b.vx - Math.sign(b.vx) * drag;
    }
    // U zatvorenoj borbi lopta ne može pobjeći, a iza nje uvijek ostane mjesta za junaka.
    const edge = w.boss?.active ? w.boss.left + 120 : -Infinity;
    if (b.x < edge) { b.x = edge; b.vx = Math.abs(b.vx) * 0.8; }
    b.turn += (b.vx * dt) / (size / 2);
    this.collide(b);
    // Zagubljena lopta vrati se na svoje mjesto.
    if (b.y > w.level.height - 120) { this.home(b); this.say('ballBack', b.x, b.y); return; }
    if (Math.abs(b.vx) < 30 && b.grounded && Math.hypot(b.x - b.homeX, b.y - b.homeY) > 50) { if ((b.still += dt) > t.back) { this.home(b); this.say('ballBack', b.x, b.y); } } else b.still = 0;
  }

  private collide(b: Ball) {
    const w = this.world, t = DEFENSE.ball, box = this.box(b), speed = Math.hypot(b.vx, b.vy);
    if (speed < 150) return;
    if (w.games.hitTarget(box)) { b.vx *= -0.6; b.vy = -240; return; }
    if (w.boss?.balled(box)) { b.vx = -t.rally; b.vy = -390; b.x = Math.min(b.x, w.boss.x - w.boss.width / 2 - t.size); return; }
    if (speed < t.hot) return;
    const foe = w.enemies.list.find((e) => e.alive && e.state !== 'down' && !(e.id === b.lastFoe && b.foeIn > 0) && overlaps(box, e));
    if (!foe) return;
    b.lastFoe = foe.id; b.foeIn = 0.5;
    w.enemies.hit(foe, { damage: w.loadout.damage + t.damage, dir: b.vx < 0 ? -1 : 1, breaksShield: true, fromAbove: true });
    b.vx *= -0.45; b.vy = -320;
  }

  private fly(s: Shot, dt: number) {
    s.prevX = s.x; s.prevY = s.y;
    if (s.delay > 0) { s.delay -= dt; return; }
    const w = this.world, size = s.kind === 'balvan' ? 46 : 34;
    s.left -= dt; s.turn += (s.vx * dt) / (size / 2);
    s.vy = Math.min(s.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
    const box = () => ({ x: s.x - size / 2, y: s.y - size, w: size, h: size - 2 });
    s.x += s.vx * dt;
    const crash = () => { s.left = 0; this.say(s.kind === 'balvan' ? 'logBreak' : 'cabbage', s.x, s.y - size / 2); };
    if (s.kind === 'balvan' && !w.isFree({ ...box(), h: size - 8 })) { crash(); return; }
    const next = s.y + s.vy * dt;
    if (w.isFree({ x: s.x - size / 2 + 3, y: next - size, w: size - 6, h: size })) s.y = next;
    else if (s.kind === 'balvan') { s.y = Math.round(next / TILE) * TILE; s.vy = 0; } else { this.splash(s); crash(); return; }
    if (s.y > w.level.height) { s.left = 0; return; }
    for (const e of w.enemies.list) {
      if (!e.alive || e.state === 'down' || s.hits.includes(e.id) || !overlaps(box(), e)) continue;
      if (s.kind === 'kupus') { this.splash(s); crash(); return; }
      s.hits.push(e.id);
      w.enemies.hit(e, { damage: w.loadout.damage + DEFENSE.log.damage, dir: s.vx < 0 ? -1 : 1, breaksShield: true, fromAbove: true });
    }
    if (s.left <= 0) this.say('logBreak', s.x, s.y - 20);
  }
  private splash(s: Shot) {
    for (const e of this.world.enemies.list) if (e.alive && e.state !== 'down' && Math.hypot(e.x + e.w / 2 - s.x, e.y + e.h / 2 - s.y) < DEFENSE.cabbage.radius) this.world.enemies.hit(e, { damage: this.world.loadout.damage + DEFENSE.cabbage.damage, dir: s.vx < 0 ? -1 : 1, breaksShield: true, fromAbove: true });
  }
}
