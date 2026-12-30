import { readFileSync } from 'node:fs';
import { PHYSICS, WIND } from '../src/config/balance';
import type { Loadout } from '../src/config/economy';
import { parseLevel } from '../src/systems/level';
import { NO_INPUT, World, type GameEvent, type Input } from '../src/systems/world';

export interface Waypoint {
  x: number; r: number; hero?: 'xiretsa' | 'xilebo';
  /** Odvojak do amuleta: rješava se na kopiji svijeta. */
  side?: boolean; back?: boolean; take?: number;
  /** Predmet se broji tek kad junak nakon njega stoji na tlu. */
  alive?: boolean;
  /** Xilebo mora stići s bačvom u rukama. */
  nosi?: boolean;
  /** Zavjetrina: pričekaj kraj naleta. */
  rest?: boolean;
  push?: number; arena?: [number, number];
  until?: { solid?: number; plate?: number; arena?: number; block?: number; atLeast?: number; potion?: boolean; won?: boolean; on?: number; past?: number; lit?: number; pen?: number; hang?: number; onAny?: number[]; torch?: number; mirror?: number; kite?: boolean; disk?: boolean; meta?: number; swim?: [number, number]; stalk?: number };
  /** Sljedeći uspješan udarac u ovog neprijatelja: `below` je koliko ga je još ostalo. */
  foe?: number; below?: number;
}
/** Koliko posla još ima s neprijateljem; pada sa svakim udarcem, razbijenim štitom i padom mumije. */
const workLeft = (e: World['enemies']['list'][number]) => (!e.alive || e.state === 'down' ? 0 : (e.kind === 'mumija' && !e.risen ? (e.state === 'pile' ? 50 : 100) : 1) + Math.max(0, e.hp) * 2 + (e.shield ? 1 : 0));

export function loadWorld(id: string, loadout?: Loadout) {
  const world = new World(parseLevel(JSON.parse(readFileSync(new URL(`../public/levels/${id}.json`, import.meta.url), 'utf8'))), loadout);
  return world;
}
/**
 * Borba s bossom bez nastavka: poraz znači novi level, pa svaki pokušaj kreće od
 * početka i boss mora pasti kroz sve tri faze zaredom. Vraća prvi pobjednički.
 */
export function battle(id: string, loadout: Loadout, fight: (w: World, log: GameEvent[], seconds: number) => void, dx: number, seconds = 300, tries = 40) {
  let w = loadWorld(id, loadout), log: GameEvent[] = [], best = 1;
  for (let i = 0; i < tries; i++) {
    w = loadWorld(id, loadout); log = [];
    const b = w.boss!, p = w.player;
    Object.assign(p, { x: b.left + dx + ((i * 17) % 90) - p.w / 2, y: b.floor - p.h, vx: 0, vy: 0, safe: 0 });
    fight(w, log, seconds); best = Math.max(best, b.phase);
    if (b.state === 'broken') return { w, b, log, tries: i + 1 };
  }
  throw new Error(`${id}: boss nije pobijeđen iz ${tries} pokušaja; najdalje do ${best}. faze.`);
}
export const loadRoute = (id: string): Waypoint[] =>
  JSON.parse(readFileSync(new URL(`./routes/${id}.json`, import.meta.url), 'utf8')).filter((w: Waypoint) => !w.back);

/** Duboka kopija svijeta; nepromjenjivi podaci levela se dijele. */
export function clone(w: World): World {
  const { level } = w, raw = w as unknown as Record<string, unknown>;
  raw.level = null;
  const events = w.events; w.events = [];
  const c = structuredClone(raw) as unknown as World;
  raw.level = level; w.events = events;
  Object.setPrototypeOf(c, World.prototype);
  Object.setPrototypeOf(c.enemies, Object.getPrototypeOf(w.enemies));
  Object.setPrototypeOf(c.platforms, Object.getPrototypeOf(w.platforms));
  Object.setPrototypeOf(c.trials, Object.getPrototypeOf(w.trials));
  Object.setPrototypeOf(c.lianas, Object.getPrototypeOf(w.lianas));
  Object.setPrototypeOf(c.traps, Object.getPrototypeOf(w.traps));
  Object.setPrototypeOf(c.frost, Object.getPrototypeOf(w.frost));
  Object.setPrototypeOf(c.games, Object.getPrototypeOf(w.games));
  Object.setPrototypeOf(c.defense, Object.getPrototypeOf(w.defense));
  Object.setPrototypeOf(c.east, Object.getPrototypeOf(w.east));
  if (w.barrel) Object.setPrototypeOf(c.barrel, Object.getPrototypeOf(w.barrel));
  const boss = (w as unknown as { boss?: object }).boss;
  if (boss) Object.setPrototypeOf((c as unknown as { boss: object }).boss, Object.getPrototypeOf(boss));
  (c as unknown as Record<string, unknown>).level = level;
  return c;
}

type Step = [seconds: number, keys: Partial<Input>];
const nextBell = (w: World) => w.platforms.list.filter((f) => f.kind === 'zvono' && f.x > w.player.x + 40 && f.x - w.player.x < 420).sort((a, b) => a.x - b.x)[0];
const onBoard = (w: World) => w.player.grounded && w.games.boards.some((o) => w.player.x + w.player.w / 2 > o.x && w.player.x + w.player.w / 2 < o.x + o.w);
const inPool = (w: World) => w.games.pool !== undefined, hasDisk = (w: World) => w.games.held;
const R = { right: true }, L = { left: true }, J = { jump: true, jumpPressed: true };
/** Potezi koje bi napravio i čovjek: trk, skokovi, udarci, moći, čekanje. */
const MOVES: { name: string; steps: Step[]; land?: Partial<Input>; hero?: 'xiretsa' | 'xilebo'; ride?: boolean; swing?: boolean; kite?: boolean; /** Uvjet pod kojim potez ima smisla. */ when?: (w: World) => boolean; beat?: boolean; bell?: boolean; bend?: boolean; taiko?: boolean }[] = [
  { name: 'savij bambus i odleti', steps: [], bend: true, when: (w) => w.east.held !== null },
  { name: 'tri udarca u bubanj', steps: [], taiko: true, when: (w) => w.platforms.list.some((f) => f.kind === 'taiko' && Math.abs(f.x + f.w / 2 - w.player.x) < 260) },
  { name: 'pričekaj zvono pa skoči', steps: [[0.4, { ...R, ...J }]], land: R, bell: true, when: (w) => w.player.grounded && Boolean(nextBell(w)) },
  { name: 'na znak bubnja', steps: [[0.5, { ...R, ...J }]], land: R, beat: true, when: onBoard },
  { name: 'na znak bubnja, uspori', steps: [[0.6, { ...R, ...J }]], land: L, beat: true, when: onBoard },
  { name: 'zaveslaj', steps: [[0.3, { ...R, ...J }]], when: inPool }, { name: 'zaveslaj uvis', steps: [[0.3, J]], when: inPool }, { name: 'zaveslaj natrag', steps: [[0.3, { ...L, ...J }]], when: inPool }, { name: 'tone', steps: [[0.3, {}]], when: inPool },
  { name: 'baci u skoku', steps: [[0.14, J], [0.05, { jump: true, attackPressed: true }]], land: {}, when: hasDisk }, { name: 'baci visoko', steps: [[0.27, J], [0.05, { jump: true, attackPressed: true }]], land: {}, when: hasDisk },
  { name: 'jedri', steps: [[0.33, { ...R, ...J }], [0.4, { ...R, ...J }]], land: { right: true, jump: true }, hero: 'xiretsa', kite: true },
  { name: 'jedri', steps: [[0.36, { ...R, ...J }]], land: { right: true, jump: true }, hero: 'xilebo', kite: true },
  { name: 'zanjiši se i pusti', steps: [], swing: true },
  { name: 'vozi se do kraja', steps: [], ride: true },
  { name: 'desno', steps: [[0.3, R]] }, { name: 'desno malo', steps: [[0.09, R]] }, { name: 'lijevo', steps: [[0.3, L]] }, { name: 'lijevo malo', steps: [[0.09, L]] },
  { name: 'čekaj', steps: [[0.3, {}]] }, { name: 'čekaj dulje', steps: [[1.2, {}]] },
  { name: 'skok', steps: [[0.4, { ...R, ...J }]], land: R }, { name: 'skok kratak', steps: [[0.12, { ...R, ...J }]], land: R }, { name: 'skok pa stani', steps: [[0.4, { ...R, ...J }]], land: {} },
  { name: 'skok uvis pa desno', steps: [[0.3, J]], land: R },
  { name: 'dvostruki', steps: [[0.33, { ...R, ...J }], [0.4, { ...R, ...J }]], land: R, hero: 'xiretsa' },
  { name: 'dvostruki pa stani', steps: [[0.33, { ...R, ...J }], [0.35, { ...R, ...J }]], land: {}, hero: 'xiretsa' },
  { name: 'dvostruki uvis', steps: [[0.35, J], [0.4, { ...R, ...J }]], land: R, hero: 'xiretsa' },
  { name: 'dvostruki lijevo', steps: [[0.35, { ...L, ...J }], [0.35, { ...L, ...J }]], land: {}, hero: 'xiretsa' },
  { name: 'skok lijevo', steps: [[0.35, { ...L, ...J }]], land: {} },
  { name: 'tenda', steps: [[0.3, { ...R, ...J }], [0.85, { jump: true }], [0.45, { ...R, ...J }]], land: R, hero: 'xiretsa' },
  { name: 'tenda ravno', steps: [[0.2, J], [0.75, { jump: true }], [0.45, { ...R, ...J }]], land: R, hero: 'xiretsa' },
  { name: 'odskok', steps: [[0.3, { ...R, ...J }], [0.6, { jump: true }]], land: R },
  { name: 'zamjena', steps: [[0.08, { swapPressed: true }]] },
  { name: 'udarac', steps: [[0.33, { attackPressed: true }]] },
  { name: 'moć', steps: [[0.45, { ...R, specialPressed: true }]] },
  { name: 'moć lijevo', steps: [[0.06, L], [0.45, { ...L, specialPressed: true }]] },
  { name: 'udarac o tlo', steps: [[0.3, { ...R, ...J }], [0.7, { specialPressed: true }]], hero: 'xilebo' },
  { name: 'udarac o tlo na mjestu', steps: [[0.3, J], [0.7, { specialPressed: true }]], hero: 'xilebo' },
  { name: 'guraj', steps: [[0.9, R]], hero: 'xilebo' },
];

function play(w: World, steps: Step[], land?: Partial<Input>, ride = false, swing = false, bend = false, taiko = false): boolean {
  const run = (seconds: number, keys: Partial<Input>, until?: () => boolean) => {
    for (let i = 0; i < Math.round(seconds / PHYSICS.step); i++) {
      const input = { ...NO_INPUT, ...keys };
      if (i) input.jumpPressed = input.attackPressed = input.specialPressed = input.swapPressed = false;
      w.step(input);
      if (w.respawnIn > 0 || w.defeated) return false;
      if (w.won || until?.()) return true;
    }
    return true;
  };
  if (bend) return run(0.95, R) && run(0.05, { ...R, ...J }) && run(1.8, R, () => w.player.grounded || w.east.held !== null);
  if (taiko) {
    const p = w.player, f = w.platforms.list.filter((o) => o.kind === 'taiko').sort((a, b) => Math.abs(a.x + a.w / 2 - p.x) - Math.abs(b.x + b.w / 2 - p.x))[0], mid = f.x + f.w / 2, side = (): Partial<Input> => (p.x + p.w / 2 < mid - 14 ? R : p.x + p.w / 2 > mid + 14 ? L : {});
    if (!p.grounded || !run(1.5, p.x + p.w / 2 < f.x - 34 ? R : {}, () => p.x + p.w / 2 >= f.x - 34 - p.w / 2)) return false;
    for (let i = 0; i < 620 && w.east.combo < 3; i++) if (!run(PHYSICS.step, { ...side(), jump: true, jumpPressed: i === 0 })) return false;
    return w.east.combo >= 3 && run(2.2, { ...R, jump: true }, () => p.grounded);
  }
  if (swing) {
    if (w.lianas.held === null) {
      // Na rubu: pričekaj da lijana krene prema junaku.
      const p = w.player, l = w.lianas.list.find((o) => o.x > p.x && o.x - p.x < 480 && Math.abs(o.y + o.length - p.y) < 160);
      if (!l || !p.grounded || !run(5, {}, () => { const now = w.lianas.list.find((o) => o.id === l.id)!; return w.lianas.speed(now) < 0 && now.angle < -0.2; })) return false;
      return run(0.4, { ...R, ...J }) && run(1.2, R, () => w.player.grounded || w.lianas.held !== null) && w.lianas.held !== null;
    }
    // Drži se do zamaha udesno, pa skoči i dočekaj se.
    if ( !run(6, {}, () => w.lianas.current !== undefined && w.lianas.current.angle > 0.5 && w.lianas.speed(w.lianas.current) > 0)) return false;
    return run(0.45, { ...R, ...J }) && run(1.6, R, () => w.player.grounded || w.lianas.held !== null);
  }
  if (ride) { const f = w.standingOn; return !!f && (f.x1 !== f.x0 || f.kind === 'voznja') && f.at < (f.kind === 'trupac' ? 0.78 : 1) && run(9, {}, () => f.at >= (f.kind === 'trupac' ? 0.78 : 1)) && w.standingOn === f; }
  for (const [s, k] of steps) if (!run(s, k)) return false;
  return !land || run(w.frost.kite ? 7 : 1.5, land, () => w.player.grounded || w.lianas.held !== null || w.east.held !== null);
}

function reached(w: World, t: Waypoint, seen: GameEvent[]): boolean {
  const p = w.player, u = t.until;
  if (t.nosi && !w.barrel!.held) return false;
  // Iz zavjetrine kreće tek kad nalet prođe, kao i svaki oprezan igrač.
  if (t.rest && !(w.gale.phase === 'calm' && w.gale.time < 0.9 && w.time > 3)) return false;
  // Uz bačvu borba nije gotova dok po tlu još putuje val koji bi je razbio.
  if (t.foe !== undefined) return !(w.barrel && w.enemies.quakes.length) && workLeft(w.enemies.list.find((e) => e.id === t.foe)!) < t.below!;
  if (t.take !== undefined) return w.pickups.some((k) => k.id === t.take && k.taken) && (!t.alive || p.grounded);
  if (u) {
    if (u.solid !== undefined) return !w.solids.find((s) => s.id === u.solid)!.active;
    if (u.block !== undefined) return w.solids.find((s) => s.id === u.block)!.x / 64 >= u.atLeast!;
    if (u.plate !== undefined) return isDone(w, 'plates', u.plate);
    if (u.arena !== undefined) return isDone(w, 'arenas', u.arena);
    if (u.kite) return w.frost.kite;
    if (u.stalk !== undefined) return w.east.held === u.stalk;
    if (u.disk) return w.games.held;
    if (u.meta !== undefined) return w.games.targets.find((o) => o.id === u.meta)!.hit;
    if (u.swim) return Math.hypot((p.x + p.w / 2) / 64 - u.swim[0], (p.y + p.h / 2) / 64 - u.swim[1]) < 1;
    if (u.torch !== undefined) return w.traps.torches.find((o) => o.id === u.torch)!.lit;
    if (u.mirror !== undefined) return w.traps.right(w.traps.mirrors.find((o) => o.id === u.mirror)!);
    if (u.onAny) return p.grounded && w.standingOn !== null && u.onAny.includes(w.standingOn.id);
    if (u.hang !== undefined) return w.lianas.held === u.hang;
    if (u.lit !== undefined) return w.trials.tiles.find((o) => o.id === u.lit)!.lit;
    if (u.pen !== undefined) return w.trials.pens.find((o) => o.id === u.pen)!.done;
    if (u.on !== undefined) return p.grounded && w.standingOn?.id === u.on && (u.past === undefined || (p.x + p.w / 2) / 64 > u.past);
    if (u.potion) return p.potion > 0;
    return w.won || seen.some((e) => e.type === 'win');
  }
  return p.grounded && Math.abs((p.x + p.w / 2) / 64 - t.x) < 0.9 && Math.abs((p.y + p.h) / 64 - t.r) < 0.6;
}
const isDone = (w: World, list: 'plates' | 'arenas', id: number) =>
  (w as unknown as Record<string, { id: number; done: boolean }[]>)[list].find((o) => o.id === id)!.done;

let careful = false;
function guess(w: World, t: Waypoint): number {
  const p = w.player, x = (p.x + p.w / 2) / 64, y = (p.y + p.h) / 64;
  let d = Math.hypot(t.x - x, (t.r - y) * (t.r > y ? 0.4 : 1));
  if (t.until?.on !== undefined) {
    // Cilj se miče: mjeri udaljenost do platforme gdje je sada.
    const f = w.platforms.list.find((o) => o.id === t.until!.on)!;
    // Dok se platforma vraća, priđi rubu i pričekaj: računa se koliko joj još treba do početka.
    const back = f.kind === 'voznja' || w.standingOn === f || f.x1 === f.x0 ? 0 : (f.dir < 0 ? f.x - f.x0 : 2 * f.x1 - f.x - f.x0) / 64;
    d = (back > 1 ? Math.hypot((f.x0 + f.w / 2) / 64 - x, f.y0 / 64 - y) + back * 0.9 : Math.hypot((f.x + f.w / 2) / 64 - x, f.y / 64 - y)) + (t.until.past === undefined ? 0 : Math.max(0, t.until.past - x) * 2);
  }
  if (t.until?.hang !== undefined) { const l = w.lianas.list.find((o) => o.id === t.until!.hang)!; d = Math.hypot(l.x / 64 - x, 1) + (w.lianas.held === null ? 2 : 0); }
  if (t.until?.swim) d = Math.hypot(t.until.swim[0] - x, t.until.swim[1] - (p.y + p.h / 2) / 64);
  if (t.until?.meta !== undefined && w.defense.balls.length) {
    // Stani iza lopte pa je udari prema meti.
    const m = w.games.targets.find((o) => o.id === t.until!.meta)!, b = w.defense.balls.slice().sort((a, c) => Math.abs(a.homeX - m.x) - Math.abs(c.homeX - m.x))[0];
    d = Math.abs(b.x / 64 - 0.8 - x) + Math.abs(m.x - b.x) / 64 * 0.8 + 3;
  } else if (t.until?.meta !== undefined && !w.games.held && !w.games.disks.length) { const s = w.games.stands.slice().sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; d = Math.abs(s.x / 64 - x) + 12; }
  if (t.push !== undefined) {
    const s = w.solids.find((b) => b.id === t.push)!;
    d = Math.abs(t.x - (s.x + s.w / 2) / 64) * 2.2 + Math.abs(x - s.x / 64 + 0.6);
  }
  if (t.until?.pen !== undefined) {
    const pen = w.trials.pens.find((o) => o.id === t.until!.pen)!, left = w.trials.geese.filter((o) => o.key === pen.key && !o.caught);
    d = left.length * 8 + Math.min(...left.map((o) => Math.abs(o.x / 64 - x)), 20);
  }
  if (t.until?.lit !== undefined) { const m = w.trials.mosaics.find((o) => o.key === w.trials.tiles.find((q) => q.id === t.until!.lit)!.key)!; d += (m.order.length - m.at) * 6; }
  if (t.foe !== undefined) { const e = w.enemies.list.find((o) => o.id === t.foe)!; d = Math.hypot((e.x + e.w / 2) / 64 - x, (e.y + e.h) / 64 - y); if (w.barrel) d += (3 - w.barrel.hp) * 9; } // i usput čuva bačvu
  if (t.arena) {
    const left = w.enemies.list.filter((e) => (e.alive || e.waiting) && e.state !== 'down' && e.homeX / 64 > t.arena![0] && e.homeX / 64 < t.arena![1]);
    d = w.traps.sites.reduce((n, o) => n + (o.state === 'under' ? (5 - o.hp) * 5 : 0), 0) + left.reduce((n, e) => n + (e.state === 'pile' ? 3 : 6) + (e.kind === 'mumija' && !e.risen && e.state !== 'pile' ? 5 : 0) + e.hp * 2 + (e.shield ? 3 : 0), 0) + Math.min(...left.map((e) => Math.abs(e.x / 64 - x)), 20) * 0.6;
  }
  // Neprijatelja za leđima ne ostavlja rado: radije ga najprije riješi.
  if (careful) d += w.enemies.list.filter((e) => e.alive && e.state !== 'down' && Math.abs(e.x - p.x) < 280 && Math.abs(e.y + e.h - p.y - p.h) < 70).length * 1.6;
  if (t.rest) { const g = w.gale; d += (g.phase === 'gust' ? WIND.gust - g.time : g.phase === 'warn' ? WIND.gust + WIND.warn - g.time : g.time < 0.9 ? 0 : WIND.gust + WIND.warn + WIND.calm - g.time) * 5; }
  if (w.trials.flame !== null) d += (1 - w.trials.flame) * 12; // čuva plamen, kao pažljiv igrač
  if (t.nosi && !w.barrel!.held) { const b = w.barrel!; d += 5 + Math.hypot(b.centerX / 64 - x, (b.y + b.h) / 64 - y) * 1.5 + (p.hero === 'xilebo' ? 0 : 3) + (3 - b.hp) * 2; }
  if (t.nosi) d += (3 - w.barrel!.hp) * 5; // oštećena bačva skupo dođe kasnije
  if (t.hero && p.hero !== t.hero) d += 2.5;
  return d / 5;
}

const stateKey = (w: World) => {
  const p = w.player;
  const g = w.games, pools = g.pool ? `${Math.round(p.vy / 90)}${g.jellies.filter((o) => Math.abs(o.x - p.x) < 400).map((o) => Math.round(o.y / 24)).join()}` : '';
  const east = `${w.east.held ?? ''}${w.east.held === null ? '' : Math.round(w.east.current!.angle * 5)}${w.east.combo}`;
  const def = east + w.defense.balls.filter((o) => Math.abs(o.x - p.x) < 900).map((o) => `${Math.round(o.x / 40)}${Math.round(o.vx / 200)}`).join() + w.defense.shots.length;
  const night = `${def}${Number(g.held)}${g.disks.map((o) => Math.round((o.x - p.x) / 70)).join()}${g.targets.filter((o) => Math.abs(o.x - p.x) < 900).map((o) => (o.hit ? 'x' : Math.round(o.y / 24))).join()}${pools}${Number(w.frost.kite)}${w.frost.icicles.filter((o) => Math.abs(o.x - p.x) < 500).map((o) => o.state[0]).join('')}${w.enemies.axes.map((o) => Math.round((o.x - p.x) / 70)).join()}${w.traps.torches.map((o) => Number(o.lit)).join('')}${w.traps.mirrors.map((o) => Number(o.slash)).join('')}${w.traps.darts.map((d) => Math.round((d.x - p.x) / 80)).join()}${w.traps.rocks.map((o) => Math.round((o.x - p.x) / 60)).join()}${w.traps.sites.map((o) => o.hp).join()}`;
  const vine = night + w.lianas.list.filter((l) => Math.abs(l.x - p.x) < 700).map((l) => `${Math.round(l.angle * 6)}${w.lianas.speed(l) > 0 ? '+' : '-'}`).join() + w.lianas.held;
  const bombs = w.enemies.bombs.map((b) => `${Math.round((b.x - p.x) / 50)}${Math.round(b.fuse * 4)}`).join();
  const quakes = vine + bombs + w.enemies.quakes.map((q) => Math.round((q.x - p.x) / 60)).join();
  const near = w.platforms.list.filter((f) => Math.abs(f.x - p.x) < 900).map((f) => `${Math.round(f.x / 40)},${Math.round(f.y / 40)},${f.state}${f.kind === 'zvono' || f.kind === 'krokodil' || f.kind === 'trupac' ? Math.round((f.kind === 'zvono' ? (w.platforms as unknown as { beat: number }).beat % 2 : f.time) * 4) : ''}`).join();
  const foes = w.enemies.list.filter((e) => e.alive && Math.abs(e.x - p.x) < 500).map((e) => `${e.hp}${Math.round(e.x / 90)}`).join();
  const solids = w.solids.map((s) => (s.active ? (s.kind === 'block' ? Math.round(s.x / 20) : 1) : 0)).join('');
  const rules = w.trials, vents = rules.vents.filter((v) => v.kind !== 'dizi' && Math.abs(v.x - p.x) < 500).map((v) => `${v.phase}${Math.round(v.time * 2)}`).join();
  const extra = `${vents}|${rules.mosaics.map((m) => m.at).join('')}|${rules.geese.filter((o) => !o.caught && Math.abs(o.x - p.x) < 900).map((o) => Math.round(o.x / 70)).join()}|${rules.wave ? Math.round(rules.wave.x / 200) : ''}${rules.flame === null ? '' : Math.round(rules.flame * 5)}`;
  const b = w.barrel;
  return `${b ? `${b.state}${b.held ? '' : Math.round(b.x / 30)}${b.hp}` : ''}|${extra}|${Math.round(p.x / 14)},${Math.round(p.y / 14)},${p.hero},${p.grounded},${Math.round(p.vx / 150)}|${near}|${foes}${quakes}|${solids}|${w.gale.phase}${Math.round(w.gale.time * 3)}`;
};

/** Vođena pretraga do jedne putne točke. Vraća svijet u kojem je dosegnuta. */
export function solve(from: World, t: Waypoint, limit = 4000): { world: World; tries: number; moves: string[] } | null {
  interface Node { w: World; g: number; f: number; moves: string[] }
  if (reached(from, t, [])) return { world: from, tries: 0, moves: [] };
  const open: Node[] = [{ w: from, g: 0, f: guess(from, t), moves: [] }];
  const seen = new Set<string>();
  let tries = 0;
  while (open.length && tries < limit) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[best].f) best = i;
    const [node] = open.splice(best, 1);
    for (const move of MOVES) {
      if ((move.hero && move.hero !== node.w.player.hero) || (move.kite && !node.w.frost.kite) || (move.when && !move.when(node.w))) continue;
      const w = clone(node.w), hearts = w.player.hearts, before = w.time;
      tries++;
      if (move.bell) { const b = nextBell(w)!; for (let i = 0; i < 500 && !(b.state === 'calm'); i++) w.step(NO_INPUT); }
      if (move.beat) for (let i = 0; i < 200 && !(w.games.hot && w.games.beat > 0.1); i++) w.step(NO_INPUT);
      if (!play(w, move.steps, move.land, move.ride, move.swing, move.bend, move.taiko)) continue;
      const moves = [...node.moves, move.name];
      if (reached(w, t, w.events)) { w.events = []; return { world: w, tries, moves }; }
      w.events = [];
      const key = stateKey(w);
      if (seen.has(key)) continue;
      seen.add(key);
      const g = node.g + (w.time - before) + (hearts - w.player.hearts) * 10;
      open.push({ w, g, f: g * 0.42 + guess(w, t) * 2, moves });
    }
  }
  return null;
}

/** Prolazi cijeli level putnim točkama; vraća zadnji svijet ili baca jasnu poruku. */
export function solveLevel(id: string, start = loadWorld(id)) {
  let world = start, tries = 0;
  const amulets: number[] = [], stops: World[] = [world];
  const route = loadRoute(id), path = route.filter((t) => !t.side);
  /** Kad zapne: vrati se nekoliko stanica i ovaj put najprije riješi neprijatelje. */
  const retry = (t: Waypoint) => {
    // Možda je pogrešan junak u igri: skokove preko širih kanala prepusti Xiretsi.
    if (!t.hero && !t.nosi) {
      const other = clone(world), input = { ...NO_INPUT, swapPressed: true };
      other.step(input);
      const found = solve(other, t);
      if (found) return found;
    }
    careful = true;
    try {
      for (let back = 1; back <= 4 && back < stops.length; back++) {
        let w: World | null = stops[stops.length - 1 - back], n = 0;
        for (const step of path.slice(path.indexOf(t) - back, path.indexOf(t) + 1)) { const f: ReturnType<typeof solve> = w && solve(w, step); w = f?.world ?? null; n += f?.tries ?? 0; }
        if (w) return { world: w, tries: n, moves: [] };
      }
      return null;
    } finally { careful = false; }
  };
  for (const t of route) {
    // Pred ciljem se vrati po svakoga koga je preskočio, jednog po jednog.
    // Kad ga nešto goni, najprije dotakne cilj: potjera i dvokolica tada stanu.
    if (t.until?.won && (world.trials.wave || world.frost.drives) && world.leftovers.length) { const touch = solve(world, { x: t.x, r: t.r }); if (touch) { world = touch.world; stops.push(world); } }
    if (t.until?.won && world.leftovers.length) {
      const clear = (from: World): World | string => {
        let w = from;
        for (let i = 0; i < 400 && w.leftovers.length; i++) {
          const p = w.player, e = w.leftovers.reduce((m, o) => (Math.abs(o.x - p.x) < Math.abs(m.x - p.x) ? o : m));
          const found = solve(w, { x: e.x / 64, r: (e.y + e.h) / 64, foe: e.id, below: workLeft(e) }, 5000);
          if (!found) return `${id}: pred ciljem ne može pobijediti ${e.kind} na ${(e.x / 64).toFixed(1)} (${p.hero}, srca ${p.hearts})`;
          w = found.world; tries += found.tries;
        }
        // Bačva koja je preživjela mora se moći i podignuti.
        const b = w.barrel;
        if (b?.found && !b.held) { const lift = solve(w, { x: b.centerX / 64, r: (b.y + b.h) / 64, nosi: true }, 5000); if (!lift) return `${id}: bačva se nakon borbe ne može podignuti`; w = lift.world; }
        return w;
      };
      // Ne ide li s ovog mjesta, pokuša ranije: dok je bačva još cijela i neprijatelji su pred njim.
      let done = clear(world);
      for (let back = 2; typeof done === 'string' && back <= 9 && back <= stops.length; back++) { const again = clear(stops[stops.length - back]); if (typeof again !== 'string') done = again; }
      if (typeof done === 'string') throw new Error(done);
      world = done; stops.push(world);
    }
    // Nakon borbe ponovno podigne bačvu, jer bez nje cilj ne vrijedi.
    if (t.until?.won && world.barrel?.found && !world.barrel.held && !world.won) { const b = world.barrel, lift = solve(world, { x: b.centerX / 64, r: (b.y + b.h) / 64, nosi: true }); if (lift) { world = lift.world; stops.push(world); } }
    // Do amuleta se smije krenuti i s neke od prethodnih stanica.
    const found = solve(world, t) ?? (t.side ? stops.slice(-5).reverse().reduce<ReturnType<typeof solve>>((done, w) => done ?? solve(w, t), null) : retry(t) ?? solve(world, t, 14000)); // na kraju još jednom, sa više strpljenja
    if (!found) {
      const p = world.player;
      throw new Error(`${id}: nema puta od ${(p.x / 64).toFixed(1)},${((p.y + p.h) / 64).toFixed(1)} (${p.hero}, srca ${p.hearts}) do ${JSON.stringify(t)}`);
    }
    tries += found.tries;
    if (t.side) amulets.push(t.take!); else { world = found.world; stops.push(world); }
  }
  return { world, tries, amulets, stops };
}

/**
 * Novčići do kojih računalni igrač ne može doći i nakon toga živ stati na tlo.
 * Većinu pokupi usput; za ostale traži put od najbližih stanica.
 */
export function coinsOutOfReach(end: World, stops: World[], limit = 5000) {
  const got = new Set(end.pickups.filter((k) => k.taken).map((k) => k.id)), bad: string[] = [];
  for (const c of end.pickups) {
    if (c.kind !== 'coin' || got.has(c.id)) continue;
    const x = (c.x + c.w / 2) / 64, goal: Waypoint = { x, r: (c.y + c.h) / 64 + 0.3, take: c.id, alive: true };
    // Dvije najbliže stanice, i dvije najbliže na istoj visini (na drugi kat često se ide okolo).
    const closest = (rise: number) => stops.map((w) => ({ w, d: Math.hypot((w.player.x + w.player.w / 2) / 64 - x, ((w.player.y + w.player.h) / 64 - goal.r) * rise) })).sort((a, b) => a.d - b.d).slice(0, 4);
    const near = [...new Map([...closest(5), ...closest(0.7)].map((n) => [n.w, n])).values()];
    let found = null;
    for (const n of near) if ((found = solve(n.w, goal, limit))) break;
    if (!found) { bad.push(`${c.id} na ${x.toFixed(1)}, ${(c.y / 64).toFixed(1)}`); continue; }
    for (const k of found.world.pickups) if (k.taken) got.add(k.id);
  }
  return bad;
}
