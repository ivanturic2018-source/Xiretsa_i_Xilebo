import { expect, it } from 'vitest';
import { NO_INPUT, type World } from '../src/systems/world';
import { loadWorld } from './solver';

const LEVELS = Array.from({ length: 9 }, (_, w) => Array.from({ length: 9 }, (_, i) => `${w + 1}-${i + 1}`)).flat();
const toGoal = (w: World) => { const g = w.level.objects.find((o) => o.kind === 'goal')!; Object.assign(w.player, { x: g.x + 20, y: g.y + g.h - w.player.h, vx: 0, vy: 0, grounded: true, safe: 9 }); for (let i = 0; i < 6; i++) w.step(NO_INPUT); };
const fell = (w: World) => { for (const e of w.leftovers) w.enemies.hit(e, { damage: 999, dir: 1, breaksShield: true, fling: true }); };

it('u svakom levelu cilj vrijedi tek kad je zadnji dio počišćen', () => {
  for (const id of LEVELS) {
    const w = loadWorld(id); w.barrel = null;
    const n = w.leftovers.length;
    expect(n, id).toBeGreaterThan(0);
    toGoal(w);
    expect(w.won, id).toBe(false); expect(w.mopUp, id).toBe(true); expect(w.events.some((e) => e.type === 'goalBlocked'), id).toBe(true);
    // Zatvorena borba u zadnjem dijelu može zvati i nove valove.
    for (let k = 0; k < 5 && !w.won; k++) { fell(w); toGoal(w); }
    expect(w.won, id).toBe(true);
  }
});
it('neprijatelji prije zadnjeg dijela ne moraju pasti', () => {
  for (const id of LEVELS) { const w = loadWorld(id); expect(w.leftovers.length, id).toBeLessThan(w.enemies.list.length); }
});
it('dok se junak vraća po preostale, potjera i dvokolica stanu', () => {
  for (const id of ['6-5', '7-6', '7-9', '9-7']) {
    const w = loadWorld(id); toGoal(w); expect(w.mopUp, id).toBe(true);
    if (w.trials.wave) expect(w.trials.wave.on, id).toBe(false);
    const x = w.player.x; for (let i = 0; i < 60; i++) w.step({ ...NO_INPUT, left: true });
    expect(w.player.x, id).toBeLessThan(x - 60); expect(w.defeated, id).toBe(false);
  }
});
