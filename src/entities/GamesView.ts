import Phaser from 'phaser';
import { app } from '../app';
import { GAMES, HEROES, HERO_PIXEL, PIXEL } from '../config/balance';
import { source } from '../systems/pixel';
import type { World } from '../systems/world';
import { Chariot } from './Chariot';

type Image = Phaser.GameObjects.Image;
type Mix = (a: number, b: number) => number;

/** Crta olimpijske discipline: dasku i bubanj, diskove, mete, bazene i dvokolicu. */
export class GamesView {
  private boards: { board: Image; drum: Image; glow: Image }[];
  private stands: Image[];
  private targets: Image[];
  private jellies: Image[];
  private puddles: Image[] = [];
  /** Junakova dvokolica, samo u utrci. */
  readonly chariot: Chariot | null;
  private gold: Chariot | null;
  private at = 0;

  constructor(private scene: Phaser.Scene, private world: World) {
    this.chariot = world.frost.drives ? new Chariot('junak', world) : null;
    this.gold = world.boss?.kind === 'varalica' ? new Chariot('varalikos', world) : null;
    const g = world.games, add = (name: string, x: number, y: number, depth: number, oy = 1) => scene.add.image(x, y, name).setScale(PIXEL).setOrigin(0.5, oy).setDepth(depth);
    this.boards = g.boards.map((o) => ({
      board: add('daska-0', o.x + o.w / 2, o.y + o.h + 3, 1.6), drum: add('bubanj-0', o.x - 62, o.y + o.h + 4, 1.1),
      glow: add('sjaj-topli', o.x + o.w / 2, o.y, 1.5, 0.5).setScale(PIXEL * 1.3).setBlendMode(Phaser.BlendModes.ADD),
    }));
    for (const s of g.stands) add('disk-stalak', s.x + s.w / 2, s.y + s.h + 3, 1.1);
    this.stands = g.stands.map((s) => add('disk', s.x + s.w / 2, s.y + 14, 2, 0.5));
    this.targets = g.targets.map((o) => add('cilj-0', o.x + o.w / 2, o.y + o.h / 2, 1.8, 0.5));
    for (const o of g.pools) {
      scene.add.tileSprite(o.x, o.y + 4, Math.round(o.w / PIXEL), Math.round(o.h / PIXEL), 'bazen-voda').setOrigin(0).setScale(PIXEL).setDepth(-0.6);
      scene.add.tileSprite(o.x, o.y + o.h * 0.02 - 8, Math.round(o.w / PIXEL), 5, 'bazen-uze').setOrigin(0).setScale(PIXEL).setDepth(-0.4);
    }
    this.jellies = g.jellies.map((o) => add('meduza-0', o.x + o.w / 2, o.y + o.h / 2, 2, 0.5));
  }

  update(mix: Mix, dt: number, x: number, feet: number) {
    const p = this.world.player, foe = this.world.boss;
    this.at = foe ? mix(foe.prevX, foe.x) : 0;
    this.chariot?.update(dt, x, feet, p.vx, p.facing, !p.grounded);
    const face = !foe || foe.state === 'ram' || foe.state === 'warn' || foe.state === 'tired' || foe.state === 'broken' ? foe?.dir ?? 1 : p.x < this.at ? -1 : 1;
    if (foe) this.gold?.update(dt, this.at - face * 40, foe.floor, foe.state === 'ram' ? GAMES.chariot.fast * 420 : 0, face, false);
    const g = this.world.games, now = this.scene.time.now, hot = g.hot ? 1 : 0;
    for (const b of this.boards) { b.board.setTexture(`daska-${hot}`); b.drum.setTexture(`bubanj-${hot}`).setScale(PIXEL * (1 + hot * 0.1), PIXEL * (1 + hot * 0.1)); b.glow.setAlpha(hot * 0.75); }
    g.stands.forEach((s, i) => this.stands[i].setVisible(s.back <= 0).setY(s.y + 14 + Math.sin(now / 380 + i) * 4));
    g.targets.forEach((o, i) => this.targets[i].setTexture(o.hit ? 'cilj-1' : 'cilj-0').setY(mix(o.prevY, o.y) + o.h / 2).setAlpha(o.hit ? 0.6 : 1));
    g.jellies.forEach((o, i) => this.jellies[i].setTexture(`meduza-${Math.floor(now / 330 + i) % 2}`).setY(mix(o.prevY, o.y) + o.h / 2));
    const b = this.world.boss, oil = b?.puddles ?? [];
    while (this.puddles.length < oil.length) this.puddles.push(this.scene.add.image(0, 0, 'lokva-ulja').setScale(PIXEL).setDepth(1.4));
    this.puddles.forEach((img, i) => { const o = oil[i]; img.setVisible(Boolean(o)); if (o) img.setPosition(o.x, b!.floor + 3).setAlpha(Math.min(1, o.left)); });
  }

  /** Disk u ruci i dvokolica, na finijem sloju uz junaka. */
  drawGear(x: number, feet: number, flip: boolean) {
    const w = this.world, p = w.player;
    if (this.chariot && w.respawnIn <= 0) {
      this.chariot.drawFront(x, feet, p.h * 0.52);
      // U punom galopu zrak zviždi pokraj kola.
      if (Math.abs(p.vx) > HEROES[p.hero].maxSpeed * 1.25) for (let i = 0; i < 7; i++) {
        const t = (this.scene.time.now / 260 + i * 0.37) % 1, y = feet - 14 - ((i * 47) % 150), sx = x + p.facing * (210 - t * 520);
        app.fine.rope(sx, y, sx + p.facing * (50 + (i % 3) * 22), y, 0, '#fff4d8', 2.5, 0.55 * Math.sin(t * Math.PI));
      }
    }
    if (w.games.held) { const img = source('disk'); app.fine.draw(img, x + (flip ? -1 : 1) * (p.w / 2 + 12), feet - p.h * 0.5, img.width / 2, img.height / 2, false, PIXEL, 0.9, 0.9); }
  }

  /** Varalikos u zlatnim kolima: konj galopira u jurišu, a kad ostane bez kotača, kola se prevale. */
  drawBoss(left: number, top: number) {
    const b = this.world.boss, car = this.gold;
    if (!b || !car) return;
    const t = this.scene.time.now, img = source('varalikos-stoji'), dizzy = b.state === 'tired', gone = b.state === 'broken' ? Math.min(1, b.time * 0.8) : 0;
    const x = this.at - car.facing * 40 + (b.state === 'warn' ? Math.sin(t / 22) * 4 : 0) - left, y = b.floor + 3 + gone * gone * 320 - top;
    car.wreck = dizzy || gone > 0;
    const rage = b.state === 'aim' || b.state === 'warn' ? Math.abs(Math.sin(t / 90)) * 7 : 0;
    app.fine.draw(img, x - car.facing * 4, y - car.floor - rage, img.width / 2, img.height, car.facing < 0, HERO_PIXEL, 1, 1, undefined, dizzy ? -0.16 + Math.sin(t / 130) * 0.1 : gone ? -gone : Math.sin(t / 300) * 0.03);
    car.drawFront(x, y, 66);
  }

  /** Diskovi u letu i površina vode ispred plivača. */
  drawOver(left: number, top: number, mix: Mix) {
    const g = this.world.games, now = this.scene.time.now, p = this.world.player;
    if (g.disks.length) { const img = source('disk-let'); for (const d of g.disks) app.fine.draw(img, mix(d.prevX, d.x) - left, d.y - top, img.width / 2, img.height / 2, false, PIXEL, 1, 1, undefined, Math.sin(now / 30) * 0.12); }
    for (const o of g.pools) {
      if (o.x > p.x + 1400 || o.x + o.w < p.x - 1400) continue;
      const img = source('bazen-vrh'), wide = 48 * PIXEL, bob = Math.sin(now / 420) * 2.5;
      for (let x = 0; x < o.w; x += wide) {
        const part = Math.min(48, Math.floor((o.w - x) / PIXEL));
        app.fine.crop(img, 0, 0, part, 7, o.x + x - left, o.y - 5 + bob - top);
      }
    }
  }
}
