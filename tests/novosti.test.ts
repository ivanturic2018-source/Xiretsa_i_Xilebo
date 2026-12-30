import { describe, expect, it } from 'vitest';
import { ENEMIES, HEROES, LEAP, PHYSICS, QUAKE, SLIDE, hardness, toughness } from '../src/config/balance';
import { NO_INPUT, type World } from '../src/systems/world';
import { Driver, tinyWorld } from './helpers';
import { loadWorld } from './solver';

const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0 }); };
const calm = (id: string) => { const w = loadWorld(id); for (const e of w.enemies.list) { e.alive = false; e.waiting = false; } return { w, d: new Driver(w) }; };
const FLOOR = [...Array<string>(6).fill('.'.repeat(40)), '#'.repeat(40)];
const foe = (vrsta: string, x: number) => ({ kind: 'enemy', vrsta, x, y: 4, w: 1, h: 2 });

it('Xiretsa je barem četvrtinu niži od Xilebe, a Xilebov običan skok je niži', () => {
  const rise = (h: 'xiretsa' | 'xilebo') => HEROES[h].jumpSpeed ** 2 / (2 * PHYSICS.gravity);
  expect(HEROES.xiretsa.height).toBeLessThan(HEROES.xilebo.height * 0.75);
  expect(rise('xilebo')).toBeLessThan(rise('xiretsa') * 0.92);
  expect(rise('xilebo') / 64).toBeGreaterThan(2.1); // i dalje preskače stepenicu od dvije pločice
});

describe('napitak štiti od zamki', () => {
  it('vrela para, svjetlo straže i krokodil ne skidaju srce, a protivnikovo koplje skida', () => {
    for (const [id, kind] of [['2-4', 'peci'], ['2-8', 'straza']] as const) {
      const { w, d } = calm(id), v = w.trials.vents.find((o) => o.kind === kind)!, hearts = w.player.hearts;
      w.player.potion = 12;
      at(w, v.x + v.w / 2, v.y + v.h);
      d.hold(5);
      expect(w.player.hearts, kind).toBe(hearts);
      expect(d.saw('trapSafe')).toBe(true);
      w.player.potion = 0;
      d.hold(6, {}, () => w.player.hearts < hearts);
      expect(w.player.hearts, `${kind} bez napitka`).toBe(hearts - 1);
    }
    const { w, d } = calm('1-3'), croc = w.platforms.list.find((p) => p.kind === 'krokodil')!, hearts = w.player.hearts;
    w.player.potion = 12;
    at(w, croc.x + croc.w / 2, croc.y); d.hold(6);
    expect(d.saw('snap')).toBe(true); expect(w.player.hearts).toBe(hearts);
    w.enemies.javelins.push({ x: w.player.x + 100, y: w.player.y + 20, w: 44, h: 8, prevX: 0, prevY: 0, vx: -430, vy: 0, left: 3 });
    d.hold(0.5); expect(w.player.hearts).toBe(hearts - 1);
  });
  it('val ga ne može odnijeti, a ni vjetar ugasiti svjetiljku', () => {
    const { w, d } = calm('2-1');
    d.hold(1.6, { right: true }); w.player.potion = 12;
    d.hold(9); expect(d.saw('swept')).toBe(false);
    const lamp = calm('2-5'); lamp.w.trials.braziers = []; lamp.w.player.potion = 12;
    lamp.d.hold(8); expect(lamp.w.trials.flame).toBe(1);
  });
  it('pad u provaliju i dalje stoji srce', () => {
    const { w, d } = calm('1-3'); w.player.potion = 12;
    w.player.y = w.level.height - 150; d.hold(0.05);
    expect(d.saw('fell')).toBe(true);
  });
});

describe('novi neprijatelji', () => {
  it('svaki svijet donosi novu vrstu, i nijedna se ne pojavi prerano', () => {
    const kinds = (world: number) => new Set(Array.from({ length: 9 }, (_, i) => loadWorld(`${world}-${i + 1}`).enemies.list.map((e) => e.kind)).flat());
    expect([...kinds(1)]).not.toContain('gladijator');
    expect([...kinds(2)]).toContain('gladijator'); expect([...kinds(2)]).not.toContain('grmalj');
    expect([...kinds(3)]).toContain('grmalj');
    for (const w of [2, 3]) for (let i = 1; i <= 9; i++) expect(loadWorld(`${w}-${i}`).enemies.list.some((e) => e.kind === (w === 2 ? 'gladijator' : 'grmalj')), `${w}-${i}`).toBe(true);
  });
  it('iz svijeta u svijet izdrže više, brži su i napadaju češće, a najava ostaje dovoljna', () => {
    for (let w = 2; w <= 9; w++) {
      expect(toughness(2, w)).toBeGreaterThan(toughness(2, w - 1));
      expect(hardness(0.5, w).speed).toBeGreaterThan(hardness(0.5, w - 1).speed);
      expect(hardness(0.5, w).cooldown).toBeLessThan(hardness(0.5, w - 1).cooldown);
    }
    for (const e of Object.values(ENEMIES)) if (e.windup) expect(e.windup * hardness(1, 9).windup).toBeGreaterThan(0.36);
  });
  it('gladijator skoči na junaka, a Xiretsa se provuče ispod', () => {
    const w = tinyWorld(FLOOR, [foe('gladijator', 14)]), d = new Driver(w), e = w.enemies.list[0];
    d.runTo(10.2); d.hold(3, {}, () => d.saw('leap'));
    expect(d.saw('windup')).toBe(true); expect(d.saw('leap')).toBe(true);
    expect(LEAP.up ** 2 / (2 * PHYSICS.gravity)).toBeGreaterThan(SLIDE.height + 20);
    const hearts = w.player.hearts;
    d.hold(0.08); d.hold(0.42, { right: true, specialPressed: true });
    expect(w.player.hearts).toBe(hearts);
    expect(w.player.x).toBeGreaterThan(e.x);
  });
  it('gladijator ne skače u provaliju', () => {
    const gap = [...Array<string>(6).fill('.'.repeat(40)), `${'#'.repeat(10)}....${'#'.repeat(26)}`];
    const w = tinyWorld(gap, [foe('gladijator', 15)]), d = new Driver(w), e = w.enemies.list[0];
    at(w, 11.6 * 64, 5 * 64); w.player.vy = 0;
    e.facing = -1; e.state = 'windup'; e.time = 0;
    at(w, 9.4 * 64, 6 * 64); d.hold(2.5);
    expect(e.y + e.h).toBeLessThanOrEqual(6 * 64 + 1);
  });
  it('grmaljev val se može preskočiti, a tko stoji, dobije udarac', () => {
    const run = (jump: boolean) => {
      const w = tinyWorld(FLOOR, [foe('grmalj', 14)]), d = new Driver(w);
      w.enemies.list[0].range = 0;
      at(w, 11.4 * 64, 6 * 64);
      d.hold(4, {}, () => w.enemies.quakes.length > 0);
      expect(w.enemies.quakes.length).toBe(2);
      const hearts = w.player.hearts;
      for (let i = 0; i < 100; i++) { const q = w.enemies.quakes.find((o) => o.dir < 0), near = q && q.x - w.player.x < 110; w.step({ ...NO_INPUT, jump, jumpPressed: Boolean(jump && near && w.player.grounded) }); }
      return hearts - w.player.hearts;
    };
    expect(run(true)).toBe(0); expect(run(false)).toBe(1);
    expect(QUAKE.height).toBeLessThan(64);
  });
});
