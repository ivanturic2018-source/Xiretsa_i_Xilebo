import { describe, expect, it } from 'vitest';
import { DEFENSE, GALIJA } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { NO_INPUT, type GameEvent, type World } from '../src/systems/world';
import { Driver, tinyWorld } from './helpers';
import { battle, loadWorld } from './solver';

const FLOOR = [...Array<string>(6).fill('.'.repeat(40)), '#'.repeat(40)];
const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0, grounded: true }); };
const calm = (id: string) => { const w = loadWorld(id); for (const e of w.enemies.list) { e.alive = false; e.waiting = false; } return { w, d: new Driver(w) }; };
const ball = { kind: 'lopta', x: 10, y: 5.3, w: 0.7, h: 0.7 };

describe('lopta', () => {
  it('udarac je pošalje u neprijatelja, a ona se odbije', () => {
    for (const hero of ['xiretsa', 'xilebo']) {
      const w = tinyWorld(FLOOR, [ball, { kind: 'enemy', vrsta: 'stitonosa', x: 14, y: 4, w: 1, h: 2 }]), d = new Driver(w), e = w.enemies.list[0], b = w.defense.balls[0], hp = e.hp;
      e.range = 0;
      if (hero === 'xilebo') d.hold(0.05, { swapPressed: true });
      at(w, b.x - 58, 6 * 64); d.hold(0.1, { attackPressed: true });
      expect(b.vx, hero).toBeGreaterThan(400);
      d.hold(2, {}, () => e.hp < hp); expect(e.hp, hero).toBeLessThan(hp); // i preko štita
      d.hold(0.05); expect(b.vx).toBeLessThan(0);
    }
  });
  it('junaka ne boli, a zagubljena se vrati na svoje mjesto', () => {
    const w = tinyWorld(FLOOR, [ball]), d = new Driver(w), b = w.defense.balls[0], hearts = w.player.hearts;
    at(w, b.x - 58, 6 * 64); d.hold(0.1, { attackPressed: true }); d.hold(12);
    expect(b.x).toBe(b.homeX); expect(w.player.hearts).toBe(hearts); expect(d.saw('ballBack')).toBe(true);
  });
  it('pogodak u metu spusti most, i preko njega se prijeđe', () => {
    const { w, d } = calm('8-8'), b = w.defense.balls[0], m = w.platforms.list.find((o) => o.kind === 'most')!;
    expect(w.platforms.solidTop(m)).toBe(false);
    at(w, b.x - 58, b.y);
    for (let i = 0; i < 8 && !m.on; i++) { at(w, b.x - 58, b.y); w.player.facing = 1; d.hold(0.1, { attackPressed: true }); d.hold(5, {}, () => m.on); }
    expect(m.on).toBe(true);
    d.runTo((m.x + m.w) / 64 + 1); expect(w.player.y + w.player.h).toBeCloseTo(b.y, 0);
  });
});
it('balvani i kupus obaraju napadače, a junaka ne diraju', () => {
  for (const vrsta of ['balvani', 'kupus']) {
    const w = tinyWorld(FLOOR, [{ kind: 'naprava', vrsta, x: 5, y: 4.5, w: 1.1, h: 1.5 }, ...[10, 12, 14].map((x) => ({ kind: 'enemy', vrsta: 'legionar', x, y: 4, w: 1, h: 2 }))]), d = new Driver(w), hearts = w.player.hearts, before = w.enemies.list.reduce((n, e) => n + e.hp, 0);
    at(w, 5 * 64 - 20, 6 * 64); d.hold(0.1, { attackPressed: true }); expect(d.saw('device'), vrsta).toBe(true);
    w.player.safe = 0; d.hold(2.5); expect(w.enemies.list.reduce((n, e) => n + Math.max(0, e.hp), 0), vrsta).toBeLessThan(before - 3); expect(w.player.hearts).toBe(hearts);
    d.log = []; at(w, 5 * 64 - 20, 6 * 64); d.hold(0.1, { attackPressed: true }); expect(d.saw('deviceWait')).toBe(true);
  }
});
it('trubač razbjesni ostale, a njegov se val može preskočiti', () => {
  const w = tinyWorld(FLOOR, [{ kind: 'enemy', vrsta: 'trubac', x: 16, y: 4, w: 1, h: 2 }, { kind: 'enemy', vrsta: 'legionar', x: 19, y: 4, w: 1, h: 2 }]), d = new Driver(w), hearts = w.player.hearts;
  for (const e of w.enemies.list) e.range = 0;
  at(w, 11 * 64, 6 * 64); d.hold(5, {}, () => w.enemies.javelins.length > 0);
  expect(w.enemies.list[1].rage).toBeGreaterThan(3);
  d.hold(3, {}, () => { const j = w.enemies.javelins[0]; return !j || j.x - w.player.x < 105; });
  d.hold(0.35, { jump: true, jumpPressed: true }); d.hold(0.6); expect(w.player.hearts).toBe(hearts);
});
it('blato usporava, a klizanje ga svlada', () => {
  const run = (mud: boolean, slide = false) => {
    const w = tinyWorld(FLOOR, mud ? [{ kind: 'blato', x: 0, y: 6, w: 40, h: 0.3 }] : []), d = new Driver(w);
    d.hold(0.5, { right: true }); const x = w.player.x; d.hold(0.4, { right: true, specialPressed: slide }); return w.player.x - x;
  };
  expect(run(true)).toBeLessThan(run(false) * 0.65); expect(run(true, true)).toBeCloseTo(run(false, true), -1); expect(DEFENSE.mud).toBeGreaterThan(0.4);
});

/** Pažljiv igrač: stane iza lopte, udara je u galiju, preskače strelice i miče se s oznaka. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2, o = w.defense.balls[0], side = b.x - b.width / 2;
    const go = (x: number) => { if (Math.abs(x - px) > 10) input[x > px ? 'right' : 'left'] = true; };
    const danger = b.marks.filter((m) => Math.abs(m.x - px) < 85), foe = w.enemies.list.find((e) => e.alive && e.state !== 'down' && Math.abs(e.x + e.w / 2 - px) < 125), arrow = w.enemies.javelins.some((j) => (px - j.x) * j.vx > 0 && Math.abs(j.x - px) < 110);
    input.jump = !p.grounded && p.vy < 0;
    if (arrow && p.grounded) input.jump = input.jumpPressed = true;
    if (foe) { const dir = Math.sign(foe.x + foe.w / 2 - px); if (p.facing !== dir) input[dir > 0 ? 'right' : 'left'] = true; else input.attackPressed = i % 6 === 0; }
    else if (b.state === 'tired') { if (side - px > 62) go(side); else if (p.facing !== 1) input.right = true; else input.attackPressed = i % 6 === 0; }
    else if (danger.length) go(px < danger[0].x ? px - 200 : px + 200);
    else if (Math.abs(o.vx) < 250 || o.vx < 0) { go(o.x - 56); if (Math.abs(o.x - 56 - px) < 24 && o.y > b.floor - 90) { if (p.facing !== 1) input.right = true; else input.attackPressed = i % 6 === 0; } }
    w.step(input);
    log.push(...w.events.splice(0));
  }
}
it('General se može pobijediti sa skromnom kupnjom, loptom, kroz sve 3 faze i oba iskrcavanja', () => {
  const w = loadWorld('8-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })), b = w.boss!;
  expect(b.kind).toBe('galija'); expect(w.defense.balls).toHaveLength(1); expect(b.shields).toBe(GALIJA.shields[0]);
  at(w, b.left + 220, b.floor); w.step(NO_INPUT); b.hit(50, 0, 0); expect(b.hp).toBe(GALIJA.hp);
  const { w: done, b: fallen, log } = battle('8-10', loadoutOf({ mac: 10, oklop: 8, zdravlje: 5 }), fight, 220);
  expect([fallen.state, fallen.phase, fallen.hp]).toEqual(['broken', 3, 0]);
  expect(done.defense.balls[0].x).toBeGreaterThan(fallen.left);
  expect(log.filter((e) => e.type === 'bossLand').length).toBeGreaterThanOrEqual(2);
});
