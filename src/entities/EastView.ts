import Phaser from 'phaser';
import { app } from '../app';
import { PIXEL } from '../config/balance';
import { source } from '../systems/pixel';
import type { World } from '../systems/world';

type Image = Phaser.GameObjects.Image;
const PARTS = 9;

/** Crta bambus koji se savija, krovove, gong i završni dvojac na balkonu. */
export class EastView {
  private stalks: { parts: Image[]; top: Image }[];
  private gongs: Image[];

  constructor(private scene: Phaser.Scene, private world: World) {
    const e = world.east, add = (name: string, x: number, y: number, depth: number, oy = 1) => scene.add.image(x, y, name).setScale(PIXEL).setOrigin(0.5, oy).setDepth(depth);
    this.stalks = e.stalks.map(() => ({ parts: Array.from({ length: PARTS }, () => add('bambus-clan', 0, 0, 1.6, 0.5)), top: add('bambus-vrh', 0, 0, 1.7, 0.85) }));
    for (const s of e.slopes) scene.add.tileSprite(s.x, s.y - 6, Math.round(s.w / PIXEL), 12, 'crijep').setOrigin(0).setScale(PIXEL).setDepth(0.6);
    this.gongs = e.gongs.map((g) => add('gong-0', g.x + g.w / 2, g.y + g.h + 4, 1));
    const b = world.boss;
    if (b?.kind === 'dvojac') { add('balkon', (b.left + b.right) / 2, b.floor - 300, -2, 0); add('prijestolje', b.right - 60, b.floor + 4, -3); }
  }

  update(mix: (a: number, b: number) => number) {
    const e = this.world.east, now = this.scene.time.now;
    e.stalks.forEach((s, i) => {
      const { parts, top } = this.stalks[i], calm = Math.sin(now / 900 + s.x) * 0.02, bent = { ...s, angle: mix(s.prev, s.angle) + calm };
      parts.forEach((img, k) => { const a = e.tip(bent, k / PARTS), b = e.tip(bent, (k + 1) / PARTS); img.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2).setRotation(Math.atan2(b.x - a.x, a.y - b.y)).setScale(PIXEL * (1.15 - k * 0.04), (Math.hypot(b.x - a.x, b.y - a.y) + 3) / 24); });
      const t = e.tip(bent);
      top.setPosition(t.x, t.y).setRotation(bent.angle);
    });
    e.gongs.forEach((g, i) => { const ring = Math.max(0, g.wait - 2); this.gongs[i].setTexture(g.wait > 2.4 ? 'gong-1' : 'gong-0').setX(g.x + g.w / 2 + Math.sin(now / 22) * ring * 7).setAlpha(g.wait > 0 && g.wait < 2.4 ? 0.65 : 1); });
  }

  /** Dvojac: borac u areni, a drugi na balkonu. */
  drawDuo(left: number, top: number, a: number) {
    const b = this.world.boss;
    if (b?.kind !== 'dvojac') return;
    const t = this.scene.time.now, name = (who: string) => source(who === 'prvak' ? 'brutalius' : 'vojskovodja'), other = b.who === 'prvak' ? 'vojskovodja' : 'prvak';
    const middle = (b.left + b.right) / 2, down = b.state === 'broken', sink = down ? Math.min(1, b.time * 0.9) : 0;
    const mate = name(other), hop = down ? 0 : Math.abs(Math.sin(t / (b.marks.length ? 90 : 320))) * 8;
    app.fine.draw(mate, middle + sink * 110 - left, b.floor - 262 - hop + sink * sink * 262 - top, mate.width / 2, mate.height, this.world.player.x < middle, undefined, 1, 1, undefined, sink * 1.5);
    const img = name(b.who), x = b.prevX + (b.x - b.prevX) * a, lift = b.prevLift + (b.lift - b.prevLift) * a, run = b.state === 'ram', dizzy = b.state === 'tired';
    const shake = b.state === 'warn' ? Math.sin(t / 22) * 4 : 0, bump = run ? Math.abs(Math.sin(t / 55)) * 12 : 0;
    const flip = (run || b.state === 'leap' || b.state === 'warn' ? b.dir : this.world.player.x < b.x ? -1 : 1) < 0;
    app.fine.draw(img, x + shake - left, b.floor + 3 - lift - bump - top, img.width / 2, img.height, flip, undefined, 1, dizzy ? 0.93 : b.state === 'warn' ? 0.95 : 1, undefined, down ? -sink * 1.5 : dizzy ? Math.sin(t / 130) * 0.13 : run ? b.dir * 0.2 : b.state === 'leap' ? b.dir * 0.12 : Math.sin(t / 400) * 0.02);
  }
}
