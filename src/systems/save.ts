import { defaultKeys, isKeymap, type Keymap } from '../config/controls';
import { COINS, PRICES, loadoutOf, maxLevel, priceOf, spentOn, type UpgradeId, type Upgrades } from '../config/economy';

const VERSION = 5;
const KEY = 'xiretsa-i-xilebo';
const BACKUP = `${KEY}-kopija`;

export interface Settings {
  /** Glasnoća od 0 do 10. */
  music: number; effects: number;
  shake: boolean;
  /** Dodirni gumbi, u postocima. */
  touchSize: number; touchAlpha: number;
  fps: boolean;
  keys: Keymap;
}
export const defaultSettings = (): Settings => ({ music: 6, effects: 8, shake: true, touchSize: 100, touchAlpha: 65, fps: false, keys: defaultKeys() });

export interface SaveData {
  /** Brojevi skupljenih predmeta po levelu. */
  coins: Record<string, number[]>;
  amulets: Record<string, number[]>;
  /** Jednokratne nagrade za prijeđene levele. */
  rewards: Record<string, number>;
  /** Prijeđeni leveli i najbolje vrijeme u sekundama. */
  done: Record<string, number>;
  /** Priče koje je igrač već vidio. */
  seen: string[];
  upgrades: Upgrades;
  settings: Settings;
}
export const emptySave = (): SaveData => ({
  coins: {}, amulets: {}, rewards: {}, done: {}, seen: [], upgrades: { mac: 0, oklop: 0, zdravlje: 0 }, settings: defaultSettings(),
});

export type LoadStatus = 'new' | 'ok' | 'restored' | 'damaged';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function checksum(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
}

/**
 * Leveli Egipta preuređeni su, pa su im novčići dobili nove, stalne brojeve.
 * Igrač zadržava točno onoliko koliko je skupio.
 */
function renumber(d: SaveData) {
  for (const [lists, from] of [[d.coins, 1001], [d.amulets, 1201]] as const)
    for (const id of Object.keys(lists)) if (/^1-/.test(id)) lists[id] = lists[id].map((_, i) => from + i);
}

/** Vraća podatke samo ako su cijeli, ispravnih vrsta i u dopuštenim granicama. */
export function decode(raw: string): SaveData | null {
  try {
    const box = JSON.parse(raw);
    if (![1, 2, 3, 4, VERSION].includes(box?.v) || checksum(JSON.stringify(box.data)) !== box.sum) return null;
    if (box.v === 1) {
      // Prva verzija nije pamtila prijeđene levele; nagrada znači da je level prijeđen.
      box.data.done = Object.fromEntries(Object.keys(box.data.rewards ?? {}).map((id) => [id, 0]));
      box.data.seen = 'probni-level' in box.data.done ? ['uvod', 'prolog-kraj'] : [];
    }
    if (box.v < 3) {
      const { sound, shake } = box.data.settings, fresh = defaultSettings();
      box.data.settings = { ...fresh, shake: shake !== false, music: sound === false ? 0 : fresh.music, effects: sound === false ? 0 : fresh.effects };
    }
    if (box.v < 4) renumber(box.data);
    // Mač i oklop sada imaju 10 stupnjeva: svaki stari vrijedi točno dva nova, u cijeni i u učinku.
    if (box.v < 5 && isObject(box.data.upgrades)) { box.data.upgrades.mac *= 2; box.data.upgrades.oklop *= 2; }
    return isValid(box.data) ? box.data : null;
  } catch {
    return null;
  }
}
export const encode = (data: SaveData) => JSON.stringify({ v: VERSION, sum: checksum(JSON.stringify(data)), data });

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
function isValid(d: unknown): d is SaveData {
  if (!isObject(d) || !isObject(d.coins) || !isObject(d.amulets) || !isObject(d.rewards) || !isObject(d.upgrades) || !isObject(d.settings)) return false;
  const idLists = (lists: Record<string, unknown>, max: number) =>
    Object.values(lists).every((l) => Array.isArray(l) && l.length <= max && new Set(l).size === l.length && l.every(Number.isInteger));
  if (!idLists(d.coins, COINS.perLevel) || !idLists(d.amulets, COINS.amulets)) return false;
  if (!Object.values(d.rewards).every((n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= COINS.boss)) return false;
  if (!isObject(d.done) || !Object.values(d.done).every((n) => Number.isInteger(n) && (n as number) >= 0)) return false;
  if (!Array.isArray(d.seen) || !d.seen.every((s) => typeof s === 'string')) return false;
  const up = d.upgrades;
  if (!(Object.keys(PRICES) as UpgradeId[]).every((id) => Number.isInteger(up[id]) && (up[id] as number) >= 0 && (up[id] as number) <= maxLevel(id))) return false;
  const s = d.settings, within = (v: unknown, lo: number, hi: number) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
  if (!within(s.music, 0, 10) || !within(s.effects, 0, 10) || !within(s.touchSize, 70, 140) || !within(s.touchAlpha, 20, 100)) return false;
  if (typeof s.shake !== 'boolean' || typeof s.fps !== 'boolean' || !isKeymap(s.keys)) return false;
  return walletOf(d as unknown as SaveData) >= 0;
}

/** Novac se ne sprema posebno: uvijek je zarađeno minus potrošeno, pa se ne može raskoraknuti. */
export function walletOf(d: SaveData) {
  const coins = Object.values(d.coins).reduce((n, ids) => n + ids.length, 0);
  const rewards = Object.values(d.rewards).reduce((n, r) => n + r, 0);
  return coins + rewards - spentOn(d.upgrades);
}

export type BuyResult = { ok: true } | { ok: false; reason: 'max' } | { ok: false; reason: 'money'; missing: number };

/** Napredak igrača. Svaka promjena odmah se zapisuje, uz kopiju prethodnog ispravnog stanja. */
export class Progress {
  data: SaveData;
  readonly status: LoadStatus;
  /** false kad preglednik ne dopušta spremanje. */
  canSave = true;

  constructor(private store: Store | null) {
    const main = this.read(KEY), copy = this.read(BACKUP);
    const good = (main && decode(main)) || (copy && decode(copy)) || null;
    this.data = good ?? emptySave();
    this.status = main && decode(main) ? 'ok' : good ? 'restored' : main || copy ? 'damaged' : 'new';
    if (this.status === 'restored') this.write();
  }

  get wallet() { return walletOf(this.data); }
  get loadout() { return loadoutOf(this.data.upgrades); }
  get isFresh() { return JSON.stringify({ ...this.data, settings: 0 }) === JSON.stringify({ ...emptySave(), settings: 0 }); }
  collected(level: string) { return new Set([...(this.data.coins[level] ?? []), ...(this.data.amulets[level] ?? [])]); }
  coinsIn(level: string) { return this.data.coins[level]?.length ?? 0; }
  amuletsIn(level: string) { return this.data.amulets[level]?.length ?? 0; }

  /** Vraća true samo prvi put: isti novčić nikad se ne broji dvaput. */
  collect(what: 'coins' | 'amulets', level: string, id: number): boolean {
    const list = (this.data[what][level] ??= []);
    if (list.includes(id) || list.length >= (what === 'coins' ? COINS.perLevel : COINS.amulets)) return false;
    list.push(id);
    this.write();
    return true;
  }
  /** Bilježi prolazak i čuva najbolje vrijeme (0 = nepoznato). */
  finish(level: string, seconds: number) {
    const time = Math.max(1, Math.round(seconds)), old = this.data.done[level];
    if (old && old <= time) return;
    this.data.done[level] = time;
    this.write();
  }
  /** Vraća true samo prvi put. */
  firstTime(story: string) {
    if (this.data.seen.includes(story)) return false;
    this.data.seen.push(story);
    this.write();
    return true;
  }
  /** Nagrada za prvi prolazak; vraća iznos koji je upravo dobiven. */
  reward(level: string, amount: number): number {
    if (!amount || level in this.data.rewards) return 0;
    this.data.rewards[level] = amount;
    this.write();
    return amount;
  }
  buy(id: UpgradeId): BuyResult {
    const price = priceOf(id, this.data.upgrades[id]);
    if (price === null) return { ok: false, reason: 'max' };
    if (price > this.wallet) return { ok: false, reason: 'money', missing: price - this.wallet };
    this.data.upgrades[id]++;
    this.write();
    return { ok: true };
  }
  setting<K extends keyof Settings>(key: K, value: Settings[K]) { this.data.settings[key] = value; this.write(); }
  /** Kraj cijele igre: vrati što je sve skupljeno, a napredak kreće od nule. */
  completeGame() {
    const count = (lists: Record<string, number[]>) => Object.values(lists).reduce((n, l) => n + l.length, 0);
    const { coins, amulets } = this.data, sum = { coins: count(coins), amulets: count(amulets) };
    this.reset();
    return sum;
  }
  /** Nova igra: briše napredak, a postavke zadržava. */
  reset() {
    this.data = { ...emptySave(), settings: this.data.settings };
    try { this.store?.removeItem(BACKUP); this.store?.removeItem(KEY); } catch { /* nema pohrane */ }
    this.write();
  }

  private read(key: string) { try { return this.store?.getItem(key) ?? null; } catch { return null; } }
  private write() {
    try {
      if (!this.store) throw new Error('nema pohrane');
      const old = this.store.getItem(KEY);
      if (old && decode(old)) this.store.setItem(BACKUP, old);
      this.store.setItem(KEY, encode(this.data));
      this.canSave = true;
    } catch { this.canSave = false; }
  }
}
