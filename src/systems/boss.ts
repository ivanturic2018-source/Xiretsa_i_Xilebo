import { BOSS, CARINIK, DVOJAC, EAST, GALIJA, KAPETAN, KOLOS, LEDOBRAD, TVRDJAVA, VARALIKOS } from '../config/balance';
import type { Barrel } from './barrel';
import type { LevelObject } from './level';
import type { World } from './world';

export type BossState = 'sleep' | 'idle' | 'aim' | 'warn' | 'ram' | 'leap' | 'wait' | 'tired' | 'broken';
export interface Stone { x: number; y: number; prevY: number; vy: number; landed: boolean; left: number; vx?: number; prevX?: number; look?: number }

/**
 * Zavidni nadzornik na drvenom stroju za dizanje kamena. Tri faze:
 * 1. baca kamen na označeno mjesto, 2. uz to i juri kroz arenu, 3. baca niz
 * kamenja i juri brže. Nakon svakog napada stroj se zadiše i tada je ranjiv.
 */
export class Boss {
  /** Sredina stroja i razina tla. */
  x: number; prevX: number;
  readonly floor: number;
  readonly left: number; readonly right: number;
  readonly kind: 'stroj' | 'kolos' | 'carinik' | 'kapetan' | 'tvrdjava' | 'ledobrad' | 'varalica' | 'galija' | 'dvojac';
  readonly maxHp: number; readonly width: number; readonly height: number;
  private readonly clearance: number;
  hp: number;
  /** Visina iznad tla dok kolos skače. */
  lift = 0; prevLift = 0;
  /** Udarni valovi po tlu. */
  shocks: { x: number; prevX: number; dir: 1 | -1 }[] = [];
  private again = 0;
  /** Koliko će još puta kapetan zaredom jurnuti. */
  private dashes = 0;
  /** Napukle ploče leda: puknu pod Ledobradom, pa se opet zalede. */
  plates: { x: number; broken: number }[] = [];
  /** Samo kad propadne kroz ploču ne može ništa. */
  stuck = false;
  /** Završni dvojac: tko se upravo bori. Drugi stoji na balkonu i baca vatromet. */
  who: 'prvak' | 'vojskovodja' = 'prvak';
  /** Štitovi na boku galije; svaki pogodak loptom skine jedan. */
  shields: number = GALIJA.shields[0];
  /** Lokve ulja koje ostanu od Varalikosovih vrčeva. */
  puddles: { x: number; left: number }[] = [];
  private leapFrom = 0; private leapTo = 0;
  phase = 1;
  state: BossState = 'sleep';
  time = 0;
  dir: 1 | -1 = -1;
  /** Oznake na tlu gdje će kamen pasti, i koliko ih još slijedi. */
  marks: { x: number; left: number }[] = [];
  stones: Stone[] = [];
  private toThrow = 0;
  private nextMark = 0;
  /** Naizmjence kamenje i juriš. */
  private turn = 0;

  constructor(private world: World, area: LevelObject) {
    this.left = area.x; this.right = area.x + area.w; this.floor = area.y + area.h;
    this.kind = area.props.vrsta === 'kolos' || area.props.vrsta === 'carinik' || area.props.vrsta === 'kapetan' || area.props.vrsta === 'tvrdjava' || area.props.vrsta === 'ledobrad' || area.props.vrsta === 'varalica' || area.props.vrsta === 'galija' || area.props.vrsta === 'dvojac' ? area.props.vrsta : 'stroj';
    const spec = this.kind === 'kolos' ? KOLOS : this.kind === 'carinik' ? { ...CARINIK, clearance: 0 } : this.kind === 'kapetan' ? { ...KAPETAN, clearance: 0 } : this.kind === 'tvrdjava' ? { ...TVRDJAVA, clearance: 0 } : this.kind === 'ledobrad' ? { ...LEDOBRAD, clearance: 0 } : this.kind === 'varalica' ? { ...VARALIKOS, clearance: 0 } : this.kind === 'galija' ? { ...GALIJA, clearance: 0 } : this.kind === 'dvojac' ? { ...DVOJAC, clearance: 0 } : BOSS;
    this.hp = this.maxHp = spec.hp; this.width = spec.width; this.height = spec.height; this.clearance = spec.clearance;
    this.x = this.prevX = this.right - this.width / 2 - 20;
    if (this.kind === 'ledobrad') this.plates = [0.2, 0.5, 0.8].map((k) => ({ x: this.left + (this.right - this.left) * k, broken: 0 }));
  }

  get name() { return { stroj: 'Zavidotep', kolos: 'Mehanički kolos', carinik: 'Carinik Grabežije', kapetan: 'Kapetan Crnozub', tvrdjava: 'Opsadna tvrđava', ledobrad: 'Poglavica Ledobrad', varalica: 'Varalikos', galija: 'General Naredbius', dvojac: this.phase === 1 ? 'Brutalius, rimski prvak' : this.phase === 2 ? 'Vojskovođa Sivi Zmaj' : 'Brutalius i Sivi Zmaj' }[this.kind]; }
  /** Koliko daleko udesno junak smije u borbi. */
  get limit() { return this.kind === 'carinik' || this.kind === 'tvrdjava' || this.kind === 'galija' ? this.x - this.width / 2 - 6 : this.right; }
  get active() { return this.state !== 'sleep' && this.state !== 'broken'; }
  get vulnerable() { return this.state === 'tired'; }
  get body() { return { x: this.x - this.width / 2, y: this.floor - this.height - this.lift, w: this.width, h: this.height }; }
  /** Ispod stroja je prostor za klizanje. */
  private get crushing() { return { x: this.x - this.width / 2 + 8, y: this.floor - this.height - this.lift, w: this.width - 16, h: this.height - this.clearance }; }

  private enter(state: BossState) { if (state !== 'tired') this.stuck = false; this.state = state; this.time = 0; }
  private say(type: 'bossWake' | 'bossRam' | 'bossTired' | 'bossPhase' | 'bossDown' | 'bossHit' | 'bossGuard' | 'stoneLand' | 'bossWarn' | 'bossLeap' | 'bossSlam' | 'bossBarrel' | 'bossShot' | 'bossStuck' | 'bossWheel' | 'bossShield' | 'bossLand' | 'bossGong' | 'bossSwap' | 'ballBounce', x = this.x, y = this.floor - this.height / 2) {
    this.world.events.push({ type, x, y });
  }

  update(dt: number) {
    const p = this.world.player, px = p.x + p.w / 2;
    this.prevX = this.x; this.prevLift = this.lift;
    this.time += dt;
    this.updateStones(dt);
    this.updateShocks(dt);
    for (const o of this.plates) o.broken -= dt;
    for (const o of this.puddles) o.left -= dt;
    this.puddles = this.puddles.filter((o) => o.left > 0);
    const quick = this.phase === 3 ? BOSS.hurry : 1;
    switch (this.state) {
      case 'sleep':
        if (px > this.left + 150 && px < this.right) { this.enter('idle'); this.say('bossWake'); if (this.kind === 'galija' && this.phase > 1) this.land(); }
        return;
      case 'idle':
        if (this.time < BOSS.idle * quick) break;
        if (this.kind === 'ledobrad') {
          // U trećoj fazi između skokova s neba padaju i komadi leda.
          if (this.phase === 3 && this.turn++ % 2 === 0) { this.toThrow = 3; this.nextMark = 0; this.enter('aim'); }
          else { this.enter('warn'); this.say('bossWarn'); }
          break;
        }
        if (this.kind === 'tvrdjava') { this.toThrow = this.phase; this.nextMark = 0; this.enter('aim'); break; }
        if (this.kind === 'kapetan') {
          // Naizmjence bombe i juriš sabljom; samo nakon juriša se zadiše.
          if (this.turn++ % 2 === 0) { this.toThrow = Math.min(3, this.phase + 1); this.nextMark = 0; this.enter('aim'); }
          else { this.dashes = this.phase === 3 ? 2 : 1; this.aimDash(); }
          break;
        }
        if (this.kind === 'dvojac') { this.duet(px, quick); break; }
        if (this.kind === 'galija') { this.toThrow = this.phase + 1; this.nextMark = 0; this.turn++; this.enter('aim'); break; }
        if (this.kind === 'varalica') {
          // Naizmjence vrčevi ulja i juriš preko arene; sam se nikad ne umori.
          if (this.turn++ % 2 === 0) { this.toThrow = Math.min(3, this.phase + 1); this.nextMark = 0; this.enter('aim'); }
          else { this.dashes = this.phase; this.aimDash(); }
          break;
        }
        if (this.kind === 'carinik') { this.toThrow = Math.min(3, this.phase + 1); this.nextMark = 0; this.enter('aim'); break; }
        if (this.kind === 'kolos') {
          // 1. faza: samo skok i valovi. Kasnije se skok izmjenjuje s udarcima šaka.
          if (this.phase === 1 || this.turn++ % 2 === 1) { this.enter('warn'); this.say('bossWarn'); }
          else { this.toThrow = this.phase; this.nextMark = 0; this.enter('aim'); }
          break;
        }
        if (this.phase > 1 && this.turn++ % 2 === 1) { this.dir = this.x > (this.left + this.right) / 2 ? -1 : 1; this.enter('warn'); this.say('bossWarn'); }
        else { this.toThrow = this.phase === 3 ? 3 : this.phase; this.nextMark = 0; this.enter('aim'); }
        break;
      case 'aim':
        if (this.kind === 'galija' && this.turn % 2 === 0) {
          // Svaki drugi napad je plotun strelica: naizmjence nisko i u visini glave.
          if (this.toThrow > 0 && this.time >= this.nextMark) {
            this.world.enemies.arrow(this.x - this.width / 2 - 50, this.floor - (this.toThrow % 2 ? 30 : 78), -1, GALIJA.arrow);
            this.toThrow--; this.nextMark = this.time + GALIJA.every * quick;
          }
          if (!this.toThrow && this.time > this.nextMark) this.enter('wait');
          break;
        }
        if (this.kind === 'tvrdjava') {
          if (this.toThrow > 0 && this.time >= this.nextMark) {
            this.fire(px);
            // Od druge faze između bombi leti i niska strelica.
            if (this.phase > 1 && this.toThrow % 2) this.world.enemies.arrow(this.x - this.width / 2 - 50, this.floor - 34, -1, TVRDJAVA.arrow);
            this.toThrow--; this.nextMark = this.time + TVRDJAVA.every * quick;
          }
          if (!this.toThrow && this.time > this.nextMark) this.enter('wait');
          break;
        }
        if (this.toThrow > 0 && this.time >= this.nextMark) {
          const x = Math.max(this.left + 40, Math.min(this.right - 40, px));
          if (this.throwsFar) this.toss(x, quick); else this.marks.push({ x, left: BOSS.aim * quick });
          this.toThrow--;
          this.nextMark = this.time + BOSS.between * quick;
        }
        if (this.kind === 'galija') { if (!this.toThrow && !this.stones.some((s) => !s.landed)) this.enter('wait'); break; }
        if (this.kind === 'varalica') {
          if (this.toThrow || this.stones.some((s) => !s.landed)) break;
          if (this.phase === 3) this.roll();
          this.enter('idle');
          break;
        }
        if (this.kind === 'kapetan') {
          if (this.toThrow || this.stones.some((s) => !s.landed)) break;
          if (this.phase > 1) this.roll();
          this.enter('idle');
          break;
        }
        if (this.kind === 'carinik') {
          if (this.toThrow || this.stones.some((s) => !s.landed)) break;
          if (this.phase > 1) this.roll();
          if (this.phase === 3) this.again = 1.8; // dovoljno za doskok i novi skok
          this.offerBarrel();
          this.enter('wait');
          break;
        }
        if (this.kind === 'dvojac') { if (!this.toThrow && !this.marks.length) this.enter('idle'); break; }
        if (this.kind === 'ledobrad') { if (!this.toThrow && !this.marks.length) { this.enter('warn'); this.say('bossWarn'); } break; }
        if (!this.toThrow && !this.marks.length && !this.stones.some((s) => !s.landed)) { this.enter('tired'); this.say('bossTired'); }
        break;
      case 'warn':
        if (this.time >= BOSS.warn * quick && (this.kind === 'kolos' || this.kind === 'ledobrad' || (this.kind === 'dvojac' && this.who === 'vojskovodja'))) {
          this.leapFrom = this.x;
          const half = this.width / 2 + 20;
          this.leapTo = Math.max(this.left + half, Math.min(this.right - half, px));
          this.dir = this.leapTo < this.x ? -1 : 1;
          this.enter('leap'); this.say('bossLeap');
        } else if (this.time >= (this.kind === 'kapetan' ? KAPETAN.warn : this.kind === 'varalica' ? VARALIKOS.warn : this.kind === 'dvojac' ? DVOJAC.warn : BOSS.warn) * quick) { this.enter('ram'); this.say('bossRam'); }
        break;
      case 'ram': {
        this.x += (this.dir * (this.kind === 'kapetan' ? KAPETAN.dash : this.kind === 'varalica' ? VARALIKOS.dash : this.kind === 'dvojac' ? DVOJAC.dash : BOSS.ram) * dt) / quick;
        const stop = this.dir > 0 ? this.right - this.width / 2 - 20 : this.left + this.width / 2 + 20;
        if ((this.x - stop) * this.dir >= 0 && (this.kind === 'kapetan' || this.kind === 'varalica') && --this.dashes > 0) { this.x = stop; this.aimDash(); break; }
        if ((this.x - stop) * this.dir >= 0) { this.x = stop; if (this.kind === 'varalica' || this.kind === 'dvojac') { this.enter('idle'); break; } this.enter('tired'); this.say('bossTired'); }
        break;
      }
      case 'leap': {
        const t = Math.min(1, this.time / KOLOS.leap);
        this.x = this.leapFrom + (this.leapTo - this.leapFrom) * t;
        this.lift = Math.sin(t * Math.PI) * KOLOS.leapHeight;
        if (t < 1) break;
        this.lift = 0;
        if (this.kind === 'ledobrad') {
          const plate = this.plates.find((o) => o.broken <= 0 && Math.abs(o.x - this.x) < LEDOBRAD.plate);
          if (plate) { plate.broken = LEDOBRAD.stuck + 1.5; this.x = plate.x; this.stuck = true; this.enter('tired'); this.say('bossStuck'); break; }
          this.slam();
          if (this.phase > 1) this.again = KOLOS.secondShock;
          this.enter('idle');
          break;
        }
        if (this.kind === 'dvojac') { this.slam(); this.enter('idle'); break; }
        this.slam();
        this.again = this.phase === 3 ? KOLOS.secondShock : 0;
        this.enter('tired'); this.say('bossTired');
        break;
      }
      case 'wait':
        // Bačva čeka u areni; ako je junaci ne iskoriste, carinik opet baca robu.
        if (this.time >= (this.kind === 'tvrdjava' || this.kind === 'galija' ? TVRDJAVA.wait * quick : CARINIK.wait)) this.enter('idle');
        break;
      case 'tired':
        if (this.time >= (this.kind === 'carinik' ? CARINIK.stunned : this.kind === 'kapetan' ? KAPETAN.tired : this.kind === 'tvrdjava' ? TVRDJAVA.tired : this.kind === 'ledobrad' ? LEDOBRAD.stuck : this.kind === 'varalica' ? VARALIKOS.tired : this.kind === 'galija' ? GALIJA.tired : this.kind === 'dvojac' ? DVOJAC.tired : BOSS.tired)) { this.shields = GALIJA.shields[this.phase - 1]; this.enter('idle'); }
        break;
      case 'broken': return;
    }
    if (this.kind !== 'carinik' && this.kind !== 'tvrdjava' && this.kind !== 'galija' && this.state !== 'tired' && !(this.state === 'idle' && this.time < 0.7) && // tko ga je upravo udarao, stigne se maknuti
      this.world.touches(this.crushing)) this.world.hurtBy(this.x);
  }

  private get throwsFar() { return this.kind === 'carinik' || this.kind === 'kapetan' || this.kind === 'varalica' || this.kind === 'galija'; }

  // ---------- završni dvojac ----------

  /** Sljedeći potez: prvak juri, vojskovođa skače, a onaj s balkona povremeno gađa vatrometom. */
  private duet(px: number, quick: number) {
    const turn = this.turn++;
    if (this.phase === 1 && turn % 3 === 2) { this.toThrow = 2; this.nextMark = 0; this.enter('aim'); return; }
    if (this.phase === 3) {
      // U zadnjoj fazi se izmjenjuju; tko uskače, dolazi s kraja dalje od junaka.
      this.who = this.who === 'prvak' ? 'vojskovodja' : 'prvak';
      const half = this.width / 2 + 20;
      this.x = this.prevX = px > (this.left + this.right) / 2 ? this.left + half : this.right - half;
      this.say('bossSwap');
    }
    if (this.phase > 1 && turn % 2) this.marks.push({ x: Math.max(this.left + 40, Math.min(this.right - 40, px)), left: BOSS.aim * quick });
    if (this.who === 'prvak') { this.dashes = 1; this.dir = px < this.x ? -1 : 1; }
    this.enter('warn'); this.say('bossWarn');
  }
  /** Gong ošamuti borca koji mu je blizu, osim dok je visoko u zraku. */
  gonged(x: number) {
    if (this.kind !== 'dvojac' || !this.active || this.state === 'tired' || this.lift > 70 || Math.abs(this.x - x) > EAST.gong.near) return;
    this.lift = 0; this.toThrow = 0; this.marks = []; this.dashes = 0;
    this.enter('tired'); this.say('bossGong');
  }

  // ---------- galija ----------

  /** Lopta udari u bok galije i odbije se natrag; bez štitova general ostane na čistini. */
  balled(box: { x: number; y: number; w: number; h: number }) {
    if (this.kind !== 'galija' || !this.active || box.x + box.w < this.x - this.width / 2) return false;
    if (this.state === 'tired') { this.say('ballBounce', box.x, box.y); return true; }
    this.shields--;
    if (this.shields > 0) { this.say('bossShield', this.x - this.width / 2, box.y); return true; }
    this.toThrow = 0; this.marks = [];
    this.world.enemies.hush();
    this.enter('tired'); this.say('bossTired');
    return true;
  }
  /** Iskrcaj posade: kopno je njihovo dok ih netko ne otjera. */
  private land() { if (this.world.enemies.callWave(this.left, this.right)) this.say('bossLand'); }

  // ---------- Varalikos ----------

  /** Disk: dok kola jure ili se spremaju, izbije im kotač; inače ga odbije zlatni štit. */
  disked(box: { x: number; y: number; w: number; h: number }) {
    const b = this.body;
    if (!this.active || box.x > b.x + b.w || box.x + box.w < b.x || box.y > b.y + b.h || box.y + box.h < b.y) return false;
    if (this.kind !== 'varalica' || (this.state !== 'ram' && this.state !== 'warn')) { this.say('bossGuard', box.x, box.y); return true; }
    this.dashes = 0; this.enter('tired'); this.say('bossWheel');
    return true;
  }
  oily(x: number, feet: number) { return Math.abs(feet - this.floor) < 6 && this.puddles.some((o) => Math.abs(o.x - x) < VARALIKOS.puddleW / 2); }

  // ---------- tvrđava ----------

  /** Bomba se odbije do junaka; ima dovoljno dug fitilj da je vrati. */
  private fire(px: number) {
    const x = this.x - this.width / 2 - 24, y = this.floor - 170, t = 0.95, to = Math.max(this.left + 60, Math.min(x - 40, px + (this.toThrow % 2 ? 90 : 0)));
    this.world.enemies.drop(x, y, (to - x) / t, (170 - (2400 * t * t) / 2) / t, t + 1.9);
    this.say('bossShot', x, y);
  }
  /** Vraćena bomba koja pogodi tvrđavu. */
  bombed(x: number, y: number) {
    if (this.kind !== 'tvrdjava' || !this.active || x < this.x - this.width / 2 - 10 || y < this.floor - this.height) return false;
    if (this.state !== 'tired') {
      this.toThrow = 0; this.enter('tired'); this.say('bossTired');
      // Preostale bombe i strelice se ugase: nagrada za pogodak je miran napad.
      this.world.enemies.hush();
    }
    return true;
  }

  private aimDash() { this.dir = this.x > (this.left + this.right) / 2 ? -1 : 1; this.enter('warn'); this.say('bossWarn'); }

  // ---------- carinik ----------

  /** Baci robu u luku točno na oznaku. */
  private toss(x: number, quick: number) {
    const t = CARINIK.flight * quick, y0 = this.floor - this.height, x0 = this.x + (this.x > (this.left + this.right) / 2 ? -40 : 40);
    this.marks.push({ x, left: t });
    this.stones.push({ x: x0, prevX: x0, y: y0, prevY: y0, vx: (x - x0) / t, vy: (this.floor - y0 - (CARINIK.gravity * t * t) / 2) / t, landed: false, left: BOSS.stoneStays, look: this.toThrow % 3 });
  }
  /** Kolut sira otkotrlja se kroz arenu. */
  private roll() { const dir = this.x > (this.left + this.right) / 2 ? -1 : 1, x = this.x + (dir * this.width) / 2; this.shocks.push({ x, prevX: x, dir }); this.say('bossRam'); }
  private offerBarrel() {
    const b = this.world.barrel;
    if (!b || b.state !== 'gone') return;
    const t = 1.1, y0 = this.floor - this.height - 20, x = (this.left + this.limit) / 2 - 60;
    b.launch(this.x - 60, y0, (x - this.x + 60) / t, (this.floor - 54 - y0 - 1200 * t * t) / t);
    this.say('bossBarrel');
  }
  /** Bačva je pogodila carinika. */
  struck(b: Barrel) {
    if (this.kind !== 'carinik' || !this.active || this.state === 'tired' || b.x + b.w < this.x - this.width / 2 || b.y + b.h < this.floor - this.height) return;
    b.state = 'gone';
    this.marks = []; this.toThrow = 0; this.again = 0;
    this.enter('tired'); this.say('bossTired');
  }

  private slam() {
    this.say('bossSlam', this.x, this.floor);
    for (const dir of [-1, 1] as const) this.shocks.push({ x: this.x + dir * 50, prevX: this.x + dir * 50, dir });
  }
  private updateShocks(dt: number) {
    if (this.again > 0 && (this.again -= dt) <= 0) { if (this.kind === 'carinik') this.roll(); else this.slam(); }
    for (const s of this.shocks) {
      s.prevX = s.x;
      s.x += s.dir * (this.kind === 'carinik' ? CARINIK.wheel : this.kind === 'kapetan' ? KAPETAN.ball : this.kind === 'varalica' ? VARALIKOS.wheel : KOLOS.shock) * dt;
      if (this.world.touches({ x: s.x - KOLOS.shockW / 2, y: this.floor - KOLOS.shockH, w: KOLOS.shockW, h: KOLOS.shockH })) this.world.hurtBy(s.x);
    }
    this.shocks = this.shocks.filter((s) => s.x > this.left && s.x < this.right);
  }

  private updateStones(dt: number) {
    for (const m of this.marks) {
      m.left -= dt;
      if (m.left <= 0 && !this.throwsFar) this.stones.push({ x: m.x, y: this.floor - BOSS.dropFrom, prevY: this.floor - BOSS.dropFrom, vy: 200, landed: false, left: BOSS.stoneStays });
    }
    this.marks = this.marks.filter((m) => m.left > 0);
    for (const s of this.stones) {
      s.prevY = s.y;
      if (s.landed) { s.left -= dt; continue; }
      s.vy += (s.vx === undefined ? BOSS.stoneGravity : CARINIK.gravity) * dt;
      s.prevX = s.x; s.x += (s.vx ?? 0) * dt;
      s.y += s.vy * dt;
      const half = BOSS.stone / 2;
      if (this.world.touches({ x: s.x - half + 6, y: s.y - BOSS.stone, w: BOSS.stone - 12, h: BOSS.stone })) this.world.hurtBy(s.x);
      if (s.y >= this.floor) { s.y = this.floor; s.landed = true; this.say('stoneLand', s.x, this.floor); if (this.kind === 'varalica') this.puddles.push({ x: s.x, left: VARALIKOS.puddle }); }
    }
    this.stones = this.stones.filter((s) => s.left > 0);
  }

  /** Udarac junaka. Šteta nikad ne preskače fazu, pa se sve tri uvijek odigraju. */
  hit(damage: number, x: number, y: number) {
    if (!this.active) return;
    if (!this.vulnerable) { this.say('bossGuard', x, y); return; }
    const end = this.maxHp - this.phase * (this.maxHp / 3);
    this.hp = Math.max(end, this.hp - damage);
    this.say('bossHit', x, y);
    if (this.hp > end) return;
    this.marks = [];
    if (this.phase < 3) { this.phase++; this.turn = 1; if (this.kind === 'dvojac' && this.phase === 2) { this.who = 'vojskovodja'; this.say('bossSwap'); } this.enter('idle'); this.say('bossPhase'); if (this.kind === 'galija') { this.shields = GALIJA.shields[this.phase - 1]; this.land(); } return; }
    this.enter('broken');
    this.stones = []; this.shocks = []; this.puddles = []; this.again = 0;
    // S generalom odustane i posada na obali.
    if (this.kind === 'galija') for (const e of this.world.enemies.list) if (e.alive && e.state !== 'down') this.world.enemies.hit(e, { damage: 99, dir: 1, breaksShield: true, fling: true });
    this.say('bossDown');
    this.world.activate('boss');
  }
}
