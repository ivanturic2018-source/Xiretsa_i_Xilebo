import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);
const AUTUMN: Ramp[] = [['#5c2438', '#943c34', '#cc6434', '#ec9840', '#ffd070'], ['#5c4430', '#94682c', '#cc9c34', '#ecc84c', '#fff090']];
const LEATHER: Ramp = ['#5a2a30', '#8f4a34', '#c4783f', '#e8a860', '#ffd89a'];
const CABBAGE: Ramp = ['#1f5a48', '#3c8a50', '#74b85c', '#b4dc84', '#e8f8c0'];
const MUD: Ramp = ['#2c1c28', '#4a3034', '#6c4a40', '#8c6850', '#b49070'];

function autumnTree(seed: number, ramp: Ramp) {
  const p = new Px(92, 112);
  for (let y = 52; y < 112; y++) { const half = 4 + ((y - 52) / 60) ** 3 * 5, cx = 46 + Math.sin(y * 0.07 + seed) * 2.5; for (let x = -Math.round(half); x <= half; x++) p.set(cx + x, y, pick(R.wood, 3 - (x / half) * 1.1 - ((y + x * 3) % 11 < 2 ? 1 : 0))); }
  p.line(46, 70, 26, 48, R.wood[2], 3).line(47, 66, 68, 44, R.wood[2], 3);
  for (let i = 0; i < 24; i++) { const a = hash(i, seed) * 6.28, q = Math.sqrt(hash(i, seed + 2)); p.ball(46 + Math.cos(a) * q * 32, 34 + Math.sin(a) * q * 24, 12, 10, ramp, 1.9); }
  for (let i = 0; i < 9; i++) p.set(20 + hash(i, seed + 8) * 56, 92 + hash(i, seed + 9) * 18, ramp[3]);
  return lit(p, 0.1);
}
function haystack() {
  const p = new Px(66, 54);
  p.each((x, y) => { const d = Math.hypot((x - 32.5) / 31, (y - 54) / 50); return d > 1 - hash(x, 3) * 0.05 ? null : pick(R.thatch, 3.7 - (x - 32) * 0.03 - (54 - y < 8 ? 0.8 : 0) + (hash(x, Math.floor(y / 6)) - 0.5) * 1.8); });
  return lit(p.line(48, 2, 40, 30, R.wood[3], 2).line(44, 0, 47, 8, R.iron[3]).line(48, 0, 49, 8, R.iron[3]).line(52, 0, 51, 8, R.iron[3]), 0.12);
}
function scarecrow() {
  const p = new Px(54, 84);
  p.rect(25, 24, 4, 60, (x) => R.wood[x < 27 ? 3 : 2]).rect(4, 34, 46, 3, R.wood[2]);
  p.poly([[14, 31], [40, 31], [38, 60], [17, 60]], ['#3a4a70', '#50669a', '#7a92c0'], (x, y) => 0.8 - (x - 14) * 0.02 - ((x + y) % 11 < 2 ? 0.3 : 0)).rect(2, 32, 13, 7, '#50669a').rect(39, 32, 13, 7, '#3a4a70');
  p.ball(27, 20, 9, 9, LEATHER, 0.4).rect(22, 18, 3, 3, '#1c1a30').rect(29, 18, 3, 3, '#1c1a30').line(22, 25, 32, 24, '#1c1a30').rect(14, 11, 26, 3, R.thatch[2]).rect(19, 3, 16, 9, (x, y) => pick(R.thatch, 3.2 - (x - 19) * 0.08 - (y % 3 === 0 ? 0.8 : 0)));
  for (let i = 0; i < 9; i++) p.line(2 + (i % 3) * 2, 38, 1 + (i % 3) * 3, 43, R.thatch[3]).line(45 + (i % 3) * 2, 38, 46 + (i % 3) * 3, 43, R.thatch[3]);
  return finish(p.done(), 0.1);
}
/** Rimski šator s prugastim krovom. */
function tent() {
  const p = new Px(112, 74);
  for (let y = 0; y < 66; y++) { const half = 8 + y * 0.7; for (let x = -Math.round(half); x <= half; x++) p.set(56 + x, 8 + y, pick(Math.floor((x + 80) / 11) % 2 ? R.red : R.cloth, 2.7 - (x / half) * 0.9 - y * 0.006 + dither(x + 80, y) * 0.4)); }
  p.poly([[56, 28], [68, 74], [44, 74]], ['#241828', '#3a2430'], (_x, y) => (y - 28) / 60).line(56, 26, 42, 74, R.cloth[3], 2).line(56, 26, 69, 74, R.cloth[1], 2).rect(55, 0, 3, 10, R.wood[2]).ball(56, 3, 3.5, 3.5, R.gold, 0.2);
  return lit(p, 0.1);
}
/** Kožna lopta od zakrpa. */
function ball() {
  const p = new Px(20, 20);
  p.ball(10, 10, 9, 9, LEATHER, 0.4);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 3.14; p.set(10 + Math.cos(a) * 8.4, 10 + Math.sin(a) * 3 - 1, LEATHER[0]).set(10 + Math.sin(a) * 3.4, 10 + Math.cos(a) * 8.4, LEATHER[0]); }
  return finish(p.set(6, 5, '#fff4d8').set(7, 4, '#fff4d8').done(), 0.12);
}
function log() {
  const p = new Px(22, 22);
  p.ball(11, 11, 10, 10, R.wood, 0.4).ball(11, 11, 7.4, 7.4, ['#97684c', '#c4925f', '#ecc890'], 0.3);
  for (const r of [5, 2.6]) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.28; p.set(11 + Math.cos(a) * r, 11 + Math.sin(a) * r, '#97684c'); }
  return finish(p.line(11, 11, 17, 8, R.wood[2]).done(), 0.12);
}
function cabbage() {
  const p = new Px(18, 18);
  p.ball(9, 9, 8, 8, CABBAGE, 0.5).line(9, 3, 9, 15, CABBAGE[4]).line(9, 7, 4, 4, CABBAGE[4]).line(9, 7, 14, 4, CABBAGE[4]).line(9, 11, 3, 9, CABBAGE[4]).line(9, 11, 15, 9, CABBAGE[4]);
  return finish(p.done(), 0.1);
}
/** Stalak s balvanima: pun i prazan. */
function logRack(full: boolean) {
  const p = new Px(50, 52);
  if (full) for (const [x, y] of [[13, 38], [33, 38], [23, 22]]) p.ball(x, y, 9.5, 9.5, R.wood, 0.3).ball(x, y, 7, 7, ['#97684c', '#c4925f', '#ecc890'], 0.3).ball(x, y, 2.4, 2.4, ['#97684c'], 0);
  p.rect(0, 48, 48, 4, (x) => pick(R.wood, 3.4 - x * 0.03)).rect(1, 18, 4, 32, R.wood[3]).rect(43, 24, 4, 26, R.wood[2]);
  p.line(45, 26, full ? 49 : 38, full ? 6 : 12, R.wood[4], 3).ball(full ? 47 : 38, full ? 6 : 11, 3.5, 3.5, R.red, 0.2);
  return finish(p.done(), 0.12);
}
/** Mali katapult s košarom kupusa. */
function cabbageThrower(full: boolean) {
  const p = new Px(52, 54);
  p.rect(2, 42, 46, 5, (x) => pick(R.wood, 3.6 - x * 0.03)).ball(11, 47, 6, 6, R.wood, 0.3).ball(11, 47, 2, 2, R.gold, 0).ball(39, 47, 6, 6, R.wood, 0.3).ball(39, 47, 2, 2, R.gold, 0).line(22, 42, 27, 24, R.wood[2], 4).line(36, 42, 28, 24, R.wood[1], 4);
  if (full) p.line(27, 27, 8, 14, R.wood[4], 3).ball(7, 14, 8, 5, R.wood, 0.3).ball(7, 9, 6, 6, CABBAGE, 0.4); else p.line(27, 27, 40, 6, R.wood[4], 3).ball(41, 6, 6, 5, R.wood, 0.3);
  return finish(p.done(), 0.12);
}
/** Blatna ploha preko tla; ponavlja se vodoravno. */
function mudSheet() { return new Px(48, 10).each((x, y) => (y > 7 - (hash(x, 3) > 0.6 ? 2 : 0) ? null : y === 0 && smooth((x / 48) * 8, 2, 8) > 0.55 ? null : pick(MUD, 2.6 - y * 0.25 + (Math.hypot(((x % 24) - 9) / 6, (y - 3) / 1.6) < 1 ? 1.6 : 0) + dither(x, y) * 0.7))).done(); }
/** Mosna daska; ponavlja se vodoravno. */
function bridgeDeck() { return new Px(24, 12).each((x, y) => (y < 6 ? pick(R.wood, 3.8 - y * 0.35 - (x % 8 === 0 ? 1.6 : 0) + (hash(Math.floor(x / 8), y) - 0.5) * 0.5) : y < 9 ? pick(R.wood, 1.6 - (x % 24 < 3 ? 1 : 0)) : x % 12 < 3 ? R.wood[1] : null)).done(); }
function bridgePost() { const p = new Px(16, 74); return finish(p.rect(4, 6, 8, 68, (x, y) => pick(R.stone, 3.4 - (x - 4) * 0.25 - (y % 11 === 0 ? 1.2 : 0) + (hash(x, Math.floor(y / 11)) - 0.5) * 0.7)).rect(1, 2, 14, 5, R.stone[4]).ball(8, 2, 4, 3, R.stone, 0.2).done(), 0.1); }
/** Barikada od kola, vreća i kolaca; sve je tanja što više udaraca primi. */
function barricade(hp: number) {
  const p = new Px(66, 60), sack = (x: number, y: number) => p.ball(x, y, 9, 6.5, ['#6a5040', '#a08060', '#d0b080', '#f0dcb0'], 0.5).rect(x - 1, y - 5, 2, 9, '#a08060');
  if (hp > 1) for (const x of [12, 30, 48]) sack(x, 53);
  if (hp > 2) for (const x of [21, 40]) sack(x, 43);
  if (hp > 3) sack(31, 33);
  for (let i = 0; i < hp; i++) { const x = 6 + i * 13; p.line(x, 58, x + 7, 14 + (i % 2) * 6, R.wood[2], 4).line(x + 1, 57, x + 7, 15 + (i % 2) * 6, R.wood[4]); }
  if (hp > 2) p.rect(4, 36, 56, 5, (x, y) => pick(R.wood, 3.6 - (y - 36) * 0.4 - (x % 15 === 0 ? 1.2 : 0)));
  if (hp > 4) p.line(56, 40, 56, 2, R.wood[3], 2).poly([[58, 3], [66, 7], [58, 13]], R.red, () => 0.75);
  return finish(p.rect(2, 57, 60, 3, R.wood[1]).done(), 0.12);
}
/** Zvučni val iz roga. */
function soundWave() { const p = new Px(16, 22); for (const [r, c] of [[10, '#ffe07a'], [6, '#fff7c8'], [2.5, '#ffffff']] as [number, string][]) for (let i = 0; i < 40; i++) { const a = (i / 39 - 0.5) * 2.5; p.set(3 + Math.cos(a) * r, 11 + Math.sin(a) * r, c).set(4 + Math.cos(a) * r, 11 + Math.sin(a) * r, c); } return finish(p.done(), 0); }
/** Zapovjedna galija: pramac s ovnom, paluba, jarbol i jedro s orlom. */
function galley(down: boolean) {
  const p = new Px(156, 138), H = 138;
  p.rect(92, 4, 6, 88, (x, y) => pick(R.wood, 3.4 - (x - 92) * 0.5 - (y % 26 < 2 ? 1 : 0))).rect(58, 12, 80, 4, R.wood[3]);
  p.poly([[62, 16], [134, 16], [128, down ? 38 : 58], [68, down ? 38 : 58]], R.red, (x, y) => 0.85 - (x - 62) * 0.004 - (Math.floor((x - 62) / 12) % 2 ? 0.28 : 0) + Math.sin(y * 0.2) * 0.05);
  if (!down) p.poly([[84, 28], [98, 36], [112, 28], [106, 42], [98, 50], [90, 42]], R.gold, () => 0.9);
  p.each((x, y) => { const front = 34 - (y - 78) * 0.42 + Math.max(0, 90 - y) * 0.6; return y < 78 || x < front || p.has(x, y) && y < 78 ? null : pick(R.wood, 3.5 - (y - 78) * 0.032 - ((y - 78) % 10 === 9 ? 1.3 : 0) - (x % 37 === 0 && y % 20 < 10 ? 0.9 : 0) + (hash(Math.floor(x / 9), Math.floor(y / 10)) - 0.5) * 0.5); });
  p.rect(34, 74, 122, 5, (x, y) => pick(R.gold, 2.8 - (y - 74) * 0.5 - (x % 16 < 2 ? 1 : 0)));
  // Oko na pramcu i brončani ovan.
  p.ball(36, 96, 9, 6.5, R.cloth, 0.2).ball(36, 96, 4, 4, ['#1c1a30'], 0).ball(35, 94, 1.4, 1.4, ['#ffffff'], 0);
  p.poly([[20, 114], [0, 121], [18, 129], [30, 126], [30, 114]], ['#6b3a34', '#a8652f', '#dc9a3e', '#ffd36a'], (_x, y) => 1 - (y - 112) * 0.045);
  for (const x of [62, 86, 110, 134]) p.rect(x, 108, 8, 7, '#241828').line(x + 3, 112, x - 14, H - 2, R.wood[4], 2);
  return lit(p, 0.12);
}
function hullShield() { const p = new Px(28, 28); return finish(p.ball(14, 14, 12.5, 12.5, R.gold, 0.2).ball(14, 14, 10, 10, R.red, 0.4).line(14, 5, 14, 23, R.gold[3], 2).line(5, 14, 23, 14, R.gold[3], 2).ball(14, 14, 3.6, 3.6, R.gold, 0.1).done(), 0.15); }

export function defenseProps(): Record<string, () => HTMLCanvasElement> {
  return {
    'jesen-0': () => autumnTree(3, AUTUMN[0]), 'jesen-1': () => autumnTree(8, AUTUMN[1]), plast: () => haystack(), strasilo: () => scarecrow(), 'sator-rim': () => tent(),
    lopta: () => ball(), balvan: () => log(), kupus: () => cabbage(), 'naprava-balvani-1': () => logRack(true), 'naprava-balvani-0': () => logRack(false), 'naprava-kupus-1': () => cabbageThrower(true), 'naprava-kupus-0': () => cabbageThrower(false),
    'blato-ploha': () => mudSheet(), 'most-daska': () => bridgeDeck(), 'most-stup': () => bridgePost(), zvuk: () => soundWave(), galija: () => galley(false), 'galija-stoji': () => galley(true), 'stit-galija': () => hullShield(),
    ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`barikada-${n}`, () => barricade(n)])),
  };
}
