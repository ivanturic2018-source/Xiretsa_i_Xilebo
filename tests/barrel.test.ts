import { describe, expect, it } from 'vitest';
import { BARREL, CARINIK } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { NO_INPUT, type GameEvent, type World } from '../src/systems/world';
import { Driver } from './helpers';
import { battle, loadWorld } from './solver';

const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0 }); };
const calm = (id: string) => { const w = loadWorld(id); for (const e of w.enemies.list) { e.alive = false; e.waiting = false; } return { w, d: new Driver(w), b: w.barrel! }; };
const lift = (d: Driver) => { d.hold(0.1, { swapPressed: true }); at(d.world, d.world.barrel!.centerX, d.world.barrel!.y + BARREL.size); d.hold(0.05); };

describe('bačva', () => {
  it('Xiretsa je ne može podići, Xilebo je podigne dodirom', () => {
    const { w, d, b } = calm('3-1');
    at(w, b.centerX, b.y + b.h); d.hold(0.2);
    expect(b.held).toBe(false);
    lift(d);
    expect(b.held).toBe(true);
  });
  it('Udarac je baci nekoliko pločica daleko, Moć je spusti, a zamjena je ostavi', () => {
    const { w, d, b } = calm('3-1');
    lift(d);
    const from = b.centerX;
    d.hold(2, { attackPressed: true }, () => b.state === 'ground' && b.vx === 0);
    expect((b.centerX - from) / 64).toBeGreaterThan(4); expect((b.centerX - from) / 64).toBeLessThan(8);
    at(w, b.centerX, b.y + b.h); d.hold(0.05); expect(b.held).toBe(true);
    d.hold(0.3, { specialPressed: true }); expect(b.state).toBe('ground');
    expect(b.held).toBe(false); // ne podiže je odmah opet
    d.hold(0.6, { left: true }); d.hold(0.7, { right: true }); expect(b.held).toBe(true);
    d.hold(0.1, { swapPressed: true }); expect(b.state).toBe('ground');
    expect(w.player.hero).toBe('xiretsa');
  });
  it('bačena ruši napukli zid i obara štitonošu', () => {
    const { w, d, b } = calm('3-1');
    lift(d);
    const wall = w.solids.find((s) => s.kind === 'wall')!;
    at(w, wall.x - 130, wall.y + wall.h); d.hold(0.05); d.hold(1, { attackPressed: true });
    expect(wall.active).toBe(false);
    const e = w.enemies.list.find((o) => o.kind === 'stitonosa')!;
    Object.assign(e, { alive: true, state: 'walk', x: b.x + 260, y: b.y + b.h - e.h, homeX: b.x + 260 });
    at(w, b.centerX, b.y + b.h); d.hold(0.7, { left: true }); d.hold(0.9, { right: true }, () => b.held);
    e.x = w.player.x + 230; const hp = e.hp;
    d.hold(1, { attackPressed: true });
    expect(e.hp).toBeLessThan(hp);
  });
  it('tri udarca je razbiju i stoje jedno srce, a pad u vodu ne stoji ništa', () => {
    const { w, d, b } = calm('3-1');
    const hearts = w.player.hearts;
    for (let i = 0; i < BARREL.hp; i++) { b.safe = 0; b.hurt(); }
    expect(w.player.hearts).toBe(hearts - 1);
    d.hold(1); expect(b.state).toBe('ground'); expect(b.hp).toBe(BARREL.hp);
    b.y = w.level.height - 100; d.hold(0.05);
    expect(d.saw('barrelLost')).toBe(true);
    d.hold(1); expect(w.player.hearts).toBe(hearts - 1); expect(b.state).toBe('ground');
  });
  it('bez nje se ne može na kontrolnu točku ni završiti level', () => {
    const { w, d, b } = calm('3-1');
    const check = w.level.objects.find((o) => o.kind === 'checkpoint')!, goal = w.level.objects.find((o) => o.kind === 'goal')!;
    at(w, check.x + 20, check.y + check.h); d.hold(0.05);
    expect(w.checkpoint.id).toBe(-1); expect(d.saw('needBarrel')).toBe(true);
    at(w, goal.x + 20, goal.y + goal.h); d.hold(0.1); expect(w.won).toBe(false);
    lift(d); at(w, goal.x + 20, goal.y + goal.h); d.hold(0.1); expect(w.won).toBe(true);
    expect(b.found).toBe(true);
  });
  it('dok nije nađena, ne smeta: kontrolna točka prije nje radi', () => {
    const { w, d } = calm('3-7');
    const check = w.level.objects.filter((o) => o.kind === 'checkpoint')[0];
    expect(check.x).toBeLessThan(w.barrel!.homeX);
    at(w, check.x + 20, check.y + check.h); d.hold(0.05);
    expect(w.checkpoint.id).toBe(check.id);
  });
  it('neprijatelj napada bačvu koja stoji sama', () => {
    const w = loadWorld('3-9'), d = new Driver(w), b = w.barrel!, e = w.enemies.list.find((o) => o.hunts && o.alive)!;
    w.enemies.list.forEach((o) => { if (o !== e) { o.alive = false; } });
    b.x = e.x - 200; b.y = e.y + e.h - b.h; at(w, b.x - 500, e.y + e.h);
    d.hold(8, {}, () => b.hp < BARREL.hp);
    expect(b.hp).toBeLessThan(BARREL.hp);
  });
});

it('valovi: sljedeći dolazi tek kad padne prethodni, a vrata se otvore nakon zadnjeg', () => {
  const w = loadWorld('3-9'), d = new Driver(w), arena = w.level.objects.filter((o) => o.kind === 'arena')[2], gate = w.solids.find((s) => s.kind === 'gate' && s.key === arena.props.key)!;
  const mine = () => w.enemies.list.filter((e) => e.homeX > arena.x && e.homeX < arena.x + arena.w);
  expect(mine().filter((e) => e.alive)).toHaveLength(2);
  for (let wave = 1; wave <= 3; wave++) {
    expect(gate.active).toBe(true);
    for (const e of mine()) if (e.alive) { expect(e.wave).toBe(wave); e.alive = false; }
    d.hold(0.05);
  }
  expect(d.log.filter((e) => e.type === 'waveCall')).toHaveLength(2);
  expect(gate.active).toBe(false);
});

/** Pažljiv igrač: izbjegava robu i sireve, Xilebom baca bačvu na carinika i udara dok je ošamućen. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player, cask = w.barrel!;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2, go = (x: number) => { if (Math.abs(x - px) > 10) input[x > px ? 'right' : 'left'] = true; };
    if (p.hero === 'xiretsa') input.swapPressed = i % 30 === 0;
    const wheel = b.shocks.some((s) => px > b.left && s.x > px && s.x - px < 125);
    const danger = b.marks.filter((m) => Math.abs(m.x - px) < 100);
    input.jump = !p.grounded && p.vy < 0;
    if (wheel && p.grounded) input.jump = input.jumpPressed = true;
    if (b.state === 'tired') { if (b.limit - px > 70) go(b.limit); else if (p.facing < 0) input.right = true; else input.attackPressed = i % 6 === 0; }
    else if (danger.length) go(px < danger[0].x && px > b.left + 90 ? px - 200 : px + 200);
    else if (cask.held) { if (b.limit - px > 230) go(b.limit); else if (p.facing < 0) input.right = true; else input.attackPressed = i % 6 === 0; }
    else if (cask.state === 'ground') go(cask.centerX);
    else go(b.left + 330);
    w.step(input);
    log.push(...w.events.splice(0));
  }
}
it('carinik se može pobijediti bez kupnje, vlastitom bačvom, kroz sve 3 faze', () => {
  const w = loadWorld('3-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })), b = w.boss!;
  at(w, b.left + 200, b.floor);
  b.hit(50, 0, 0); expect(b.hp).toBe(CARINIK.hp);
  const { w: done, b: fallen, log } = battle('3-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 }), fight, 200);
  expect([fallen.state, fallen.phase, fallen.hp]).toEqual(['broken', 3, 0]);
  expect(log.filter((e) => e.type === 'bossBarrel').length).toBeGreaterThanOrEqual(3);
  expect(done.solids.find((s) => s.key === 'boss')!.active).toBe(false);
});
