import Phaser from 'phaser';
import { app } from '../app';
import { PIXEL, TRAPS } from '../config/balance';
import { eyeSpots } from './EnemyView';
import { source } from '../systems/pixel';
import type { World } from '../systems/world';

type Image = Phaser.GameObjects.Image;

/** Crta baklje, zrcala, zrake, strelice, kamenje i gradilište, te mrak s krugovima svjetla. */
export class NightView {
  private flames: { id: number; img: Image; glow: Image }[] = [];
  private mirrors: Image[] = [];
  private crystals: Image[] = [];
  private spikes: { id: number; img: Image }[] = [];
  private sites: Image[] = [];
  private darts: Image[] = [];
  private rocks: { mark: Image; stone: Image }[] = [];
  private beam: Phaser.GameObjects.Graphics;

  /** U Egiptu se brani gradilište, u Britaniji barikada. */
  private get site() { return this.world.level.world === 8 ? 'barikada' : 'gradnja'; }

  constructor(private scene: Phaser.Scene, private world: World) {
    const t = world.traps, add = (name: string, x: number, y: number, depth: number, ox = 0.5, oy = 1) => scene.add.image(x, y, name).setScale(PIXEL).setOrigin(ox, oy).setDepth(depth);
    for (const o of t.torches) {
      const x = o.x + o.w / 2, y = o.y + o.h;
      add('baklja', x, y + 3, 1);
      this.flames.push({ id: o.id, img: add('plamen-0', x, y - 78, 1.1).setScale(PIXEL * 1.5), glow: add('sjaj-topli', x, y - 90, 0.9, 0.5, 0.5).setScale(PIXEL * 2).setBlendMode(Phaser.BlendModes.ADD) });
    }
    for (const o of world.level.objects) {
      if (o.kind === 'izvor') add('izvor', o.x + o.w / 2, o.y + o.h + 4, 1.4);
      if (o.kind === 'strijelac') add('strijelac', o.x + o.w / 2, o.y + o.h + 8, 1.2).setFlipX(Number(o.props.smjer) > 0);
    }
    this.mirrors = t.mirrors.map((m) => add('zrcalo', m.x + m.w / 2, m.y + m.h / 2, 1.6, 0.5, 0.5));
    this.crystals = t.crystals.map((c) => add('kristal-ne', c.x + c.w / 2, c.y + c.h + 10, 1.4));
    this.sites = t.sites.map((s) => add(`${this.site}-5`, s.x + s.w / 2, s.y + s.h + 3, 0.8));
    for (const v of world.trials.vents) if (v.kind === 'siljci') this.spikes.push({ id: v.id, img: add('siljci', v.x + v.w / 2, v.y + v.h + 60, -0.5) });
    this.beam = scene.add.graphics().setDepth(1.5).setBlendMode(Phaser.BlendModes.ADD);
  }

  update(mix: (a: number, b: number) => number) {
    const w = this.world, t = w.traps, now = this.scene.time.now;
    for (const f of this.flames) {
      const on = t.torches.find((o) => o.id === f.id)!.lit;
      f.img.setVisible(on).setTexture(`plamen-${Math.floor(now / 120 + f.id) % 2}`);
      f.glow.setVisible(on).setAlpha(0.55 + Math.sin(now / 160 + f.id) * 0.08);
    }
    t.mirrors.forEach((m, i) => this.mirrors[i].setFlipX(!m.slash).setScale(PIXEL * (m.turned > 0 ? 1.25 : 1)));
    t.crystals.forEach((c, i) => this.crystals[i].setTexture(c.lit ? 'kristal-da' : 'kristal-ne'));
    t.sites.forEach((s, i) => this.sites[i].setTexture(`${this.site}-${Math.max(1, s.hp)}`).setAlpha(s.safe > 0 && Math.floor(s.safe * 14) % 2 ? 0.5 : 1));
    for (const s of this.spikes) {
      const v = w.trials.vents.find((o) => o.id === s.id)!, floor = v.y + v.h;
      const up = v.phase === 'on' ? Math.min(1, v.time * 14) : v.phase === 'warn' ? 0.22 + Math.sin(now / 25) * 0.05 : 0;
      s.img.setY(floor + 56 - up * 52);
    }
    const flick = 0.75 + Math.sin(now / 60) * 0.12;
    this.beam.clear();
    for (const b of t.beams) for (const [width, color, alpha] of [[22, 0xffc85a, 0.22], [11, 0xffe9a0, 0.5], [4, 0xffffff, 0.95]] as const) this.beam.lineStyle(width, color, alpha * flick).lineBetween(b.x0, b.y0, b.x1, b.y1);
    while (this.darts.length < t.darts.length) this.darts.push(this.scene.add.image(0, 0, 'strelica').setScale(PIXEL).setDepth(2));
    this.darts.forEach((img, i) => { const d = t.darts[i]; img.setVisible(Boolean(d)); if (d) img.setPosition(mix(d.prevX, d.x), d.y).setFlipX(d.dir > 0); });
    while (this.rocks.length < t.rocks.length) this.rocks.push({ mark: this.scene.add.image(0, 0, 'meta').setScale(PIXEL).setDepth(6), stone: this.scene.add.image(0, 0, 'kamen-pada').setScale(PIXEL * 0.82).setOrigin(0.5, 1).setDepth(7) });
    this.rocks.forEach((v, i) => {
      const r = t.rocks[i];
      v.mark.setVisible(Boolean(r && !r.landed)); v.stone.setVisible(Boolean(r && r.wait <= 0));
      if (!r) return;
      v.mark.setPosition(r.x, r.floor - 2).setScale(PIXEL * (0.8 + Math.abs(Math.sin(now / 90)) * 0.4), PIXEL);
      v.stone.setPosition(r.x, mix(r.prevY, r.y) + 2).setAlpha(r.landed ? Math.min(1, r.left * 3) : 1);
    });
  }

  /** Izvori svjetla u koordinatama svijeta. */
  lights() {
    const w = this.world, p = w.player, list = [{ x: p.x + p.w / 2, y: p.y + p.h / 2, r: w.potent ? 330 : 205 }];
    for (const t of w.traps.torches) if (t.lit) list.push({ x: t.x + t.w / 2, y: t.y + 10, r: 290 });
    for (const b of w.enemies.bombs) list.push({ x: b.x, y: b.y - 20, r: 120 });
    for (const c of w.traps.crystals) list.push({ x: c.x + c.w / 2, y: c.y + c.h / 2, r: c.lit ? 200 : 60 });
    for (const m of w.traps.mirrors) list.push({ x: m.x + m.w / 2, y: m.y + m.h / 2, r: 70 });
    for (const b of w.traps.beams) { const n = Math.max(1, Math.round(Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 60)); for (let i = 0; i <= n; i++) list.push({ x: b.x0 + ((b.x1 - b.x0) * i) / n, y: b.y0 + ((b.y1 - b.y0) * i) / n, r: 85 }); }
    for (const r of w.traps.rocks) if (!r.landed) list.push({ x: r.x, y: r.floor - 10, r: 90 });
    if (w.boss?.active) list.push({ x: w.boss.x - 60, y: w.boss.floor - 150, r: 330 });
    return list;
  }
  /** Mrak preko svega, a u njemu samo sjajne oči onih koji vrebaju. */
  drawDark(left: number, top: number, a: number) {
    const w = this.world, dark = w.level.dark;
    if (!dark) return;
    const lights = this.lights();
    app.fine.darkness(dark, lights.map((l) => ({ x: l.x - left, y: l.y - top, r: l.r * (1 + Math.sin(this.scene.time.now / 130 + l.x) * 0.012) })));
    for (const e of w.enemies.list) {
      if (!e.alive || e.state === 'down' || e.state === 'pile' || e.kind === 'katapult') continue;
      // Najava napada mora se vidjeti i u najdubljem mraku.
      if (e.state === 'windup') { const mark = source('usklicnik'); app.fine.draw(mark, e.x + e.w / 2 - left, e.y - 44 - (e.kind === 'grmalj' ? 26 : 0) - Math.abs(Math.sin(e.time * 12)) * 8 - top, mark.width / 2, mark.height, false, PIXEL); }
      // Isti međupoložaj kao i crtež neprijatelja, inače oči kasne za glavom.
      const mid = e.prevX + (e.x - e.prevX) * a + e.w / 2, feet = e.prevY + (e.y - e.prevY) * a + e.h, spots = eyeSpots(e);
      if (!spots.length) continue;
      const x = mid + spots[0].x, y = feet + spots[0].y;
      if (lights.some((l) => Math.hypot(l.x - x, l.y - y) < l.r * 0.72) || Math.floor(this.scene.time.now / 160 + e.id * 7) % 23 === 0) continue;
      app.fine.eyes(spots.map((s) => ({ x: mid + s.x - left, y: feet + s.y - top })), e.kind === 'mumija' ? '#8ff0c8' : e.state === 'windup' ? '#ff6a4a' : '#ffd84f');
    }
  }

  /** Koliko ih još stoji između junaka i cilja, i na kojoj su strani. */
  get toClear() {
    const w = this.world, p = w.player, x = p.x + p.w / 2;
    if (x < w.finale.from) return null;
    const left = w.leftovers;
    if (!left.length) return null;
    const near = left.reduce((m, e) => (Math.abs(e.x - x) < Math.abs(m.x - x) ? e : m));
    return { icon: 'usklicnik', label: `Prije cilja: još ${left.length} ${near.x + near.w / 2 < x ? '◀' : '▶'}` };
  }
  get rule() {
    const s = this.world.traps.sites.find((o) => o.state === 'under');
    // Kad junak već stoji pred ciljem, to je najvažnija poruka.
    if (!s && this.world.mopUp) return this.toClear;
    return s ? { icon: `${this.site}-5`, label: this.site === 'barikada' ? 'Barikada' : 'Gradilište', fill: s.hp / TRAPS.site.hp } : null;
  }
}
