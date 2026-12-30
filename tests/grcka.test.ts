import { describe, expect, it } from 'vitest';
import { GAMES, VARALIKOS } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { NO_INPUT, type GameEvent, type World } from '../src/systems/world';
import { Driver, tinyWorld } from './helpers';
import { battle, loadWorld } from './solver';

const FLOOR = [...Array<string>(6).fill('.'.repeat(40)), '#'.repeat(40)];
const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0, grounded: true }); };
const calm = (id: string) => { const w = loadWorld(id); for (const e of w.enemies.list) { e.alive = false; e.waiting = false; } return { w, d: new Driver(w) }; };

describe('skok udalj', () => {
  const jump = (hero: string, hot: boolean) => {
    const { w, d } = calm('7-4'), b = w.games.boards[1], floor = b.y + b.h;
    if (hero === 'xilebo') d.hold(0.05, { swapPressed: true });
    at(w, b.x + b.w / 2, floor);
    d.hold(3, {}, () => w.games.hot === hot && w.games.beat > (hot ? 0.1 : GAMES.drum.window + 0.1));
    d.hold(0.5, { right: true, jump: true, jumpPressed: true }); d.hold(2, { right: true }, () => w.player.grounded);
    return { w, d, far: (w.player.x + w.player.w / 2 - b.x - b.w) / 64, sank: (w.player.y + w.player.h - floor) / 64 };
  };
  it('na znak bubnja oba junaka prelete pijesak', () => { for (const hero of ['xiretsa', 'xilebo']) { const j = jump(hero, true); expect(j.far, hero).toBeGreaterThan(10); expect(j.sank).toBeLessThan(0.1); } });
  it('promašaj završi u pijesku bez gubitka srca, a iz njega se može izaći', () => {
    for (const hero of ['xiretsa', 'xilebo']) {
      const { w, d, sank } = jump(hero, false), hearts = w.player.hearts, b = w.games.boards[1];
      expect(sank, hero).toBeGreaterThan(0.9); // pijesak ili jedna od povratnih stepenica
      d.runTo((b.x + b.w) / 64 + 4.9); d.hold(0.1);
      for (let i = 0; i < 6 && w.player.y + w.player.h > b.y + b.h + 2; i++) { d.hold(0.5, { left: true, jump: true, jumpPressed: true }); d.hold(0.5); }
      expect(w.player.y + w.player.h, hero).toBeCloseTo(b.y + b.h, 0); expect(w.player.hearts).toBe(hearts);
    }
  });
});
it('disk pogodi metu, otvori vrata i ponovno čeka na stalku', () => {
  const { w, d } = calm('7-3'), s = w.games.stands[0], t = w.games.targets[0], floor = s.y + s.h;
  at(w, s.x + s.w / 2, floor); d.hold(0.05); expect(w.games.held).toBe(true);
  d.runTo(s.x / 64 + 2.5); d.hold(0.1, { attackPressed: true }); expect(w.games.held).toBe(false);
  d.hold(2, {}, () => t.hit); expect(t.hit).toBe(true); expect(w.solids.find((g) => g.key === t.key)!.active).toBe(false);
  d.runTo(s.x / 64); expect(d.hold(2, {}, () => w.games.held)).toBe(true);
});
it('u bazenu se pliva, a pad u njega ne boli', () => {
  for (const hero of ['xiretsa', 'xilebo']) {
    const { w, d } = calm('7-1'), o = w.games.pools[0], hearts = w.player.hearts;
    if (hero === 'xilebo') d.hold(0.05, { swapPressed: true });
    at(w, o.x + 200, o.y - 60); d.hold(4); expect(w.games.pool).toBeDefined(); expect(w.player.grounded).toBe(true);
    for (let i = 0; i < 30 && !(w.player.grounded && w.player.x > o.x + o.w - 40); i++) d.hold(0.3, { right: true, jump: true, jumpPressed: true });
    expect(w.player.x, hero).toBeGreaterThan(o.x + o.w - 40); expect(w.player.hearts).toBe(hearts);
  }
});
it('hrvača u kotrljanju mač ne može, a kad stane, može', () => {
  const w = tinyWorld(FLOOR, [{ kind: 'enemy', vrsta: 'hrvac', x: 18, y: 4, w: 1, h: 2 }]), d = new Driver(w), e = w.enemies.list[0], hp = e.hp;
  at(w, 14 * 64, 6 * 64); d.hold(4, {}, () => e.state === 'strike');
  const hit = { damage: 1, dir: 1 as const, breaksShield: false };
  expect(w.enemies.hit(e, hit)).toBe('blocked'); expect(e.hp).toBe(hp);
  w.player.safe = 99; d.hold(3, {}, () => e.state === 'rest'); expect(w.enemies.hit(e, hit)).toBe('hurt'); expect(e.hp).toBe(hp - 1);
});
it('na natjecanju iz vrčeva ne ispada napitak', () => {
  for (const id of ['7-4', '7-5', '7-6', '7-9', '7-10']) expect(loadWorld(id).level.clean, id).toBe(true);
  for (let seed = 1; seed < 40; seed++) {
    const w = loadWorld('7-4'); w.seed = seed * 7919;
    for (const s of w.solids) if (s.kind === 'pot') w.smash(s);
    expect(w.pickups.some((k) => k.kind === 'potion')).toBe(false);
  }
});
it('na stazi za dvokolice nema rupa, a kočenje i galop mijenjaju brzinu', () => {
  const { w, d } = calm('7-9'), l = w.level;
  for (let x = 0; x < l.cols; x++) { let solid = false; for (let y = 0; y < l.rows; y++) solid ||= l.cells[y * l.cols + x] === 1; expect(solid, `stupac ${x}`).toBe(true); }
  d.hold(1.8, { left: true }); const slow = w.player.vx; d.hold(0.3, { right: true }); expect(slow).toBeGreaterThan(200); expect(w.player.vx).toBeGreaterThan(slow * 1.4);
});

/** Pažljiv igrač: uzme disk, pričeka juriš, baci ga i udara dok kola stoje. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2, dx = b.x - px, go = (x: number) => { if (Math.abs(x - px) > 12) input[x > px ? 'right' : 'left'] = true; };
    const danger = b.marks.filter((m) => Math.abs(m.x - px) < 80), wheel = b.shocks.some((s) => (px - s.x) * s.dir > 0 && Math.abs(px - s.x) < 100);
    input.jump = !p.grounded && p.vy < 0;
    if (wheel && p.grounded) input.jump = input.jumpPressed = true;
    if (b.state === 'tired') { if (Math.abs(dx) > 135) go(b.x); else if (p.facing !== Math.sign(dx)) input[dx > 0 ? 'right' : 'left'] = true; else input.attackPressed = i % 6 === 0; }
    else if (w.games.held && (b.state === 'ram' || b.state === 'warn')) { if (p.facing !== Math.sign(dx)) input[dx > 0 ? 'right' : 'left'] = true; else input.attackPressed = p.grounded; }
    else if (danger.length) go(px < danger[0].x ? px - 200 : px + 200);
    else if (!w.games.held) { const s = w.games.stands.slice().sort((m, n) => Math.abs(n.x - b.x) - Math.abs(m.x - b.x))[0]; go(s.x + s.w / 2); if (Math.abs(dx) < 230 && b.state === 'ram' && p.grounded) input.jump = input.jumpPressed = true; if (Math.abs(dx) < 230 && !p.grounded && p.vy > -100 && p.airJumps) input.jump = input.jumpPressed = true; }
    w.step(input);
    log.push(...w.events.splice(0));
  }
}
it('Varalikos se može pobijediti bez kupnje, diskom u kotač, kroz sve 3 faze', () => {
  const w = loadWorld('7-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })), b = w.boss!;
  expect(b.kind).toBe('varalica'); expect(w.games.stands).toHaveLength(2);
  at(w, b.left + 220, b.floor); w.step(NO_INPUT); b.hit(50, 0, 0); expect(b.hp).toBe(VARALIKOS.hp);
  const { b: fallen } = battle('7-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 }), fight, 220);
  expect([fallen.state, fallen.phase, fallen.hp]).toEqual(['broken', 3, 0]);
});
