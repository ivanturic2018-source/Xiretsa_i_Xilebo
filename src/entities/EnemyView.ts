import { HERO_PIXEL, type EnemyKind } from '../config/balance';
import type { Enemy } from '../systems/enemies';
import { bakeFigure, partPainter } from '../systems/pixel';

/**
 * Neprijatelji se pri pokretanju nacrtaju u gotove sličice, pa u igri ne
 * troše ništa više od obične slike. Crtani su u istom stilu kao junaci.
 */
const FRAME = { w: 206, h: 176, feetX: 90, feetY: 166 };
const SCALE = 0.64;
const WALK = 6;
const frames = new Map<string, HTMLCanvasElement>();

interface Pose { legF: number; legB: number; rot: number; y: number; head: number; armF: number; armB: number; /** Kut koplja; null = bez koplja. */ spear: number | null; shieldX: number; shieldRot: number }
const STAND: Pose = { legF: 0, legB: 0, rot: 0, y: 0, head: 0, armF: 0.15, armB: -0.1, spear: 0.08, shieldX: 30, shieldRot: 0 };
const FORWARD = Math.PI / 2;

function poses(kind: EnemyKind): Record<string, Pose> {
  const list: Record<string, Pose> = {
    windup: { ...STAND, rot: -0.2, head: 0.1, armF: 0.95, armB: -0.6, legF: -0.35, legB: 0.35, spear: FORWARD - 0.08, shieldX: 24, shieldRot: -0.12 },
    strike: { ...STAND, rot: 0.26, head: -0.16, armF: -1.35, armB: 0.8, legF: -0.75, legB: 0.7, spear: FORWARD, shieldX: 40, shieldRot: 0.1 },
    rest: { ...STAND, rot: 0.16, y: 3, head: 0.22, armF: -0.4, spear: 0.5, shieldX: 32, shieldRot: 0.12 },
    hurt: { ...STAND, rot: -0.38, y: -4, head: -0.25, armF: -2.2, armB: 2.3, legF: 0.5, legB: -0.5, spear: null, shieldX: 20, shieldRot: -0.4 },
  };
  if (kind === 'bacac' || kind === 'gusar' || kind === 'viking') {
    list.windup = { ...STAND, rot: -0.3, head: 0.2, armF: 2.5, armB: -1.4, legF: -0.4, legB: 0.4, spear: FORWARD - 0.35 };
    list.strike = { ...STAND, rot: 0.32, head: -0.2, armF: -1.2, armB: 0.9, legF: -0.7, legB: 0.6, spear: null };
  }
  if (kind === 'gladijator') {
    list.windup = { ...STAND, rot: 0.2, y: 10, head: -0.2, armF: 0.9, armB: 0.9, legF: 0.7, legB: -0.7, spear: 0.4 };
    list.strike = { ...STAND, rot: 0.3, y: -4, head: -0.3, armF: -2.5, armB: 1.3, legF: -1, legB: 0.9, spear: -0.3 };
  }
  if (kind === 'grmalj') {
    list.windup = { ...STAND, rot: -0.2, y: -3, head: 0.12, armF: -2.9, armB: -2.7, legF: -0.3, legB: 0.35, spear: -0.35 };
    list.strike = { ...STAND, rot: 0.34, y: 4, head: -0.1, armF: -0.95, armB: -1.1, legF: -0.6, legB: 0.6, spear: 2.15 };
    list.rest = { ...STAND, rot: 0.3, y: 5, head: 0.2, armF: -0.8, armB: -0.6, legF: -0.5, legB: 0.5, spear: 2.1 };
  }
  if (kind === 'hrvac') {
    list.windup = { ...STAND, rot: 0.35, y: 12, head: -0.2, armF: -1.1, armB: -1.3, legF: 0.6, legB: -0.5 };
    list.rest = { ...STAND, rot: -0.12, y: 3, head: 0.35, armF: 0.7, armB: -0.7, legF: 0.3, legB: -0.3 };
  }
  if (kind === 'sjenka') {
    list.windup = { ...STAND, rot: 0.1, y: 9, head: -0.1, armF: -2.7, armB: -0.9, legF: 0.4, legB: -0.5 };
    list.strike = { ...STAND, rot: 0.34, head: -0.25, armF: -1.5, armB: 1.3, legF: -1, legB: 0.9 };
  }
  if (kind === 'trubac') {
    list.windup = { ...STAND, rot: -0.22, head: -0.1, armF: -2.1, armB: -1.9, legF: -0.3, legB: 0.3, spear: 0.5 };
    list.strike = { ...STAND, rot: 0.14, y: -3, head: 0.02, armF: -2.25, armB: -2, legF: -0.5, legB: 0.45, spear: 0.75 };
  }
  if (kind === 'mumija') {
    list.windup = { ...STAND, rot: -0.25, head: 0.2, armF: -2.3, armB: -2.1, legF: -0.3, legB: 0.3 };
    list.strike = { ...STAND, rot: 0.3, head: -0.15, armF: -1.6, armB: -1.45, legF: -0.7, legB: 0.7 };
  }
  for (let i = 0; i < WALK; i++) {
    const c = Math.sin((i / WALK) * Math.PI * 2), moving = kind === 'bacac' ? 0 : 1;
    list[`walk${i}`] = { ...STAND, legF: c * 0.65 * moving, legB: -c * 0.65 * moving, y: moving ? -Math.abs(Math.cos((i / WALK) * Math.PI * 2)) * 4 : c * 1.5, head: c * 0.05, armF: kind === 'mumija' ? -1.35 + c * 0.12 : 0.15 - c * 0.15, armB: kind === 'mumija' ? -1.5 - c * 0.12 : c * 0.4 * moving, spear: 0.08 + c * 0.04 };
  }
  return list;
}

const sizeOf = (kind: EnemyKind) => (kind === 'grmalj' ? 1.22 : kind === 'hrvac' ? 1.06 : 1);
function poseName(e: Enemy) {
  const step = e.kind === 'bacac' ? Math.floor(e.time * 5) % WALK : Math.floor(Math.abs(e.x) / 11) % WALK;
  return e.state === 'down' ? 'hurt' : e.state === 'walk' ? `walk${step}` : e.state === 'pile' ? 'rest' : e.state;
}
/** Priprema sličice samo za vrste koje se pojavljuju u levelu. */
export function bakeEnemies(kinds: Set<EnemyKind>, small: 'skarabej' | 'jazavac' | 'rakun' | 'skorpion' | 'lisica' | 'kornjaca' | 'jez' | 'rakovica' = 'skarabej') {
  critter = small;
  if (kinds.has('skarabej') && !frames.has(`${small}-b-hurt`)) bakeBeetle(small);
  if (kinds.has('katapult') && !frames.has('katapult-b-hurt')) bakeCatapult();
  for (const [kind, shield] of [['legionar', false], ['stitonosa', true], ['stitonosa', false], ['bacac', false], ['gladijator', false], ['grmalj', false], ['gusar', false], ['mumija', false], ['viking', false], ['hrvac', false], ['trubac', false], ['sjenka', false]] as [EnemyKind, boolean][]) {
    if (!kinds.has(kind) || frames.has(`${kind}-${shield ? 's' : 'b'}-hurt`)) continue;
    const look = kind === 'stitonosa' ? 'legionar' : kind, size = sizeOf(kind);
    for (const [name, q] of Object.entries(poses(kind))) {
      frames.set(`${kind}-${shield ? 's' : 'b'}-${name}`, bakeFigure(FRAME.w, FRAME.h, (g) => {
        const part = partPainter(g), unit = (SCALE * size) / HERO_PIXEL;
        g.translate(FRAME.feetX, FRAME.feetY);
        g.scale(unit, unit);
        g.translate(0, -50 + q.y);
        g.rotate(q.rot);
        g.translate(0, 50);
        part(`${look}-ruka`, [17, -92], [14, 8], 1.15, q.armB);
        const leg = kind === 'mumija' ? 'mumija-noga' : 'legionar-noga';
        part(leg, [11, -40], [15, 4], 1.1, q.legB);
        part(leg, [-10, -40], [15, 4], 1.1, q.legF);
        part(`${look}-trup`, [0, -34], kind === 'grmalj' || kind === 'hrvac' ? [kind === 'hrvac' ? 36 : 42, 66] : [36, 66]);
        part(`${look}-glava`, [4, -90], [54, 90], 0.86, q.head);
        // Šaka prednje ruke drži koplje pod vlastitim kutom.
        const hand: [number, number] = [-17 - Math.sin(q.armF) * 36, -92 + Math.cos(q.armF) * 36];
        if (kind === 'mumija' || kind === 'hrvac' || kind === 'sjenka') { /* golim rukama */ }
        else if (q.spear !== null && kind === 'gladijator') part('mac', hand, [13, 60], 1.2, q.spear - q.rot + 0.5);
        else if (q.spear !== null && kind === 'trubac') part('rog', hand, [30, 72], 0.8, q.spear - q.rot);
        else if (q.spear !== null && kind === 'viking') part('sjekira', hand, [29, 60], 1, q.spear - q.rot);
        else if (q.spear !== null && kind === 'grmalj') part('toljaga', hand, [20, 92], 1, q.spear - q.rot);
        else if (q.spear !== null && kind === 'gusar') part('bomba', hand, [30, 52], 0.62, 0);
        else if (q.spear !== null) part('koplje', hand, [9, 92], 1, q.spear - q.rot);
        part(`${look}-ruka`, [-17, -92], [14, 8], 1.15, q.armF);
        if (shield) part('stit', [q.shieldX, -58], [30, 46], 1.05, q.shieldRot);
      }));
    }
  }
}

/** Mali brzi neprijatelj: u Egiptu i Rimu skarabej, u Britaniji jazavac, u Americi rakun. */
let critter = 'skarabej';
function bakeBeetle(name0: string) {
  for (const [name, y, rot] of [['walk0', 0, 0.03], ['walk1', -2, -0.04], ['hurt', 0, 0.3]] as const) {
    frames.set(`${name0}-b-${name}`, bakeFigure(FRAME.w, FRAME.h, (g) => {
      g.translate(FRAME.feetX, FRAME.feetY + y);
      g.rotate(rot);
      g.scale(0.74 / HERO_PIXEL, 0.74 / HERO_PIXEL);
      partPainter(g)(name0, [0, 0], [48, 60]);
    }));
  }
}

/** Katapult: isto postolje, a ruka se napne pa odbaci. */
function bakeCatapult() {
  for (const [name, arm] of [['walk', 0.9], ['windup', 1.35], ['strike', -0.35], ['rest', 0.2], ['hurt', 0.6]] as const) frames.set(`katapult-b-${name}`, bakeFigure(FRAME.w, FRAME.h, (g) => {
    const part = partPainter(g);
    g.translate(FRAME.feetX, FRAME.feetY);
    g.scale(0.92 / HERO_PIXEL, 0.92 / HERO_PIXEL);
    part('katapult-ruka', [8, -46], [20, 112], 0.95, -arm);
    part('katapult-baza', [0, 0], [75, 88]);
  }));
}

/** Oči na crtežu glave (x lijevog i desnog, y); gusar ima povez, pa samo jedno. */
const EYES: Partial<Record<EnemyKind, [number[], number]>> = { gladijator: [[69, 83], 54], grmalj: [[66, 84], 50], gusar: [[64], 54], mumija: [[64, 82], 53], viking: [[64, 81], 53], hrvac: [[64, 81], 53], trubac: [[60, 78], 50], sjenka: [[62, 80], 53] };
const CRITTER_EYES: Record<string, [number, number][]> = { skarabej: [[83, 33]], jazavac: [[80, 29]], rakun: [[73, 28], [87, 28]], skorpion: [[66, 32]], lisica: [[74, 28]], kornjaca: [[86, 33]], jez: [[75, 33]], rakovica: [[54, 12], [71, 14]] };
const poseCache = new Map<EnemyKind, Record<string, Pose>>();
/**
 * Gdje su neprijateljeve oči u ovoj sličici, u jedinicama svijeta od sredine
 * stopala. Prolazi iste pomake i okrete kao i crtež, pa se uvijek poklapa.
 */
export function eyeSpots(e: Enemy): { x: number; y: number }[] {
  if (e.kind === 'katapult' || (e.kind === 'hrvac' && e.state === 'strike')) return [];
  if (e.kind === 'skarabej') {
    const step = Math.floor(Math.abs(e.x) / 9) % 2, [dy, rot] = e.state === 'hurt' ? [0, 0.3] : step ? [-2 * HERO_PIXEL, -0.04] : [0, 0.03];
    return CRITTER_EYES[critter].map(([ex, ey]) => { const x = (ex - 48) * 0.74, y = (ey - 60) * 0.74; return { x: (x * Math.cos(rot) - y * Math.sin(rot)) * e.facing, y: x * Math.sin(rot) + y * Math.cos(rot) + dy }; });
  }
  if (!poseCache.has(e.kind)) poseCache.set(e.kind, poses(e.kind));
  const q = poseCache.get(e.kind)![poseName(e)], [xs, ey] = EYES[e.kind] ?? [[62, 79], 53], unit = SCALE * sizeOf(e.kind);
  return xs.map((ex) => {
    const hx = (ex - 54) * 0.86, hy = (ey - 90) * 0.86, x = 4 + hx * Math.cos(q.head) - hy * Math.sin(q.head), y = -40 + hx * Math.sin(q.head) + hy * Math.cos(q.head);
    return { x: (x * Math.cos(q.rot) - y * Math.sin(q.rot)) * unit * e.facing, y: (x * Math.sin(q.rot) + y * Math.cos(q.rot) - 50 + q.y) * unit };
  });
}

export const ENEMY_FEET = { x: FRAME.feetX, y: FRAME.feetY };
export function enemyFrame(e: Enemy): HTMLCanvasElement {
  if (e.kind === 'skarabej') return frames.get(`${critter}-b-${e.state === 'down' || e.state === 'hurt' ? 'hurt' : `walk${Math.floor(Math.abs(e.x) / 9) % 2}`}`)!;
  if (e.kind === 'katapult') return frames.get(`katapult-b-${e.state === 'down' ? 'hurt' : e.state === 'pile' ? 'rest' : e.state}`)!;
  return frames.get(`${e.kind}-${e.shield ? 's' : 'b'}-${poseName(e)}`)!;
}
