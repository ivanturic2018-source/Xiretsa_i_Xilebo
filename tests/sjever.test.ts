import { describe, expect, it } from 'vitest';
import { AXE, FROST, LEDOBRAD } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { NO_INPUT, type GameEvent, type World } from '../src/systems/world';
import { Driver, tinyWorld } from './helpers';
import { battle, loadWorld } from './solver';

const FLOOR = [...Array<string>(6).fill('.'.repeat(40)), '#'.repeat(40)];
const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0 }); };
const calm = (id: string) => { const w = loadWorld(id); for (const e of w.enemies.list) { e.alive = false; e.waiting = false; } return { w, d: new Driver(w) }; };

it('na ledu se junak zaustavlja puno dulje nego na zemlji, ali se može zaustaviti', () => {
  const stop = (ice: boolean) => {
    const w = tinyWorld(FLOOR, ice ? [{ kind: 'led', x: 0, y: 6, w: 40, h: 0.3 }] : []), d = new Driver(w);
    d.hold(2.5, { right: true }); const x = w.player.x; d.hold(3); return w.player.x - x;
  };
  expect(stop(true)).toBeGreaterThan(stop(false) * 5); expect(stop(true)).toBeLessThan(5 * 64);
});
describe('zmaj', () => {
  it('uz držanje skoka junak lebdi daleko, a bez toga pada kao inače', () => {
    const fly = (hold: boolean) => {
      const { w, d } = calm('6-2'), s = w.frost.stands[0];
      at(w, s.x + s.w / 2, s.y + s.h); d.hold(0.05); expect(w.frost.kite).toBe(true);
      const x = w.player.x;
      d.hold(0.3, { right: true, jump: true, jumpPressed: true });
      for (let i = 0; i < 400 && !w.player.grounded && !w.respawnIn; i++) { w.trials.vents = []; w.step({ ...NO_INPUT, right: true, jump: hold }); }
      return (w.player.x - x) / 64;
    };
    expect(fly(true)).toBeGreaterThan(fly(false) + 2);
  });
  it('oba junaka njime prelete provaliju', () => {
    for (const hero of ['xiretsa', 'xilebo']) {
      const { w, d } = calm('6-2'), s = w.frost.stands[0], edge = s.x + 4.8 * 64;
      if (hero === 'xilebo') d.hold(0.05, { swapPressed: true });
      at(w, s.x + s.w / 2, s.y + s.h); d.hold(0.05);
      d.hold(3, { right: true }, () => w.player.x + w.player.w / 2 > edge - 20);
      d.hold(0.35, { right: true, jump: true, jumpPressed: true });
      if (hero === 'xiretsa') d.hold(0.4, { right: true, jump: true, jumpPressed: true });
      d.hold(8, { right: true, jump: true }, () => w.player.grounded || w.respawnIn > 0);
      expect(w.respawnIn, hero).toBeLessThanOrEqual(0); expect(w.player.x, hero).toBeGreaterThan(edge + 13 * 64);
    }
  });
});
it('siga se prvo zatrese: tko prođe, prođe, a tko stoji ispod, dobije udarac', () => {
  const { w, d } = calm('6-6'), i = w.frost.icicles[0], floor = i.homeY + 5 * 64, hearts = w.player.hearts;
  w.frost.icicles.splice(1);
  at(w, i.x - 160, floor); d.hold(1.4, { right: true }); expect(w.player.hearts).toBe(hearts);
  d.hold(3.5); at(w, i.x + i.w / 2, floor); d.hold(1.6); expect(w.player.hearts).toBe(hearts - 1);
  expect(FROST.icicle.warn).toBeGreaterThanOrEqual(0.5);
});
it('sjekira se vrati Vikingu, a Xiretsa pod njom proklizne', () => {
  const w = tinyWorld(FLOOR, [{ kind: 'enemy', vrsta: 'viking', x: 18, y: 4, w: 1, h: 2 }]), d = new Driver(w), e = w.enemies.list[0];
  e.range = 0; at(w, 13 * 64, 6 * 64);
  d.hold(4, {}, () => w.enemies.axes.length > 0); expect(w.enemies.axes.length).toBe(1);
  d.hold(2, {}, () => w.enemies.axes[0]?.back ?? true); expect(w.enemies.axes[0].back).toBe(true);
  d.hold(2, {}, () => w.enemies.axes.length === 0); expect(w.enemies.axes).toHaveLength(0);
  expect(AXE.reach).toBeLessThan(400);
});
it('u levelu Polarna svjetlost mostovi se pale u ritmu, a svi sobovi moraju natrag u tor', () => {
  const w = loadWorld('6-7'), d = new Driver(w), bridges = w.platforms.list.filter((p) => p.kind === 'zvono');
  for (const e of w.enemies.list) e.alive = false;
  expect(bridges.length).toBeGreaterThanOrEqual(8); expect(w.trials.pens).toHaveLength(2); expect(w.level.rule).toBe('');
  const seen = new Set<string>(); d.hold(9, {}, () => { seen.add(bridges[0].state); return false; });
  expect([...seen]).toEqual(expect.arrayContaining(['calm', 'gone']));
  const pen = w.trials.pens[0], flock = w.trials.geese.filter((g) => g.key === pen.key);
  for (const g of flock) { at(w, g.x + g.w / 2, g.y + g.h); w.player.safe = 99; d.hold(0.1); }
  expect(flock.every((g) => g.caught)).toBe(true); expect(pen.done).toBe(true);
});

/** Pažljiv igrač: stane iza napukle ploče, namami Ledobrada, preskoči valove i udara dok je zaglavljen. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2, dx = b.x - px, go = (x: number) => { if (Math.abs(x - px) > 14) input[x > px ? 'right' : 'left'] = true; };
    const shock = b.shocks.some((s) => (px - s.x) * s.dir > 0 && Math.abs(px - s.x) < 95), danger = b.marks.filter((m) => Math.abs(m.x - px) < 95);
    const plate = b.plates.filter((o) => o.broken <= 0).sort((m, n) => Math.abs(m.x - px) - Math.abs(n.x - px))[0];
    input.jump = !p.grounded && p.vy < 0;
    if (shock && p.grounded) input.jump = input.jumpPressed = true;
    if (b.state === 'tired') { if (Math.abs(dx) > 118) go(b.x); else if (p.facing !== Math.sign(dx)) input[dx > 0 ? 'right' : 'left'] = true; else input.attackPressed = i % 6 === 0; }
    else if (b.state === 'leap') go(px + (px < b.left + 300 || (dx < 0 && px < b.right - 300) ? 300 : -300));
    else if (danger.length) go(px < danger[0].x ? px - 200 : px + 200);
    else if (plate) go(plate.x);
    else if (Math.abs(dx) < 220) go(px - Math.sign(dx) * 200);
    w.step(input);
    log.push(...w.events.splice(0));
  }
}
it('Ledobrad se može pobijediti sa skromnom kupnjom, napuklim pločama, kroz sve 3 faze', () => {
  const w = loadWorld('6-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })), b = w.boss!;
  expect(b.kind).toBe('ledobrad'); expect(b.plates).toHaveLength(3);
  at(w, b.left + 220, b.floor); w.step(NO_INPUT); b.hit(50, 0, 0); expect(b.hp).toBe(LEDOBRAD.hp);
  const { b: fallen } = battle('6-10', loadoutOf({ mac: 8, oklop: 6, zdravlje: 4 }), fight, 220);
  expect([fallen.state, fallen.phase, fallen.hp]).toEqual(['broken', 3, 0]);
});
