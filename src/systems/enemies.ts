import { AGGRO, AXE, BOMB, ENEMIES, HORN, JAVELIN, LEAP, MUMMY, QUAKE, SMOKE, PHYSICS, TILE, toughness, type EnemyKind } from '../config/balance';
import type { LevelObject } from './level';
import type { World } from './world';

export type EnemyState = 'walk' | 'windup' | 'strike' | 'rest' | 'hurt' | 'pile' | 'down';

export interface Enemy {
  id: number; kind: EnemyKind;
  x: number; y: number; w: number; h: number;
  prevX: number; prevY: number;
  homeX: number; homeY: number;
  vx: number; vy: number;
  facing: 1 | -1;
  hp: number; maxHp: number;
  state: EnemyState; time: number;
  shield: boolean;
  /** Najdalje od početnog mjesta, u pikselima. */
  range: number;
  /** Koliko još vremena treba prije novog napada. */
  cooldown: number;
  /** false = pao i nestao; vraća se tek nakon poraza. */
  alive: boolean;
  /** Val u zatvorenoj borbi; čeka dok ne padnu prethodni. */
  wave: number; waiting: boolean;
  /** Juri na bačvu ili junaka čim uđe u borbu. */
  hunts: boolean;
  /** Mumija je već jednom ustala. */
  risen: boolean;
  /** Koliko dugo već vidi junaka, i ide li mu upravo ususret. */
  alert: number; chasing: boolean;
  /** Koliko je još bijesan nakon trubačeva roga. */
  rage: number;
}
export interface Javelin { x: number; y: number; w: number; h: number; prevX: number; prevY: number; vx: number; vy: number; left: number; flat?: boolean; look?: 'zvuk' }

export interface Hit {
  damage: number;
  /** Smjer u kojem neprijatelj odleti. */
  dir: 1 | -1;
  /** Mač ne prolazi kroz štit; šake, zalet i udarac o tlo ga razbiju. */
  breaksShield: boolean;
  fromAbove?: boolean;
  /** Napitak: neprijatelj odmah odleti. */
  fling?: boolean;
}

const near = 1500;

/** Ponašanje neprijatelja. Svaki napad ima jasnu najavu (`windup`). */
export class Enemies {
  readonly list: Enemy[];
  javelins: Javelin[] = [];
  /** Sjekire u letu: idu naprijed, pa se vraćaju vlasniku. */
  axes: { x: number; y: number; prevX: number; dir: 1 | -1; gone: number; back: boolean; owner: number }[] = [];
  /** Bombe gusara; `kicked` = junak ju je vratio, pa ozljeđuje protivnike. */
  bombs: { x: number; y: number; prevX: number; prevY: number; vx: number; vy: number; fuse: number; kicked: boolean }[] = [];
  /** Valovi po tlu nakon grmaljeva udarca. */
  quakes: { x: number; y: number; prevX: number; dir: 1 | -1; left: number }[] = [];

  constructor(private world: World, objects: LevelObject[]) {
    this.list = objects.filter((o) => o.kind === 'enemy').map((o) => {
      const kind = o.props.vrsta as EnemyKind, stats = ENEMIES[kind], hp = toughness(stats.hp, world.level.world, world.level.hardness);
      const x = o.x + o.w / 2 - stats.width / 2, y = o.y + o.h - stats.height;
      return {
        id: o.id, kind, x, y, w: stats.width, h: stats.height, prevX: x, prevY: y, homeX: x, homeY: y, vx: 0, vy: 0,
        facing: -1, hp, maxHp: hp, state: 'walk', time: 0, shield: stats.shield,
        range: Number(o.props.domet ?? 3) * TILE, cooldown: 0, alive: Number(o.props.val ?? 1) === 1,
        wave: Number(o.props.val ?? 1), waiting: Number(o.props.val ?? 1) > 1, hunts: Number(o.props.juri ?? 0) > 0, risen: false, rage: 0, alert: 0, chasing: false,
      };
    });
  }

  /** Nakon poraza vraćaju se neprijatelji ispred kontrolne točke. */
  revive(fromX: number) {
    this.javelins = []; this.quakes = []; this.bombs = []; this.axes = [];
    for (const e of this.list) {
      if (e.homeX < fromX && !e.alive && !e.waiting) continue;
      const stats = ENEMIES[e.kind];
      Object.assign(e, { x: e.homeX, y: e.homeY, prevX: e.homeX, prevY: e.homeY, vx: 0, vy: 0, facing: -1, hp: e.maxHp, shield: stats.shield, state: 'walk', time: 0, cooldown: 0, alive: e.wave === 1, waiting: e.wave > 1, risen: false, rage: 0, alert: 0, chasing: false });
    }
  }

  /** Zove sljedeći val u borbi; vraća false kad ih više nema. */
  callWave(left: number, right: number) {
    const next = this.list.filter((e) => e.waiting && e.homeX > left && e.homeX < right);
    if (!next.length) return false;
    const wave = Math.min(...next.map((e) => e.wave));
    for (const e of next) if (e.wave === wave) { e.waiting = false; e.alive = true; e.time = 0; }
    return true;
  }

  remember() {
    for (const e of this.list) { e.prevX = e.x; e.prevY = e.y; }
    for (const j of this.javelins) { j.prevX = j.x; j.prevY = j.y; }
  }

  update(dt: number) {
    const p = this.world.player;
    for (const e of this.list) {
      if (e.alive && Math.abs(e.x - p.x) < near) this.think(e, dt);
    }
    for (const j of this.javelins) {
      if (!j.flat) j.vy += JAVELIN.gravity * dt;
      j.x += j.vx * dt; j.y += j.vy * dt; j.left -= dt;
      const b = this.world.barrel;
      if (b?.target && j.x < b.x + b.w && j.x + j.w > b.x && j.y < b.y + b.h && j.y + j.h > b.y) { j.left = 0; b.hurt(); }
      if (!this.world.isFree(j)) { j.left = 0; this.world.events.push({ type: 'javelinHit', x: j.x + j.w / 2, y: j.y }); }
    }
    this.javelins = this.javelins.filter((j) => j.left > 0);
    this.updateBombs(dt);
    this.updateAxes(dt);
    for (const q of this.quakes) {
      q.prevX = q.x; q.x += q.dir * QUAKE.speed * dt; q.left -= dt;
      // Val ide samo po tlu i staje na rubu ili zidu.
      if (this.world.isFree({ x: q.x - 2, y: q.y + 2, w: 4, h: 12 }) || !this.world.isFree({ x: q.x - 2, y: q.y - 20, w: 4, h: 14 })) q.left = 0;
      const box = { x: q.x - QUAKE.width / 2, y: q.y - QUAKE.height, w: QUAKE.width, h: QUAKE.height }, b = this.world.barrel;
      if (q.left > 0 && this.world.touches(box)) this.world.hurtBy(q.x - q.dir * 20);
      if (q.left > 0 && b?.target && box.x < b.x + b.w && box.x + box.w > b.x && box.y < b.y + b.h && q.y > b.y) b.hurt();
    }
    this.quakes = this.quakes.filter((q) => q.left > 0);
  }

  private think(e: Enemy, dt: number) {
    const stats = ENEMIES[e.kind], p = this.world.player, hard = this.world.hard;
    e.time += dt;
    e.rage -= dt;
    e.cooldown -= dt * (e.rage > 0 ? HORN.faster : 1);
    e.vy = Math.min(e.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
    if (e.state === 'down') {
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (e.time > 1.4) e.alive = false;
      return;
    }
    if (e.y > this.world.level.height) { e.alive = false; return; }
    // Bačva na tlu zanima ih koliko i junak: idu na ono što je bliže.
    const b = this.world.ward, away = (o: { x: number; w: number }) => Math.abs(o.x + o.w / 2 - e.x - e.w / 2);
    const goal = b?.target && away(b) < away(p) && Math.abs(b.y + b.h - e.y - e.h) < 90 ? b : p;
    const dx = goal.x + goal.w / 2 - (e.x + e.w / 2), dy = goal.y + goal.h - (e.y + e.h);
    if (b?.target && e.x < b.x + b.w && e.x + e.w > b.x && e.y < b.y + b.h && e.y + e.h > b.y && (e.state === 'strike' || e.kind === 'skarabej')) b.hurt();
    const sees = Math.abs(dx) < stats.sight && Math.abs(dy) < stats.sightY && this.world.canBeHurt;
    const toward = (dx < 0 ? -1 : 1) as 1 | -1;
    const notices = stats.sight > 0 && Math.abs(dx) < stats.sight * AGGRO.sight && Math.abs(dy) < stats.sightY && this.world.canBeHurt;
    e.alert = notices ? e.alert + dt : 0;
    e.chasing = e.state === 'walk' && !e.hunts && this.pursues(e, dx, toward);
    switch (e.state) {
      case 'walk':
        if (stats.speed && e.hunts && Math.abs(dx) > 30) { e.facing = toward; e.vx = toward * stats.speed * hard.speed * 1.35 * (e.rage > 0 ? HORN.faster : 1); }
        else if (e.chasing) {
          e.facing = toward;
          // Tko gađa izdaleka, drži razmak; ostali prilaze sve do junaka.
          e.vx = Math.abs(dx) < (stats.lunge ? AGGRO.near : stats.sight * AGGRO.ranged) ? 0 : toward * stats.speed * hard.speed * AGGRO.pace * (e.rage > 0 ? HORN.faster : 1);
        } else if (stats.speed) {
          const off = e.x - e.homeX;
          if (Math.abs(off) > e.range && Math.sign(off) === e.facing) e.facing = -e.facing as 1 | -1;
          e.vx = e.facing * stats.speed * hard.speed * (e.rage > 0 ? HORN.faster : 1);
        } else { e.vx = 0; if (sees) e.facing = toward; }
        // Tko je okrenut leđima, ne vidi junaka: zato se isplati zaobići štit.
        if (sees && e.cooldown <= 0 && toward === e.facing) this.enter(e, 'windup');
        break;
      case 'windup':
        e.vx = 0;
        if (e.time >= stats.windup * hard.windup) {
          this.enter(e, 'strike');
          if (e.kind === 'bacac') this.throwJavelin(e, dx, dy);
          if (e.kind === 'gladijator') this.leap(e, dx);
          if (e.kind === 'viking') { const x = e.x + e.w / 2 + e.facing * 30; this.axes.push({ x, prevX: x, y: e.y + e.h - 46, dir: e.facing, gone: 0, back: false, owner: e.id }); this.world.events.push({ type: 'throw', x, y: e.y }); }
          if (e.kind === 'gusar' || e.kind === 'katapult') this.lob(e, dx, dy);
          if (e.kind === 'grmalj') this.quake(e);
          if (e.kind === 'trubac') this.blow(e);
          if (e.kind === 'sjenka') this.vanish(e);
        }
        break;
      case 'strike':
        if (e.kind === 'gladijator') { if (e.time > 0.15 && e.vy === 0) this.enter(e, 'rest'); }
        else e.vx = e.kind === 'sjenka' && e.time < SMOKE.pause ? 0 : e.facing * stats.lunge;
        if (e.time >= stats.strike) this.enter(e, 'rest');
        break;
      case 'rest':
        e.vx = 0;
        if (e.time >= stats.rest) { e.cooldown = stats.cooldown * hard.cooldown; this.enter(e, 'walk'); }
        break;
      case 'pile':
        e.vx = 0;
        if (e.time >= MUMMY.sleep) { e.risen = true; e.hp = Math.ceil(e.maxHp / 2); e.facing = toward; this.world.events.push({ type: 'mummyRise', x: e.x + e.w / 2, y: e.y + e.h }); this.enter(e, 'walk'); e.cooldown = 0.5; }
        break;
      case 'hurt':
        e.vx *= Math.exp(-dt * 7);
        if (e.time >= 0.32) { e.facing = toward; e.cooldown = 0.35; this.enter(e, 'walk'); }
        break;
    }
    this.move(e, dt);
  }

  /** Ide li neprijatelj za junakom: vidi ga, stigao se okrenuti i nije predaleko od svog mjesta. */
  private pursues(e: Enemy, dx: number, toward: 1 | -1) {
    if (!e.alert || !ENEMIES[e.kind].speed) return false;
    if (toward !== e.facing && e.alert < (e.shield ? AGGRO.turnShield : AGGRO.turn)) return false;
    return (e.x - e.homeX) * toward < e.range + AGGRO.leash * TILE && Math.abs(dx) > 0;
  }

  private enter(e: Enemy, state: EnemyState) {
    e.state = state;
    e.time = 0;
    if (state === 'windup') this.world.events.push({ type: 'windup', x: e.x + e.w / 2, y: e.y, enemy: e });
  }

  private updateAxes(dt: number) {
    const w = this.world, s = AXE.size;
    for (const a of this.axes) {
      a.prevX = a.x;
      const owner = this.list.find((e) => e.id === a.owner)!, dir = a.back ? -a.dir : a.dir;
      a.x += dir * AXE.speed * dt; a.gone += AXE.speed * dt;
      const box = { x: a.x - s / 2, y: a.y - s / 2, w: s, h: s }, b = w.ward;
      if (!a.back && (a.gone > AXE.reach || !w.isFree(box))) { a.back = true; a.gone = 0; }
      else if (a.back && ((owner.x + owner.w / 2 - a.x) * dir < 20 || a.gone > AXE.reach + 120)) { a.gone = -1; continue; }
      if (w.touches(box)) w.hurtBy(a.x - dir * 20);
      if (b?.target && box.x < b.x + b.w && box.x + s > b.x && box.y < b.y + b.h && box.y + s > b.y) b.hurt();
    }
    // Tko ostane bez vlasnika, padne.
    this.axes = this.axes.filter((a) => a.gone >= 0 && this.list.some((e) => e.id === a.owner && e.alive && e.state !== 'down'));
  }
  /** Bomba leti točno onamo gdje junak stoji, ali tek nakon stanke eksplodira. */
  private lob(e: Enemy, dx: number, dy: number) {
    const x = e.x + e.w / 2 + e.facing * 20, y = e.y + 6, t = e.kind === 'katapult' ? BOMB.air * 1.7 : BOMB.air;
    const far = dx - e.facing * 20, down = dy + e.h - 6;
    this.bombs.push({ x, y, prevX: x, prevY: y, vx: far / t, vy: (down - (PHYSICS.gravity * t * t) / 2) / t, fuse: t + BOMB.fuse, kicked: false });
    this.world.events.push({ type: 'throw', x, y });
  }
  hush() { this.javelins = []; for (const b of this.bombs) if (!b.kicked) b.y = this.world.level.height + 99; }
  /** Bomba iz topa tvrđave. */
  drop(x: number, y: number, vx: number, vy: number, fuse: number) { this.bombs.push({ x, y, prevX: x, prevY: y, vx, vy, fuse, kicked: false }); }
  arrow(x: number, y: number, dir: 1 | -1, speed: number) { this.javelins.push({ x, y, w: JAVELIN.width, h: JAVELIN.height, prevX: x, prevY: y, vx: dir * speed, vy: 0, left: 4, flat: true }); this.world.events.push({ type: 'throw', x, y }); }
  private updateBombs(dt: number) {
    const w = this.world, half = BOMB.size / 2;
    for (const b of this.bombs) {
      b.prevX = b.x; b.prevY = b.y; b.fuse -= dt;
      b.vy = Math.min(b.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
      const side = { x: b.x + b.vx * dt - half, y: b.y - BOMB.size, w: BOMB.size, h: BOMB.size - 2 };
      if (w.isFree(side)) b.x += b.vx * dt; else b.vx *= -0.3;
      const next = b.y + b.vy * dt;
      if (b.vy < 0 || (w.isFree({ x: b.x - half, y: next - BOMB.size, w: BOMB.size, h: BOMB.size }) && !w.ledgeAt(b.x, b.y, next))) b.y = next;
      else { b.y = Math.round(next / TILE) * TILE; b.vy = b.vy > 500 ? -170 : 0; b.vx *= b.vy ? 0.35 : Math.exp(-dt * 9); }
      // Vraćena bomba plane čim dotakne protivnika.
      if (b.kicked && this.list.some((e) => e.alive && e.state !== 'down' && Math.abs(e.x + e.w / 2 - b.x) < e.w / 2 + half && b.y > e.y && b.y - BOMB.size < e.y + e.h)) b.fuse = 0;
      if (b.kicked && w.boss?.bombed(b.x, b.y - half)) b.fuse = 0;
      if (b.fuse <= 0) this.explode(b.x, b.y - half, b.kicked);
    }
    this.bombs = this.bombs.filter((b) => b.fuse > 0 && b.y < w.level.height);
  }
  private explode(x: number, y: number, kicked: boolean) {
    const w = this.world, p = w.player, b = w.ward, r = BOMB.radius;
    w.events.push({ type: 'explode', x, y });
    const near = (o: { x: number; y: number; w: number; h: number }) => Math.hypot(Math.max(o.x - x, 0, x - o.x - o.w), Math.max(o.y - y, 0, y - o.y - o.h)) < r;
    if (!kicked && near(p)) w.hurtBy(x);
    if (b?.target && near(b)) b.hurt();
    if (kicked) for (const e of this.list) if (e.alive && e.state !== 'down' && near(e)) this.hit(e, { damage: w.loadout.damage + BOMB.damage, dir: e.x + e.w / 2 < x ? -1 : 1, breaksShield: true, fromAbove: true });
  }
  /** Udarac vrati bombu; vraća true ako ju je pogodio. */
  kick(blade: { x: number; y: number; w: number; h: number }, dir: 1 | -1) {
    let any = false;
    for (const b of this.bombs) {
      if (b.kicked || b.x < blade.x || b.x > blade.x + blade.w || b.y - BOMB.size > blade.y + blade.h || b.y < blade.y) continue;
      Object.assign(b, { kicked: true, vx: dir * BOMB.kickX, vy: BOMB.kickY, fuse: 1.1 });
      // Protiv tvrđave bomba leti ravno u nju, s koje god strane arene.
      const boss = this.world.boss;
      if (boss?.kind === 'tvrdjava' && dir > 0) { const to = boss.x - boss.width / 2 + 30 - b.x, t = Math.max(0.3, to / 760); Object.assign(b, { vx: to / t, vy: (boss.floor - 150 - b.y - (PHYSICS.gravity * t * t) / 2) / t, fuse: t + 0.4 }); }
      this.world.events.push({ type: 'bombKick', x: b.x, y: b.y });
      any = true;
    }
    return any;
  }

  /** Skok na junaka; ako bi doskočio u provaliju, skoči kraće. */
  private leap(e: Enemy, dx: number) {
    const air = (2 * LEAP.up) / PHYSICS.gravity, most = ENEMIES.gladijator.lunge * air;
    let far = Math.max(-most, Math.min(most, dx));
    const lands = (d: number) => !this.world.isFree({ x: e.x + d + 6, y: e.y + e.h + 4, w: e.w - 12, h: 100 });
    for (let i = 0; i < 4 && !lands(far); i++) far *= 0.6;
    if (!lands(far)) far = 0;
    e.vx = far / air;
    e.vy = -LEAP.up;
    this.world.events.push({ type: 'leap', x: e.x + e.w / 2, y: e.y + e.h });
  }
  /** Dim: ako iza junaka ima čvrstog tla, sjenka se ondje pojavi, a inače navali s mjesta. */
  private vanish(e: Enemy) {
    const w = this.world, p = w.player, mid = e.x + e.w / 2, px = p.x + p.w / 2, side = px > mid ? 1 : -1;
    w.events.push({ type: 'smoke', x: mid, y: e.y + e.h / 2 });
    const x = px + side * SMOKE.behind - e.w / 2;
    if (!w.isFree({ x, y: e.y - 2, w: e.w, h: e.h }) || w.isFree({ x: x + 6, y: e.y + e.h + 2, w: e.w - 12, h: 14 })) return;
    e.x = e.prevX = x; e.facing = -side as 1 | -1; e.vx = 0;
    w.events.push({ type: 'smoke', x: x + e.w / 2, y: e.y + e.h / 2 });
  }
  /** Rog: zvučni val ide ravno, a svi u blizini na neko vrijeme pobjesne. */
  private blow(e: Enemy) {
    const x = e.x + e.w / 2 + e.facing * 34 - HORN.width / 2, y = e.y + e.h - HORN.height - 22;
    this.javelins.push({ x, y, w: HORN.width, h: HORN.height, prevX: x, prevY: y, vx: e.facing * HORN.speed, vy: 0, left: HORN.life, flat: true, look: 'zvuk' });
    for (const o of this.list) if (o !== e && o.kind !== 'trubac' && o.alive && Math.abs(o.x - e.x) < HORN.rouse && Math.abs(o.y - e.y) < 200) o.rage = HORN.rage;
    this.world.events.push({ type: 'horn', x: x + 20, y });
  }
  private quake(e: Enemy) {
    const x = e.x + e.w / 2 + e.facing * 62, y = e.y + e.h;
    for (const dir of [-1, 1] as const) this.quakes.push({ x, prevX: x, y, dir, left: QUAKE.time });
    this.world.events.push({ type: 'quake', x, y });
  }

  private throwJavelin(e: Enemy, dx: number, dy: number) {
    const time = Math.max(0.35, Math.abs(dx) / JAVELIN.speed);
    const x = e.x + e.w / 2 + e.facing * 26 - JAVELIN.width / 2, y = e.y + 18;
    const vy = Math.max(-420, Math.min(200, (dy - 10) / time - (JAVELIN.gravity * time) / 2));
    this.javelins.push({ x, y, w: JAVELIN.width, h: JAVELIN.height, prevX: x, prevY: y, vx: e.facing * JAVELIN.speed, vy, left: 3 });
    this.world.events.push({ type: 'throw', x, y });
  }

  private move(e: Enemy, dt: number) {
    const w = this.world;
    const box = { x: e.x, y: e.y + e.vy * dt, w: e.w, h: e.h };
    let grounded = false;
    if (w.isFree(box)) e.y = box.y;
    else { if (e.vy > 0) { grounded = true; e.y = Math.round((e.y + e.h) / 2) * 2 - e.h; } e.vy = 0; }
    if (!e.vx) return;
    const next = { x: e.x + e.vx * dt, y: e.y - 1, w: e.w, h: e.h - 1 };
    const front = e.vx > 0 ? next.x + e.w : next.x;
    const edge = grounded && w.isFree({ x: front - 2, y: e.y + e.h + 2, w: 4, h: 12 });
    if (!w.isFree(next) || edge) {
      e.vx = 0;
      // Hrvač se od zida i od ruba odbije natrag.
      if ((e.state === 'walk' && !e.chasing) || (e.kind === 'hrvac' && e.state === 'strike')) e.facing = -e.facing as 1 | -1;
      return;
    }
    e.x = next.x;
  }

  /** Vraća što se dogodilo: udarac prošao, štit zaustavio ili štit razbijen. */
  hit(e: Enemy, hit: Hit): 'hurt' | 'down' | 'blocked' | 'shield' {
    const w = this.world, x = e.x + e.w / 2, y = e.y + e.h / 2;
    const frontal = hit.dir === -e.facing && !hit.fromAbove;
    if (e.kind === 'hrvac' && e.state === 'strike' && !hit.breaksShield && !hit.fling) {
      w.events.push({ type: 'shieldBlock', x, y, enemy: e });
      return 'blocked';
    }
    if (e.shield && frontal && !hit.fling) {
      if (!hit.breaksShield) {
        w.events.push({ type: 'shieldBlock', x: x + e.facing * 26, y, enemy: e });
        return 'blocked';
      }
      e.shield = false;
      e.vx = hit.dir * 260;
      this.enter(e, 'hurt');
      w.events.push({ type: 'shieldBreak', x: x + e.facing * 26, y, enemy: e });
      return 'shield';
    }
    if (e.state !== 'pile') e.hp -= hit.fling ? e.hp : hit.damage;
    if (e.kind === 'mumija' && e.hp <= 0 && e.state !== 'pile' && !e.risen && !hit.fling) {
      this.enter(e, 'pile');
      w.events.push({ type: 'mummyPile', x, y });
      return 'hurt';
    }
    if (e.hp <= 0) {
      e.vx = hit.dir * (hit.fling ? 760 : 260);
      e.vy = hit.fling ? -720 : -460;
      this.enter(e, 'down');
      w.events.push({ type: 'enemyDown', x, y, enemy: e });
      return 'down';
    }
    // Grmalja u zamahu udarac ne zaustavi.
    if (e.kind === 'katapult') { w.events.push({ type: 'enemyHurt', x, y, enemy: e }); return 'hurt'; }
    if (e.kind !== 'grmalj' || (e.state !== 'windup' && e.state !== 'strike')) { e.vx = hit.dir * (e.kind === 'grmalj' ? 90 : 300); this.enter(e, 'hurt'); }
    w.events.push({ type: 'enemyHurt', x, y, enemy: e });
    return 'hurt';
  }
}
