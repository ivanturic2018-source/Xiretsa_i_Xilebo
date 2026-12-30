import { expect, it } from 'vitest';
import type { Loadout } from '../../src/config/economy';
import { coinsOutOfReach, loadWorld, solveLevel } from '../solver';

/**
 * Računalni igrač (u Egiptu bez ijedne kupnje) mora naći put kroz level, do svakog
 * amuleta i do svakog novčića. Svaki level ima svoju datoteku, pa ih vitest
 * provjerava usporedno.
 */
export function provjeri(id: string, loadout?: Loadout) {
  let run: ReturnType<typeof solveLevel>;
  it(`${id}: prohodan, s 3 amuleta`, () => {
    run = solveLevel(id, loadWorld(id, loadout));
    expect(run.world.won).toBe(true);
    expect(run.amulets).toHaveLength(3);
    expect(run.world.pickups.filter((k) => k.kind === 'coin')).toHaveLength(100);
  }, 90000);
  it(`${id}: svaki novčić je dohvatljiv`, () => { expect(coinsOutOfReach(run.world, run.stops)).toEqual([]); }, 90000);
}
