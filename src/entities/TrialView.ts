import Phaser from 'phaser';
import { app } from '../app';
import { BARREL, PIXEL, TILE } from '../config/balance';
import type { Palette } from '../config/theme';
import { source } from '../systems/pixel';
import { Chariot } from './Chariot';
import type { Vent } from '../systems/trials';
import type { World } from '../systems/world';

type Image = Phaser.GameObjects.Image;

/** Crta sve što pripada rimskim kušnjama: ploče, paru, guske, val, svjetiljku i kulu. */
export class TrialView {
  private tiles = new Map<number, { tile: Image; icon: Image }>();
  private boards = new Map<number, Image[]>();
  private puffs: { vent: Vent; img: Image; seed: number }[] = [];
  private beams = new Map<number, Image>();
  private flames: Image[] = [];
  private towers = new Map<string, Image>();
  private water?: Phaser.GameObjects.TileSprite;
  private foam: Image[] = [];
  private glow?: Image;
  private waveTop = 0;
  private rivalCar?: Chariot;
  /** Roj pčela umjesto vala vode. */
  private bees: Image[] = [];

  constructor(private scene: Phaser.Scene, private world: World, theme: Palette) {
    const t = world.trials, add = (name: string, x: number, y: number, depth: number, ox = 0.5, oy = 1) => scene.add.image(x, y, name).setScale(PIXEL).setOrigin(ox, oy).setDepth(depth);
    for (const o of t.tiles) {
      const cx = o.x + o.w / 2, floor = o.y + o.h;
      this.tiles.set(o.id, { tile: add(`ploca-${o.sign}`, cx, floor - 11, 1.2, 0.5, 0), icon: add(`znak-${o.sign}`, cx, floor + 62, 1.3, 0.5, 0.5) });
    }
    for (const m of t.mosaics) {
      const step = m.w / m.order.length, cy = m.y + m.h / 2, floor = t.tiles.find((o) => o.key === m.key)!;
      for (const x of [m.x + 6, m.x + m.w - 6]) scene.add.rectangle(x, m.y - 6, PIXEL * 4, floor.y + floor.h - m.y + 6, 0x4a2f3a).setOrigin(0.5, 0).setDepth(-9.2);
      scene.add.rectangle(m.x + m.w / 2, cy, m.w + 26, m.h, 0x2b2440).setDepth(-9.1).setStrokeStyle(PIXEL * 2, 0xb87a32);
      this.boards.set(m.id, m.order.map((sign, i) => add(`znak-${sign}`, m.x + step * (i + 0.5), cy, -9, 0.5, 0.5)));
    }
    for (const v of t.vents) {
      const cx = v.x + v.w / 2, floor = v.y + v.h;
      if (v.kind === 'siljci') continue; // crta ih NightView
      if (v.kind === 'straza') {
        add('svjetiljka', cx, v.y - 60, -9, 0.5, 0);
        this.beams.set(v.id, scene.add.image(cx, v.y - 10, 'snop').setOrigin(0.5, 0).setDepth(2.2).setDisplaySize(v.w * 1.12, v.h + 10).setBlendMode(Phaser.BlendModes.ADD));
        continue;
      }
      add(`resetka-${v.kind}`, cx, floor + 13, 1.1);
      for (let i = 0; i < (v.kind === 'dizi' ? 26 : 26); i++) this.puffs.push({ vent: v, seed: i * 0.618, img: add('c-prasina', cx, floor, 2.3, 0.5, 0.5).setTint(v.kind === 'dizi' ? (i % 3 ? 0xffffff : 0xcfeef2) : i % 3 ? 0xffb090 : 0xff7a5a) });
    }
    for (const b of t.braziers) {
      add('zeravnik', b.x + b.w / 2, b.y + b.h + 2, 1);
      this.flames.push(add('plamen-0', b.x + b.w / 2, b.y + b.h - 62, 1.1).setScale(PIXEL * 1.9));
      add('sjaj-topli', b.x + b.w / 2, b.y + b.h - 90, 0.9, 0.5, 0.5).setScale(PIXEL * 1.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
    }
    for (const o of world.level.objects) if (o.kind === 'kula') {
      const img = add('kula', o.x + o.w / 2, o.y + o.h + 4, 0.6).setCrop(0, 0, 222, 168);
      this.towers.set(String(o.props.key), img);
    }
    if (t.wave) {
      if (world.level.rule === 'potjera') for (let i = 0; i < 70; i++) this.bees.push(add('pcela-0', 0, 0, 3 + (i % 3) * 0.1, 0.5, 0.5).setVisible(false));
      this.water = scene.add.tileSprite(0, 0, 900, 260, `${theme.name}:voda`).setOrigin(1, 0).setScale(PIXEL).setDepth(-0.5).setAlpha(0.92).setVisible(false);
      for (let i = 0; i < 22; i++) this.foam.push(add('c-prasina', 0, 0, 0.4, 0.5, 0.5).setVisible(false));
    }
    if (t.flame !== null) this.glow = add('sjaj-topli', 0, 0, 9, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD);
  }

  /** Kula se sruši kad popusti zadnji zid. */
  collapse(key: string | undefined) {
    const img = this.towers.get(key ?? '');
    if (!img) return false;
    this.scene.tweens.add({ targets: img, y: img.y + 260, angle: 7, alpha: 0, duration: 1100, ease: 'Quad.in', onComplete: () => img.destroy() });
    this.towers.delete(key!);
    return true;
  }

  update(mix: (a: number, b: number) => number, dt: number) {
    const t = this.world.trials, now = this.scene.time.now, s = now / 1000;
    if (this.world.level.rule === 'dvokolica') {
      this.rivalCar ??= new Chariot('varalikos', this.world);
      const x = this.herd.x - 144; this.rivalCar.update(dt, x, this.groundAt(x), 320, 1, false);
    }
    for (const o of t.tiles) {
      const v = this.tiles.get(o.id)!, on = o.lit ? '-da' : '';
      v.tile.setTexture(`ploca-${o.sign}${on}`); v.icon.setTexture(`znak-${o.sign}${on}`);
      v.tile.setY(o.y + o.h - (o.lit ? 6 : 11));
    }
    for (const m of t.mosaics) this.boards.get(m.id)!.forEach((img, i) => {
      img.setTexture(`znak-${m.order[i]}${i < m.at ? '-da' : ''}`).setScale(PIXEL * (i === m.at && !m.done ? 1.28 + Math.sin(now / 160) * 0.07 : 1));
    });
    for (const p of this.puffs) {
      const v = p.vent;
      if (Math.abs(v.x - this.world.player.x) > 1100) { p.img.setVisible(false); continue; }
      const rise = (s * (v.kind === 'dizi' ? 0.55 : 1.5) + p.seed) % 1, sway = Math.sin(s * 3 + p.seed * 40);
      const strong = v.kind === 'dizi' ? 0.55 : v.phase === 'on' ? 0.95 : v.phase === 'warn' ? 0.55 : 0;
      const height = v.phase === 'warn' ? 46 : v.h;
      p.img.setVisible(strong > 0).setPosition(v.x + v.w / 2 + (((p.seed * 7.3) % 1) - 0.5) * v.w * 0.86 + sway * 7, v.y + v.h - rise * height).setScale(PIXEL * (1.6 + rise * 2.6)).setAlpha(strong * (1 - rise * 0.75));
    }
    for (const v of t.vents) if (v.kind === 'straza') this.beams.get(v.id)!.setAlpha(v.phase === 'on' ? 0.85 : v.phase === 'warn' ? (Math.floor(now / 90) % 2 ? 0.4 : 0.12) : 0.03);
    this.flames.forEach((f, i) => f.setTexture(`plamen-${Math.floor(now / 120 + i) % 2}`));
    if (t.wave && this.water) this.drawWave(mix(t.wave.prevX, t.wave.x), t.wave.on, dt, s);
    if (this.glow) {
      const p = this.world.player, f = t.flame ?? 0;
      this.glow.setPosition(p.x + p.w / 2 + p.facing * 34, p.y + p.h * 0.5).setScale(PIXEL * (0.7 + f * 1.6)).setAlpha(0.25 + f * 0.55 + Math.sin(now / 70) * 0.05);
    }
  }

  private drawWave(x: number, on: boolean, dt: number, s: number) {
    if (this.rival || this.world.level.rule === 'stampedo' || this.world.level.rule === 'kugla') { this.drawHerd(x, on, dt, s); return; }
    if (this.world.level.rule === 'lavina') { this.drawAvalanche(x, on, s); return; }
    if (this.world.level.rule === 'fitilj') { this.drawFuse(x, on, s); return; }
    if (this.bees.length) { this.drawBees(x, on, dt, s); return; }
    this.water!.setVisible(on);
    for (const f of this.foam) f.setVisible(on);
    if (!on) { this.waveTop = 0; return; }
    const { cells, cols, rows } = this.world.level, tx = Math.max(0, Math.min(cols - 1, Math.floor(x / TILE)));
    let ground = 0;
    while (ground < rows - 4 && cells[ground * cols + tx] !== 1) ground++;
    const goal = Math.min(ground * TILE, this.world.player.y + this.world.player.h) - 185;
    this.waveTop = this.waveTop ? this.waveTop + (goal - this.waveTop) * (1 - Math.exp(-dt * 4)) : goal;
    this.water!.setPosition(x, this.waveTop);
    this.water!.tilePositionX = -Math.floor(s * 60);
    this.foam.forEach((f, i) => {
      const k = (i / this.foam.length + s * 0.9) % 1;
      f.setPosition(x - 26 + Math.sin(k * 6.3 + i) * 30 + (1 - k) * 22, this.waveTop + k * 250 - 12).setScale(PIXEL * (2 + ((i * 7) % 5) * 0.6)).setAlpha(0.95 - k * 0.4);
    });
  }

  private herd: { x: number; on: boolean; s: number } = { x: 0, on: false, s: 0 };
  /** Prašina iza stada; bizone crta finiji sloj. */
  private drawHerd(x: number, on: boolean, dt: number, s: number) {
    this.herd = { x, on, s };
    this.waveTop = this.groundAt(x - 60);
    this.foam.forEach((f, i) => { const k = (i / this.foam.length + s * 1.1) % 1; f.setVisible(on).setPosition(x - 60 - k * 520, this.waveTop - 20 - k * 70 + Math.sin(i * 5) * 16).setScale(PIXEL * (2 + k * 4)).setAlpha(0.75 * (1 - k)).setTint(this.world.level.rule === 'plivanje' ? 0xe8fff8 : 0xe4cc90).setAlpha(this.world.level.rule === 'plivanje' && !this.world.games.pools.some((o) => x > o.x && x < o.x + o.w) ? 0 : 0.75 * (1 - k)); });
    void dt;
  }
  /** Lavina: zid snijega koji se valja, s velikim grudama na čelu. */
  private drawAvalanche(x: number, on: boolean, s: number) {
    this.foam.forEach((f, i) => {
      const k = (i / this.foam.length + s * (0.5 + (i % 4) * 0.12)) % 1, back = (i % 6) * 95, ground = this.groundAt(x - back);
      f.setTexture(`gruda-${i % 2}`).setVisible(on).setDepth(0.4 + (i % 3) * 0.1).setPosition(x - 70 - back + Math.sin(k * 6.3) * 30, ground - 40 - Math.sin(k * 3.14) * (120 + (i % 5) * 24)).setScale(PIXEL * (0.9 + (i % 4) * 0.16)).setAlpha(1).setFlipX(i % 3 === 0);
    });
    this.water!.setVisible(false);
  }
  /** Fitilj: zid iskri i plamena koji jede konop po tlu. */
  private drawFuse(x: number, on: boolean, s: number) {
    this.water!.setVisible(false);
    this.foam.forEach((f, i) => {
      const k = (i / this.foam.length + s * (1.1 + (i % 3) * 0.25)) % 1, back = (i % 7) * 46, ground = this.groundAt(x - back), spark = i % 3 === 0;
      f.setVisible(on).setTexture(spark ? 'c-iskra' : `plamen-${Math.floor(s * 9 + i) % 2}`).setTint(spark ? 0xfff0a0 : 0xffffff).setOrigin(0.5, spark ? 0.5 : 1).setDepth(0.6);
      if (spark) f.setPosition(x - 20 + Math.sin(i * 7) * 60 * k, ground - 20 - k * 260).setScale(PIXEL * (3 - k * 2)).setAlpha(1 - k);
      else f.setPosition(x - 30 - back + Math.sin(s * 11 + i) * 8, ground + 6).setScale(PIXEL * (2.6 + Math.sin(s * 14 + i * 2) * 0.7 + (i % 4) * 0.5)).setAlpha(0.95);
    });
  }
  private groundAt(x: number) {
    const { cells, cols, rows } = this.world.level, tx = Math.max(0, Math.min(cols - 1, Math.floor(x / TILE)));
    // Tlo na kojem se trči: prva pločica ispod visine junaka ili prvi vrh ispod neba.
    let y = rows - 2;
    while (y > 1 && cells[(y - 1) * cols + tx] === 1) y--;
    return y * TILE;
  }

  /** Svaka pčela kruži oko svojeg mjesta u oblaku; prednji rub oblaka je opasna crta. */
  private drawBees(x: number, on: boolean, dt: number, s: number) {
    const p = this.world.player, goal = p.y + p.h * 0.3;
    this.waveTop = on && this.waveTop ? this.waveTop + (goal - this.waveTop) * (1 - Math.exp(-dt * 3)) : goal;
    this.bees.forEach((b, i) => {
      b.setVisible(on);
      if (!on) return;
      const a = i * 2.39996, r = Math.sqrt((i + 0.5) / this.bees.length), swing = s * (2.4 + (i % 5) * 0.5) + i;
      b.setTexture(`pcela-${Math.floor(s * 22 + i) % 2}`).setPosition(x - 135 + Math.cos(a) * r * 120 + Math.sin(swing) * 15, this.waveTop + Math.sin(a) * r * 110 + Math.cos(swing * 1.3) * 15).setFlipX(Math.cos(swing) < -0.5);
    });
  }

  /** Varalikos juri za junakom: pliva ili trči uz bazen. */
  private get rival() { const { rule } = this.world.level; return rule === 'plivanje' || rule === 'dvokolica'; }
  private drawRival(left: number, top: number) {
    const x = this.herd.x - 40, s = this.herd.s;
    const pool = this.world.games.pools.find((o) => x > o.x && x < o.x + o.w), img = source('varalikos-stoji'), feet = this.groundAt(x);
    if (pool) app.fine.draw(img, x + 40 - left, pool.y + 34 + Math.sin(s * 6) * 6 - top, img.width / 2, img.height / 2, false, undefined, 1, 1, undefined, 1.25 + Math.sin(s * 9) * 0.08);
    else app.fine.draw(img, x - left, feet + 3 - Math.abs(Math.sin(s * 13)) * 9 - top, img.width / 2, img.height, false, undefined, 1, 1, undefined, 0.12);
  }

  /** Likovi na finijem sloju. */
  drawFigures(left: number, top: number, mix: (a: number, b: number) => number, grass: (x: number, feet: number) => void) {
    if (this.herd.on && this.rivalCar) {
      const c = this.rivalCar, img = source('varalikos-stoji'), t = this.herd.s, x = c.x - left, y = c.feet + 3 - top;
      app.fine.draw(img, x - 4, y - c.floor - Math.abs(Math.sin(t * 9)) * 4, img.width / 2, img.height, false, undefined, 1, 1, undefined, 0.06 + Math.sin(t * 9) * 0.05);
      c.drawFront(x, y, 66);
    } else if (this.herd.on && this.rival) this.drawRival(left, top);
    else if (this.herd.on && this.world.level.rule === 'kugla') {
      const img = source('velika-kugla'), x = this.herd.x - 92, feet = this.groundAt(x + 30);
      app.fine.draw(img, x - left, feet - 94 - top, img.width / 2, img.height / 2, false, PIXEL, 1, 1, undefined, this.herd.x / 94);
    } else if (this.herd.on) {
      const img = source('bizon');
      for (let i = 4; i >= 0; i--) {
        const x = this.herd.x - 84 - i * 118, feet = this.groundAt(x + 40), beat = this.herd.s * 13 + i * 1.7;
        app.fine.draw(img, x - left, feet - Math.abs(Math.sin(beat)) * 16 - top + (i % 2 ? -8 : 4), img.width / 2, img.height, false, undefined, 1, 1, undefined, Math.sin(beat) * 0.07);
      }
    }
    const t = this.world.trials, now = this.scene.time.now, goose = t.geese.length ? source(this.herdName) : null;
    for (const g of t.geese) {
      if (g.caught || !goose) continue;
      const x = mix(g.prevX, g.x) + g.w / 2, feet = mix(g.prevY, g.y) + g.h, run = Math.abs(g.vx) > 100;
      const hop = run ? Math.abs(Math.sin(now / 55 + g.id)) * 6 : 0, tilt = g.tired > 0 ? Math.sin(now / 40) * 0.14 : run ? Math.sin(now / 55 + g.id) * 0.07 : 0;
      app.fine.draw(goose, x - left, feet - hop - top, goose.width / 2, goose.height - 1, g.facing < 0, undefined, 1, 1, undefined, tilt);
      grass(x, feet);
    }
    this.drawBarrel(left, top, mix, grass);
    if (t.flame !== null && this.world.respawnIn <= 0) {
      const p = this.world.player, lamp = source('svjetiljka'), f = source(`plamen-${Math.floor(now / 110) % 2}`);
      const x = mix(p.prevX, p.x) + p.w / 2 + p.facing * 36, y = mix(p.prevY + p.prevH, p.y + p.h) - p.h * 0.42;
      app.fine.draw(lamp, x - left, y - top, lamp.width / 2, 0, false, PIXEL);
      if (t.flame > 0.02) app.fine.draw(f, x - left, y - 2 - top, f.width / 2, f.height, false, PIXEL * (0.7 + t.flame * 0.9));
    }
  }

  /** Bačva se crta u istoj finoći kao likovi; u naručju stoji ispred Xilebe. */
  drawBarrel(left: number, top: number, mix: (a: number, b: number) => number, grass?: (x: number, feet: number) => void, held = false) {
    const b = this.world.barrel;
    if (!b || b.state === 'gone' || b.held !== held) return;
    const img = source(b.hp >= 3 || b.prop ? 'bacva' : b.hp === 2 ? 'bacva-1' : 'bacva-2'), x = mix(b.prevX, b.x) + b.w / 2, y = mix(b.prevY, b.y) + b.h / 2;
    const blink = b.safe > 0 && Math.floor(b.safe * 14) % 2 ? 0.45 : 1, rolling = b.state === 'air' || Math.abs(b.vx) > 5;
    app.fine.draw(img, x - left, y - 3 - top, img.width / 2, img.height / 2, false, undefined, 1, 1, undefined, rolling ? b.turn : 0, blink);
    if (!held && !rolling) grass?.(x, y + b.h / 2);
  }

  /** Na Sjeveru iz tora bježe sobovi, a u Rimu i Grčkoj guske. */
  private get herdName() { return this.world.level.world === 6 ? 'sob' : 'guska'; }
  /** Stanje pravila za prikaz na zaslonu. */
  get rule(): { icon: string; label: string; fill?: number } | null {
    const t = this.world.trials, flock = t.goose;
    if (t.flame !== null) return { icon: 'plamen-0', label: 'Plamen', fill: t.flame };
    if (t.wave?.on) return { icon: this.bees.length ? 'pcela-0' : 'c-prasina', label: this.world.level.rule === 'fitilj' ? 'Fitilj gori iza tebe' : this.rival ? 'Varalikos je iza tebe' : this.world.level.rule === 'lavina' ? 'Lavina je iza tebe' : this.world.level.rule === 'kugla' ? 'Kugla je iza tebe' : this.world.level.rule === 'stampedo' ? 'Stado je iza tebe' : this.bees.length ? 'Roj je iza tebe' : 'Val je iza tebe', fill: Math.max(0, Math.min(1, (this.world.player.x - t.wave.x) / (15 * TILE))) };
    const b = this.world.barrel;
    if (b && !b.prop && b.found) return { icon: 'bacva', label: b.held ? 'Bačva' : b.near ? 'Bačva na tlu' : 'Bačva je ostala!', fill: b.hp / BARREL.hp };
    if (flock?.left) return { icon: this.herdName, label: `${this.herdName === 'sob' ? 'Sobovi' : 'Guske'} ${flock.all - flock.left} od ${flock.all}` };
    return null;
  }
}
