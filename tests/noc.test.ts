import { describe, expect, it } from 'vitest';
import { MUMMY, TRAPS, TVRDJAVA } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { NO_INPUT, type GameEvent, type World } from '../src/systems/world';
import { Driver, tinyWorld } from './helpers';
import { battle, loadWorld } from './solver';

const FLOOR = [...Array<string>(6).fill('.'.repeat(40)), '#'.repeat(40)];
const foe = (vrsta: string, x: number) => ({ kind: 'enemy', vrsta, x, y: 4, w: 1, h: 2 });
const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0 }); };
const calm = (id: string) => { const w = loadWorld(id); for (const e of w.enemies.list) { e.alive = false; e.waiting = false; } return { w, d: new Driver(w) }; };

it('baklje se pale dodirom, a vrata se otvore tek kad gore sve', () => {
  const { w, d } = calm('5-1'), key = w.traps.torches.find((t) => t.key)!.key, mine = w.traps.torches.filter((t) => t.key === key), gate = w.solids.find((s) => s.key === key)!;
  mine.forEach((t) => { expect(gate.active).toBe(true); at(w, t.x + t.w / 2, t.y + t.h); d.hold(0.05); expect(t.lit).toBe(true); });
  expect(gate.active).toBe(false);
});
it('zrcala: svako je na početku krivo, a kad su sva okrenuta, zraka otvori vrata', () => {
  const { w } = calm('5-4'), t = w.traps, gate = w.solids.filter((s) => s.kind === 'gate')[2];
  expect(t.mirrors.every((m) => !t.right(m))).toBe(true);
  expect(t.crystals.some((c) => c.lit)).toBe(false);
  const last = t.crystals[2], mine = t.mirrors.filter((m) => Math.abs(m.x - last.x) < 8 * 64);
  expect(mine).toHaveLength(3); expect(gate.key).toBe(last.key);
  mine.forEach((m) => t.strike(m));
  expect(last.lit).toBe(true); expect(gate.active).toBe(false);
});
it('strelica se može preskočiti, a napitak štiti i od nje', () => {
  const run = (jump: boolean, potion = 0) => {
    const { w, d } = calm('5-3'), s = w.level.objects.find((o) => o.kind === 'strijelac')!;
    at(w, s.x - 5 * 64, s.y + s.h + 6.4); w.player.potion = potion;
    d.hold(5, {}, () => w.traps.darts.length > 0);
    const hearts = w.player.hearts;
    for (let i = 0; i < 200; i++) { const dart = w.traps.darts[0], near = dart && dart.x - w.player.x < 130; w.step({ ...NO_INPUT, jump, jumpPressed: Boolean(jump && near && w.player.grounded) }); }
    return hearts - w.player.hearts;
  };
  expect(run(true)).toBe(0); expect(run(false)).toBe(1); expect(run(false, 12)).toBe(0);
});
it('kamen s neba ima oznaku na vrijeme, a krov štiti', () => {
  const { w, d } = calm('5-7');
  at(w, w.player.x + 6 * 64, w.checkpoint.y);
  d.hold(4, {}, () => w.traps.rocks.length > 0);
  expect(w.traps.rocks[0].wait).toBeGreaterThan(0.85);
  const wall = w.solids.find((s) => s.kind === 'wall')!, hearts = w.player.hearts;
  w.traps.rocks = [];
  at(w, wall.x - 20, wall.y + wall.h); d.hold(8);
  expect(w.player.hearts).toBe(hearts);
  expect(TRAPS.rain.warn).toBeGreaterThan(0.9);
});
describe('mumija', () => {
  const start = () => { const w = tinyWorld(FLOOR, [foe('mumija', 14)]), d = new Driver(w), e = w.enemies.list[0]; e.range = 0; at(w, 5 * 64, 6 * 64); w.enemies.hit(e, { damage: 99, dir: 1, breaksShield: false }); return { w, d, e }; };
  it('jednom ustane iz hrpe, a drugi put ostane na tlu', () => {
    const { w, d, e } = start();
    expect(e.state).toBe('pile');
    d.hold(MUMMY.sleep + 0.2);
    expect(d.saw('mummyRise')).toBe(true); expect(e.hp).toBe(Math.ceil(e.maxHp / 2));
    w.enemies.hit(e, { damage: 99, dir: 1, breaksShield: false });
    expect(e.state).toBe('down');
  });
  it('hrpa ne ozljeđuje, a udarac je dokrajči', () => {
    const { w, d, e } = start(), hearts = w.player.hearts;
    at(w, e.x + 10, 6 * 64); d.hold(1); expect(w.player.hearts).toBe(hearts);
    w.enemies.hit(e, { damage: 1, dir: 1, breaksShield: false }); expect(e.state).toBe('down');
  });
});
it('gradilište: pet udaraca ga sruši i vrati junaka, a pobjeda nad valovima ga spasi', () => {
  const w = loadWorld('5-9'), d = new Driver(w), site = w.traps.sites[0], hearts = w.player.hearts;
  at(w, site.x + 60, site.y + site.h); d.hold(0.05);
  expect(site.state).toBe('under');
  for (let i = 0; i < TRAPS.site.hp; i++) { site.safe = 0; w.traps.target?.hurt(); }
  expect(d.log.concat(w.events).some((e) => e.type === 'siteLost')).toBe(true);
  expect(w.player.hearts).toBe(hearts - 1);
  d.hold(1); expect(site.hp).toBe(TRAPS.site.hp); expect(site.state).toBe('wait');
  at(w, site.x + 60, site.y + site.h); d.hold(0.05);
  for (let i = 0; i < 4; i++) { for (const e of w.enemies.list) if (e.homeX < site.x + 14 * 64) e.alive = false; d.hold(0.05); }
  expect(site.state).toBe('saved');
});

/** Pažljiv igrač: vraća bombe, preskače niske strelice i udara dok tvrđava stoji. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2, go = (x: number) => { if (Math.abs(x - px) > 12) input[x > px ? 'right' : 'left'] = true; };
    const arrow = w.enemies.javelins.some((j) => j.x > px && j.x - px < 120), bomb = w.enemies.bombs.filter((o) => !o.kicked).sort((m, n) => m.fuse - n.fuse)[0];
    input.jump = !p.grounded && p.vy < 0;
    if (b.state === 'tired') { if (b.limit - px > 60) go(b.limit); else if (p.facing < 0) input.right = true; else input.attackPressed = i % 6 === 0; }
    else if (arrow && p.grounded) input.jump = input.jumpPressed = true;
    else if (bomb) {
      if (bomb.fuse < 0.3 && Math.abs(bomb.x - px) < 150) go(px - 200);
      else if (b.floor - bomb.y < 90 && Math.abs(bomb.x - px - 30) < 45) { if (p.facing < 0) input.right = true; else input.attackPressed = i % 5 === 0; }
      else go(bomb.x - 34);
    } else go(b.left + 380);
    w.step(input);
    log.push(...w.events.splice(0));
  }
}
it('tvrđava se može pobijediti bez kupnje, vlastitim bombama, kroz sve 3 faze', () => {
  const w = loadWorld('5-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })), b = w.boss!;
  expect(b.kind).toBe('tvrdjava');
  at(w, b.left + 300, b.floor); w.step(NO_INPUT); b.hit(50, 0, 0); expect(b.hp).toBe(TVRDJAVA.hp);
  const { b: fallen } = battle('5-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 }), fight, 300);
  expect([fallen.state, fallen.phase, fallen.hp]).toEqual(['broken', 3, 0]);
});
