import {
  BARREL, DEFENSE, EAST, FINALE, HELMETS, FROST, GAMES, CHARGE, LIANA, SWAY, FIST, HEALTH, HEROES, PHYSICS, POTION, POUND, POWER, PUSH, RESPAWN, SLIDE, STOMP, SWORD, TILE, WATER, WIND, PLATFORMS, POT, hardness, type Hardness, type HeroId,
} from '../config/balance';
import { armorStops, loadoutOf, type Loadout } from '../config/economy';
import { Boss } from './boss';
import { Barrel } from './barrel';
import { Frost } from './frost';
import { Games } from './games';
import { Defense } from './defense';
import { East } from './east';
import { Traps } from './traps';
import { Lianas } from './lianas';
import { Trials } from './trials';
import { Platforms, type Platform } from './platforms';
import { Enemies, type Enemy } from './enemies';
import { Cell, type Level, type LevelObject } from './level';

/** Stanje tipki u jednom koraku. "Pressed" vrijedi samo u koraku pritiska. */
export interface Input {
  left: boolean; right: boolean; jump: boolean;
  jumpPressed: boolean; attackPressed: boolean; specialPressed: boolean; swapPressed: boolean;
}
export const NO_INPUT: Input = {
  left: false, right: false, jump: false,
  jumpPressed: false, attackPressed: false, specialPressed: false, swapPressed: false,
};

export type Action = 'none' | 'slide' | 'charge' | 'poundHang' | 'pound' | 'poundLand';
export type SolidKind = 'wall' | 'floor' | 'vine' | 'pot' | 'block' | 'lever' | 'gate' | 'rock';

export interface Solid {
  id: number; kind: SolidKind;
  x: number; y: number; w: number; h: number;
  prevX: number; prevY: number;
  homeX: number; homeY: number;
  vy: number;
  /** false = razbijeno, otvoreno ili pritisnuto. */
  active: boolean;
  key?: string;
}

export interface Player {
  hero: HeroId;
  /** Gornji lijevi kut tijela za sudare. */
  x: number; y: number; w: number; h: number;
  prevX: number; prevY: number; prevH: number;
  vx: number; vy: number;
  facing: 1 | -1;
  grounded: boolean; pushing: boolean; crouched: boolean;
  action: Action; actionTime: number;
  attackTime: number;
  airJumps: number;
  hearts: number;
  /** Neranjivost i ošamućenost nakon udarca. */
  safe: number; stun: number;
  /** Preostalo vrijeme čarobnog napitka. */
  potion: number;
}

export interface Pickup {
  id: number; kind: 'coin' | 'amulet' | 'potion' | 'kljuc';
  key?: string;
  x: number; y: number; w: number; h: number;
  taken: boolean;
  /** Predmet je u vrču i pojavi se tek kad se vrč razbije. */
  inside?: Solid;
  /** Napitak se vraća nakon nekog vremena. */
  backIn: number;
  /** Napitak iz vrča: jednokratan je i nestaje nakon poraza. */
  dropped?: boolean;
}

export type GameEvent =
  | { type: 'jump' | 'airJump' | 'land' | 'slide' | 'charge' | 'poundStart' | 'attack' | 'swap' | 'noRoom' | 'fell' | 'respawn' | 'win' | 'hurt' | 'armor' | 'defeat' | 'stomp' | 'potionEnd' | 'potionRefused' | 'throw' | 'javelinHit' | 'bounce' | 'creak' | 'crumble' | 'snap' | 'windWarn' | 'windStart' | 'arenaClear' | 'beat' | 'cart'
    | 'steam' | 'tileGood' | 'tileBad' | 'mosaicDone' | 'goose' | 'geeseDone' | 'gooseFlap' | 'waveStart' | 'swept' | 'lampOut' | 'lampLit' | 'bossLeap' | 'bossSlam' | 'bossBarrel' | 'waveCall'
    | 'barrelUp' | 'barrelThrow' | 'barrelDown' | 'barrelLand' | 'barrelHit' | 'barrelBroken' | 'barrelLost' | 'needBarrel' | 'leap' | 'quake' | 'trapSafe' | 'grab' | 'swingOff' | 'explode' | 'bombKick' 
    | 'torch' | 'mirror' | 'crystal' | 'dart' | 'rockLand' | 'siteHit' | 'siteLost' | 'siteSaved' | 'siteStart' | 'mummyRise' | 'mummyPile' | 'bossShot'
    | 'drum' | 'drumGood' | 'drumBad' | 'splash' | 'swim' | 'diskTake' | 'diskThrow' | 'diskLand' | 'targetHit' | 'targetsDone' | 'bossWheel'
    | 'ballKick' | 'ballBounce' | 'ballBack' | 'device' | 'deviceWait' | 'cabbage' | 'logBreak' | 'horn' | 'bossShield' | 'bossLand'
    | 'bambooGrab' | 'bambooFling' | 'gong' | 'taiko' | 'smoke' | 'bossGong' | 'bossSwap'
    | 'goalBlocked'
    | 'kiteTake' | 'kiteOpen' | 'icicleWarn' | 'icicleFall' | 'bossStuck'
    | 'bossWake' | 'bossRam' | 'bossTired' | 'bossPhase' | 'bossDown' | 'bossHit' | 'bossGuard' | 'stoneLand' | 'bossWarn'; x: number; y: number }
  | { type: 'poundHit'; x: number; y: number }
  | { type: 'bump'; x: number; y: number }
  | { type: 'broken' | 'resist' | 'lever' | 'gateOpen' | 'blockLand'; x: number; y: number; solid: Solid }
  | { type: 'coin' | 'amulet' | 'potion' | 'kljuc'; x: number; y: number; pickup: Pickup }
  | { type: 'helmet' | 'windup' | 'enemyHurt' | 'enemyDown' | 'shieldBlock' | 'shieldBreak'; x: number; y: number; enemy: Enemy }
  | { type: 'plate'; x: number; y: number; id: number }
  | { type: 'checkpoint'; x: number; y: number; id: number };

const SOLID_KINDS = new Set<string>(['wall', 'floor', 'vine', 'pot', 'block', 'lever', 'gate', 'rock']);
const EPS = 0.001;

interface Rect { x: number; y: number; w: number; h: number }
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w - EPS && a.x + a.w > b.x + EPS && a.y < b.y + b.h - EPS && a.y + a.h > b.y + EPS;
const approach = (v: number, target: number, by: number) =>
  v < target ? Math.min(v + by, target) : Math.max(v - by, target);

/**
 * Cijela logika levela bez ijedne ovisnosti o Phaseru.
 * Zato se isti kod izvodi u igri i u testovima.
 */
export class World {
  readonly level: Level;
  readonly player: Player;
  solids: Solid[] = [];
  events: GameEvent[] = [];
  time = 0;
  won = false;
  /** Junak je stigao do cilja, ali se mora vratiti po preostale: potjera i dvokolica tada stanu. */
  mopUp = false;
  /** Zadnji dio levela, od-do u pikselima. */
  readonly finale: { from: number; to: number };
  /** Bez srca: level je gotov i kreće se ispočetka, s novim svijetom. */
  defeated = false;
  readonly enemies: Enemies;
  pickups: Pickup[];
  readonly hard: Hardness;
  /** Sjeme slučajnosti; igra ga postavi pri ulasku u level, a testovi drže stalnim. */
  seed = 1;
  /** Uzastopni vrčevi bez napitka. */
  private luckless = 0;
  readonly platforms: Platforms;
  readonly trials: Trials;
  readonly lianas: Lianas;
  readonly traps: Traps;
  readonly frost: Frost;
  readonly games: Games;
  readonly defense: Defense;
  readonly east: East;
  /** Visina zadnjeg tla pod nogama; tko padne puno niže, pao je u provaliju. */
  private lastFloor = 0;
  /** Brzina dvokolice. */
  private pace: number = GAMES.chariot.cruise;
  /** Bačva napitka, ako je level ima. */
  barrel: Barrel | null = null;
  readonly boss: Boss | null;
  /** Pomična platforma pod nogama. */
  standingOn: Platform | null = null;
  private readonly plates: (LevelObject & { done: boolean })[];
  private readonly arenas: (LevelObject & { done: boolean })[];
  /** Oluja: trenutna faza i smjer. */
  gale: { phase: 'calm' | 'warn' | 'gust'; time: number } = { phase: 'calm', time: 0 };
  /** Primljeni udarci, za oklop. */
  private hitsTaken = 0;
  /** Preostalo vrijeme do povratka nakon pada; 0 = junak je u igri. */
  respawnIn = 0;
  checkpoint: { x: number; y: number; id: number };

  private coyote = 0;
  private jumpBuffer = 0;
  private specialBuffer = 0;
  private attackBuffer = 0;
  private attackCooldown = 0;
  private chargeCooldown = 0;
  private jumpHeld = false;
  /** Igrač drži tipku skoka (za viši odskok s neprijatelja). */
  private holdsJump = false;
  private refused = 0;
  /** Kameni blokovi koji već stoje na svom postolju. */
  private locked = new Set<number>();
  private carriedBy = new Map<number, Platform>();
  /** Smjer koji igrač upravo drži: -1, 0 ili 1. */
  private moveDir = 0;
  private swordHits = new Set<number>();
  private readonly checkpoints: LevelObject[];
  private readonly goal: LevelObject;

  constructor(level: Level, readonly loadout: Loadout = loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 }), collected: ReadonlySet<number> = new Set()) {
    this.level = level;
    this.hard = hardness(level.hardness, level.world);
    this.checkpoints = level.objects.filter((o) => o.kind === 'checkpoint');
    this.goal = level.objects.find((o) => o.kind === 'goal')!;
    this.checkpoint = { ...level.spawn, id: -1 };
    this.finale = this.lastStretch();
    this.solids = level.objects.filter((o) => SOLID_KINDS.has(o.kind)).map((o) => ({
      id: o.id, kind: o.kind as SolidKind, x: o.x, y: o.y, w: o.w, h: o.h,
      prevX: o.x, prevY: o.y, homeX: o.x, homeY: o.y, vy: 0, active: true,
      key: o.props.key as string | undefined,
    }));
    this.player = {
      hero: 'xiretsa', x: 0, y: 0, w: 0, h: 0, prevX: 0, prevY: 0, prevH: 0, vx: 0, vy: 0, facing: 1,
      grounded: true, pushing: false, crouched: false, action: 'none', actionTime: 0, attackTime: 0, airJumps: 0,
      hearts: loadout.hearts, safe: 0, stun: 0, potion: 0,
    };
    this.pickups = level.objects.filter((o) => o.kind === 'coin' || o.kind === 'amulet' || o.kind === 'potion' || o.kind === 'kljuc').map((o) => ({
      key: o.props.key as string | undefined, id: o.id, kind: o.kind as Pickup['kind'], x: o.x, y: o.y, w: o.w, h: o.h, taken: collected.has(o.id), backIn: 0,
      inside: this.solids.find((s) => s.kind === 'pot' && overlaps(s, o)),
    }));
    this.enemies = new Enemies(this, level.objects);
    this.platforms = new Platforms(this, level.objects);
    this.trials = new Trials(this, level.objects);
    this.lianas = new Lianas(this, level.objects);
    this.traps = new Traps(this, level.objects);
    this.frost = new Frost(this, level.objects);
    this.games = new Games(this, level.objects);
    this.defense = new Defense(this, level.objects);
    this.east = new East(this, level.objects);
    const cask = level.objects.find((o) => o.kind === 'bacva');
    if (cask) this.barrel = new Barrel(this, cask);
    const lair = level.objects.find((o) => o.kind === 'boss');
    this.boss = lair ? new Boss(this, lair) : null;
    if (this.boss?.kind === 'carinik') this.barrel = new Barrel(this, null, true);
    this.plates = level.objects.filter((o) => o.kind === 'plate').map((o) => ({ ...o, done: false }));
    this.arenas = level.objects.filter((o) => o.kind === 'arena').map((o) => ({ ...o, done: false }));
    this.placeAtCheckpoint();
    this.traps.start();
  }

  /** Napitak djeluje samo dok je u igri Xiretsa. */
  get potent() { return this.player.potion > 0 && this.player.hero === 'xiretsa'; }
  get canBeHurt() { return this.respawnIn <= 0 && !this.won && !this.defeated; }

  step(input: Input) {
    const dt = PHYSICS.step;
    const p = this.player;
    p.prevX = p.x; p.prevY = p.y; p.prevH = p.h;
    for (const s of this.solids) { s.prevX = s.x; s.prevY = s.y; }
    this.enemies.remember();
    this.platforms.update(dt);
    this.ridePlatform();
    this.updateBlocks(dt);
    if (this.defeated) return;

    if (this.respawnIn > 0) {
      this.respawnIn -= dt;
      if (this.respawnIn <= 0) {
        this.placeAtCheckpoint();
        this.player.safe = HEALTH.safeTime;
        this.emit('respawn');
      }
      return;
    }
    if (this.won) input = NO_INPUT;
    else this.time += dt;

    if (this.level.rule === 'dvokolica') this.pace = input.left ? GAMES.chariot.slow : input.right ? GAMES.chariot.fast : GAMES.chariot.cruise;
    if (this.frost.rolling && !this.won) input = { ...input, right: true, left: false };
    this.tickTimers(input, dt);
    if (input.swapPressed) this.swap();
    this.updateSpecial(dt);
    this.updateSword(dt);
    this.lianas.update(dt);
    if (this.lianas.held !== null) this.hang(input);
    else if (this.east.held !== null) this.cling(input, dt);
    else {
      this.updateRun(input, dt);
      this.updateJump(input, dt);
      this.frost.glide(input.jump, dt);
      if (this.level.wind) this.blow(dt);
      if (this.level.sway) this.slideDeck(dt);
      this.slideRoof(dt);
      p.pushing = false;
      this.moveX(p.vx * dt);
      this.moveY(p.vy * dt);
    }
    this.barrel?.update(dt);
    this.enemies.update(dt);
    this.trials.update(dt);
    this.traps.update(dt);
    this.frost.update(dt);
    this.games.update(dt);
    this.defense.update(dt);
    this.east.update(dt);
    if (this.canBeHurt) this.fight();
    if (this.boss && !this.defeated) this.duel(dt, this.boss);
    this.updatePickups(dt);
    this.updateGoals();
    this.updateTriggers();
  }

  // ---------- kretanje ----------

  private tickTimers(input: Input, dt: number) {
    const p = this.player;
    this.holdsJump = input.jump;
    this.coyote = p.grounded ? PHYSICS.coyoteTime : this.coyote - dt;
    this.jumpBuffer = input.jumpPressed ? PHYSICS.jumpBuffer : this.jumpBuffer - dt;
    this.specialBuffer = input.specialPressed ? PHYSICS.jumpBuffer : this.specialBuffer - dt;
    this.attackBuffer = input.attackPressed ? SWORD.buffer : this.attackBuffer - dt;
    this.attackCooldown -= dt;
    this.chargeCooldown -= dt;
    p.safe -= dt;
    this.shrugged -= dt;
    p.stun -= dt;
    if (p.potion > 0 && (p.potion -= dt) <= 0) this.emit('potionEnd');
  }

  private updateRun(input: Input, dt: number) {
    const p = this.player;
    const stats = HEROES[p.hero];
    if (p.stun > 0) { this.moveDir = 0; p.vx = approach(p.vx, 0, 500 * dt); return; }
    const dir = (this.moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0));
    if (p.action === 'slide' || p.action === 'charge') {
      p.vx = p.facing * (p.action === 'slide' ? SLIDE.speed : CHARGE.speed);
      return;
    }
    if (p.action === 'poundHang' || p.action === 'pound' || p.action === 'poundLand') {
      p.vx = 0;
      return;
    }
    // Let s odskočne daske zadržava zalet; tko drži lijevo, uspori.
    if (this.games.vault) { if (input.left) p.vx = approach(p.vx, 100, 1100 * dt); return; }
    if (dir) p.facing = dir as 1 | -1;
    const top = (p.crouched ? SLIDE.crawlSpeed : stats.maxSpeed) * (this.potent ? POTION.speed : 1) * (this.barrel?.held ? BARREL.slow : 1) * (this.frost.rolling ? this.pace : 1) * (this.games.pool ? GAMES.water.speed : 1) * (this.defense.muddy ? DEFENSE.mud : 1);
    // Na ledu junak teško kreće i još teže staje.
    const ice = this.frost.slippery ? FROST.ice : null;
    const rate = p.grounded ? (dir ? stats.accel * (ice?.accel ?? 1) : stats.friction * (ice?.friction ?? 1)) : stats.airAccel;
    p.vx = approach(p.vx, dir * top, rate * dt);
  }

  private updateJump(input: Input, dt: number) {
    const p = this.player;
    const stats = HEROES[p.hero];
    if (p.action === 'poundHang') { p.vy = 0; return; }
    if (p.action === 'pound') { p.vy = POUND.speed; return; }

    const pool = this.games.pool;
    if (pool) {
      p.vy = p.vy > GAMES.water.sink ? approach(p.vy, GAMES.water.sink, 3200 * dt) : Math.min(p.vy + GAMES.water.gravity * dt, GAMES.water.sink);
      p.airJumps = 0; this.jumpHeld = false;
      if (this.jumpBuffer <= 0 || p.stun > 0 || (p.crouched && !this.standUp())) return;
      this.games.stroke(pool.y);
      this.setAction('none'); this.jumpBuffer = 0; this.coyote = 0; p.grounded = false;
      return;
    }
    p.vy = Math.min(p.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
    if (this.jumpHeld && !input.jump && p.vy < 0) p.vy *= PHYSICS.jumpCut;
    if (!input.jump || p.vy >= 0) this.jumpHeld = false;

    if (this.jumpBuffer <= 0 || p.action === 'poundLand' || p.stun > 0) return;
    if (p.crouched && !this.standUp()) return;
    if (this.coyote > 0 && this.games.launch()) { this.setAction('none'); this.jumpBuffer = 0; this.coyote = 0; p.grounded = false; return; }
    if (this.coyote > 0) {
      p.vy = -stats.jumpSpeed * (this.barrel?.held ? BARREL.jump : 1);
      this.emit('jump');
    } else if (p.airJumps > 0) {
      p.airJumps--;
      p.vy = -stats.airJumpSpeed;
      this.emit('airJump');
    } else return;
    this.setAction('none');
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.jumpHeld = true;
    p.grounded = false;
  }

  /** Junak na platformi putuje s njom. */
  private ridePlatform() {
    const p = this.player, f = this.standingOn;
    if (!f || !this.platforms.solidTop(f)) return;
    const box = { x: p.x + f.x - f.prevX, y: f.y - p.h, w: p.w, h: p.h };
    if (this.isFree(box)) { p.x = box.x; p.y = box.y; }
    else if (this.isFree({ ...box, x: p.x })) p.y = box.y;
  }

  /** Junak visi na lijani: šake drže njezin kraj, a skok ga odbaci u smjeru zamaha. */
  private hang(input: Input) {
    const p = this.player, l = this.lianas.current!, t = this.lianas.tip(l), speed = this.lianas.speed(l);
    p.x = t.x - p.w / 2; p.y = t.y - 8; p.vx = speed; p.vy = 0; p.grounded = false; this.standingOn = null;
    if (Math.abs(speed) > 40) p.facing = speed < 0 ? -1 : 1;
    this.setAction('none');
    if (p.stun <= 0 && this.jumpBuffer <= 0) return;
    const jumped = this.jumpBuffer > 0, dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this.lianas.release();
    this.jumpBuffer = 0;
    if (!jumped) return;
    p.vx = Math.max(-520, Math.min(520, speed * LIANA.boost + dir * 160));
    p.vy = -LIANA.up;
    p.airJumps = HEROES[p.hero].airJumps;
    this.jumpHeld = true;
    this.emit('swingOff');
  }

  /** Junak na bambusu: smjer savija stabljiku, a skok ga odbaci. */
  private cling(input: Input, dt: number) {
    const p = this.player, dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this.east.bend(dir, dt);
    const t = this.east.hands;
    p.x = t.x - p.w / 2; p.y = t.y - 8; p.vx = 0; p.vy = 0; p.grounded = false; this.standingOn = null;
    if (dir) p.facing = dir as 1 | -1;
    this.setAction('none');
    if (p.stun > 0) { this.east.release(); return; }
    if (this.jumpBuffer <= 0) return;
    Object.assign(p, this.east.fling());
    this.jumpBuffer = 0;
    p.airJumps = HEROES[p.hero].airJumps;
  }
  /** Kosi krov polako vuče prema strehi. */
  private slideRoof(dt: number) {
    const p = this.player, dir = this.east.slide;
    if (!dir) return;
    const box = { x: p.x + dir * EAST.roof * dt, y: p.y, w: p.w, h: p.h };
    if (this.isFree(box)) p.x = box.x;
  }

  /** Nagib palube od -1 do 1. */
  get tilt() { return this.level.sway ? Math.sin((this.time * Math.PI * 2) / SWAY.period) : 0; }
  /** Brod se nagne, a junak na palubi klizi. Xilebo je teži, pa klizi manje. */
  private slideDeck(dt: number) {
    const p = this.player;
    if (!p.grounded) return;
    const box = { x: p.x + this.tilt * SWAY.push * (p.hero === 'xilebo' ? 0.6 : 1) * dt, y: p.y, w: p.w, h: p.h };
    if (this.isFree(box)) p.x = box.x;
  }
  /** Polica (jednosmjerna) ili platforma između dviju visina; za bombe. */
  ledgeAt(x: number, from: number, to: number) {
    const ty = Math.floor(to / TILE), tx = Math.floor(x / TILE);
    return this.cell(tx, ty) === Cell.OneWay && from <= ty * TILE + 1;
  }

  /** Nalet vjetra gura junaka; iza zida je zavjetrina. */
  private blow(dt: number) {
    const g = this.gale, p = this.player;
    g.time += dt;
    if (g.phase === 'calm' && g.time > WIND.calm) { g.phase = 'warn'; g.time = 0; this.emit('windWarn'); }
    else if (g.phase === 'warn' && g.time > WIND.warn) { g.phase = 'gust'; g.time = 0; this.emit('windStart'); }
    else if (g.phase === 'gust' && g.time > WIND.gust) { g.phase = 'calm'; g.time = 0; }
    if (g.phase !== 'gust' || this.sheltered()) return;
    const push = this.level.wind * (p.hero === 'xilebo' ? WIND.heavy : 1) * dt;
    const box = { x: p.x + push, y: p.y, w: p.w, h: p.h };
    if (this.isFree(box)) p.x = box.x;
  }
  sheltered(): boolean {
    const p = this.player, dir = -Math.sign(this.level.wind);
    const from = dir > 0 ? p.x + p.w : p.x - WIND.shelter * TILE;
    return !this.isFree({ x: from, y: p.y + p.h - 50, w: WIND.shelter * TILE, h: 40 });
  }

  // ---------- posebne moći ----------

  private updateSpecial(dt: number) {
    const p = this.player;
    p.actionTime += dt;
    if (p.action === 'slide' && (p.actionTime >= SLIDE.time || !p.grounded)) this.setAction('none');
    if (p.action === 'charge' && p.actionTime >= CHARGE.time) {
      this.setAction('none');
      this.chargeCooldown = CHARGE.cooldown;
    }
    if (p.action === 'poundHang' && p.actionTime >= POUND.hang) this.setAction('pound');
    if (p.action === 'poundLand' && p.actionTime >= POUND.recover) this.setAction('none');
    if (p.crouched && p.action !== 'slide') this.standUp();

    if (this.specialBuffer <= 0 || p.action !== 'none' || p.stun > 0) return;
    if (this.barrel?.held) { this.barrel.putDown(); this.specialBuffer = 0; return; }
    if (p.hero === 'xiretsa') {
      if (!p.grounded) return;
      this.crouch();
      this.setAction('slide');
      this.emit('slide');
    } else if (p.grounded) {
      if (this.chargeCooldown > 0) return;
      this.setAction('charge');
      this.swordHits.clear();
      this.emit('charge');
    } else {
      this.setAction('poundHang');
      this.swordHits.clear();
      this.emit('poundStart');
    }
    this.specialBuffer = 0;
  }

  private setAction(action: Action) {
    this.player.action = action;
    this.player.actionTime = 0;
  }

  private crouch() {
    const p = this.player;
    if (p.crouched) return;
    p.crouched = true;
    p.y += p.h - SLIDE.height;
    p.h = SLIDE.height;
  }

  private standUp(): boolean {
    const p = this.player;
    const h = HEROES[p.hero].height;
    const box = { x: p.x, y: p.y + p.h - h, w: p.w, h };
    if (!this.isFree(box)) return false;
    p.y = box.y; p.h = h; p.crouched = false;
    return true;
  }

  private swap() {
    const p = this.player;
    const next: HeroId = p.hero === 'xiretsa' ? 'xilebo' : 'xiretsa';
    const { width: w, height: h } = HEROES[next];
    const cx = p.x + p.w / 2;
    // Uz zid nema mjesta za širi trbuh: pokušaj ga malo odmaknuti.
    for (const nudge of [0, 8, -8, 17, -17]) {
      const box = { x: cx - w / 2 + nudge, y: p.y + p.h - h, w, h };
      if (!this.isFree(box)) continue;
      if (this.barrel?.held) this.barrel.putDown();
      Object.assign(p, box, { hero: next, crouched: false, airJumps: 0 });
      this.setAction('none');
      p.attackTime = 0;
      this.emit('swap');
      return;
    }
    this.emit('noRoom');
  }

  private updateSword(dt: number) {
    const p = this.player;
    if (p.attackTime > 0) p.attackTime -= dt;
    if (this.attackBuffer > 0 && this.barrel?.held && p.stun <= 0) { this.attackBuffer = 0; this.attackCooldown = 0.3; this.barrel.throwIt(); return; }
    if (this.attackBuffer > 0 && this.games.held && p.stun <= 0 && !p.crouched) { this.attackBuffer = 0; this.attackCooldown = 0.3; this.games.throwIt(); return; }
    if (this.attackBuffer > 0 && p.attackTime <= 0 && this.attackCooldown <= 0 && !p.crouched && p.action === 'none' && p.stun <= 0) {
      this.attackBuffer = 0;
      p.attackTime = SWORD.time;
      this.attackCooldown = SWORD.time + SWORD.cooldown;
      this.swordHits.clear();
      this.emit('attack');
    }
    if (p.attackTime <= 0) return;
    const reach = p.hero === 'xilebo' ? FIST.reach : SWORD.reach;
    const blade = {
      x: p.facing > 0 ? p.x + p.w / 2 : p.x - reach,
      y: p.y - 6, w: p.w / 2 + reach, h: p.h + 4,
    };
    for (const s of this.solids) {
      if (!s.active || this.swordHits.has(s.id) || !overlaps(blade, s)) continue;
      this.swordHits.add(s.id);
      if (s.kind === 'vine' || s.kind === 'pot') this.breakSolid(s);
      else if (s.kind === 'rock' && this.potent) this.breakSolid(s);
      else if (s.kind === 'wall' || s.kind === 'rock') this.emitSolid('resist', s);
    }
    for (const e of this.enemies.list) {
      if (!e.alive || e.state === 'down' || this.swordHits.has(e.id) || !overlaps(blade, e)) continue;
      this.swordHits.add(e.id);
      this.enemies.hit(e, { damage: this.damage, dir: p.facing, breaksShield: p.hero === 'xilebo' });
    }
    if (this.boss && !this.swordHits.has(-1) && overlaps(blade, this.boss.body)) {
      this.swordHits.add(-1);
      this.boss.hit(this.damage, blade.x + blade.w / 2, blade.y + 30);
    }
    this.enemies.kick(blade, p.facing);
    this.defense.strike(blade, p.facing, this.swordHits);
    this.east.strike(blade, this.swordHits);
    for (const m of this.traps.mirrors) if (!this.swordHits.has(m.id) && overlaps(blade, m)) { this.swordHits.add(m.id); this.traps.strike(m); }
    // Koplje se može odbiti udarcem.
    for (const j of this.enemies.javelins) if (overlaps(blade, j)) { j.left = 0; this.events.push({ type: 'javelinHit', x: j.x + j.w / 2, y: j.y }); }
  }

  // ---------- borba ----------

  /** Što je ovaj zamah ili zalet već pogodio. */
  get struck() { return this.swordHits; }
  private get damage() { return this.loadout.damage * (this.potent ? POTION.damage : 1); }

  private fight() {
    const p = this.player;
    for (const e of this.enemies.list) {
      if (!e.alive || e.state === 'down' || !overlaps(p, e)) continue;
      if (e.state === 'pile' && p.action !== 'pound' && !this.potent) continue;
      const dir = (p.x + p.w / 2 < e.x + e.w / 2 ? 1 : -1) as 1 | -1;
      // Dvokolica u punoj brzini odbaci svakoga.
      if (this.frost.rolling) { this.enemies.hit(e, { damage: 99, dir: 1, breaksShield: true, fling: true }); continue; }
      if (this.potent) { this.enemies.hit(e, { damage: 99, dir, breaksShield: true, fling: true }); continue; }
      if (p.action === 'charge') {
        if (this.swordHits.has(e.id)) continue;
        this.swordHits.add(e.id);
        this.enemies.hit(e, { damage: this.damage + POWER.charge, dir: p.facing, breaksShield: true });
        continue;
      }
      if (p.action === 'pound') {
        if (this.swordHits.has(e.id)) continue;
        this.swordHits.add(e.id);
        this.enemies.hit(e, { damage: this.damage + POWER.pound, dir, breaksShield: true, fromAbove: true });
        continue;
      }
      const above = p.prevY + p.prevH <= e.prevY + 26;
      if (p.vy > 0 && above && !p.grounded) { this.stomp(e, dir); continue; }
      // Ošamućen neprijatelj ne ozljeđuje, pa ima smisla nastaviti napad.
      if (e.state !== 'hurt') this.hurt(-dir as 1 | -1);
    }
    for (const j of this.enemies.javelins) {
      if (j.left <= 0 || !overlaps(p, j)) continue;
      j.left = 0;
      this.hurt(j.vx > 0 ? 1 : -1); // i pod napitkom: koplje je protivnikov udarac
    }
  }

  touches(r: Rect) { return this.canBeHurt && overlaps(this.player, r); }

  private duel(dt: number, b: Boss) {
    const p = this.player;
    b.update(dt);
    // Dok traje borba, arena je zatvorena.
    if (b.active) p.x = Math.max(b.left + 4, Math.min(b.limit - p.w - 4, p.x));
    const power = p.action === 'charge' ? POWER.charge : p.action === 'pound' || p.action === 'poundLand' ? POWER.pound : 0;
    if (power && !this.swordHits.has(-1) && overlaps(p, b.body)) {
      this.swordHits.add(-1);
      b.hit(this.loadout.damage + power, p.x + p.w / 2, p.y + 20);
    }
  }

  private stomp(e: Enemy, dir: 1 | -1) {
    const p = this.player;
    const helmet = HELMETS.has(e.kind);
    if (!helmet) this.enemies.hit(e, { damage: this.damage, dir, breaksShield: false, fromAbove: true });
    p.y = Math.min(p.y, e.y - p.h);
    p.vy = -(this.jumpBuffer > 0 || this.holdsJump ? STOMP.highBounce : STOMP.bounce);
    this.jumpBuffer = 0;
    p.airJumps = HEROES[p.hero].airJumps;
    // Od šljema se odbije neozlijeđen i stigne se maknuti.
    p.safe = Math.max(p.safe, helmet ? 0.45 : 0.15);
    if (helmet) this.events.push({ type: 'helmet', x: e.x + e.w / 2, y: e.y, enemy: e }); else this.emit('stomp');
  }

  /** Udarac u junaka; oklop ga ponekad zaustavi. */
  private hurt(dir: 1 | -1) {
    const p = this.player;
    if (p.safe > 0 || p.action === 'charge' || p.action === 'pound' || !this.canBeHurt) return;
    this.hitsTaken++;
    p.safe = HEALTH.safeTime;
    p.stun = HEALTH.stunTime;
    p.vx = dir * HEALTH.knockX;
    this.games.vault = false;
    if (!p.crouched) { p.vy = -HEALTH.knockY; p.grounded = false; }
    p.attackTime = 0;
    this.setAction('none');
    if (this.barrel?.held) this.barrel.putDown();
    if (armorStops(this.loadout.armor, this.hitsTaken)) { this.emit('armor'); return; }
    this.loseHeart();
  }

  private loseHeart() {
    const p = this.player;
    p.hearts--;
    this.emit('hurt');
    if (p.hearts > 0) return;
    this.defeated = true;
    p.potion = 0;
    this.emit('defeat');
  }

  private updatePickups(dt: number) {
    const p = this.player, reach = { x: p.x - 10, y: p.y - 10, w: p.w + 20, h: p.h + 14 };
    for (const k of this.pickups) {
      if (k.taken && k.dropped) continue;
      if (k.taken) {
        // Napitak se vrati, da se kamen iza njega uvijek može razbiti.
        if (k.kind === 'potion' && p.potion <= 0 && (k.backIn -= dt) <= 0) k.taken = false;
        continue;
      }
      if (k.inside?.active || !overlaps(reach, k)) continue;
      if (k.kind === 'potion' && p.hero !== 'xiretsa') {
        if (this.refused <= 0) { this.refused = 3; this.emit('potionRefused'); }
        continue;
      }
      k.taken = true;
      if (k.kind === 'potion') { p.potion = POTION.time; k.backIn = POTION.returnsAfter; }
      if (k.kind === 'kljuc') this.activate(k.key);
      this.events.push({ type: k.kind, x: k.x + k.w / 2, y: k.y + k.h / 2, pickup: k });
    }
    this.refused -= dt;
  }

  // ---------- sudari ----------

  private cell(tx: number, ty: number): number {
    if (tx < 0 || tx >= this.level.cols) return Cell.Stone;
    if (ty < 0 || ty >= this.level.rows) return Cell.Empty;
    return this.level.cells[ty * this.level.cols + tx];
  }

  private isTileSolid(tx: number, ty: number) {
    const c = this.cell(tx, ty);
    return c === Cell.Ground || c === Cell.Stone;
  }

  private tileHit(r: Rect): boolean {
    const x1 = Math.floor((r.x + r.w - EPS) / TILE);
    const y1 = Math.floor((r.y + r.h - EPS) / TILE);
    for (let ty = Math.floor((r.y + EPS) / TILE); ty <= y1; ty++) {
      for (let tx = Math.floor((r.x + EPS) / TILE); tx <= x1; tx++) {
        if (this.isTileSolid(tx, ty)) return true;
      }
    }
    return false;
  }

  isFree(r: Rect, except?: Solid): boolean {
    return !this.tileHit(r) && !this.solids.some((s) => s.active && s !== except && overlaps(r, s));
  }

  private moveX(dx: number) {
    const p = this.player;
    if (!dx) return;
    const dir = Math.sign(dx);
    p.x += dx;
    for (const s of this.solids) {
      if (!s.active || !overlaps(p, s)) continue;
      if (p.action === 'charge' && (s.kind === 'wall' || s.kind === 'vine' || s.kind === 'pot')) {
        this.breakSolid(s);
        continue;
      }
      if (s.kind === 'rock' && this.potent) { this.breakSolid(s); continue; }
      if (s.kind === 'block' && !this.locked.has(s.id) && p.hero === 'xilebo' && p.grounded && this.moveDir === dir) this.pushBlock(s, dir);
      p.x = dir > 0 ? s.x - p.w : s.x + s.w;
      this.hitWall();
    }
    if (this.tileHit(p)) {
      p.x = dir > 0
        ? Math.floor((p.x + p.w - EPS) / TILE) * TILE - p.w
        : (Math.floor((p.x + EPS) / TILE) + 1) * TILE;
      this.hitWall();
    }
  }

  private hitWall() {
    const p = this.player;
    if (p.action === 'charge') {
      this.setAction('none');
      this.chargeCooldown = CHARGE.cooldown;
      this.emit('bump');
    }
    if (!p.pushing) p.vx = 0;
  }

  private pushBlock(s: Solid, dir: number) {
    const p = this.player;
    const moved = { x: s.x + dir * PUSH.speed * PHYSICS.step, y: s.y, w: s.w, h: s.h };
    p.pushing = true;
    if (this.isFree(moved, s)) s.x = moved.x;
    else {
      // Prisloni kamen točno uz pločicu.
      const edge = dir > 0 ? s.x + s.w : s.x;
      const flush = Math.round(edge / TILE) * TILE;
      if (Math.abs(flush - edge) < 2) s.x += flush - edge;
    }
    p.vx = dir * PUSH.speed;
  }

  private moveY(dy: number) {
    const p = this.player;
    const wasGrounded = p.grounded;
    const oldBottom = p.y + p.h;
    p.y += dy;
    p.grounded = false;
    let floorY = Infinity;

    for (const s of this.solids) {
      if (!s.active || !overlaps(p, s)) continue;
      if (dy < 0) { p.y = s.y + s.h; p.vy = 0; continue; }
      if (p.action === 'pound' && (s.kind === 'floor' || s.kind === 'pot')) {
        this.breakSolid(s);
        // Poravnaj trbuh s rupom da junak ne zapne na njezinu rubu.
        if (s.kind === 'floor' && s.w >= p.w) p.x = Math.min(Math.max(p.x, s.x), s.x + s.w - p.w);
        continue;
      }
      floorY = Math.min(floorY, s.y);
    }
    if (dy < 0) {
      this.standingOn = null;
      if (this.tileHit(p)) {
        p.y = (Math.floor((p.y + EPS) / TILE) + 1) * TILE;
        p.vy = 0;
      }
      return;
    }
    const ty = Math.floor((p.y + p.h - EPS) / TILE);
    const x1 = Math.floor((p.x + p.w - EPS) / TILE);
    for (let tx = Math.floor((p.x + EPS) / TILE); tx <= x1; tx++) {
      const oneWay = this.cell(tx, ty) === Cell.OneWay && oldBottom <= ty * TILE + EPS;
      if (oneWay || this.isTileSolid(tx, ty)) floorY = Math.min(floorY, ty * TILE);
    }
    this.standingOn = null;
    for (const f of this.platforms.list) {
      if (!this.platforms.solidTop(f) || p.x + p.w <= f.x + 2 || p.x >= f.x + f.w - 2) continue;
      if (oldBottom <= f.y + 7 && p.y + p.h >= f.y - EPS && f.y < floorY) { floorY = f.y; this.standingOn = f; }
    }
    if (floorY === Infinity) return;

    if (this.standingOn?.kind === 'taiko' && p.vy > 60) {
      p.y = floorY - p.h;
      p.vy = -this.east.drum(this.holdsJump || this.jumpBuffer > 0, p.x + p.w / 2, floorY);
      this.jumpBuffer = 0;
      p.airJumps = HEROES[p.hero].airJumps;
      if (p.action === 'pound') this.setAction('none');
      this.standingOn = null;
      return;
    }
    if (this.standingOn?.kind === 'tenda' && p.vy > 60) {
      p.y = floorY - p.h;
      p.vy = -(this.holdsJump || this.jumpBuffer > 0 ? PLATFORMS.highBounce : PLATFORMS.bounce);
      this.jumpBuffer = 0;
      p.airJumps = HEROES[p.hero].airJumps;
      if (p.action === 'pound') this.setAction('none');
      this.standingOn = null;
      this.emit('bounce');
      return;
    }
    p.y = floorY - p.h;
    p.vy = 0;
    p.grounded = true;
    p.airJumps = HEROES[p.hero].airJumps;
    if (p.action === 'pound') this.landPound();
    else if (!wasGrounded) this.emit('land');
  }

  private landPound() {
    const p = this.player;
    this.setAction('poundLand');
    this.emit('poundHit');
    const cx = p.x + p.w / 2;
    for (const e of this.enemies.list) {
      if (!e.alive || e.state === 'down' || this.swordHits.has(e.id) || Math.abs(e.x + e.w / 2 - cx) > POWER.poundReach || Math.abs(e.y + e.h - p.y - p.h) > 50) continue;
      this.enemies.hit(e, { damage: this.loadout.damage + POWER.pound, dir: e.x + e.w / 2 < cx ? -1 : 1, breaksShield: true, fromAbove: true });
    }
    for (const s of this.solids) {
      if (s.kind !== 'lever' || !s.active) continue;
      const near = Math.abs(cx - (s.x + s.w / 2)) < s.w / 2 + POUND.leverReach;
      if (!near || Math.abs(p.y + p.h - (s.y + s.h)) > TILE) continue;
      s.active = false;
      this.emitSolid('lever', s);
      this.activate(s.key);
    }
  }

  /** Otvara vrata i pokreće dizala s istom oznakom. */
  activate(key: string | undefined) {
    this.platforms.activate(key);
    for (const gate of this.solids) {
      if (gate.kind !== 'gate' || gate.key !== key || !gate.active) continue;
      gate.active = false;
      this.emitSolid('gateOpen', gate);
    }
  }

  /** Udarac izvana (krokodil, boss): `fromX` je mjesto s kojeg dolazi. */
  /** Zamka (para, svjetlo straže, krokodil): pod napitkom Xiretsi ne može ništa. */
  trap(fromX: number) {
    if (!this.potent) { this.hurtBy(fromX); return; }
    if (this.shrugged > 0) return;
    this.shrugged = 0.8;
    this.emit('trapSafe');
  }
  private shrugged = 0;
  hurtBy(fromX: number) { this.hurt(this.player.x + this.player.w / 2 < fromX ? -1 : 1); }

  /** Ono što neprijatelji žele razbiti: bačva ili gradilište. */
  get ward() { return this.barrel?.target ? this.barrel : this.traps.target; }

  /** Kamen na postolju i očišćene arene. */
  private updateGoals() {
    for (const t of this.plates) {
      if (t.done) continue;
      const s = this.solids.find((b) => b.kind === 'block' && !b.vy && Math.abs(b.x + b.w / 2 - t.x - t.w / 2) < 26 && Math.abs(b.y + b.h - t.y - t.h) < 6);
      if (!s) continue;
      t.done = true;
      s.x = t.x + t.w / 2 - s.w / 2;
      this.locked.add(s.id);
      this.events.push({ type: 'plate', x: t.x + t.w / 2, y: t.y + t.h, id: t.id });
      this.activate(t.props.key as string);
    }
    for (const a of this.arenas) {
      if (a.done || this.enemies.list.some((e) => e.alive && e.state !== 'down' && e.homeX > a.x && e.homeX < a.x + a.w)) continue;
      if (this.enemies.callWave(a.x, a.x + a.w)) { this.emit('waveCall'); continue; }
      a.done = true;
      this.traps.save(a.props.key as string);
      this.emit('arenaClear');
      this.activate(a.props.key as string);
    }
  }

  private updateBlocks(dt: number) {
    for (const s of this.solids) {
      if (s.kind !== 'block' || this.locked.has(s.id)) continue;
      const lift = this.carriedBy.get(s.id);
      if (lift && this.platforms.solidTop(lift)) {
        const ride = { x: s.x + lift.x - lift.prevX, y: lift.y - s.h, w: s.w, h: s.h };
        if (this.isFree(ride, s)) { s.x = ride.x; s.y = ride.y; }
      }
      s.vy = Math.min(s.vy + PHYSICS.gravity * dt, PHYSICS.maxFall);
      const next = { x: s.x, y: s.y + s.vy * dt, w: s.w, h: s.h };
      this.carriedBy.delete(s.id);
      const under = this.platforms.list.find((f) => this.platforms.solidTop(f) && s.x + s.w > f.x + 8 && s.x < f.x + f.w - 8 && s.y + s.h <= f.y + 7 && next.y + s.h >= f.y);
      if (under) { s.y = under.y - s.h; s.vy = 0; this.carriedBy.set(s.id, under); continue; }
      if (overlaps(next, this.player)) { s.vy = 0; continue; }
      if (this.isFree(next, s)) {
        s.y = next.y;
        if (s.y > this.level.height + 300) this.sendHome(s);
        continue;
      }
      if (s.vy > 300) this.emitSolid('blockLand', s);
      s.y = Math.round((s.y + s.h) / TILE) * TILE - s.h;
      s.vy = 0;
    }
  }

  blockOn(s: Solid) { return this.carriedBy.get(s.id) ?? null; }

  private sendHome(s: Solid) {
    Object.assign(s, { x: s.homeX, y: s.homeY, prevX: s.homeX, prevY: s.homeY, vy: 0 });
  }

  // ---------- događaji u levelu ----------

  private updateTriggers() {
    const p = this.player;
    for (const c of this.checkpoints) {
      if (c.id === this.checkpoint.id || !overlaps(p, c)) continue;
      if (c.x < this.checkpoint.x) continue; // ne vraćaj napredak unatrag
      if (this.lacksBarrel(c.x)) continue;
      this.checkpoint = { x: c.x + c.w / 2, y: c.y + c.h, id: c.id };
      p.hearts = this.loadout.hearts; // predah: kontrolna točka vraća sva srca
      this.events.push({ type: 'checkpoint', x: this.checkpoint.x, y: this.checkpoint.y, id: c.id });
    }
    if (!this.won && p.grounded && overlaps(p, this.goal) && !this.lacksBarrel(this.goal.x)) {
      if (this.leftovers.length) {
        if (!this.mopUp || this.refused <= 0) { this.refused = 3; this.emit('goalBlocked'); }
        this.mopUp = true;
      } else {
        this.won = true;
        this.emit('win');
      }
    }
    if (p.grounded || this.lianas.held !== null || this.east.held !== null || this.frost.flying || this.games.pool || p.vy < 0) this.lastFloor = p.y;
    if (p.y > this.level.height - WATER.depth || p.y > this.lastFloor + 1150) {
      this.emit('fell');
      this.carryOff();
    }
  }

  /** Neprijatelji zadnjeg dijela koji još stoje; dok ih ima, cilj ne vrijedi. */
  get leftovers() { return this.enemies.list.filter((e) => e.alive && e.state !== 'down' && e.homeX + e.w / 2 > this.finale.from && e.homeX < this.finale.to); }
  /**
   * Od cilja ulijevo dok je tlo povezano: provalija ili litica koju se ne može
   * preskočiti prekida dio, pa se junak uvijek može vratiti po onoga koga je preskočio.
   */
  private lastStretch() {
    const goal = this.goal, start = Math.floor(goal.x / TILE), after = Math.max(0, ...this.checkpoints.map((c) => Math.floor(c.x / TILE)).filter((x) => x < start));
    let x = start, floor = Math.round((goal.y + goal.h) / TILE);
    const top = (tx: number) => { for (let y = floor - FINALE.step; y <= floor + FINALE.step; y++) if (this.isTileSolid(tx, y) && !this.isTileSolid(tx, y - 1)) return y; return null; };
    while (x - 1 > after && start - x < FINALE.reach) { const next = top(x - 1); if (next === null) break; x--; floor = next; }
    return { from: x * TILE, to: goal.x };
  }

  /** Bez bačve se ne može dalje od mjesta gdje je nađena. */
  private lacksBarrel(x: number) {
    const b = this.barrel;
    if (!b || b.prop || x < b.homeX || (b.found && b.near && b.state !== 'gone')) return false;
    if (this.refused <= 0) { this.refused = 3; this.emit('needBarrel'); }
    return true;
  }
  /** Povratak na kontrolnu točku bez gubitka srca. */
  sendBack() { this.player.potion = 0; this.respawnIn = RESPAWN.delay; }
  /** Zid probijen izvana, npr. bačvom. */
  smash(s: Solid) { this.breakSolid(s); }

  /** Pad, val ili ugašena svjetiljka: jedno srce manje i povratak na kontrolnu točku. */
  carryOff() {
    this.player.potion = 0;
    this.loseHeart();
    if (!this.defeated) this.respawnIn = RESPAWN.delay;
  }

  private placeAtCheckpoint() {
    const p = this.player;
    const { width: w, height: h } = HEROES[p.hero];
    const x = this.checkpoint.x - w / 2;
    const y = this.checkpoint.y - h;
    Object.assign(p, {
      x, y, w, h, prevX: x, prevY: y, prevH: h, vx: 0, vy: 0, facing: 1,
      grounded: true, pushing: false, crouched: false, attackTime: 0, airJumps: HEROES[p.hero].airJumps, stun: 0, potion: 0,
    });
    this.setAction('none');
    this.standingOn = null;
    this.platforms.recall(this.checkpoint.x);
    this.trials.reset();
    this.traps.reset();
    this.frost.reset();
    this.games.reset();
    this.defense.reset();
    this.east.reset();
    this.lastFloor = this.player.y;
    this.mopUp = false;
    this.barrel?.recall();
    this.lianas.release();
    this.respawnIn = 0;
    this.jumpBuffer = this.specialBuffer = this.attackBuffer = 0;
  }

  /** Ponovljiva slučajnost, da se isti potezi u testu uvijek jednako odigraju. */
  private random() { return (this.seed = (this.seed * 48271) % 2147483647) / 2147483647; }

  private spillPot(s: Solid) {
    if (this.level.clean) return; // na natjecanju je napitak zabranjen
    const ahead = this.enemies.list.filter((e) => e.alive && e.state !== 'down' && e.homeX > s.x - TILE * 2 && e.homeX < s.x + POT.lookAhead * TILE).length;
    const lucky = this.random() < (ahead >= POT.crowd ? POT.chanceBeforeFight : POT.chance);
    if (!lucky && ++this.luckless <= POT.luckless) return;
    this.luckless = 0;
    const w = TILE * 0.5, h = TILE * 0.7;
    this.pickups.push({ id: -s.id, kind: 'potion', x: s.x + s.w / 2 - w / 2, y: s.y + s.h - h - 6, w, h, taken: false, backIn: 0, dropped: true });
  }

  private breakSolid(s: Solid) {
    s.active = false;
    if (s.kind === 'pot') this.spillPot(s);
    // Opsadna kula padne kad se probiju svi zidovi s njezinom oznakom.
    if ((s.kind === 'wall' || s.kind === 'floor') && s.key && !this.solids.some((o) => o.active && o.kind === s.kind && o.key === s.key)) this.activate(s.key);
    this.emitSolid('broken', s);
  }

  private emit(type: Exclude<GameEvent, { solid: Solid } | { id: number } | { enemy: Enemy } | { pickup: Pickup }>['type']) {
    const p = this.player;
    this.events.push({ type, x: p.x + p.w / 2, y: p.y + p.h } as GameEvent);
  }

  private emitSolid(type: 'broken' | 'resist' | 'lever' | 'gateOpen' | 'blockLand', solid: Solid) {
    this.events.push({ type, x: solid.x + solid.w / 2, y: solid.y + solid.h / 2, solid });
  }
}
