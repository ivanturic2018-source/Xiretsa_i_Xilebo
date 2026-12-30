import { expect, it } from 'vitest';
import { BOSS } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import type { GameEvent } from '../src/systems/world';
import { NO_INPUT, type World } from '../src/systems/world';
import { battle, loadWorld } from './solver';

const inArena = (up = { mac: 0, oklop: 0, zdravlje: 0 }) => {
  const w = loadWorld('1-10', loadoutOf(up)), b = w.boss!;
  w.player.x = b.left + 200; w.player.y = b.floor - w.player.h;
  return { w, b, log: [] as GameEvent[] };
};

/** Igra kao pažljiv igrač: miče se s oznake, klizne ispod juriša i udara kad se stroj zadiše. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player;
  let slid = 0;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2;
    const danger = [...b.marks.map((m) => m.x), ...b.stones.filter((s) => !s.landed).map((s) => s.x)].filter((x) => Math.abs(x - px) < 105);
    slid--;
    if (b.state === 'tired') {
      const dx = b.x - px;
      if (Math.abs(dx) > 120) input[dx > 0 ? 'right' : 'left'] = true;
      else if (p.facing !== Math.sign(dx)) input[dx > 0 ? 'right' : 'left'] = true;
      else input.attackPressed = i % 6 === 0;
    } else if (b.state === 'ram' || b.state === 'warn') {
      const dx = b.x - px;
      input[dx > 0 ? 'right' : 'left'] = p.facing !== Math.sign(dx);
      if (b.state === 'ram' && Math.abs(dx) < 260 && slid < 0) { input.specialPressed = true; slid = 60; }
    } else if (danger.length) {
      const away = px < danger[0] ? -1 : 1;
      const blocked = away < 0 ? px < b.left + 70 : px > b.right - 260;
      input[(blocked ? -away : away) > 0 ? 'right' : 'left'] = true;
    } else if (Math.abs(b.x - px) < 230) input[b.x > px ? 'left' : 'right'] = true;
    w.step(input);
    log.push(...w.events.splice(0));
  }
}

it('boss se može pobijediti bez ijedne kupnje i prolazi kroz sve 3 faze', () => {
  const { w: done, b: fallen, log } = battle('1-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 }), fight, 200);
  expect(fallen.state).toBe('broken');
  expect(log.filter((e) => e.type === 'bossPhase')).toHaveLength(2);
  expect(done.solids.find((s) => s.key === 'boss')!.active).toBe(false);
});

it('stroj je ranjiv samo dok se odmara', () => {
  const { b, log, w } = inArena();
  b.state = 'idle';
  b.hit(5, 0, 0);
  expect(b.hp).toBe(BOSS.hp);
  b.state = 'tired';
  b.hit(1, 0, 0);
  expect(b.hp).toBe(BOSS.hp - 1);
  log.push(...w.events);
  expect(log.some((e) => e.type === 'bossGuard')).toBe(true);
});

it('ni najjači mač ne preskače fazu', () => {
  const { b } = inArena({ mac: 5, oklop: 0, zdravlje: 0 });
  b.state = 'tired';
  for (let i = 0; i < 10; i++) b.hit(6, 0, 0);
  expect(b.phase).toBe(2);
});

it('svaki napad ima najavu: oznaka stoji barem 0,8 s prije kamena, a juriš se najavi', () => {
  const { w, b } = inArena();
  let marked = -1, dropped = -1;
  for (let i = 0; i < 120 * 6 && dropped < 0; i++) {
    w.step(NO_INPUT);
    if (marked < 0 && b.marks.length) marked = i;
    if (b.stones.length) dropped = i;
  }
  expect((dropped - marked) / 120).toBeGreaterThan(0.8);
  expect(BOSS.warn * BOSS.hurry).toBeGreaterThan(0.7);
});
