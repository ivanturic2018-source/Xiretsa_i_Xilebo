import { describe, expect, it } from 'vitest';
import { KOLOS, PLATFORMS, TRIALS } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { NO_INPUT, type GameEvent, type World } from '../src/systems/world';
import { Driver } from './helpers';
import { battle, loadWorld } from './solver';

const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0 }); };
const calm = (w: World) => { for (const e of w.enemies.list) e.alive = false; return new Driver(w); };

describe('pravila kušnji', () => {
  it('mozaik: pogrešna ploča briše niz, točan niz otvara vrata', () => {
    const w = loadWorld('2-2'), d = calm(w), m = w.trials.mosaics[1], tiles = w.trials.tiles.filter((t) => t.key === m.key);
    const step = (sign: number) => { const t = tiles.find((o) => o.sign === sign)!; at(w, t.x - 40, t.y + t.h); d.hold(0.05); at(w, t.x + t.w / 2, t.y + t.h); d.hold(0.05); };
    expect(m.order).toEqual([2, 1, 3]);
    step(2); expect(m.at).toBe(1);
    step(3); expect(m.at).toBe(0); expect(tiles.some((t) => t.lit)).toBe(false);
    step(2); step(1); step(1); expect(m.at).toBe(2); // ista ploča dvaput ne smeta
    step(3);
    expect(m.done).toBe(true);
    expect(w.solids.find((s) => s.key === m.key)!.active).toBe(false);
  });
  it('guske: vrata se otvore tek kad je uhvaćena zadnja', () => {
    const w = loadWorld('2-3'), d = calm(w), pen = w.trials.pens[1], flock = w.trials.geese.filter((g) => g.key === pen.key), gate = w.solids.find((s) => s.key === pen.key)!;
    expect(flock.length).toBeGreaterThan(1);
    flock.forEach((g, i) => {
      expect(gate.active).toBe(true);
      at(w, g.x + g.w / 2, g.y + g.h); d.hold(0.05);
      expect(flock.filter((o) => o.caught)).toHaveLength(i + 1);
    });
    expect(gate.active).toBe(false);
  });
  it('vrela para ima najavu, a bijela diže na policu', () => {
    const w = loadWorld('2-4'), d = calm(w), hot = w.trials.vents.find((v) => v.kind === 'peci')!, lift = w.trials.vents.find((v) => v.kind === 'dizi')!;
    expect(TRIALS.vent.warn * w.hard.windup).toBeGreaterThan(0.5);
    at(w, hot.x + hot.w / 2, hot.y + hot.h);
    d.hold(6, {}, () => w.player.hearts < 3);
    expect(w.player.hearts).toBe(2);
    at(w, lift.x + lift.w / 2, lift.y + lift.h);
    const from = d.feet;
    d.hold(2.5);
    expect(from - d.feet).toBeGreaterThan(lift.h - 80);
  });
  it('utrka: val kreće za junakom, a na kontrolnoj točki stane', () => {
    const w = loadWorld('2-1'), d = calm(w);
    d.hold(3); expect(w.trials.wave!.on).toBe(false);
    d.hold(1.6, { right: true }); expect(w.trials.wave!.on).toBe(true);
    d.hold(20, {}, () => d.saw('swept'));
    expect(d.saw('swept')).toBe(true);
    expect(w.player.hearts).toBe(2);
    d.hold(1.2);
    expect(w.trials.wave!.on).toBe(false);
    // Junak je brži od vala, i Xilebo.
    expect(TRIALS.wave.speed * 1.1).toBeLessThan(200);
  });
  it('svjetiljka preživi jedan cijeli nalet, a dva ne', () => {
    const w = loadWorld('2-5'), d = calm(w);
    w.trials.braziers = [];
    d.hold(8); expect(w.trials.flame!).toBeGreaterThan(0.05);
    d.hold(9, {}, () => d.saw('lampOut'));
    expect(d.saw('lampOut')).toBe(true);
  });
  it('ključ otključa vrata, kula padne nakon trećeg zida', () => {
    const w = loadWorld('2-6'), d = calm(w), key = w.pickups.find((k) => k.kind === 'kljuc')!;
    at(w, key.x + key.w / 2, key.y + key.h); d.hold(0.05);
    expect(w.solids.find((s) => s.kind === 'gate' && s.key === key.key)!.active).toBe(false);
    const c = loadWorld('2-9'), walls = c.solids.filter((s) => s.kind === 'wall' && s.key), gate = c.solids.find((s) => s.kind === 'gate' && s.key === walls[0].key)!;
    walls.slice(0, 3).forEach((s) => { expect(gate.active).toBe(true); (c as unknown as { breakSolid(o: unknown): void }).breakSolid(s); });
    expect(gate.active).toBe(false);
  });
  it('zvona se izmjenjuju, a treperenje najavi kraj takta', () => {
    const w = loadWorld('2-8'), d = calm(w), bells = w.platforms.list.filter((p) => p.kind === 'zvono').slice(1, 3);
    expect(bells.map((b) => b.beat)).toEqual([0, 1]);
    for (let i = 0; i < 30; i++) { d.hold(0.21); expect(bells.filter((b) => b.state !== 'gone')).toHaveLength(1); }
    expect(PLATFORMS.beatWarn).toBeGreaterThan(0.4);
  });
  it('skela čeka junaka na početku nakon pada', () => {
    const w = loadWorld('2-9'), d = calm(w), cart = w.platforms.list.find((p) => p.kind === 'voznja')!;
    at(w, cart.x0 + cart.w / 2, cart.y0); d.hold(2);
    expect(cart.x).toBeGreaterThan(cart.x0 + 200);
    w.carryOff(); d.hold(0.8);
    expect(cart.x).toBe(cart.x0);
  });
});

/** Pažljiv igrač protiv kolosa: preskače valove, miče se s oznaka, udara kad se pregrije. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2, dx = b.x - px;
    const shock = b.shocks.some((s) => (px - s.x) * s.dir > 0 && Math.abs(px - s.x) < 95);
    const danger = [...b.marks.map((m) => m.x), ...b.stones.filter((s) => !s.landed).map((s) => s.x)].filter((x) => Math.abs(x - px) < 105);
    input.jump = !p.grounded && p.vy < 0;
    if (shock && p.grounded) input.jump = input.jumpPressed = true;
    if (b.state === 'tired') {
      if (Math.abs(dx) > 125) input[dx > 0 ? 'right' : 'left'] = true;
      else if (p.facing !== Math.sign(dx)) input[dx > 0 ? 'right' : 'left'] = true;
      else input.attackPressed = i % 6 === 0;
    } else if (danger.length) {
      const away = px < danger[0] ? -1 : 1, blocked = away < 0 ? px < b.left + 70 : px > b.right - 70;
      input[(blocked ? -away : away) > 0 ? 'right' : 'left'] = true;
    } else if (Math.abs(dx) < 260) input[dx > 0 ? 'left' : 'right'] = true;
    w.step(input);
    log.push(...w.events.splice(0));
  }
}
it('kolos se može pobijediti sa skromnom kupnjom, kroz sve 3 faze zaredom', () => {
  const w = loadWorld('2-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })), b = w.boss!;
  at(w, b.left + 220, b.floor);
  const { w: done, b: fallen, log } = battle('2-10', loadoutOf({ mac: 4, oklop: 2, zdravlje: 2 }), fight, 220);
  expect(fallen.kind).toBe('kolos');
  expect(fallen.state).toBe('broken');
  expect(log.filter((e) => e.type === 'bossPhase')).toHaveLength(2);
  expect(log.some((e) => e.type === 'bossSlam')).toBe(true);
  expect(done.solids.find((s) => s.key === 'boss')!.active).toBe(false);
  expect(KOLOS.clearance).toBeGreaterThan(100); // među nogama prolazi i Xilebo
});
