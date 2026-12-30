import { describe, expect, it } from 'vitest';
import { FIST, HEROES, SWORD } from '../src/config/balance';
import { Driver, tinyWorld } from './helpers';

const flat = ['....................', '....................', '....................', '....................', '....................', '....................', '....................', '####################'];
const start = (rows = flat, objects: Parameters<typeof tinyWorld>[1] = []) => new Driver(tinyWorld(rows, objects));
const peak = (d: Driver, run: () => void) => {
  const from = d.feet; let top = from;
  const step = d.world.step.bind(d.world);
  d.world.step = (i) => { step(i); top = Math.min(top, d.feet); };
  run();
  return (from - top) / 64;
};

describe('skok', () => {
  it('dulji pritisak daje viši skok', () => {
    const short = start(), long = start();
    const a = peak(short, () => { short.hold(0.05, { jump: true, jumpPressed: true }); short.hold(1); });
    const b = peak(long, () => { long.hold(0.6, { jump: true, jumpPressed: true }); long.hold(1); });
    expect(a).toBeLessThan(1.3);
    expect(b).toBeGreaterThan(2.2);
  });
  it('samo Xiretsa ima dvostruki skok', () => {
    const run = (swap: boolean) => {
      const d = start();
      if (swap) d.hold(0.1, { swapPressed: true });
      return peak(d, () => { d.hold(0.35, { jump: true, jumpPressed: true }); d.hold(0.5, { jump: true, jumpPressed: true }); d.hold(1); });
    };
    expect(run(false)).toBeGreaterThan(4);
    expect(run(true)).toBeLessThan(2.6);
  });
  it('dopušta skok malo nakon ruba (coyote time)', () => {
    const d = start(['..........', '..........', '..........', '..........', '####......', '####......']);
    d.hold(3, { right: true }, () => !d.p.grounded);
    d.hold(0.06, { right: true });
    d.hold(0.1, { right: true, jump: true, jumpPressed: true });
    expect(d.saw('jump')).toBe(true);
  });
  it('pamti skok pritisnut malo prije doskoka', () => {
    const d = start();
    d.hold(0.1, { swapPressed: true });
    d.hold(0.3, { jump: true, jumpPressed: true });
    d.hold(2, {}, () => d.p.vy > 0 && d.feet > 7 * 64 - 50);
    d.hold(0.2, { jump: true, jumpPressed: true });
    expect(d.log.filter((e) => e.type === 'jump')).toHaveLength(2);
  });
});

describe('posebne moći', () => {
  const tunnel = [...flat.slice(0, 5), '......####..........', '....................'.replace('......', '......'), '####################'];
  it('Xiretsa klizne kroz prolaz visok jednu pločicu, hodom ne može', () => {
    const walk = start(tunnel);
    walk.hold(3, { right: true });
    expect(walk.p.x + walk.p.w).toBeCloseTo(6 * 64, 0);
    const d = start(tunnel);
    d.runTo(5);
    d.hold(3, { right: true, specialPressed: true });
    expect(d.p.x).toBeGreaterThan(10 * 64);
    expect(d.p.crouched).toBe(false);
  });
  it('u uskom prolazu nema mjesta za Xilebu', () => {
    const d = start(tunnel);
    d.runTo(5);
    d.hold(0.5, { right: true, specialPressed: true });
    d.hold(0.1, { swapPressed: true });
    expect(d.p.hero).toBe('xiretsa');
    expect(d.saw('noRoom')).toBe(true);
  });
  it('samo Xilebo ruši napukli zid', () => {
    const wall = [{ kind: 'wall', x: 6, y: 5, w: 1, h: 2 }];
    const sword = start(flat, wall);
    sword.hold(2, { right: true });
    sword.hold(0.4, { attackPressed: true });
    expect(sword.saw('resist')).toBe(true);
    expect(sword.saw('broken')).toBe(false);
    const d = start(flat, wall);
    d.hold(0.1, { swapPressed: true });
    d.runTo(4.5);
    d.hold(0.5, { right: true, specialPressed: true });
    expect(d.saw('broken')).toBe(true);
  });
  it('udarac o tlo pritisne polugu i otvori vrata', () => {
    const d = start(flat, [{ kind: 'lever', x: 4, y: 6.4, w: 1, h: 0.6, key: 'a' }, { kind: 'gate', x: 8, y: 5, w: 1, h: 2, key: 'a' }]);
    d.hold(0.1, { swapPressed: true });
    d.runTo(3);
    d.hold(0.3, { jump: true, jumpPressed: true, right: true });
    d.hold(1, { specialPressed: true });
    expect(d.saw('gateOpen')).toBe(true);
    expect(d.world.solids.find((s) => s.kind === 'gate')!.active).toBe(false);
  });
  it('samo Xilebo gura kamen, i kamen ne prolazi kroz zid', () => {
    const rows = [...flat.slice(0, 5), '............########', '............########', flat[7]];
    const stone = [{ kind: 'block', x: 5, y: 5, w: 2, h: 2 }];
    const a = start(rows, stone);
    a.hold(3, { right: true });
    expect(a.world.solids[0].x).toBe(5 * 64);
    const b = start(rows, stone);
    b.hold(0.1, { swapPressed: true });
    b.hold(9, { right: true });
    expect(b.world.solids[0].x / 64).toBe(10);
  });
  it('guranje prestaje čim igrač pusti tipku', () => {
    const d = start(flat, [{ kind: 'block', x: 5, y: 5, w: 2, h: 2 }]);
    d.hold(0.1, { swapPressed: true });
    d.hold(3, { right: true });
    const x = d.world.solids[0].x;
    d.hold(1);
    expect(d.world.solids[0].x - x).toBeLessThan(3);
    expect(d.p.vx).toBe(0);
  });
});

it('Xilebo šakama razbija trnje, i to s manjeg dosega od mača', () => {
  const hits = (swap: boolean, col: number) => {
    const d = start(flat, [{ kind: 'vine', x: 6, y: 5, w: 1, h: 2 }]);
    if (swap) d.hold(0.1, { swapPressed: true });
    d.runTo(col);
    d.hold(1);
    d.p.x = col * 64 - d.p.w / 2;
    d.hold(0.4, { attackPressed: true });
    return d.saw('broken');
  };
  expect(hits(true, 5)).toBe(true);
  const swordGap = HEROES.xiretsa.width / 2 + SWORD.reach, fistGap = FIST.reach;
  expect(fistGap).toBeLessThan(SWORD.reach);
  expect(hits(false, 6 - (swordGap - 6) / 64)).toBe(true);
  expect(hits(true, 6 - (HEROES.xilebo.width / 2 + SWORD.reach - 2) / 64)).toBe(false);
});

it('pad u provaliju vraća junaka na zadnju kontrolnu točku', () => {
  const d = start(['..........', '..........', '..........', '..........', '######....', '######....'], [{ kind: 'checkpoint', x: 4, y: 2, w: 1, h: 2 }]);
  d.hold(4, { right: true }, () => d.saw('fell'));
  d.hold(1);
  expect(d.saw('respawn')).toBe(true);
  expect(d.p.x + d.p.w / 2).toBeCloseTo(4.5 * 64, 0);
  expect(d.p.grounded).toBe(true);
});
