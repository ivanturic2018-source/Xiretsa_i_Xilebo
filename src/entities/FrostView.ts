import Phaser from 'phaser';
import { app } from '../app';
import { PIXEL } from '../config/balance';
import { source } from '../systems/pixel';
import type { World } from '../systems/world';

type Image = Phaser.GameObjects.Image;

/** Crta led, zmajeve i sige. */
export class FrostView {
  private stands: Image[];
  private icicles: Image[];

  constructor(scene: Phaser.Scene, private world: World) {
    const f = world.frost;
    for (const i of f.ice) scene.add.tileSprite(i.x, i.y - 3, Math.round(i.w / PIXEL), 9, 'led-ploha').setOrigin(0).setScale(PIXEL).setDepth(0.5).setAlpha(0.95);
    this.stands = f.stands.map((s) => scene.add.image(s.x + s.w / 2, s.y + s.h + 4, 'zmaj-stalak').setScale(PIXEL).setOrigin(0.5, 1).setDepth(1.2));
    this.icicles = f.icicles.map((i) => scene.add.image(i.x + i.w / 2, i.y, 'siga').setScale(PIXEL).setOrigin(0.5, 0).setDepth(2));
  }

  update(mix: (a: number, b: number) => number) {
    const f = this.world.frost, now = performance.now();
    f.stands.forEach((s, i) => this.stands[i].setAlpha(s.taken ? 0.25 : 1).setRotation(s.taken ? 0 : Math.sin(now / 500 + i) * 0.03));
    f.icicles.forEach((o, i) => {
      const grow = o.state === 'gone' ? 0 : o.state === 'hang' ? Math.min(1, 0.25 + o.time * 1.2) : 1;
      this.icicles[i].setVisible(o.state !== 'gone').setPosition(o.x + o.w / 2 + (o.state === 'warn' ? Math.sin(now / 18) * 5 : 0), mix(o.prevY, o.y)).setScale(PIXEL * Math.min(1, grow + 0.3), PIXEL * grow);
    });
  }

  /** Zmaj iznad glave, na finijem sloju uz junaka. */
  drawGear(x: number, feet: number, flip: boolean) {
    const w = this.world, f = w.frost, p = w.player;
    if (f.kite) {
      const img = source('zmaj-let'), open = f.flying;
      app.fine.draw(img, x, feet - p.h - (open ? 14 : -6) + Math.sin(performance.now() / 160) * (open ? 4 : 1), img.width / 2, img.height, flip, PIXEL, open ? 1 : 0.42, open ? 1 : 0.42);
    }
  }
}
