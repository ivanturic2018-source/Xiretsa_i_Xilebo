import { describe, expect, it } from 'vitest';
import { loadRoute, loadWorld } from './solver';

describe.each([1, 2, 3, 4, 5, 6, 7, 8, 9])('Svijet %i: raspored levela', (n) => {
  const IDS = Array.from({ length: 9 }, (_, i) => `${n}-${i + 1}`);
  it('krokodili, trošne daske i tende iznad provalije stoje najviše po dvije, s pravim skokom između', () => {
    for (const id of IDS) {
      const { level } = loadWorld(id), ground = (x: number) => { for (let y = 0; y < level.rows; y++) if (level.cells[y * level.cols + Math.floor(x / 64)]) return true; return false; };
      for (const kind of ['krokodil', 'trosna', 'tenda', 'zvono', 'santa', 'taiko', 'lampion']) {
        const list = level.objects.filter((o) => o.kind === 'platform' && o.props.vrsta === kind && !ground(o.x + o.w / 2)).sort((a, b) => a.x - b.x);
        let run = 0, end = -Infinity;
        for (const o of list) {
          let land = false;
          for (let x = Math.max(0, end); x < o.x; x += 32) land ||= ground(x);
          run = land || end < 0 ? 1 : run + 1;
          if (run > 1) expect((o.x - end) / 64, `${id} ${kind}`).toBeGreaterThanOrEqual(kind === 'zvono' ? 2.5 : 3);
          expect(run, `${id} ${kind} na ${o.x / 64}`).toBeLessThanOrEqual(2);
          end = o.x + o.w;
        }
      }
    }
  });
  it('svaki level ima više neprijatelja i veću težinu od prethodnog', () => {
    const weight = { skarabej: 1, legionar: 2, bacac: 2, stitonosa: 3, gladijator: 3, grmalj: 4, gusar: 3, mumija: 4, katapult: 4, viking: 4, hrvac: 4, trubac: 4, sjenka: 4 };
    const score = IDS.map((id) => { const w = loadWorld(id); return { n: w.enemies.list.length, sum: w.enemies.list.reduce((n, e) => n + weight[e.kind], 0), hard: w.level.hardness }; });
    for (let i = 1; i < score.length; i++) {
      expect(score[i].n, `${IDS[i]}: ${JSON.stringify(score)}`).toBeGreaterThan(score[i - 1].n);
      expect(score[i].sum, IDS[i]).toBeGreaterThan(score[i - 1].sum);
      expect(score[i].hard).toBeGreaterThan(score[i - 1].hard);
    }
  });
  it('predmeti nisu u zidu, a level ima kontrolnu točku oko sredine', () => {
    for (const id of IDS) {
      const w = loadWorld(id), l = w.level;
      for (const k of w.pickups) {
        const cell = l.cells[Math.floor((k.y + k.h / 2) / 64) * l.cols + Math.floor((k.x + k.w / 2) / 64)];
        expect(cell === 0 || cell === 3, `${id}: predmet ${k.id} na stupcu ${k.x / 64}`).toBe(true);
      }
      const points = l.objects.filter((o) => o.kind === 'checkpoint').map((o) => o.x / l.width);
      expect(points.some((x) => x > 0.3 && x < 0.7), `${id}: ${points}`).toBe(true);
    }
  });
  it('svaka baklja stoji na tlu ili na polici, nikad iznad provalije', () => {
    for (const id of IDS) for (const o of loadWorld(id).level.objects.filter((k) => k.kind === 'baklja')) {
      const l = loadWorld(id).level, below = l.cells[Math.round((o.y + o.h) / 64) * l.cols + Math.floor((o.x + o.w / 2) / 64)];
      expect([1, 3], `${id}: baklja na ${o.x / 64}`).toContain(below);
    }
  });
  it('mozaici koriste samo nacrtane znakove, od 1 do 4', () => {
    for (const id of IDS) for (const t of loadWorld(id).trials.tiles) expect([1, 2, 3, 4], id).toContain(t.sign);
  });
  it('svaki level ima put zapisan za provjeru', () => {
    for (let i = 1; i <= 10; i++) expect(loadRoute(`${n}-${i}`).length).toBeGreaterThan(4);
  });
});
