import { describe, expect, it } from 'vitest';
import { ACTIONS, assign, defaultKeys, isKeymap, keyFrom, usable } from '../src/config/controls';
import { SONGS, notesOf, pitch, songFor } from '../src/config/music';
import { Quality } from '../src/systems/quality';
import { Progress, checksum } from '../src/systems/save';

describe('promjena tipki', () => {
  it('zadane tipke su ispravne i nijedna se ne ponavlja', () => expect(isKeymap(defaultKeys())).toBe(true));
  it('zauzeta tipka mijenja mjesto, pa nijedna radnja ne ostane bez tipke', () => {
    const map = assign(defaultKeys(), 'jump', 0, keyFrom('KeyE', 'e'));
    expect(map.jump[0].code).toBe('KeyE');
    expect(map.special[0].code).toBe('Space');
    expect(isKeymap(map)).toBe(true);
  });
  it('slučajne promjene nikad ne pokvare raspored', () => {
    let map = defaultKeys(), seed = 3;
    const codes = ['KeyZ', 'KeyX', 'KeyA', 'Space', 'Enter', 'ArrowUp', 'Digit1', 'KeyF', 'Escape'];
    for (let i = 0; i < 400; i++) { seed = (seed * 16807) % 2147483647; map = assign(map, ACTIONS[seed % 7].id, seed % 2, keyFrom(codes[seed % 9], 'x')); expect(isKeymap(map)).toBe(true); }
  });
  it('natpis prati tipkovnicu, a tipke sustava se ne mogu koristiti', () => {
    expect(keyFrom('KeyY', 'z').label).toBe('Z');
    expect(keyFrom('Semicolon', 'č').label).toBe('Č');
    expect(usable('F5')).toBe(false);
    expect(usable('MetaLeft')).toBe(false);
  });
});

describe('glazba', () => {
  for (const [name, song] of Object.entries(SONGS)) {
    it(`${name}: svaki takt traje točno 16 šesnaestinki, a dionice su jednako duge`, () => {
      const bars = song.tracks[0].bars.length;
      for (const track of song.tracks) {
        expect(track.bars, track.voice).toHaveLength(bars);
        for (const bar of track.bars) expect(bar.split(' ').reduce((n, t) => n + Number(t.split(':')[1]), 0), bar).toBe(16);
        expect(notesOf(track).every((n) => n.freq > 50 && n.freq < 1200)).toBe(true);
      }
      if (song.drums) { expect(song.drums.bars).toHaveLength(bars); for (const b of song.drums.bars) expect(b).toMatch(/^[.ktsh]{16}$/); }
    });
  }
  it('visina tona i izbor skladbe', () => {
    expect(pitch('A4')).toBeCloseTo(440);
    expect(pitch('Eb4')).toBeCloseTo(311.13, 1);
    for (const theme of ['selo', 'nil', 'dan', 'trznica', 'oluja', 'sumrak', 'noc', 'zora']) expect(SONGS[songFor(theme)]).toBeDefined();
  });
});

describe('postavke', () => {
  it('spremaju se, a stare se prenose', () => {
    const map = new Map<string, string>(), store = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
    const old = { coins: { a: [1] }, amulets: {}, rewards: {}, done: { 'probni-level': 50 }, seen: ['uvod'], upgrades: { mac: 0, oklop: 0, zdravlje: 0 }, settings: { sound: false, shake: false } };
    map.set('xiretsa-i-xilebo', JSON.stringify({ v: 2, sum: checksum(JSON.stringify(old)), data: old }));
    const p = new Progress(store);
    expect(p.status).toBe('ok');
    expect(p.data.settings).toMatchObject({ music: 0, effects: 0, shake: false });
    p.setting('music', 4);
    p.setting('keys', assign(p.data.settings.keys, 'jump', 1, keyFrom('Enter', 'Enter')));
    const again = new Progress(store);
    expect(again.data.settings.music).toBe(4);
    expect(again.data.settings.keys.jump[1].code).toBe('Enter');
    expect(again.wallet).toBe(1);
  });
});

describe('čuvar glatkoće', () => {
  const run = (q: Quality, ms: number, n: number) => { let changes = 0; for (let i = 0; i < n; i++) if (q.feed(ms)) changes++; return changes; };
  it('na brzom uređaju ne dira ništa', () => { const q = new Quality(); expect(run(q, 16.7, 3000)).toBe(0); });
  it('mobitel koji padne na 13-15 sličica brzo dođe do najnižeg stupnja', () => {
    const q = new Quality(1); let t = 0;
    while (q.level < 3 && t < 60000) { q.feed(70); t += 70; }
    expect(q.level).toBe(3); expect(t).toBeLessThan(11000);
  });
  it('staje čim je slika dovoljno glatka', () => {
    const q = new Quality(1);
    for (let i = 0; i < 4000; i++) q.feed([44, 32, 19, 15][q.level]);
    expect(q.level).toBe(2);
  });
  it('ako uređaj sam ograničava na 30 sličica, spusti se samo jednom i miruje', () => {
    const q = new Quality();
    expect(run(q, 33.3, 5000)).toBe(1);
    expect(q.level).toBe(1);
  });
  it('jedan dulji zastoj nije razlog za spuštanje', () => { const q = new Quality(); run(q, 16, 200); q.feed(900); expect(run(q, 16, 500)).toBe(0); });
});
