import { describe, expect, it } from 'vitest';
import { ENEMIES, hardness, toughness } from '../src/config/balance';
import { checksum, decode, emptySave } from '../src/systems/save';
import { Driver, tinyWorld } from './helpers';

const FLOOR = ['.'.repeat(60), '.'.repeat(60), '.'.repeat(60), '.'.repeat(60), '#'.repeat(60)];
const pot = (x: number) => ({ kind: 'pot', x, y: 3, w: 1, h: 1 });
const foe = (x: number) => ({ kind: 'enemy', vrsta: 'legionar', x, y: 2, w: 1, h: 2 });
const drops = (seed: number, foes: number[]) => {
  const w = tinyWorld(FLOOR, [pot(3), ...foes.map(foe)]);
  w.seed = seed;
  const d = new Driver(w);
  d.runTo(2.4); d.hold(0.4, { attackPressed: true });
  return w.pickups.filter((k) => k.kind === 'potion').length;
};
const share = (foes: number[]) => { let n = 0; for (let i = 1; i <= 200; i++) n += drops(i * 7919, foes); return n / 200; };

describe('napitak iz vrča', () => {
  it('pojavljuje se slučajno, a pred više neprijatelja puno češće', () => {
    const calm = share([]), crowd = share([12, 14, 16]);
    expect(calm).toBeGreaterThan(0.1); expect(calm).toBeLessThan(0.32);
    expect(crowd).toBeGreaterThan(0.6); expect(crowd).toBeLessThan(0.9);
  });
  it('nakon četiri prazna vrča peti ga sigurno ima', () => {
    for (let seed = 1; seed < 40; seed++) {
      const w = tinyWorld(FLOOR, [3, 5, 7, 9, 11].map(pot)), d = new Driver(w);
      w.seed = seed * 104729;
      for (const x of [2.4, 4.4, 6.4, 8.4, 10.4]) { d.runTo(x); d.hold(0.45, { attackPressed: true }); }
      expect(d.log.filter((e) => e.type === 'broken')).toHaveLength(5);
      expect(w.pickups.length + d.log.filter((e) => e.type === 'potion').length).toBeGreaterThan(0);
    }
  });
  it('Xiretsa ga popije i dobije snagu', () => {
    const w = tinyWorld(FLOOR, [pot(3), foe(12), foe(14), foe(16)]);
    w.seed = [...Array(50).keys()].map((i) => (i + 1) * 7919).find((s) => drops(s, [12, 14, 16]))!;
    const d = new Driver(w);
    d.runTo(2.4); d.hold(0.4, { attackPressed: true }); d.runTo(3.6);
    expect(d.p.potion).toBeGreaterThan(11);
  });
});

it('teži level ima kraće najave, a u kasnijim svjetovima neprijatelji izdrže više', () => {
  expect(hardness(1).windup).toBeLessThan(hardness(0).windup);
  // I na najtežem levelu najava traje dovoljno za reakciju.
  expect(ENEMIES.legionar.windup * hardness(1).windup).toBeGreaterThan(0.39);
  expect([toughness(2, 1), toughness(2, 1, 0.5), toughness(2, 2)]).toEqual([5, 8, 10]);
  // Najslabije neprijatelje redovito kupljen mač obara jednim udarcem i na kraju igre.
  for (let w = 1; w <= 9; w++) expect(toughness(1, w)).toBeLessThanOrEqual(2 + Math.min(10, (w - 1) * 2));
});

it('spremanje prije preuređenja Egipta zadrži točan broj novčića i amuleta', () => {
  const old = { ...emptySave(), coins: { 'probni-level': [67, 68], '1-3': [9, 40, 41] }, amulets: { '1-3': [77] }, done: { 'probni-level': 89 } };
  const now = decode(JSON.stringify({ v: 3, sum: checksum(JSON.stringify(old)), data: old }))!;
  expect(now.coins).toEqual({ 'probni-level': [67, 68], '1-3': [1001, 1002, 1003] });
  expect(now.amulets['1-3']).toEqual([1201]);
});
