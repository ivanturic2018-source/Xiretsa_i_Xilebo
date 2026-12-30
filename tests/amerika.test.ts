import { expect, it } from 'vitest';
import { BOMB, KAPETAN, SWAY } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { NO_INPUT, type GameEvent, type World } from '../src/systems/world';
import { Driver, tinyWorld } from './helpers';
import { battle, loadWorld } from './solver';

const FLOOR = [...Array<string>(6).fill('.'.repeat(40)), '#'.repeat(40)];
const foe = (vrsta: string, x: number) => ({ kind: 'enemy', vrsta, x, y: 4, w: 1, h: 2 });
const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0 }); };

it('bomba ima dovoljno dug fitilj: tko se odmakne, prođe bez udarca', () => {
  const run = (flee: boolean) => {
    const w = tinyWorld(FLOOR, [foe('gusar', 16)]), d = new Driver(w);
    w.enemies.list[0].range = 0;
    at(w, 11 * 64, 6 * 64);
    d.hold(4, {}, () => w.enemies.bombs.length > 0);
    const hearts = w.player.hearts;
    d.hold(0.9); d.hold(0.6, flee ? { left: true } : {}); d.hold(1.2);
    expect(d.saw('explode')).toBe(true);
    return hearts - w.player.hearts;
  };
  expect(run(true)).toBe(0); expect(run(false)).toBe(1);
  expect(BOMB.fuse).toBeGreaterThan(1);
});
it('udarac vrati bombu gusaru', () => {
  const w = tinyWorld(FLOOR, [foe('gusar', 15)]), d = new Driver(w), e = w.enemies.list[0], hp = e.hp;
  e.range = 0;
  at(w, 11 * 64, 6 * 64);
  d.hold(4, {}, () => w.enemies.bombs.length > 0);
  d.hold(3, {}, () => w.enemies.bombs.some((b) => Math.abs(b.y - 6 * 64) < 3));
  d.hold(0.1, { attackPressed: true });
  expect(d.saw('bombKick')).toBe(true);
  d.hold(1.2);
  expect(e.hp).toBeLessThan(hp);
  expect(w.player.hearts).toBe(3);
});
it('trupac nosi junaka nizvodno, potone na kraju i opet izroni na početku', () => {
  const w = loadWorld('4-3'), d = new Driver(w), log = w.platforms.list.find((p) => p.kind === 'trupac')!;
  for (const e of w.enemies.list) e.alive = false;
  at(w, log.x + log.w / 2, log.y); d.hold(0.05);
  const from = w.player.x;
  d.hold(2); expect(w.player.x - from).toBeGreaterThan(100);
  d.hold(9, {}, () => log.state === 'gone'); expect(log.state).toBe('gone');
  d.hold(1); expect(log.state).toBe('calm'); expect(log.x - log.x0).toBeLessThan(80);
});
it('brod nosi junaka lijevo pa desno, Xilebu manje, a hodanje je uvijek jače', () => {
  const w = loadWorld('4-10'), d = new Driver(w);
  const drift = () => { const x = w.player.x; d.hold(SWAY.period / 2 - 0.2); return w.player.x - x; };
  const a = drift(); d.hold(0.2); const b = drift();
  expect(a * b).toBeLessThan(0);
  expect(SWAY.push).toBeLessThan(140);
});

/** Pažljiv igrač: bježi s oznaka, preskače kugle, a pred juriš se popne na nisku policu. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2, dx = b.x - px, go = (x: number) => { if (Math.abs(x - px) > 12) input[x > px ? 'right' : 'left'] = true; };
    const ball = b.shocks.some((s) => (px - s.x) * s.dir > 0 && Math.abs(px - s.x) < 100);
    const danger = b.marks.filter((m) => Math.abs(m.x - px) < 100);
    const refuge = (b.state === 'ram' ? b.dir < 0 : b.x > (b.left + b.right) / 2) ? b.left + 4 * 64 : b.right - 4 * 64, up = p.y + p.h < b.floor - 100;
    input.jump = !p.grounded && p.vy < 0;
    if (b.state === 'tired') {
      if (Math.abs(dx) > 105) go(b.x); else if (p.facing !== Math.sign(dx)) input[dx > 0 ? 'right' : 'left'] = true; else input.attackPressed = i % 6 === 0;
    } else if (b.state === 'warn' || b.state === 'ram') {
      // Skok preko kapetana ili na policu.
      if (!up) { go(refuge); if (Math.abs(refuge - px) < 90 && p.grounded) input.jump = input.jumpPressed = true; else if (!p.grounded && p.vy > -100 && p.airJumps) input.jump = input.jumpPressed = true; }
      else go(refuge);
    } else if (ball && p.grounded) input.jump = input.jumpPressed = true;
    else if (danger.length) go(px < danger[0].x && px > b.left + 100 ? px - 200 : px + 200);
    else if (Math.abs(refuge - px) > 60) go(refuge);
    w.step(input);
    log.push(...w.events.splice(0));
  }
}
it('kapetan se može pobijediti bez ijedne kupnje, kroz sve 3 faze', () => {
  const w = loadWorld('4-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })), b = w.boss!;
  expect(b.kind).toBe('kapetan'); expect(b.hp).toBe(KAPETAN.hp);
  at(w, b.left + 220, b.floor);
  const { b: fallen } = battle('4-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 }), fight, 220);
  expect([fallen.state, fallen.phase, fallen.hp]).toEqual(['broken', 3, 0]);
  expect(KAPETAN.height).toBeLessThan(128); // niska polica je sigurna
});
