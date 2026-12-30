/** Cijene i učinci iz trgovine. Stupanj 0 znači da još ništa nije kupljeno. */
export type UpgradeId = 'mac' | 'oklop' | 'zdravlje';
export type Upgrades = Record<UpgradeId, number>;

/** Zdravlje ima pet stupnjeva, a mač i oklop deset. */
export const PRICES: Record<UpgradeId, readonly number[]> = {
  mac: [60, 90, 140, 160, 230, 270, 350, 400, 520, 580],
  oklop: [60, 90, 140, 160, 230, 270, 350, 400, 520, 580],
  zdravlje: [100, 200, 350, 500, 700],
};
export const maxLevel = (id: UpgradeId) => PRICES[id].length;
/** Oklop: [n, od] znači da n od toliko udaraca ne skida srce; stupanj 0 ne štiti. */
const ARMOR: readonly (readonly [number, number])[] = [[0, 1], [1, 8], [1, 6], [2, 11], [1, 5], [2, 9], [1, 4], [2, 7], [1, 3], [2, 5], [1, 2]];

export const COINS = { perLevel: 100, amulets: 3, boss: 300 };
/** Trgovina se otvara dvaput po svijetu: nakon 6. levela i odmah nakon bossa. */
export const shopOpensAfter = (levelNumber: number, levelsInWorld: number) => levelNumber === 6 || levelNumber === levelsInWorld;

export interface Loadout { damage: number; hearts: number; armor: readonly [number, number] }
export const loadoutOf = (u: Upgrades): Loadout => ({ damage: 2 + u.mac, hearts: 3 + u.zdravlje, armor: ARMOR[u.oklop] });
/** Zaustavlja li oklop baš ovaj udarac po redu; zaustavljeni su ravnomjerno raspoređeni. */
export const armorStops = ([n, of]: Loadout['armor'], hit: number) => Math.floor((hit * n) / of) > Math.floor(((hit - 1) * n) / of);

export const priceOf = (id: UpgradeId, level: number): number | null => PRICES[id][level] ?? null;
export const spentOn = (u: Upgrades) =>
  (Object.keys(PRICES) as UpgradeId[]).reduce((sum, id) => sum + PRICES[id].slice(0, u[id]).reduce((a, b) => a + b, 0), 0);

/** Učinak stupnja riječima, za trgovinu. */
export function effectText(id: UpgradeId, level: number): string {
  if (id === 'mac') return `Šteta ${2 + level}`;
  if (id === 'zdravlje') return `${3 + level} srca`;
  return level === 0 ? 'Bez zaštite' : `Ne boli ${ARMOR[level][0]} od ${ARMOR[level][1]} ${ARMOR[level][1] < 5 ? 'udarca' : 'udaraca'}`;
}
