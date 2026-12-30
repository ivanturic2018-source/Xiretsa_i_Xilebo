import type { Palette } from '../config/theme';
import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

const W = 384, H = 190;
const wrap = (x: number) => ((Math.round(x) % W) + W) % W;
const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);
const MARBLE: Ramp = ['#5c6490', '#93a0c0', '#c6cede', '#ecebec', '#fffdf4'];
const OLIVE: Ramp = ['#2c4448', '#44645a', '#6a8a6c', '#98b088', '#ccd8b0'];
const POT: Ramp = ['#4a1c2a', '#8a3a34', '#c8643c', '#ec9450', '#ffc684'];
const GOLD: Ramp = ['#7d4a2a', '#b87a32', '#e8b13c', '#ffe07a', '#fff7c8'];
const JELLY: Ramp = ['#a03c78', '#dc6498', '#fc98b4', '#ffd4dc'];

// ---------- pozadina ----------

/** Hram u daljini: stupovi, greda i zabat. */
function farTemple(p: Px, cx: number, foot: number, w: number, h: number, ramp: Ramp) {
  for (let y = 0; y < h; y++) for (let x = -w / 2; x < w / 2; x++) {
    const k = x + w / 2, open = k % 7 >= 4;
    p.set(wrap(cx + x), foot - h + y, pick(ramp, y < 4 || y > h - 3 ? 3 : open ? 0.4 : k % 7 < 1.5 ? 3 : 2));
  }
  for (let y = 0; y < 9; y++) for (let x = -y * (w / 17) - 1; x <= y * (w / 17) + 1; x++) p.set(wrap(cx + x), foot - h - 9 + y, pick(ramp, x < 0 ? 3 : 2));
}
/** Modro more s otocima i bijelim hramom na najvišem. */
export function paintIslands(c: Palette) {
  const p = new Px(W, H);
  p.each((x, y) => (y < 66 ? null : pick(c.water, 3 - (y - 66) * 0.024 + (smooth((x / W) * 24, Math.floor((y - 66) / (1 + (y - 66) * 0.05)), 24) > 0.76 ? 1.4 : 0) + dither(x, y) * 0.6)));
  for (const [cx, w, h] of [[60, 62, 34], [178, 34, 16], [268, 76, 42], [352, 26, 12]]) for (let x = -w; x <= w; x++) {
    const top = 68 - (1 - (Math.abs(x) / w) ** 1.7) * h * (0.8 + smooth(x / 9, cx) * 0.4);
    for (let y = Math.round(top); y < 70; y++) p.set(wrap(cx + x), y, pick(c.mountains, 2.4 - (x / w) * 0.9 - (y - top) * 0.05 + (smooth(x / 4, y) - 0.5) + dither(x, y) * 0.4));
  }
  farTemple(p, 268, 30, 34, 13, [c.mountains[1], c.mountains[2], c.mountains[3], '#fffaf0']);
  return p.done();
}
/** Brežuljak s velikim hramom iznad grada. */
export function paintAcropolis(c: Palette) {
  const p = new Px(W, H), hill = (x: number) => 104 - smooth((x / W) * 5, 13, 5) * 26 - Math.max(0, 1 - Math.abs(x - 200) / 92) ** 0.55 * 46;
  p.each((x, y) => (y < hill(x) ? null : pick(c.mountains, 2.2 - (y - hill(x)) * 0.012 + (smooth(x / 6, Math.floor(y / 5)) - 0.5) * 1.1 + dither(x, y) * 0.4)));
  farTemple(p, 200, Math.round(hill(200)) + 3, 78, 25, [c.mountains[0], c.mountains[2], c.mountains[3], '#fffaf0']);
  farTemple(p, 84, Math.round(hill(84)) + 2, 28, 12, [c.mountains[0], c.mountains[2], c.mountains[3], '#fffaf0']);
  return p.done();
}
/** Gledalište: kameni redovi puni sitnih gledatelja. */
/** Puno gledalište; u svakoj od dvije sličice druga polovica gledatelja digne ruke. */
export function paintStands(colors: string[], crowd: string[], cheer: 0 | 1 = 0) {
  return new Px(W, H).each((x, y) => {
    const top = 30 + Math.sin((x / W) * Math.PI * 2) * 5;
    if (y < top) return null;
    const row = Math.floor((y - top) / 9), in9 = (y - top) % 9, seat = Math.floor((x + row * 3) / 6), kx = (x + row * 3) % 6;
    if ((x % 96) < 5) return colors[in9 < 2 ? 2 : 1];
    const who = hash(seat, row + 5);
    if (who > 0.3 && row > 0 && row < 9) {
      if (in9 < 4 && (kx === 0 || kx === 5) && (Math.floor(who * 1000) % 2) === cheer) return '#e8b088';
      if (in9 < 3 && kx > 1 && kx < 4) return in9 === 0 ? '#5a3a34' : '#e8b088';
      if (in9 >= 3 && in9 < 7 && kx > 0 && kx < 5) return crowd[Math.floor(who * 97) % crowd.length];
    }
    return pick(colors, (in9 > 6 ? 2.4 : 0.9) - row * 0.05 + dither(x, y) * 0.4);
  }).done();
}
/** Terase s maslinama. */
export function paintGroves(colors: string[], seed: number) {
  const p = new Px(W, H), ground = (x: number) => 62 - smooth((x / W) * 4, seed, 4) * 22;
  p.each((x, y) => (y < ground(x) ? null : pick([colors[1], colors[0], colors[1], colors[3]], (y - ground(x)) / 22 + (Math.round(y - ground(x)) % 13 === 0 ? 1.4 : 0) + dither(x, y) * 0.6)));
  for (let i = 0; i < 24; i++) {
    const cx = ((i + hash(i, seed) * 0.8) / 24) * W, foot = ground(wrap(cx)) + 5, r = 7 + hash(i, seed + 1) * 6;
    for (let y = 0; y < 9; y++) p.set(wrap(cx + Math.sin(y) * 0.8), foot - y, colors[0]);
    for (let y = -r; y <= r; y++) for (let x = -r * 1.4; x <= r * 1.4; x++) if (Math.hypot(x / 1.4, y) < r - hash(Math.round(x + cx), Math.round(y)) * 2.6) p.set(wrap(cx + x), foot - 8 - r * 0.6 + y, pick(colors.slice(0, 3), 1.2 - (x + y) / r * 0.6 + (hash(Math.round(x + cx) * 3, Math.round(y)) - 0.5)));
  }
  return p.done();
}

// ---------- predmeti ----------

function oliveTree(seed: number) {
  const p = new Px(98, 96);
  for (let y = 40; y < 96; y++) { const cx = 49 + Math.sin(y * 0.11 + seed) * 5, half = 4.5 + ((y - 40) / 56) ** 3 * 7; for (let x = -Math.round(half); x <= half; x++) p.set(cx + x, y, pick(R.wood, 3.4 - (x / half) * 1.1 - ((y + x * 2 + seed) % 9 < 2 ? 1 : 0))); }
  p.line(49, 58, 26, 34, R.wood[2], 4).line(50, 54, 74, 32, R.wood[2], 4);
  for (let i = 0; i < 17; i++) { const a = hash(i, seed) * 6.28, q = Math.sqrt(hash(i, seed + 2)); p.ball(49 + Math.cos(a) * q * 34, 27 + Math.sin(a) * q * 15, 13, 9.5, OLIVE, 2.3); }
  for (let i = 0; i < 26; i++) { const x = 14 + hash(i, seed + 5) * 70, y = 14 + hash(i, seed + 6) * 28; if (p.has(x, y)) p.rect(Math.round(x), Math.round(y), 2, 2, i % 3 ? '#3c3458' : '#7c8c3c'); }
  return lit(p, 0.12);
}
/** Cijeli dorski stup s kapitelom. */
function doric() {
  const p = new Px(40, 122);
  p.rect(3, 0, 34, 6, (x, y) => pick(MARBLE, 4 - y * 0.3 - x * 0.02)).rect(7, 6, 26, 5, (x) => pick(MARBLE, 3.4 - (x - 7) * 0.07));
  for (let y = 11; y < 114; y++) { const half = 9.4 + (y - 11) * 0.022; for (let x = -Math.round(half); x <= half; x++) p.set(20 + x, y, pick(MARBLE, 3.3 - (x / half) * 1.1 - ((x + 40) % 4 === 0 ? 1 : 0) + dither(x + 40, y) * 0.3)); }
  p.rect(5, 114, 30, 8, (x, y) => pick(MARBLE, 3.8 - (y - 114) * 0.25 - x * 0.02));
  return lit(p, 0.1);
}
/** Mali hram s crvenim krovom. */
function temple() {
  const p = new Px(136, 98);
  p.rect(14, 38, 108, 52, (x, y) => pick(['#3c4470', '#545c88', '#747ca4'], 1.2 - (y - 38) * 0.012 + dither(x, y) * 0.5));
  p.rect(58, 52, 20, 38, (x) => pick(R.wood, 2.6 - (x % 5 === 0 ? 1 : 0)));
  for (let i = 0; i < 6; i++) p.rect(14 + i * 19, 36, 13, 54, (x, y) => pick(MARBLE, 3.9 - ((x - 14) % 19) * 0.16 - (((x - 14) % 19) % 4 === 3 ? 0.9 : 0) - (y > 86 ? 0.6 : 0)));
  p.rect(8, 28, 120, 8, (x, y) => pick(MARBLE, 3.8 - (y - 28) * 0.2 - (x % 12 < 2 ? 0.9 : 0)));
  for (let y = 0; y < 27; y++) for (let x = Math.round(68 - y * 2.35); x <= 68 + y * 2.35; x++) p.set(x, y + 1, Math.abs(x - 68) > y * 2.35 - 6 || y > 24 ? pick(POT, 3 - (x > 68 ? 0.8 : 0) - (x % 6 < 1 ? 1 : 0)) : pick(MARBLE, 3 - (x - 68) * 0.02 + dither(x, y) * 0.3));
  p.ball(68, 17, 6, 5.5, GOLD, 0.2);
  return lit(p.rect(4, 90, 128, 8, (x, y) => pick(MARBLE, y === 90 || y === 94 ? 4 : 2.6 - x * 0.004)), 0.08);
}
/** Oslikana vaza: crni trkači na crvenoj glini. */
function vase() {
  const p = new Px(26, 38), half = (y: number) => (y < 3 ? 6 : y < 9 ? 4 : y < 33 ? 4 + Math.sin(((y - 9) / 24) * Math.PI * 0.92) * 7.4 : 5.4);
  p.each((x, y) => { const h = half(y); if (Math.abs(x - 12.5) > h) return null; return y === 16 || y === 25 || y < 2 || y > 34 ? '#2b2036' : pick(POT, 3.4 - ((x - 12.5) / h) * 1.2 + dither(x, y) * 0.3); });
  for (const cx of [8, 15]) p.rect(cx, 18, 2, 2, '#2b2036').rect(cx, 20, 2, 2, '#2b2036').set(cx - 1, 23, '#2b2036').set(cx, 22, '#2b2036').set(cx + 2, 22, '#2b2036').set(cx + 3, 23, '#2b2036');
  return lit(p.line(8, 4, 3, 8, POT[2], 2).line(3, 8, 6, 14, POT[2], 2).line(16, 4, 21, 8, POT[1], 2).line(21, 8, 18, 14, POT[1], 2), 0.12);
}
/** Kip bacača diska. */
function athlete() {
  const p = new Px(62, 98), m = (v: number) => (x: number, y: number) => pick(MARBLE, v - (x - 20) * 0.03 + dither(x, y) * 0.4);
  p.rect(12, 76, 38, 22, m(3.4)).rect(9, 74, 44, 4, m(4)).rect(18, 84, 26, 2, MARBLE[1]);
  p.line(29, 52, 21, 63, MARBLE[3], 7).line(21, 63, 25, 72, MARBLE[2], 5).line(33, 52, 39, 62, MARBLE[2], 7).line(39, 62, 33, 72, MARBLE[1], 5);
  p.poly([[20, 27], [38, 25], [38, 54], [27, 56]], MARBLE, (x, y) => 0.95 - (x - 20) * 0.02 - ((y - 25) % 9 === 0 ? 0.15 : 0));
  p.ball(35, 17, 6.5, 7.5, MARBLE, 0.3).line(22, 29, 8, 20, MARBLE[3], 5).line(37, 29, 44, 45, MARBLE[2], 5);
  return lit(p.ball(6, 16, 6.5, 6.5, MARBLE, 0.2).ball(6, 16, 2.5, 2.5, MARBLE, 0.1), 0.1);
}
/** Postolje pobjednika s lovorovim vijencem. */
function podium() {
  const p = new Px(84, 60);
  p.rect(0, 40, 28, 20, (x, y) => pick(MARBLE, 3.4 - (y - 40) * 0.05 - x * 0.02)).rect(56, 46, 28, 14, (_x, y) => pick(MARBLE, 2.8 - (y - 46) * 0.05)).rect(28, 28, 28, 32, (x, y) => pick(MARBLE, 3.9 - (y - 28) * 0.04 - (x - 28) * 0.02));
  p.rect(40, 36, 4, 14, GOLD[1]).rect(38, 38, 3, 3, GOLD[1]);
  for (let i = 0; i < 15; i++) { const a = (i / 14) * 5.1 + 2.2; p.ball(42 + Math.cos(a) * 11, 14 + Math.sin(a) * 11, 3.6, 2.4, i % 3 ? R.leaf.slice(2) : GOLD, 0.6); }
  return lit(p, 0.12);
}
/** Odskočna daska; vruća svijetli kad udari bubanj. */
function board(hot: boolean) {
  const p = new Px(52, 12);
  p.rect(1, 1, 48, 5, (x, y) => (hot ? pick(GOLD, 4 - (y - 1) * 0.5 - (x % 12 === 0 ? 1 : 0)) : pick(R.wood, 3.7 - (y - 1) * 0.5 - (x % 12 === 0 ? 1.2 : 0)))).rect(4, 6, 5, 6, R.wood[1]).rect(41, 6, 5, 6, R.wood[1]);
  return finish(p.done(), 0.15);
}
function drum(hot: boolean) {
  const p = new Px(38, 40);
  p.each((x, y) => { const e = Math.sqrt(Math.max(0, 1 - ((x - 18.5) / 17) ** 2)); return y < 9 - e * 5 || y > 30 + e * 6 || !e ? null : y < 9 + e * 5 ? (hot ? pick(GOLD, 3.6) : pick(R.cloth, 2.8 - x * 0.02)) : pick(R.red, 3 - x * 0.06 - ((x + y) % 9 < 2 || (x - y + 60) % 9 < 2 ? -1 : 0)); });
  return finish(p.done(), 0.12);
}
function disk() { const p = new Px(28, 28); return finish(p.ball(14, 14, 12, 12, GOLD, 0.4).ball(14, 14, 8.5, 8.5, ['#b87a32', '#dc9c38', '#f4c454'], 0.3).ball(14, 14, 3, 3, GOLD, 0.1).done(), 0.15); }
function diskFlat() { const p = new Px(28, 11); return finish(p.ball(14, 5.5, 13, 4.6, GOLD, 0.4).ball(14, 4.6, 5, 1.6, ['#b87a32', '#e8b13c'], 0.2).done(), 0.15); }
/** Kameni stalak za disk. */
function stand() { const p = new Px(24, 22); return finish(p.rect(2, 0, 20, 4, (x) => pick(MARBLE, 4 - x * 0.05)).rect(5, 4, 14, 14, (x) => pick(MARBLE, 3.3 - x * 0.09 - (x % 4 === 0 ? 0.8 : 0))).rect(1, 18, 22, 4, MARBLE[2]).done(), 0.12); }
/** Meta od pletene slame; pogođena se rascijepi. */
function target(hit: boolean) {
  const p = new Px(24, 34);
  p.each((x, y) => { const d = Math.hypot((x - 11.5) / 11, (y - 16.5) / 16); return d > 1 ? null : hit && Math.abs(x - 11.5 - Math.sin(y * 0.9) * 2.4) < 1.6 ? null : pick(d < 0.28 ? R.gold : d < 0.62 ? R.red : R.cloth, (d < 0.28 ? 2.6 : 2.3) - (x - 11) * 0.05 - (hit ? 1.1 : 0) + dither(x, y) * 0.5); });
  return finish(p.done(), 0.1);
}
function jelly(open: boolean) {
  const p = new Px(28, 32), w = open ? 12 : 10;
  for (let y = 0; y < 14; y++) for (let x = -w; x <= w; x++) if (Math.hypot(x / w, (y - 13) / 12) <= 1) p.set(14 + x, y + 1, pick(JELLY, 2.8 - (x + y) * 0.09 + dither(x + 14, y) * 0.5));
  for (let i = 0; i < 5; i++) for (let y = 0; y < 14 - (i % 2) * 4; y++) p.set(5 + i * 4.4 + Math.sin(y * 0.6 + i + (open ? 0 : 2)) * 1.6, 15 + y, JELLY[i % 2 ? 1 : 2]).set(6 + i * 4.4 + Math.sin(y * 0.6 + i + (open ? 0 : 2)) * 1.6, 15 + y, JELLY[1]);
  return finish(p.rect(9, 9, 2, 3, '#1c1a30').rect(17, 9, 2, 3, '#1c1a30').done(), 0.15);
}
/** Voda bazena i njezina površina; ponavljaju se vodoravno. */
function poolWater() { return new Px(64, 128).each((x, y) => pick(['#1f7ca8', '#2c98bc', '#4cb8cc', '#84dcdc'], 2.3 - y * 0.018 + (smooth((x / 64) * 8, Math.floor((y + x * 0.2) / 6), 8) > 0.74 ? 1 : 0) + dither(x, y) * 0.5)).done(); }
function poolTop() { return new Px(48, 7).each((x, y) => { const s = 1.5 + Math.sin((x / 48) * Math.PI * 4) * 1.3; return y < s ? null : y < s + 1.6 ? '#f0fffc' : y < s + 3.4 ? '#a4ecec' : null; }).done(); }
function laneRope() { return new Px(48, 5).each((x, y) => (y === 2 ? '#fff4d8' : x % 24 < 9 && Math.hypot((x % 24) - 4, (y - 2) * 1.8) < 4.6 ? (x < 24 ? '#e2553a' : '#fff4d8') : null)).done(); }
function oilPuddle() { const p = new Px(52, 10); return p.each((x, y) => { const d = Math.hypot((x - 25.5) / 25, (y - 5) / 4.6); return d > 1 - smooth(x / 5, 3) * 0.2 ? null : pick(['#4c5c20', '#7c8c2c', '#b4bc3c', '#ecec8c'], 1.6 - d + (Math.hypot(x - 18, (y - 3) * 2.4) < 6 ? 1.6 : 0) + dither(x, y) * 0.4); }).done(); }

export function greeceProps(): Record<string, () => HTMLCanvasElement> {
  return {
    'maslina-0': () => oliveTree(2), 'maslina-1': () => oliveTree(9), 'stup-dorski': () => doric(), hramic: () => temple(), vaza: () => vase(), 'kip-atletika': () => athlete(), postolje_pobjede: () => podium(),
    'daska-0': () => board(false), 'daska-1': () => board(true), 'bubanj-0': () => drum(false), 'bubanj-1': () => drum(true), disk: () => disk(), 'disk-let': () => diskFlat(), 'disk-stalak': () => stand(), 'cilj-0': () => target(false), 'cilj-1': () => target(true),
    'meduza-0': () => jelly(false), 'meduza-1': () => jelly(true), 'bazen-voda': () => poolWater(), 'bazen-vrh': () => poolTop(), 'bazen-uze': () => laneRope(), 'lokva-ulja': () => oilPuddle(),
  };
}
