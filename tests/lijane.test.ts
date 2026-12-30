import { expect, it } from 'vitest';
import { NO_INPUT } from '../src/systems/world';
import { loadWorld } from './solver';

/** Skače s ruba u 24 različita trenutka njihaja. */
function swing(hero: 'xiretsa' | 'xilebo') {
  let grabs = 0, across = 0;
  for (let k = 0; k < 24; k++) {
    const w = loadWorld('4-1'), p = w.player, l = w.lianas;
    for (const e of w.enemies.list) e.alive = false;
    if (hero === 'xilebo') w.step({ ...NO_INPUT, swapPressed: true });
    const edge = l.list[0].x - 4.6 * 64;
    p.x = edge - 130; p.y = 17 * 64 - p.h;
    for (let i = 0; i < 10 + k * 19; i++) w.step(NO_INPUT);
    for (let i = 0; p.x + p.w / 2 < edge - 10 && i < 300; i++) w.step({ ...NO_INPUT, right: true });
    for (let j = 0; j < 130 && l.held === null && !w.respawnIn; j++) w.step({ ...NO_INPUT, right: true, jump: j < 48, jumpPressed: j === 0 });
    if (l.held === null) continue;
    grabs++;
    for (let n = 0; n < 900 && !(l.current!.angle > 0.4 && l.speed(l.current!) > 0); n++) w.step(NO_INPUT);
    for (let j = 0; j < 300 && !p.grounded && !w.respawnIn; j++) w.step({ ...NO_INPUT, right: true, jump: j < 50, jumpPressed: j === 0 });
    if (p.grounded && p.x > edge + 8.5 * 64) across++;
  }
  return { grabs, across };
}
it('lijana se uhvati iz barem polovice skokova bez ikakva čekanja, a pristojan odskok vodi na drugu stranu', () => {
  for (const hero of ['xiretsa', 'xilebo'] as const) {
    const { grabs, across } = swing(hero);
    expect(grabs, hero).toBeGreaterThanOrEqual(12);
    expect(across, hero).toBe(grabs);
  }
});
