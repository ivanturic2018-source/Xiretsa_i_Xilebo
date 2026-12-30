import { describe, expect, it } from 'vitest';
import { DVOJAC, EAST } from '../src/config/balance';
import { loadoutOf } from '../src/config/economy';
import { NO_INPUT, type GameEvent, type World } from '../src/systems/world';
import { Driver, tinyWorld } from './helpers';
import { battle, loadWorld } from './solver';

const FLOOR = [...Array<string>(6).fill('.'.repeat(40)), '#'.repeat(40)];
const at = (w: World, x: number, floor: number) => { Object.assign(w.player, { x: x - w.player.w / 2, y: floor - w.player.h, vx: 0, vy: 0, safe: 0, grounded: true }); };
const calm = (id: string) => { const w = loadWorld(id); for (const e of w.enemies.list) { e.alive = false; e.waiting = false; } return { w, d: new Driver(w) }; };

describe('bambus', () => {
  it('oba junaka se uhvate, saviju ga i prelete provaliju', () => {
    for (const hero of ['xiretsa', 'xilebo']) {
      const { w, d } = calm('9-1'), s = w.east.stalks[0], edge = s.x - 3.6 * 64;
      if (hero === 'xilebo') d.hold(0.05, { swapPressed: true });
      at(w, edge - 150, 17 * 64); d.hold(2, { right: true }, () => w.player.x + w.player.w > edge - 6);
      d.hold(0.4, { right: true, jump: true, jumpPressed: true }); d.hold(1, { right: true }, () => w.east.held !== null || w.respawnIn > 0);
      expect(w.east.held, hero).toBe(s.id);
      d.hold(0.95, { right: true }); expect(s.angle).toBeGreaterThan(0.6);
      d.hold(0.05, { right: true, jump: true, jumpPressed: true }); d.hold(2, { right: true }, () => w.player.grounded || w.respawnIn > 0);
      expect(w.respawnIn, hero).toBeLessThanOrEqual(0); expect(w.player.x, hero).toBeGreaterThan(edge + 8.4 * 64);
    }
  });
  it('bez savijanja skok ide samo uvis', () => {
    const { w } = calm('9-1'), s = w.east.stalks[0]; w.east.held = s.id;
    expect(w.east.fling().vx).toBeCloseTo(0, 5);
  });
});
it('bubanj uz držanje skoka baca sve više, a bez toga jednako', () => {
  const tops = (hold: boolean) => {
    const w = tinyWorld(FLOOR, [{ kind: 'platform', vrsta: 'taiko', x: 10, y: 5, w: 2.6, h: 0.35 }]), out: number[] = [];
    at(w, 11.3 * 64, 4 * 64); w.player.grounded = false;
    let top = 9999;
    for (let i = 0; i < 700 && out.length < 4; i++) { w.step({ ...NO_INPUT, jump: hold }); top = Math.min(top, w.player.y); if (w.events.splice(0).some((e) => e.type === 'taiko')) { out.push(top); top = 9999; } }
    return out.slice(1);
  };
  const up = tops(true), flat = tops(false);
  expect(up[1]).toBeLessThan(up[0] - 60); expect(up[2]).toBeLessThan(up[1] - 60); expect(Math.abs(flat[1] - flat[0])).toBeLessThan(6);
});
it('krov vuče prema strehi, a lampion tone i opet se digne', () => {
  const w = tinyWorld(FLOOR, [{ kind: 'kosina', x: 0, y: 6, w: 40, h: 0.4 }]), d = new Driver(w); at(w, 640, 6 * 64); d.hold(1); expect(w.player.x + 20 - 640).toBeCloseTo(EAST.roof, -1);
  const v = tinyWorld(FLOOR, [{ kind: 'platform', vrsta: 'lampion', x: 10, y: 3, w: 2.3, h: 0.35 }]), e = new Driver(v), f = v.platforms.list[0];
  at(v, 11 * 64, 3 * 64 - 4); v.player.grounded = false; e.hold(1.2); expect(f.y).toBeGreaterThan(f.y0 + 50); at(v, 100, 6 * 64); e.hold(2); expect(f.y).toBe(f.y0);
});
it('sjenka se pojavi iza leđa, ali prije udarca zastane', () => {
  const w = tinyWorld(FLOOR, [{ kind: 'enemy', vrsta: 'sjenka', x: 16, y: 4, w: 1, h: 2 }]), d = new Driver(w), e = w.enemies.list[0], hearts = w.player.hearts;
  e.range = 0; at(w, 12.5 * 64, 6 * 64); d.hold(4, {}, () => e.state === 'strike');
  expect(e.x + e.w / 2).toBeLessThan(w.player.x); d.hold(0.35); expect(w.player.hearts).toBe(hearts);
});

/** Pažljiv igrač: čeka uz gong, udari ga kad se borac približi, a onda napada. */
function fight(w: World, log: GameEvent[], seconds: number) {
  const b = w.boss!, p = w.player, g = w.east.gongs[0], mid = g.x + g.w / 2;
  for (let i = 0; i < seconds * 120 && b.state !== 'broken' && !w.defeated; i++) {
    const input = { ...NO_INPUT }, px = p.x + p.w / 2, dx = b.x - px, go = (x: number) => { if (Math.abs(x - px) > 12) input[x > px ? 'right' : 'left'] = true; };
    const shock = b.shocks.some((s) => (px - s.x) * s.dir > 0 && Math.abs(px - s.x) < 95), danger = b.marks.filter((m) => Math.abs(m.x - px) < 85);
    const near = Math.abs(b.x - mid) < EAST.gong.near - 25 && b.lift < 60 && b.state !== 'tired' && b.state !== 'sleep';
    input.jump = !p.grounded && p.vy < 0;
    if (shock && p.grounded) input.jump = input.jumpPressed = true;
    if (b.state === 'tired') { if (Math.abs(dx) > 100) go(b.x); else if (p.facing !== Math.sign(dx)) input[dx > 0 ? 'right' : 'left'] = true; else input.attackPressed = i % 6 === 0; }
    else if (near && g.wait <= 0 && Math.abs(px - mid) < 110) { if ((mid - px) * p.facing < -30) input[mid > px ? 'right' : 'left'] = true; else input.attackPressed = i % 6 === 0; }
    else if (b.state === 'leap' && b.lift > 90) go(px + (px < mid ? 210 : -210));
    else if (danger.length) go(px < danger[0].x ? px - 180 : px + 180);
    else go(mid - 40);
    w.step(input);
    log.push(...w.events.splice(0));
  }
}
it('završni dvojac se može pobijediti sa skromnom kupnjom, gongom, kroz sve 3 faze', () => {
  const w = loadWorld('9-10', loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })), b = w.boss!;
  expect(b.kind).toBe('dvojac'); expect(w.east.gongs).toHaveLength(1); expect(b.who).toBe('prvak');
  at(w, b.left + 220, b.floor); w.step(NO_INPUT); b.hit(50, 0, 0); expect(b.hp).toBe(DVOJAC.hp);
  const { b: fallen, log } = battle('9-10', loadoutOf({ mac: 10, oklop: 8, zdravlje: 5 }), fight, 220);
  expect([fallen.state, fallen.phase, fallen.hp]).toEqual(['broken', 3, 0]); expect(log.filter((e) => e.type === 'bossSwap').length).toBeGreaterThan(0);
});
