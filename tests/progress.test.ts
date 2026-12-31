import { beforeEach, describe, expect, it } from 'vitest';
import { PRICES, armorStops, effectText, loadoutOf, shopOpensAfter, spentOn } from '../src/config/economy';
import { isOpen, shopIsOpen } from '../src/config/worlds';
import { Progress, checksum, decode, emptySave, encode } from '../src/systems/save';
import { loadWorld } from './solver';

class Memory {
  map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}
const MAIN = 'xiretsa-i-xilebo', COPY = 'xiretsa-i-xilebo-kopija';
let store: Memory;
const rich = (coins = 100, reward = 200) => {
  const p = new Progress(store);
  for (let i = 1; i <= coins; i++) p.collect('coins', 'a', i);
  if (reward) p.reward('a', reward);
  return p;
};
beforeEach(() => { store = new Memory(); });

describe('trgovina', () => {
  it('mač i oklop imaju 10 stupnjeva, zdravlje 5, a sve zajedno stoji 7450 kao u dokumentu', () => {
    expect(spentOn({ mac: 10, oklop: 10, zdravlje: 5 })).toBe(7450);
    expect([PRICES.mac.length, PRICES.oklop.length, PRICES.zdravlje.length]).toEqual([10, 10, 5]);
    for (const list of Object.values(PRICES)) for (let i = 1; i < list.length; i++) expect(list[i]).toBeGreaterThan(list[i - 1]);
    expect(PRICES.zdravlje).toEqual([100, 200, 350, 500, 700]);
  });
  it('učinci po stupnju', () => {
    expect(loadoutOf({ mac: 0, oklop: 0, zdravlje: 0 })).toEqual({ damage: 2, hearts: 3, armor: [0, 1] });
    expect(loadoutOf({ mac: 10, oklop: 10, zdravlje: 5 })).toEqual({ damage: 12, hearts: 8, armor: [1, 2] });
    // Svaki stupanj oklopa zaustavi više od prethodnog, točno onoliko koliko piše u trgovini.
    let last = 0;
    for (let oklop = 1; oklop <= 10; oklop++) {
      const { armor } = loadoutOf({ mac: 0, oklop, zdravlje: 0 }), stops = Array.from({ length: armor[1] }, (_, i) => armorStops(armor, i + 1)).filter(Boolean).length;
      expect(stops, `stupanj ${oklop}`).toBe(armor[0]); expect(armor[0] / armor[1]).toBeGreaterThan(last); last = armor[0] / armor[1];
    }
    expect(effectText('oklop', 1)).toBe('Ne boli 1 od 8 udaraca');
  });
  it('kupnja skida novac i podiže stupanj', () => {
    const p = rich();
    expect(p.buy('mac')).toEqual({ ok: true });
    expect(p.wallet).toBe(240);
    expect(p.loadout.damage).toBe(3);
  });
  it('bez dovoljno novca kaže koliko nedostaje i ništa ne mijenja', () => {
    const p = rich(60, 0);
    expect(p.buy('zdravlje')).toEqual({ ok: false, reason: 'money', missing: 40 });
    expect(p.wallet).toBe(60);
    expect(p.data.upgrades.zdravlje).toBe(0);
  });
  it('zdravlje staje na petom, a mač na desetom stupnju', () => {
    const p = new Progress(store);
    for (let l = 0; l < 30; l++) p.reward(`l${l}`, 200);
    for (let i = 0; i < 5; i++) expect(p.buy('zdravlje').ok).toBe(true);
    expect(p.buy('zdravlje')).toEqual({ ok: false, reason: 'max' });
    for (let i = 0; i < 10; i++) expect(p.buy('mac').ok).toBe(true);
    expect(p.buy('mac')).toEqual({ ok: false, reason: 'max' });
    expect(new Progress(store).data.upgrades).toEqual({ mac: 10, oklop: 0, zdravlje: 5 });
  });
  it('otvara se nakon 6. levela i nakon bossa', () => {
    expect([1, 5, 6, 7, 9, 10].map((n) => shopOpensAfter(n, 10))).toEqual([false, false, true, false, false, true]);
  });
});

describe('novčići', () => {
  it('isti novčić ne vrijedi dvaput, ni nakon ponovnog pokretanja', () => {
    const p = new Progress(store);
    expect(p.collect('coins', 'a', 7)).toBe(true);
    expect(p.collect('coins', 'a', 7)).toBe(false);
    expect(new Progress(store).collect('coins', 'a', 7)).toBe(false);
    expect(new Progress(store).wallet).toBe(1);
  });
  it('najviše 100 po levelu i nagrada samo jednom', () => {
    const p = rich(130, 200);
    expect(p.coinsIn('a')).toBe(100);
    expect(p.reward('a', 200)).toBe(0);
    expect(p.wallet).toBe(300);
  });
});

describe('spremanje', () => {
  it('kupljeni upgrade ostaje nakon ponovnog pokretanja', () => {
    rich().buy('oklop');
    const again = new Progress(store);
    expect(again.status).toBe('ok');
    expect(again.data.upgrades.oklop).toBe(1);
    expect(again.wallet).toBe(240);
  });
  it('oštećeno spremanje vraća se iz kopije', () => {
    rich().buy('mac');
    store.setItem(MAIN, store.getItem(MAIN)!.slice(0, 80));
    const p = new Progress(store);
    expect(p.status).toBe('restored');
    expect(p.wallet).toBeGreaterThan(0);
    expect(new Progress(store).status).toBe('ok');
  });
  it('ako su oba oštećena, kreće nova igra bez rušenja', () => {
    store.setItem(MAIN, '{"v":1'); store.setItem(COPY, 'null');
    const p = new Progress(store);
    expect(p.status).toBe('damaged');
    expect(p.wallet).toBe(0);
  });
  it('odbija prepravljene i nemoguće vrijednosti', () => {
    const good = encode(emptySave());
    expect(decode(good)).not.toBeNull();
    expect(decode(good.replace('"mac":0', '"mac":5'))).toBeNull();
    const bad = (change: (d: any) => void) => { const d = emptySave(); change(d); return decode(encode(d)); };
    expect(bad((d) => { d.upgrades.mac = 11; })).toBeNull();
    expect(bad((d) => { d.upgrades.mac = 1; })).toBeNull(); // kupljeno bez novca
    expect(bad((d) => { d.coins.a = [1, 1]; })).toBeNull();
    expect(bad((d) => { d.rewards.a = 99999; })).toBeNull();
    expect(bad((d) => { delete d.settings; })).toBeNull();
  });
  it('radi i kad preglednik zabrani pohranu', () => {
    const p = new Progress({ getItem() { throw new Error(); }, setItem() { throw new Error(); }, removeItem() { throw new Error(); } });
    expect(p.collect('coins', 'a', 1)).toBe(true);
    expect(p.canSave).toBe(false);
    expect(p.wallet).toBe(1);
  });
  it('spremanje iz prethodne verzije igre prenosi se bez gubitka', () => {
    const old = { coins: { 'probni-level': [1, 2] }, amulets: {}, rewards: { 'probni-level': 200 }, upgrades: { mac: 1, oklop: 0, zdravlje: 0 }, settings: { sound: true, shake: true } };
    store.setItem(MAIN, JSON.stringify({ v: 1, sum: checksum(JSON.stringify(old)), data: old }));
    const p = new Progress(store);
    expect(p.status).toBe('ok');
    expect(p.wallet).toBe(52);
    expect(p.data.done).toHaveProperty('probni-level');
  });
  it('stari mač i oklop vrijede točno dva nova stupnja, a novčanik se ne mijenja', () => {
    const old = { ...emptySave(), rewards: { a: 200, b: 200, c: 200, d: 200, e: 200, f: 200 }, upgrades: { mac: 2, oklop: 2, zdravlje: 1 } };
    store.setItem(MAIN, JSON.stringify({ v: 4, sum: checksum(JSON.stringify(old)), data: old }));
    const p = new Progress(store);
    expect(p.status).toBe('ok'); expect(p.data.upgrades).toEqual({ mac: 4, oklop: 4, zdravlje: 1 }); expect(p.wallet).toBe(1200 - 450 - 450 - 100);
    p.collect('coins', 'a', 1); expect(new Progress(store).data.upgrades.mac).toBe(4); // samo jednom
  });
  it('nakon kraja cijele igre sve je na nuli, a postavke ostaju', () => {
    const p = new Progress(store);
    p.collect('coins', '9-9', 1); p.collect('amulets', '9-9', 2); p.reward('9-10', 300); p.finish('9-10', 60); p.buy('mac'); p.setting('music', 2);
    expect(p.completeGame()).toEqual({ coins: 1, amulets: 1 });
    const again = new Progress(store);
    expect(again.isFresh).toBe(true); expect(again.wallet).toBe(0); expect(again.data.upgrades.mac).toBe(0); expect(again.data.settings.music).toBe(2);
  });
  it('nagrada svakog bossa ostaje valjana i nakon ponovnog pokretanja', () => {
    for (let w = 1; w <= 9; w++) {
      store = new Memory();
      const { reward } = loadWorld(`${w}-10`).level, p = new Progress(store); p.reward(`${w}-10`, reward);
      const again = new Progress(store); expect(again.status, `${w}-10`).toBe('ok'); expect(again.wallet, `${w}-10`).toBe(reward);
    }
  });
  it('pamti prijeđene levele i najbolje vrijeme', () => {
    const p = new Progress(store);
    p.finish('1-1', 90); p.finish('1-1', 120); p.finish('1-1', 70.6);
    expect(new Progress(store).data.done['1-1']).toBe(71);
  });
  it('leveli se otključavaju redom', () => {
    const p = new Progress(store);
    expect(isOpen('probni-level', p.data.done)).toBe(true);
    expect(isOpen('1-1', p.data.done)).toBe(false);
    p.finish('probni-level', 60);
    expect(isOpen('1-1', p.data.done)).toBe(true);
    expect(isOpen('1-2', p.data.done)).toBe(false);
    expect(shopIsOpen(p.data.done)).toBe(true);
  });
  it('nova igra briše napredak, a postavke ostaju', () => {
    const p = rich();
    p.setting('music', 3);
    p.reset();
    const again = new Progress(store);
    expect(again.wallet).toBe(0);
    expect(again.data.settings.music).toBe(3);
  });
});
