import { R } from './palette';
import { Px, dither, finish, hash, pick, smooth, type Ramp } from './px';

const lit = (p: Px, rim = 0.2) => finish(p.done(), rim, false);
const GOLD: Ramp = ['#5a3030', '#8f5a34', '#c98f3c', '#f0c050', '#fff0a0'];
const LAPIS: Ramp = ['#141c4a', '#1f3478', '#2f5cac', '#5c94d8'];
const SANDY: Ramp = ['#4a3444', '#7a5a58', '#b08a6c', '#dcb888', '#f8e0b0'];

function torch() {
  const p = new Px(24, 44);
  p.poly([[7, 16], [17, 16], [14, 24], [10, 24]], GOLD, (x) => 0.9 - (x - 7) * 0.06).rect(10, 24, 4, 20, (x, y) => pick(R.wood, 3 - (x - 10) * 0.6 - (y % 8 === 0 ? 1 : 0))).rect(6, 14, 12, 3, GOLD[3]);
  return finish(p.rect(8, 11, 8, 3, '#3a2430').done(), 0.1);
}
/** Brončano zrcalo na stalku; zrcaljenjem slike dobije se drugi nagib. */
function mirror() {
  const p = new Px(30, 30);
  p.poly([[3, 23], [22, 3], [27, 8], [8, 28]], ['#4a7a94', '#8cc4d8', '#d4f4fa', '#ffffff'], (x, y) => 0.45 + ((x + y) % 11 < 4 ? 0.45 : 0) + dither(x, y) * 0.1);
  for (const [a, b, c, d] of [[2, 24, 22, 3], [8, 29, 28, 8]]) p.line(a, b, c, d, GOLD[2], 2);
  return finish(p.ball(4, 26, 3.4, 3.4, GOLD, 0.2).ball(25, 5, 3.4, 3.4, GOLD, 0.2).done(), 0.1);
}
function source() {
  const p = new Px(30, 34);
  p.rect(8, 22, 14, 12, (x, y) => pick(SANDY, 3.4 - (x - 8) * 0.14 - (y > 31 ? 1 : 0))).ball(15, 13, 12, 12, GOLD, 0.4).ball(15, 13, 8, 8, ['#ffb84f', '#ffe58a', '#fffbe0'], 0.3);
  return finish(p.rect(23, 9, 7, 8, GOLD[2]).rect(26, 11, 4, 4, '#fffbe0').done(), 0.1);
}
function crystal(on: boolean) {
  const p = new Px(28, 36), ramp = on ? ['#2f8a86', '#5fd8c0', '#b8fff0', '#ffffff'] : ['#1f3050', '#33507a', '#5a7ca4', '#8caccc'];
  p.poly([[14, 1], [24, 11], [20, 27], [8, 27], [4, 11]], ramp, (x, y) => (x < 14 ? 0.85 : 0.35) + (y < 12 ? 0.15 : 0)).line(14, 2, 14, 27, ramp[3]);
  return finish(p.rect(5, 27, 18, 8, (x, y) => pick(GOLD, 3 - (y - 27) * 0.3 - (x - 5) * 0.05)).done(), 0.15);
}
/** Kip glave iz čijih usta lete strelice. */
function shooter() {
  const p = new Px(34, 58);
  p.poly([[4, 58], [2, 20], [9, 4], [27, 4], [32, 20], [30, 58]], LAPIS, (x, y) => 0.8 - (x - 2) * 0.012 - (y % 7 < 2 ? 0.35 : 0));
  p.ball(16, 22, 11, 14, GOLD, 0.4).rect(7, 17, 7, 3, '#1c1a30').rect(17, 17, 7, 3, '#1c1a30').rect(9, 18, 2, 1, '#8ff0c8').rect(19, 18, 2, 1, '#8ff0c8');
  p.rect(6, 34, 20, 24, (x, y) => pick(SANDY, 3.2 - (x - 6) * 0.08 - (y % 9 === 0 ? 1 : 0))).ball(9, 47, 6.5, 6, ['#1c1a30', '#2b2440'], 0.2);
  return lit(p, 0.15);
}
function dart() { const p = new Px(20, 7); return finish(p.rect(5, 3, 12, 1, R.wood[4]).poly([[6, 0], [6, 7], [0, 3.5]], R.steel, () => 0.9).rect(16, 1, 3, 2, R.red[2]).rect(16, 4, 3, 2, R.red[2]).done(), 0); }
function spikes() {
  const p = new Px(34, 20);
  for (let i = 0; i < 5; i++) p.poly([[1 + i * 6.6, 20], [4.3 + i * 6.6, 1], [7.6 + i * 6.6, 20]], R.steel, (x) => 0.95 - (x - i * 6.6) * 0.09);
  return finish(p.done(), 0.2);
}
/** Kamena kugla za bijeg kroz hodnik. */
function boulder() {
  const p = new Px(72, 72);
  p.ball(36, 36, 34, 34, SANDY, 0.9);
  for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) if (p.has(x, y) && smooth(x / 7, Math.floor(y / 6)) > 0.8) p.set(x, y, SANDY[1]);
  p.line(20, 14, 34, 26, SANDY[0], 2).line(34, 26, 30, 44, SANDY[0], 2).line(52, 40, 44, 58, SANDY[0], 2).ball(48, 24, 6, 6, LAPIS, 0.3).ball(48, 24, 2.4, 2.4, GOLD, 0.2);
  return finish(p.done(), 0.2);
}
function sarcophagus() {
  const p = new Px(40, 84);
  p.poly([[8, 84], [3, 34], [10, 6], [20, 1], [30, 6], [37, 34], [32, 84]], GOLD, (x, y) => 0.92 - (x - 3) * 0.02 - (y % 9 === 0 && y > 36 ? 0.4 : 0));
  p.poly([[9, 30], [11, 8], [20, 3], [29, 8], [31, 30], [26, 34], [14, 34]], LAPIS, (_x, y) => (y % 5 < 2 ? 0.9 : 0.3)).ball(20, 19, 7, 9, GOLD, 0.3).rect(15, 17, 4, 2, '#1c1a30').rect(22, 17, 4, 2, '#1c1a30').rect(17, 24, 6, 1, '#8f5a34');
  p.line(10, 46, 30, 54, LAPIS[2], 2).line(30, 46, 10, 54, LAPIS[2], 2).rect(17, 62, 6, 8, '#2f8a86');
  return lit(p);
}
/** Lav-čuvar na postolju. */
function guardian() {
  const p = new Px(66, 60);
  p.rect(2, 46, 62, 14, (x, y) => pick(SANDY, (y < 49 ? 4 : 2.9) - (x - 2) * 0.012 - (x % 15 === 0 ? 1 : 0)));
  p.ball(34, 38, 26, 9, SANDY, 0.5, 46).rect(8, 39, 16, 7, SANDY[3]).ball(18, 20, 12, 13, LAPIS, 0.4).ball(16, 21, 8, 9, SANDY, 0.4).rect(10, 19, 3, 2, '#1c1a30').rect(17, 19, 3, 2, '#1c1a30').rect(8, 30, 5, 6, GOLD[3]);
  return lit(p.line(58, 38, 62, 28, SANDY[2], 3), 0.2);
}
function lotusColumn() {
  const p = new Px(40, 128);
  p.rect(10, 18, 20, 104, (x, y) => pick(SANDY, 3.6 - (x - 10) * 0.13 - (x % 5 === 0 ? 0.7 : 0) - (y % 34 < 3 ? -0.5 : 0) + (hash(x, Math.floor(y / 8)) - 0.5) * 0.5));
  for (const y of [40, 44, 92, 96]) p.rect(9, y, 22, 2, y % 8 ? LAPIS[2] : GOLD[3]);
  p.poly([[2, 4], [38, 4], [30, 20], [10, 20]], LAPIS, (x) => (Math.floor(x / 5) % 2 ? 0.9 : 0.4)).rect(0, 0, 40, 5, (x) => pick(GOLD, 3.4 - x * 0.04)).rect(6, 120, 28, 8, (_x, y) => pick(SANDY, 3.6 - (y - 120) * 0.25));
  return lit(p);
}
function pile() {
  const p = new Px(42, 18), w: Ramp = ['#8a7658', '#b8a684', '#dccca4', '#f4ead0'];
  for (let i = 0; i < 9; i++) p.ball(6 + i * 3.8, 13 - Math.sin((i / 8) * 3.14) * 5, 5, 3.4, w, 0.8, 17);
  return finish(p.rect(16, 8, 3, 2, '#8ff0c8').rect(22, 8, 3, 2, '#8ff0c8').done(), 0.1);
}
/** Skela koju junaci brane; manje je cijela što je više udaraca primila. */
function site(hp: number) {
  const p = new Px(60, 60), beam = (a: number, b: number, c: number, d: number) => p.line(a, b, c, d, R.wood[1], 4).line(a + 1, b, c + 1, d, R.wood[3], 2);
  p.rect(12, 26, 34, 34, (x, y) => (hp < 3 && y < 38 && hash(Math.floor(x / 6), Math.floor(y / 6)) > 0.4 ? null : pick(SANDY, 3.4 - (x - 12) * 0.02 - (y % 9 === 8 || (x + (Math.floor(y / 9) % 2) * 6) % 12 === 0 ? 1.2 : 0))));
  beam(3, 59, 3, 4); beam(53, 59, 53, hp < 4 ? 22 : 4); beam(3, 20, 53, hp < 5 ? 26 : 20); beam(3, 40, 53, 40);
  if (hp > 2) beam(3, 58, 53, 22);
  if (hp > 3) p.rect(0, 2, 60, 4, (x) => pick(R.wood, 3.6 - (x % 13 === 0 ? 1.4 : 0)));
  return finish(p.rect(24, 10, 12, 9, R.red[2]).done(), 0.12);
}
/** Opsadna tvrđava na kotačima: kula s topovskim otvorom i ovnom. */
function fortress(tired: boolean) {
  const p = new Px(122, 124), wood = (x: number, y: number) => pick(R.wood, 3 - (x % 11 === 0 ? 1.5 : 0) - (y % 30 < 3 ? 1.1 : 0) - x * 0.006 + (hash(Math.floor(x / 11), Math.floor(y / 15)) - 0.5) * 0.9);
  p.rect(20, 22, 84, 84, wood);
  for (const y of [22, 52, 82, 103]) p.rect(16, y, 92, 5, (x) => pick(R.iron, 2.8 - (x % 13 < 2 ? -1 : 0)));
  for (let i = 0; i < 6; i++) p.rect(16 + i * 16, 8, 11, 14, (x, y) => pick(R.wood, 3.4 - (y - 8) * 0.06 - ((x - 16) % 16 === 10 ? 1.2 : 0)));
  p.ball(44, 44, 13, 12, R.iron, 0.3).ball(44, 44, 8.5, 8, tired ? ['#3a2430', '#5c3a3c'] : ['#8a2339', '#e0603f', '#ffd84f'], 0.5);
  p.rect(4, 36, 34, 15, (_x, y) => pick(GOLD, 3.6 - (y - 36) * 0.24)).rect(2, 33, 7, 21, GOLD[2]).rect(2, 38, 4, 11, '#1c1a30');
  p.rect(70, 34, 22, 26, (x, y) => pick(R.red, 2.8 - (y - 34) * 0.05 - (x - 70) * 0.02)).rect(70, 34, 22, 3, GOLD[3]).ball(81, 47, 6, 6, GOLD, 0.2);
  p.rect(0, 74, 30, 9, (_x, y) => pick(R.wood, 3.6 - (y - 74) * 0.35)).ball(5, 78, 9, 9, R.iron, 0.3).ball(3, 76, 3, 3, ['#8a90b8'], 0);
  for (const x of tired ? [54, 64] : [52, 63]) p.rect(x, 63, 7, tired ? 3 : 8, tired ? '#ffd84f' : '#ff5a3a');
  for (const cx of [30, 62, 94]) { p.ball(cx, 109, 14.5, 14.5, R.wood, 0.4).ball(cx, 109, 10, 10, R.iron, 0.3).ball(cx, 109, 4, 4, GOLD, 0.2); for (let a = 0; a < 6; a++) p.line(cx, 109, Math.round(cx + Math.cos(a * 1.047) * 9), Math.round(109 + Math.sin(a * 1.047) * 9), R.wood[4]); }
  p.rect(98, 0, 2, 12, R.wood[3]).poly([[100, 0], [118, 4], [100, 9]], R.red, () => 0.8);
  return finish(p.done(), 0.2);
}

export function nightProps(): Record<string, () => HTMLCanvasElement> {
  return {
    baklja: () => torch(), zrcalo: () => mirror(), izvor: () => source(), 'kristal-ne': () => crystal(false), 'kristal-da': () => crystal(true), strijelac: () => shooter(), strelica: () => dart(), siljci: () => spikes(), 'velika-kugla': () => boulder(),
    sarkofag: () => sarcophagus(), 'lav-cuvar': () => guardian(), 'stup-lotos': () => lotusColumn(), 'hrpa-zavoja': () => pile(), 'gradnja-5': () => site(5), 'gradnja-4': () => site(4), 'gradnja-3': () => site(3), 'gradnja-2': () => site(2), 'gradnja-1': () => site(1),
    tvrdjava: () => fortress(false), 'tvrdjava-stoji': () => fortress(true),
  };
}
