import { describe, expect, it } from 'vitest';
import { hardness, toughness } from '../src/config/balance';
import { loadWorld } from './solver';

const LEVELS = Array.from({ length: 9 }, (_, w) => Array.from({ length: 9 }, (_, i) => `${w + 1}-${i + 1}`)).flat();

describe('snaga neprijatelja kroz cijelu igru', () => {
  it('svaki level ima brže i napadačkije neprijatelje od prethodnog, i na prijelazu u novi svijet', () => {
    let last = loadWorld('1-1').hard;
    for (const id of LEVELS.slice(1)) {
      const now = loadWorld(id).hard;
      expect(now.speed, id).toBeGreaterThan(last.speed);
      expect(now.cooldown, id).toBeLessThan(last.cooldown);
      expect(now.windup, id).toBeLessThan(last.windup);
      last = now;
    }
  });
  it('ista vrsta na prvom levelu novog svijeta izdrži više nego na zadnjem prethodnog', () => {
    const hp = (id: string) => { const w = loadWorld(id); return new Map(w.enemies.list.map((e) => [e.kind, e.maxHp])); };
    for (let w = 2; w <= 9; w++) {
      const before = hp(`${w - 1}-9`), now = hp(`${w}-1`);
      for (const [kind, hits] of before) if (now.has(kind) && hits > 2 * (1 + Math.floor((w - 1) / 2))) expect(now.get(kind)!, `${w}-1 ${kind}`).toBeGreaterThan(hits);
    }
    for (let w = 1; w <= 9; w++) expect(toughness(3, w, 1)).toBeGreaterThan(toughness(3, w, 0));
  });
  it('i na kraju igre najava ostavi vremena za reakciju', () => { expect(0.5 * hardness(1, 9).windup).toBeGreaterThan(0.36); });
  it('svaki boss ima više zdravlja od prethodnog', () => {
    for (let w = 2; w <= 9; w++) expect(loadWorld(`${w}-10`).boss!.maxHp, `${w}-10`).toBeGreaterThan(loadWorld(`${w - 1}-10`).boss!.maxHp);
  });
});
it('svaki svijet donosi novu vrstu: odmah u prvom levelu barem dvaput, i u svakom sljedećem', () => {
  const met = new Set<string>();
  for (let w = 1; w <= 9; w++) {
    const kinds = Array.from({ length: 9 }, (_, i) => loadWorld(`${w}-${i + 1}`).enemies.list.map((e) => e.kind as string));
    const fresh = [...new Set(kinds[0])].filter((k) => !met.has(k) && kinds.every((list) => list.includes(k)));
    expect(fresh.length, `Svijet ${w}`).toBeGreaterThan(0);
    expect(Math.max(...fresh.map((k) => kinds[0].filter((o) => o === k).length)), `Svijet ${w}: ${fresh}`).toBeGreaterThanOrEqual(2);
    for (const k of kinds.flat()) met.add(k);
  }
});
