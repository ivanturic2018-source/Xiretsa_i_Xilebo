import type { HeroId } from './balance';

type XY = [number, number];
/** Kako se junak slaže od dijelova. Koriste ga i animacija u igri i sličice priče. */
export interface RigSpec {
  scale: number;
  /** Povećana glava, šake i stopala: crtani lik čita se i izdaleka. */
  headScale: number; limbScale: number;
  /** Točka oko koje se cijelo tijelo okreće (visina iznad tla). */
  center: number;
  hip: XY; legPivot: XY; legSize: XY;
  torso: XY; torsoPivot: XY; torsoSize: XY;
  shoulder: XY; armPivot: XY; armSize: XY; hand: number;
  head: XY; headPivot: XY; headSize: XY;
  /** Središte očiju, oko kojeg se trepće. */
  eyes: XY;
}

export const RIGS: Record<HeroId, RigSpec> = {
  xiretsa: {
    scale: 0.624, // dvaput smanjen za desetinu
    headScale: 1.02, limbScale: 1.28, center: 66,
    hip: [11, -42], legPivot: [16, 3], legSize: [40, 36],
    torso: [0, -34], torsoPivot: [29, 46], torsoSize: [58, 48],
    shoulder: [16, -71], armPivot: [13, 7], armSize: [26, 42], hand: 27,
    head: [2, -70], headPivot: [58, 92], headSize: [128, 108], eyes: [74, 50],
  },
  xilebo: {
    scale: 0.66, headScale: 1.02, limbScale: 1.16, center: 84,
    hip: [23, -43], legPivot: [22, 4], legSize: [52, 40],
    torso: [0, -24], torsoPivot: [66, 98], torsoSize: [136, 104],
    shoulder: [40, -92], armPivot: [21, 12], armSize: [44, 72], hand: 46,
    head: [6, -84], headPivot: [60, 112], headSize: [128, 128], eyes: [81, 49],
  },
};
