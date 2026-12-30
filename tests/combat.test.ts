import { describe, expect, it } from 'vitest';
import { HELMETS, POTION } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { Driver, tinyWorld } from './helpers';

const flat = [...Array(7).fill('..............................'), '##############################'];
type Objects = Parameters<typeof tinyWorld>[1];
const start = (objects: Objects = [], up = { mac: 0, oklop: 0, zdravlje: 0 }) => new Driver(tinyWorld(flat, objects, loadoutOf(up)));
const foe = (vrsta: string, x: number) => ({ kind: 'enemy', x, y: 5, w: 1, h: 2, vrsta });
const swap = (d: Driver) => d.hold(0.1, { swapPressed: true });
const count = (d: Driver, type: string) => d.log.filter((e) => e.type === type).length;
/** Stavlja junaka tik do prvog neprijatelja, okrenutog prema njemu. */
const faceOff = (d: Driver, gap = 40) => {
  const e = d.world.enemies.list[0];
  Object.assign(e, { facing: -1, cooldown: 99, state: 'rest', time: -2, vx: 0 }); // stoji, da se mjeri samo udarac
  d.p.x = e.x - d.p.w - gap; d.p.facing = 1; d.p.stun = 0;
  return e;
};
const punch = (d: Driver) => d.hold(0.36, { attackPressed: true });

describe('zdravlje', () => {
  it('dodir skida jedno srce, a neranjivost sprječava lančane udarce', () => {
    const d = start([foe('legionar', 6)]);
    d.p.x = d.world.enemies.list[0].x - 20;
    d.hold(1);
    expect(d.p.hearts).toBe(2);
  });
  it('bez srca slijedi poraz i level se više ne pomiče: može se samo krenuti ispočetka', () => {
    const d = start([foe('legionar', 6)]);
    const e = d.world.enemies.list[0];
    for (let i = 0; i < 3; i++) { d.p.x = e.x; d.p.y = e.y; d.p.safe = 0; d.hold(0.02); }
    expect(d.world.defeated).toBe(true);
    const time = d.world.time;
    d.hold(0.5, { right: true });
    expect(d.world.time).toBe(time);
    expect('retry' in d.world).toBe(false);
  });
  it('kupljeno zdravlje daje više srca', () => {
    expect(start([], { mac: 0, oklop: 0, zdravlje: 5 }).p.hearts).toBe(8);
  });
  it('oklop 10. stupnja zaustavi svaki drugi udarac', () => {
    const d = start([foe('legionar', 6)], { mac: 0, oklop: 10, zdravlje: 5 });
    const e = d.world.enemies.list[0];
    for (let i = 0; i < 6; i++) { d.p.x = e.x; d.p.y = e.y; d.p.vy = 0; d.p.safe = 0; d.hold(0.02); }
    expect(count(d, 'armor')).toBe(3);
    expect(d.p.hearts).toBe(5);
  });
});

describe('neprijatelji', () => {
  it('goli mač ruši legionara u tri udarca, jači u dva, a dobar u jednom', () => {
    const hits = (mac: number) => {
      const d = start([foe('legionar', 8)], { mac, oklop: 0, zdravlje: 0 });
      let n = 0;
      for (; n < 6 && !d.saw('enemyDown'); n++) { faceOff(d); punch(d); }
      return n;
    };
    expect([hits(0), hits(1), hits(3)]).toEqual([3, 2, 1]);
  });
  it('skok na glavu ozljeđuje neprijatelja bez šljema, a ne junaka', () => {
    const d = start([foe('gusar', 6)]);
    const e = d.world.enemies.list[0], hp = e.hp;
    d.p.x = e.x; d.p.y = e.y - d.p.h - 60; d.p.vy = 200; d.p.grounded = false;
    d.hold(0.2);
    expect(d.saw('stomp')).toBe(true);
    expect(e.hp).toBe(hp - 2);
    expect(d.p.hearts).toBe(3);
  });
  it('od šljema se junak samo odbije: nitko ne strada, a udarac o tlo i dalje djeluje', () => {
    for (const kind of HELMETS) {
      const d = start([foe(kind, 6)]), e = d.world.enemies.list[0], hp = e.hp;
      const above = () => { d.p.x = e.x; d.p.y = e.y - d.p.h - 60; d.p.vy = 200; d.p.grounded = false; };
      above(); d.hold(0.2);
      expect(d.saw('helmet'), kind).toBe(true); expect(d.saw('stomp'), kind).toBe(false);
      expect(e.hp, kind).toBe(hp); expect(d.p.hearts, kind).toBe(3); expect(d.p.vy, kind).toBeLessThan(0);
      d.hold(0.05, { swapPressed: true }); above(); d.hold(0.5, { specialPressed: true });
      expect(e.hp, kind).toBeLessThan(hp);
    }
  });
  it('štit zaustavlja mač sprijeda, Xilebova šaka ga razbije', () => {
    const d = start([foe('stitonosa', 8)]);
    const e = faceOff(d);
    punch(d);
    expect(d.saw('shieldBlock')).toBe(true);
    expect(e.hp).toBe(e.maxHp);
    swap(d); faceOff(d, 30); punch(d);
    expect(e.shield).toBe(false);
    faceOff(d, 30); punch(d);
    expect(e.hp).toBe(e.maxHp - 2);
  });
  it('štit ne pomaže s leđa', () => {
    const d = start([foe('stitonosa', 8)]);
    const e = faceOff(d);
    e.facing = 1;
    punch(d);
    expect(e.hp).toBe(e.maxHp - 2);
  });
  it('neprijatelj primijeti junaka i krene mu ususret, i kad mu je bio okrenut leđima', () => {
    const d = start([foe('legionar', 14)]), e = d.world.enemies.list[0], x = e.x;
    d.p.x = e.x - 230; e.facing = 1; e.cooldown = 99;
    d.hold(0.3); expect(e.facing).toBe(1); // kratko vrijeme za udarac s leđa
    d.hold(1); expect(e.facing).toBe(-1); expect(e.x).toBeLessThan(x);
    const far = start([foe('legionar', 20)]), o = far.world.enemies.list[0]; far.p.x = 0; far.hold(1); expect(o.chasing).toBe(false);
  });
  it('svaki napad ima najavu prije zamaha', () => {
    const d = start([foe('legionar', 8)]);
    const e = d.world.enemies.list[0];
    d.p.x = e.x - 170;
    d.hold(2, {}, () => e.state === 'windup');
    const from = d.world.time;
    d.hold(2, {}, () => e.state === 'strike');
    expect(d.world.time - from).toBeGreaterThan(0.4);
  });
  it('bacač gađa izdaleka, a koplje se može odbiti mačem', () => {
    const hit = start([foe('bacac', 9)]);
    hit.hold(3);
    expect(count(hit, 'throw')).toBeGreaterThan(0);
    expect(hit.p.hearts).toBeLessThan(3);
    const parry = start([foe('bacac', 9)]);
    parry.hold(3, {}, () => parry.world.enemies.javelins.some((j) => j.x < parry.p.x + 90));
    parry.hold(0.3, { attackPressed: true });
    expect(parry.world.enemies.javelins).toHaveLength(0);
    expect(parry.p.hearts).toBe(3);
  });
  it('neprijatelj ne padne s ruba platforme', () => {
    const d = new Driver(tinyWorld(['..............', '..............', '..............', '..............', '.....####.....', '##............'], [foe('legionar', 6)].map((o) => ({ ...o, y: 2 }))));
    d.p.x = 0;
    d.hold(12);
    const e = d.world.enemies.list[0];
    expect(e.y + e.h).toBeCloseTo(4 * 64, -1);
  });
  it('Xilebov zalet ruši neprijatelja, a junak pritom nije ozlijeđen', () => {
    const d = start([foe('legionar', 7)], { mac: 1, oklop: 0, zdravlje: 0 });
    swap(d); faceOff(d, 60);
    d.hold(0.5, { right: true, specialPressed: true });
    expect(d.saw('enemyDown')).toBe(true);
    expect(d.p.hearts).toBe(3);
  });
});

describe('čarobni napitak', () => {
  const bottle = { kind: 'potion', x: 3, y: 6, w: 0.5, h: 0.7 };
  it('traje 12 sekundi i daje 25 % veću brzinu', () => {
    const d = start([bottle]);
    d.hold(0.7, { right: true });
    expect(d.saw('potion')).toBe(true);
    d.hold(0.5, { right: true });
    expect(d.p.vx).toBeCloseTo(340 * POTION.speed, 0);
    d.hold(11.9);
    expect(d.saw('potionEnd')).toBe(true);
  });
  it('Xilebo ga ne može popiti', () => {
    const d = start([bottle]);
    swap(d);
    d.hold(2, { right: true });
    expect(d.saw('potion')).toBe(false);
    expect(d.saw('potionRefused')).toBe(true);
  });
  it('neprijatelji odlijeću na dodir, a žilavi kamen puca samo s napitkom', () => {
    const rock = { kind: 'rock', x: 12, y: 5, w: 1, h: 2 };
    const without = start([rock]);
    without.hold(4, { right: true });
    without.hold(0.4, { attackPressed: true });
    expect(without.world.solids[0].active).toBe(true);
    const d = start([bottle, foe('stitonosa', 8), rock]);
    d.hold(5, { right: true });
    expect(d.saw('enemyDown')).toBe(true);
    expect(d.world.solids[0].active).toBe(false);
    expect(d.p.hearts).toBe(3);
  });
  it('ne spašava od pada u provaliju', () => {
    const d = new Driver(tinyWorld(['..........', '..........', '..........', '..........', '######....'], [{ ...bottle, y: 3 }]));
    d.hold(4, { right: true }, () => d.saw('fell'));
    expect(d.saw('potion')).toBe(true);
    expect(d.p.hearts).toBe(2);
  });
});

it('novčić u vrču pojavi se tek kad se vrč razbije', () => {
  const d = start([{ kind: 'pot', x: 5, y: 6, w: 1, h: 1 }, { kind: 'coin', x: 5.3, y: 6.4, w: 0.4, h: 0.4 }]);
  d.hold(2, { right: true });
  expect(d.saw('coin')).toBe(false);
  d.hold(0.4, { attackPressed: true });
  d.hold(1, { right: true });
  expect(d.saw('coin')).toBe(true);
});
