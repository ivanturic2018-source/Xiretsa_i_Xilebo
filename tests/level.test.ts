import { expect, it } from 'vitest';
import { parseLevel } from '../src/systems/level';
import { World } from '../src/systems/world';
import { Driver, loadMap } from './helpers';

const fresh = () => new Driver(new World(parseLevel(loadMap())));
const right = { right: true } as const;
const swap = (d: Driver) => d.hold(0.1, { swapPressed: true });
const jump = (d: Driver, seconds = 0.4) => d.hold(seconds, { ...right, jump: true, jumpPressed: true });
const settle = (d: Driver) => d.hold(2, {}, () => d.p.grounded && Math.abs(d.p.vx) < 1);

/** Level bez neprijatelja, za provjeru samog terena. */
const peaceful = () => {
  const level = parseLevel(loadMap());
  level.objects = level.objects.filter((o) => o.kind !== 'enemy');
  return new Driver(new World(level));
};

function playThrough(d: Driver) {
  // skokovi, prvi legionar i provalija
  d.runTo(13); jump(d); settle(d); d.runTo(17); jump(d); settle(d);
  d.runTo(25.3); jump(d); settle(d);
  // vrčevi i trnje
  d.runTo(30.4); d.hold(0.5, { attackPressed: true });
  d.runTo(31.4); d.hold(0.5, { attackPressed: true });
  d.runTo(35.4); d.hold(0.5, { attackPressed: true });
  // Xiretsa: dvostruki skok i klizanje
  d.runTo(46); jump(d, 0.35); jump(d, 0.5); settle(d);
  expect(d.feet).toBe(9 * 64);
  d.runTo(51.3); d.hold(0.4, { ...right, specialPressed: true });
  d.runTo(63.5); settle(d);
  // Xilebo: zid i poluga
  swap(d); d.runTo(68.8); d.hold(0.4, { ...right, specialPressed: true });
  d.runTo(76.8); jump(d, 0.3); d.hold(1, { specialPressed: true });
  d.runTo(77); jump(d, 0.4);
  // logor: štitonoša, bacač, napitak i žilavi kamen
  // Koplje ga može srušiti usred skoka, pa pokuša opet, kao i svaki igrač.
  d.runTo(95); for (let i = 0; i < 4 && d.feet > 11 * 64 + 1; i++) { jump(d, 0.5); settle(d); }
  d.runTo(101.5); settle(d);
  swap(d); d.runTo(109); d.hold(1.2, right);
  expect(d.saw('potion')).toBe(true);
  expect(d.world.solids.find((s) => s.kind === 'rock')!.active).toBe(false);
  // kamen do litice
  d.runTo(116); swap(d); d.runTo(118);
  d.hold(9, right, () => d.world.solids.find((s) => s.kind === 'block')!.x >= 125 * 64 - 0.5);
  swap(d); d.hold(0.25, { left: true });
  settle(d); jump(d, 0.6); settle(d); expect(d.feet).toBe(11 * 64);
  jump(d, 0.35); jump(d, 0.5); settle(d); expect(d.feet).toBe(8 * 64);
  // šuplji pod
  swap(d); d.runTo(132); jump(d, 0.35); d.hold(1.5, { specialPressed: true });
  expect(d.feet).toBe(13 * 64);
  d.runTo(134.9); d.hold(0.5, { ...right, specialPressed: true });
  settle(d); d.hold(0.3); d.hold(0.7, { ...right, specialPressed: true });
  // police i završni ispit
  swap(d); d.runTo(151.4); jump(d); settle(d); jump(d, 0.4); settle(d); jump(d, 0.4); settle(d);
  d.runTo(163.4); d.hold(0.4, { ...right, specialPressed: true }); d.runTo(170); settle(d);
  swap(d); d.runTo(173.6); d.hold(0.4, { ...right, specialPressed: true });
  d.hold(9, right, () => d.world.won);
  expect(d.world.won).toBe(true);
  expect(d.saw('fell')).toBe(false);
}

it('teren probnog levela može se proći od početka do kraja', () => playThrough(peaceful()));

it('level se može proći i s neprijateljima, bez ijedne kupnje', () => {
  const d = fresh();
  d.fights = true;
  playThrough(d);
  expect(d.saw('defeat')).toBe(false);
  expect(d.log.filter((e) => e.type === 'enemyDown').length).toBeGreaterThan(3);
  expect(d.log.filter((e) => e.type === 'coin').length).toBeGreaterThan(50);
});

it('level ima točno 100 novčića i 3 amuleta, a nijedan nije u zidu', () => {
  const level = parseLevel(loadMap()), world = new World(level);
  expect(world.pickups.filter((k) => k.kind === 'coin')).toHaveLength(100);
  expect(world.pickups.filter((k) => k.kind === 'amulet')).toHaveLength(3);
  for (const k of world.pickups) {
    const cell = level.cells[Math.floor((k.y + k.h / 2) / 64) * level.cols + Math.floor((k.x + k.w / 2) / 64)];
    expect([0, 3], `predmet ${k.id} na ${k.x / 64}, ${k.y / 64}`).toContain(cell);
  }
});

it('do sva tri amuleta može se doći', () => {
  const d = peaceful();
  const place = (col: number, row: number) => { d.hold(0.05); Object.assign(d.p, { x: col * 64 - d.p.w / 2, y: row * 64 - d.p.h, vx: 0, vy: 0 }); d.hold(0.1); };
  const amulets = () => d.log.filter((e) => e.type === 'amulet').length;
  // polica iznad stepenica: dvostruki skok
  place(18.2, 11); jump(d, 0.35); jump(d, 0.45); d.hold(1);
  expect(amulets()).toBe(1);
  // niša u špilji: Xilebo ruši zid slijeva
  swap(d); place(134.5, 13); d.hold(0.1, { left: true }); d.hold(0.5, { left: true, specialPressed: true }); d.hold(1, { left: true });
  expect(amulets()).toBe(2);
  // vrh stijene: polica pa skok
  swap(d); place(159.4, 13); d.hold(0.35, { jump: true, jumpPressed: true }); jump(d, 0.45); settle(d);
  expect(d.feet).toBe(9 * 64);
  d.runTo(162.3); jump(d, 0.35); jump(d, 0.4); d.hold(1.2, right);
  expect(amulets()).toBe(3);
});

it('jedan junak sam ne može proći level', () => {
  const alone = (hero: 'xiretsa' | 'xilebo') => {
    const d = peaceful();
    if (hero === 'xilebo') swap(d);
    let furthest = 0;
    // pseudoslučajna, ali ponovljiva igra: trči desno i neprestano koristi sve radnje
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 4000; i++) {
      const back = rnd() < 0.15;
      d.hold(0.12 + rnd() * 0.3, {
        right: !back, left: back, jump: true,
        jumpPressed: rnd() < 0.6, attackPressed: rnd() < 0.5, specialPressed: rnd() < 0.5,
      });
      furthest = Math.max(furthest, d.p.x / 64);
      d.log.length = 0;
    }
    return furthest;
  };
  // Xiretsa zapinje na napuklom zidu, Xilebo na visokoj polici.
  expect(alone('xiretsa')).toBeGreaterThan(60);
  expect(alone('xiretsa')).toBeLessThan(71);
  expect(alone('xilebo')).toBeGreaterThan(40);
  expect(alone('xilebo')).toBeLessThan(48);
}, 30000); // duga simulacija; uz ostale testove treba joj više od 5 s

it('neispravan level daje jasnu grešku', () => {
  const map = loadMap();
  map.layers = map.layers.filter((l) => l.name !== 'teren');
  expect(() => parseLevel(map)).toThrow('teren');
});
