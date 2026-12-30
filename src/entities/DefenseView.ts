import Phaser from 'phaser';
import { app } from '../app';
import { PIXEL } from '../config/balance';
import { source } from '../systems/pixel';
import type { World } from '../systems/world';

type Image = Phaser.GameObjects.Image;
type Mix = (a: number, b: number) => number;

/** Crta obranu Britanije: loptu, naprave, blato, pokretne mostove i kišu. */
export class DefenseView {
  private devices: Image[];
  private bridges: { id: number; deck: Phaser.GameObjects.TileSprite }[] = [];
  private shields: Image[] = [];
  private rain: { img: Image; x: number; y: number }[] = [];

  constructor(private scene: Phaser.Scene, private world: World, rainy: boolean) {
    const d = world.defense, add = (name: string, x: number, y: number, depth: number, oy = 1) => scene.add.image(x, y, name).setScale(PIXEL).setOrigin(0.5, oy).setDepth(depth);
    for (const m of d.mud) scene.add.tileSprite(m.x, m.y - 5, Math.round(m.w / PIXEL), 10, 'blato-ploha').setOrigin(0).setScale(PIXEL).setDepth(0.5);
    this.devices = d.devices.map((o) => add(`naprava-${o.kind}-1`, o.x + o.w / 2, o.y + o.h + 3, 1.3).setFlipX(o.dir < 0));
    for (const f of world.platforms.list) {
      if (f.kind !== 'most') continue;
      for (const x of [f.x - 16, f.x + f.w + 16]) add('most-stup', x, f.y + 4, -1);
      this.bridges.push({ id: f.id, deck: scene.add.tileSprite(f.x, f.y, Math.round(f.w / PIXEL), 12, 'most-daska').setOrigin(0, 0).setScale(PIXEL).setDepth(1.7) });
    }
    if (rainy) for (let i = 0; i < 70; i++) this.rain.push({ img: scene.add.image(0, 0, 'c-iskra').setScrollFactor(0).setDepth(23).setTint(0xc8dcec).setAlpha(0.32).setScale(PIXEL * 0.5, PIXEL * (4 + (i % 4))).setRotation(0.16), x: i * 137, y: (i * 211) % 900 });
  }

  update() {
    const w = this.world, d = w.defense, now = this.scene.time.now;
    d.devices.forEach((o, i) => { const ready = o.wait <= 0; this.devices[i].setTexture(`naprava-${o.kind}-${ready ? 1 : 0}`).setScale(PIXEL * (ready ? 1 + Math.max(0, Math.sin(now / 260)) * 0.04 : 1), PIXEL); });
    for (const b of this.bridges) {
      const f = w.platforms.list.find((o) => o.id === b.id)!, t = f.on ? Math.min(1, f.time / 0.7) : 0;
      // Padne uz mali odskok na kraju.
      b.deck.setRotation(-1.35 * (1 - t * t) - (t >= 1 && f.time < 1 ? Math.sin((f.time - 0.7) * 10.5) * 0.03 : 0));
    }
    const boss = w.boss;
    if (boss?.kind === 'galija') {
      while (this.shields.length < 3) this.shields.push(this.scene.add.image(0, 0, 'stit-galija').setScale(PIXEL).setDepth(4.2));
      this.shields.forEach((img, i) => img.setVisible(i < boss.shields && boss.state !== 'broken').setPosition(boss.x - boss.width / 2 + 62 + i * 74, boss.floor - 88 + Math.sin(now / 600) * 3));
    }
  }

  moveRain(dt: number, left: number, top: number, w: number, h: number, camLeft: number) {
    const spanX = w + 200, spanY = h + 100, wrap = (n: number, m: number) => ((n % m) + m) % m;
    for (const r of this.rain) { r.y += dt * 980; r.x -= dt * 160; r.img.setPosition(left - 100 + wrap(r.x - camLeft * 0.9, spanX), top - 50 + wrap(r.y, spanY)); }
  }

  /** Lopta, balvani i kupus na finijem sloju, uz likove. */
  drawFigures(left: number, top: number, mix: Mix, grass: (x: number, feet: number) => void) {
    const d = this.world.defense;
    if (d.balls.length) {
      const img = source('lopta');
      for (const b of d.balls) { const x = mix(b.prevX, b.x), y = mix(b.prevY, b.y); app.fine.draw(img, x - left, y - 23 - top, img.width / 2, img.height / 2, false, PIXEL * 0.9, 1, 1, undefined, b.turn); if (b.grounded) grass(x, b.y); }
    }
    for (const s of d.shots) {
      if (s.delay > 0) continue;
      const img = source(s.kind === 'kupus' && this.world.level.world === 9 ? 'raketica' : s.kind), half = s.kind === 'balvan' ? 26 : 20;
      app.fine.draw(img, mix(s.prevX, s.x) - left, mix(s.prevY, s.y) - half - top, img.width / 2, img.height / 2, false, PIXEL * 0.95, 1, 1, undefined, s.turn);
    }
  }
}
