/**
 * Vlastite skladbe zapisane notama. "D5:4" je ton i trajanje u šesnaestinkama,
 * "-:2" je stanka. Bubnjevi su niz od 16 znakova po taktu: k = duboki udar,
 * t = tek, s = doboš, h = činela, . = tišina.
 */
export type Voice = 'flauta' | 'lutnja' | 'bas' | 'rog';
export interface Track { voice: Voice; volume: number; bars: string[] }
export interface Song { bpm: number; tracks: Track[]; drums?: { volume: number; bars: string[] } }

/** Rastavljeni akordi za lutnju: jedan akord po taktu ili dva po pola takta. */
const CHORDS: Record<string, [string, string, string]> = {
  D: ['D4', 'F#4', 'A4'], C: ['C4', 'E4', 'G4'], G: ['G3', 'B3', 'D4'], A: ['A3', 'C4', 'E4'],
  E: ['E4', 'G4', 'B4'], Gm: ['G3', 'Bb3', 'D4'], Cm: ['C4', 'Eb4', 'G4'], Eb: ['Eb4', 'G4', 'Bb4'],
};
const strum = (...bars: string[]) => bars.map((bar) => {
  const parts = bar.split(' '), notes = 8 / parts.length;
  return parts.map((name) => { const [a, b, c] = CHORDS[name]; return [a, b, c, b, a, c, b, c].slice(0, notes).map((n) => `${n}:2`).join(' '); }).join(' ');
});
const times = (n: number, ...bars: string[]) => Array.from({ length: n }, () => bars).flat();

const villageA = ['D5:2 A4:2 B4:2 C5:2 D5:4 E5:2 D5:2', 'C5:2 B4:2 A4:2 G4:2 A4:4 -:4', 'D5:2 A4:2 B4:2 C5:2 D5:4 F#5:2 E5:2', 'D5:2 C5:2 B4:2 C5:2 D5:6 -:2'];
const villageB = ['F#5:4 E5:2 D5:2 E5:4 C5:4', 'D5:2 C5:2 B4:2 A4:2 G4:4 B4:4', 'A4:2 B4:2 C5:2 D5:2 E5:4 D5:2 C5:2', 'B4:2 G4:2 A4:2 C5:2 D5:6 -:2'];
const villageBass = [...times(2, 'D3:4 A2:4 D3:4 A2:4', 'C3:4 G2:4 D3:4 A2:4', 'D3:4 A2:4 D3:4 D3:4', 'G2:4 A2:4 D3:8'), 'D3:4 A2:4 C3:4 G2:4', 'G2:4 D3:4 G2:4 G2:4', 'A2:4 E3:4 C3:4 G2:4', 'G2:4 A2:4 D3:8', 'D3:4 A2:4 D3:4 A2:4', 'C3:4 G2:4 D3:4 A2:4', 'D3:4 A2:4 D3:4 D3:4', 'G2:4 A2:4 D3:8'];
const villageChords = strum('D', 'C D', 'D', 'G D', 'D', 'C D', 'D', 'G D', 'D C', 'G', 'A C', 'G D', 'D', 'C D', 'D', 'G D');

// Egipatske skladbe koriste ljestvicu s povećanom sekundom: D Es Fis G A B C.
const nileA = ['D5:3 Eb5:1 F#5:4 Eb5:2 D5:2 C5:4', 'Bb4:2 C5:2 D5:4 C5:2 Bb4:2 A4:4', 'A4:2 Bb4:2 C5:2 D5:2 Eb5:3 F#5:1 G5:4', 'F#5:2 Eb5:2 D5:2 C5:2 D5:6 -:2'];
const nileB = ['A5:4 G5:2 F#5:2 G5:4 F#5:2 Eb5:2', 'F#5:3 Eb5:1 D5:4 -:2 D5:2 Eb5:2 F#5:2', 'G5:4 F#5:2 Eb5:2 D5:2 C5:2 Bb4:4', 'A4:2 C5:2 Eb5:2 C5:2 D5:6 -:2'];
// Grčka: živahan ples u a-molu sa sniženom drugom na kraju fraze.
const gamesA = ['A4:2 C5:2 E5:2 C5:2 E5:4 D5:2 C5:2', 'B4:2 D5:2 G5:2 D5:2 F5:4 E5:2 D5:2', 'C5:2 A4:2 C5:2 F5:2 E5:2 D5:2 C5:2 A4:2', 'B4:2 G#4:2 B4:2 D5:2 E5:6 -:2'];
const gamesB = ['G5:4 E5:2 G5:2 C5:4 E5:4', 'A5:4 G5:2 E5:2 C5:4 A4:4', 'F5:2 E5:2 D5:2 F5:2 A5:4 F5:4', 'E5:2 F5:2 E5:2 D5:2 B4:4 G#4:4'];
const gamesHigh = ['E5:8 A5:8', 'D5:8 G5:8', 'C5:4 F5:4 A5:8', 'G#5:8 E5:8'];
// Obrana: koračnica branitelja otoka.
const guardA = ['D4:4 A4:4 A4:2 G4:2 F#4:4', 'E4:4 G4:4 B4:4 A4:4', 'D4:4 A4:4 D5:4 C5:2 B4:2', 'A4:4 E4:4 D4:8'];
const guardB = ['B4:4 D5:4 B4:4 G4:4', 'A4:2 B4:2 A4:2 F#4:2 D4:8', 'G4:4 E4:4 G4:4 B4:4', 'A4:4 C5:2 A4:2 D5:8'];
const guardHigh = ['F#5:8 E5:8', 'G5:4 E5:4 D5:8', 'F#5:4 G5:4 A5:8', 'E5:4 C#5:4 D5:8'];
// Daleki istok: petotonska ljestvica A C D E G.
const silkA = ['E5:6 G5:2 E5:4 D5:4', 'D5:4 C5:2 D5:2 G4:8', 'A4:4 C5:4 D5:2 E5:2 G5:4', 'E5:4 D5:2 C5:2 E5:8'];
const silkB = ['G5:4 A5:4 G5:4 E5:4', 'E5:6 D5:2 C5:4 A4:4', 'D5:4 E5:2 D5:2 C5:4 G4:4', 'A4:12 -:4'];
const silkC = ['C5:4 E5:4 D5:4 G5:4', 'A5:6 G5:2 E5:4 D5:4', 'D5:2 E5:2 D5:2 C5:2 E5:4 G4:4', 'A4:12 -:4'];
const silkPluck = ['A3:2 E4:2 A4:2 C5:2 A4:2 E4:2 C4:2 E4:2', 'G3:2 D4:2 G4:2 A4:2 G4:2 D4:2 C4:2 D4:2', 'A3:2 C4:2 E4:2 A4:2 C4:2 E4:2 G4:2 E4:2', 'D4:2 G4:2 A4:2 G4:2 E4:2 G4:2 A4:2 G4:2'];
const nileBass = ['D3:6 D3:2 A2:4 D3:4', 'G2:6 G2:2 D3:4 A2:4', 'D3:6 D3:2 C3:4 G2:4', 'D3:4 C3:4 D3:8'];

// Rim: svečana koračnica u G-duru.
const romeA = ['G4:4 G4:2 A4:2 B4:4 D5:4', 'C5:4 B4:2 A4:2 G4:8', 'G4:4 G4:2 A4:2 B4:4 D5:4', 'E5:4 D5:2 C5:2 D5:8'];
const romeB = ['E5:6 D5:2 C5:4 E5:4', 'D5:6 C5:2 B4:4 G4:4', 'A4:4 B4:4 C5:4 A4:4', 'D5:12 -:4'];
const romeHigh = ['B5:2 A5:2 G5:4 D5:2 E5:2 G5:4', 'E5:2 G5:2 A5:2 G5:2 D5:8', 'B5:2 A5:2 G5:4 A5:2 B5:2 G5:4', 'E5:2 G5:2 A5:4 G5:8'];
const romeBass = ['G2:4 D3:4 G2:4 D3:4', 'C3:4 E3:4 G2:8', 'G2:4 D3:4 G2:4 D3:4', 'C3:4 C3:4 D3:8'];

// Britanija: brzi seoski ples u D-u.
const reelA = ['D5:2 F#5:1 E5:1 D5:2 A4:2 B4:2 A4:1 B4:1 D5:4', 'B4:2 D5:2 G5:2 F#5:1 E5:1 F#5:2 D5:2 A4:4', 'D5:2 F#5:1 E5:1 D5:2 A4:2 B4:2 A4:1 B4:1 D5:4', 'E5:2 D5:1 E5:1 C5:2 E5:2 D5:6 -:2'];
const reelB = ['G5:2 F#5:1 G5:1 B5:2 G5:2 D5:2 G5:2 B5:4', 'A5:2 F#5:2 D5:2 F#5:2 A5:2 F#5:2 D5:4', 'E5:2 G5:2 C5:2 E5:2 D5:2 B4:2 G4:4', 'A4:2 C5:2 E5:2 C5:2 D5:6 -:2'];

// Amerika: široka putnička melodija, kao dug pogled preko ravnice.
const trailA = ['D5:6 B4:2 G4:4 A4:4', 'B4:6 A4:2 G4:4 E4:4', 'G4:4 A4:4 B4:4 D5:4', 'E5:6 D5:2 D5:8'];
const trailB = ['G5:6 E5:2 C5:4 E5:4', 'D5:6 B4:2 G4:8', 'A4:4 C5:4 E5:4 D5:2 C5:2', 'A4:4 B4:4 D5:8'];

// Grobnica: spora, tajanstvena melodija s velikim razmacima.
const tombA = ['D4:4 F#4:4 G4:8', 'Eb4:4 G4:4 F#4:8', 'A4:6 Bb4:2 A4:4 G4:4', 'F#4:12 -:4'];
const tombB = ['Bb4:6 A4:2 G4:8', 'G4:4 Bb4:4 A4:8', 'C5:4 Bb4:4 A4:4 F#4:4', 'D4:12 -:4'];
const tombC = ['D5:6 C5:2 Bb4:8', 'C5:4 Eb5:4 D5:8', 'Bb4:4 G4:4 F#4:4 A4:4', 'D4:12 -:4'];

// Sjever: teška koračnica u a-molu i vedar odgovor flaute.
const frostA = ['A3:4 A3:2 C4:2 E4:4 D4:4', 'D4:4 B3:4 G3:8', 'A3:4 C4:4 E4:4 G4:4', 'D4:4 E4:4 A3:8'];
const frostB = ['E5:4 C5:4 G4:4 C5:4', 'D5:6 B4:2 G4:8', 'C5:4 E5:4 A4:8', 'B4:4 G4:4 E4:8'];
const frostHigh = ['A5:6 G5:2 E5:8', 'G5:6 D5:2 B4:8', 'A4:4 C5:4 E5:4 G5:4', 'D5:4 E5:4 A4:8'];

export const SONGS: Record<string, Song> = {
  naslov: {
    bpm: 88,
    tracks: [
      { voice: 'flauta', volume: 0.5, bars: [...times(2, '-:16'), 'D5:8 A4:4 B4:4', 'C5:8 A4:8', ...villageB, 'D5:8 E5:4 D5:4', 'C5:4 B4:4 A4:8', 'G4:4 A4:4 B4:4 C5:4', 'D5:12 -:4', ...times(4, '-:16')] },
      { voice: 'lutnja', volume: 0.75, bars: villageChords },
      { voice: 'bas', volume: 0.55, bars: villageBass },
    ],
  },
  selo: {
    bpm: 118,
    tracks: [
      { voice: 'flauta', volume: 0.6, bars: [...villageA, ...villageA, ...villageB, ...villageA] },
      { voice: 'lutnja', volume: 0.6, bars: villageChords },
      { voice: 'bas', volume: 0.7, bars: villageBass },
    ],
    drums: { volume: 0.6, bars: times(4, 'k..tk.t.k..tk.t.', 'k..tk.t.k..tk.t.', 'k..tk.t.k..tk.t.', 'k..tk.t.k.tts.s.') },
  },
  egipat: {
    bpm: 98,
    tracks: [
      { voice: 'flauta', volume: 0.6, bars: [...nileA, ...nileA, ...nileB, ...nileA] },
      { voice: 'lutnja', volume: 0.6, bars: strum('D', 'Gm D', 'D Cm', 'D', 'D', 'Gm D', 'D Cm', 'D', 'Gm', 'D', 'Gm Cm', 'Cm D', 'D', 'Gm D', 'D Cm', 'D') },
      { voice: 'bas', volume: 0.75, bars: [...nileBass, ...nileBass, 'G2:6 G2:2 D3:4 G2:4', 'D3:6 D3:2 A2:4 D3:4', 'G2:6 G2:2 C3:4 G2:4', 'C3:4 C3:4 D3:8', ...nileBass] },
    ],
    drums: { volume: 0.75, bars: times(4, 'k.t...t.k...t...', 'k.t...t.k...t.tt', 'k.t...t.k...t...', 'k.t...t.k.t.t.tt') },
  },
  rim: {
    bpm: 112,
    tracks: [
      { voice: 'rog', volume: 0.42, bars: [...romeA, ...romeA, ...romeB, ...romeA] },
      { voice: 'flauta', volume: 0.4, bars: [...times(4, '-:16'), ...romeHigh, ...times(4, '-:16'), ...romeHigh] },
      { voice: 'lutnja', volume: 0.6, bars: strum('G', 'C G', 'G', 'C D', 'G', 'C G', 'G', 'C D', 'C', 'G', 'A', 'D', 'G', 'C G', 'G', 'C G') },
      { voice: 'bas', volume: 0.75, bars: [...romeBass, ...romeBass, 'C3:8 G2:8', 'G2:8 D3:8', 'A2:8 E3:8', 'D3:8 D3:4 A2:4', ...romeBass] },
    ],
    drums: { volume: 0.6, bars: times(4, 'k..sk.s.k..sk.s.', 'k..sk.s.k..sk.s.', 'k..sk.s.k..sk.s.', 'k..sk.s.k.sss.s.') },
  },
  britanija: {
    bpm: 124,
    tracks: [
      { voice: 'flauta', volume: 0.58, bars: [...reelA, ...reelA, ...reelB, ...reelB] },
      { voice: 'lutnja', volume: 0.6, bars: strum('D', 'G D', 'D', 'C D', 'D', 'G D', 'D', 'C D', 'G', 'D', 'C G', 'A D', 'G', 'D', 'C G', 'A D') },
      { voice: 'bas', volume: 0.7, bars: [...times(2, 'D3:4 A2:4 D3:4 A2:4', 'G2:8 D3:8', 'D3:4 A2:4 D3:4 A2:4', 'C3:8 D3:8'), ...times(2, 'G2:4 D3:4 G2:4 D3:4', 'D3:4 A2:4 D3:4 A2:4', 'C3:8 G2:8', 'A2:8 D3:8')] },
    ],
    drums: { volume: 0.55, bars: times(4, 'k.tkt.t.k.tkt.t.', 'k.tkt.t.k.tkt.t.', 'k.tkt.t.k.tkt.t.', 'k.tkt.t.k.s.s.tt') },
  },
  amerika: {
    bpm: 104,
    tracks: [
      { voice: 'flauta', volume: 0.55, bars: [...trailA, ...trailA, ...trailB, ...trailA] },
      { voice: 'lutnja', volume: 0.62, bars: strum('G', 'E C', 'G', 'C D', 'G', 'E C', 'G', 'C D', 'C', 'G', 'A', 'D', 'G', 'E C', 'G', 'C G') },
      { voice: 'bas', volume: 0.65, bars: [...times(2, 'G2:8 D3:8', 'E3:8 C3:8', 'G2:8 D3:8', 'C3:8 D3:8'), 'C3:8 G2:8', 'G2:8 D3:8', 'A2:8 E3:8', 'D3:12 A2:4', 'G2:8 D3:8', 'E3:8 C3:8', 'G2:8 D3:8', 'C3:8 G2:8'] },
    ],
    drums: { volume: 0.45, bars: times(4, 'k...t.t.k...t...', 'k...t.t.k...t.t.', 'k...t.t.k...t...', 'k...t.t.k.t.t.t.') },
  },
  grobnica: {
    bpm: 84,
    tracks: [
      { voice: 'flauta', volume: 0.5, bars: [...tombA, ...tombB, ...tombA, ...tombC] },
      { voice: 'lutnja', volume: 0.6, bars: strum('D', 'Cm', 'D Eb', 'D', 'Gm', 'Eb', 'Cm D', 'D', 'D', 'Cm', 'D Eb', 'D', 'Gm', 'Cm', 'Eb D', 'D') },
      { voice: 'bas', volume: 0.75, bars: ['D2:12 A2:4', 'C3:12 G2:4', 'D2:8 Eb2:8', 'D2:16', 'G2:12 D2:4', 'Eb2:12 G2:4', 'C3:8 D3:8', 'D2:16', 'D2:12 A2:4', 'C3:12 G2:4', 'D2:8 Eb2:8', 'D2:16', 'G2:12 D2:4', 'C3:12 G2:4', 'Eb2:8 D2:8', 'D2:16'] },
    ],
    drums: { volume: 0.45, bars: times(8, 'k.....t...k.....', 'k.....t.k...t.t.') },
  },
  istok: {
    bpm: 100,
    tracks: [
      { voice: 'flauta', volume: 0.58, bars: [...silkA, ...silkB, ...silkA, ...silkC] },
      { voice: 'lutnja', volume: 0.6, bars: [...times(4, ...silkPluck)] },
      { voice: 'bas', volume: 0.65, bars: ['A2:12 E3:4', 'G2:12 D3:4', 'A2:8 C3:8', 'D3:8 E3:8', 'C3:12 G2:4', 'A2:12 E3:4', 'D3:8 G2:8', 'A2:16', 'A2:12 E3:4', 'G2:12 D3:4', 'A2:8 C3:8', 'D3:8 E3:8', 'C3:8 D3:8', 'E3:8 G2:8', 'D3:8 E3:8', 'A2:16'] },
    ],
    drums: { volume: 0.5, bars: times(4, 'k.....t.k.......', 'k.....t.k...t.t.', 'k.....t.k.......', 'k..k..t.k.k.t.t.') },
  },
  obrana: {
    bpm: 112,
    tracks: [
      { voice: 'rog', volume: 0.48, bars: [...guardA, ...times(4, '-:16'), ...guardA, ...guardB] },
      { voice: 'flauta', volume: 0.5, bars: [...times(4, '-:16'), ...guardB, ...guardHigh, ...times(4, '-:16')] },
      { voice: 'lutnja', volume: 0.5, bars: strum('D', 'C G', 'D', 'A D', 'G', 'D', 'C G', 'A D', 'D', 'C G', 'D', 'A D', 'G', 'D', 'C G', 'D') },
      { voice: 'bas', volume: 0.78, bars: ['D3:4 D3:4 A2:4 D3:4', 'C3:8 G2:8', 'D3:4 D3:4 A2:4 D3:4', 'A2:8 D3:8', 'G2:8 G2:8', 'D3:8 A2:8', 'C3:8 G2:8', 'A2:8 D3:8', 'D3:4 D3:4 A2:4 D3:4', 'C3:8 G2:8', 'D3:4 D3:4 A2:4 D3:4', 'A2:8 D3:8', 'G2:8 G2:8', 'D3:8 A2:8', 'C3:8 G2:8', 'D3:16'] },
    ],
    drums: { volume: 0.6, bars: times(8, 'k.s.k.ssk.s.k.s.', 'k.s.k.ssk.sssss.') },
  },
  grcka: {
    bpm: 132,
    tracks: [
      { voice: 'lutnja', volume: 0.72, bars: [...gamesA, ...gamesA, ...gamesB, ...gamesA] },
      { voice: 'flauta', volume: 0.45, bars: [...times(4, '-:16'), ...gamesHigh, ...times(4, '-:16'), ...gamesHigh] },
      { voice: 'rog', volume: 0.3, bars: [...times(8, '-:16'), 'C4:8 D4:8', 'E4:12 -:4', 'F4:8 E4:8', 'D4:12 -:4', ...times(4, '-:16')] },
      { voice: 'bas', volume: 0.75, bars: [...times(2, 'A2:6 A2:2 E3:4 A2:4', 'G2:6 G2:2 D3:4 G2:4', 'F2:6 F2:2 C3:4 F2:4', 'E2:6 E2:2 E3:4 E2:4'), 'C3:6 C3:2 G2:4 C3:4', 'A2:6 A2:2 E3:4 A2:4', 'D3:6 D3:2 A2:4 D3:4', 'E3:6 E3:2 E2:8', 'A2:6 A2:2 E3:4 A2:4', 'G2:6 G2:2 D3:4 G2:4', 'F2:6 F2:2 C3:4 F2:4', 'E2:8 A2:8'] },
    ],
    drums: { volume: 0.55, bars: times(8, 'k..tk.t.k..tk.t.', 'k..tk.t.k.t.s.tt') },
  },
  sjever: {
    bpm: 96,
    tracks: [
      { voice: 'rog', volume: 0.45, bars: [...frostA, ...times(4, '-:16'), ...frostA, ...frostB] },
      { voice: 'flauta', volume: 0.5, bars: [...times(4, '-:16'), ...frostB, ...frostHigh, ...times(4, '-:16')] },
      { voice: 'lutnja', volume: 0.55, bars: strum('A', 'G', 'A C', 'G A', 'C', 'G', 'A', 'E', 'A', 'G', 'A C', 'G A', 'C', 'G', 'A E', 'A') },
      { voice: 'bas', volume: 0.75, bars: ['A2:8 E3:8', 'G2:8 D3:8', 'A2:8 C3:8', 'G2:8 A2:8', 'C3:8 G2:8', 'G2:8 D3:8', 'A2:8 E3:8', 'E3:8 E2:8', 'A2:8 E3:8', 'G2:8 D3:8', 'A2:8 C3:8', 'G2:8 A2:8', 'C3:8 G2:8', 'G2:8 D3:8', 'A2:8 E3:8', 'A2:16'] },
    ],
    drums: { volume: 0.6, bars: times(8, 'k...k.t.s...k...', 'k...k.t.s..tk.t.') },
  },
  noc: {
    bpm: 76,
    tracks: [
      { voice: 'flauta', volume: 0.55, bars: ['A4:8 Bb4:4 A4:4', 'G4:4 F#4:4 G4:8', '-:4 A4:4 C5:4 Bb4:4', 'A4:12 -:4', 'D5:8 C5:4 Bb4:4', 'C5:4 Bb4:4 A4:8', 'G4:4 A4:4 Bb4:2 A4:2 G4:4', 'F#4:12 -:4'] },
      { voice: 'lutnja', volume: 0.65, bars: strum('D', 'Gm', 'D Cm', 'D', 'Gm', 'Cm D', 'Gm', 'D') },
      { voice: 'bas', volume: 0.7, bars: ['D3:12 A2:4', 'G2:12 D3:4', 'D3:8 C3:8', 'D3:16', 'G2:12 G2:4', 'C3:8 D3:8', 'G2:12 A2:4', 'D3:16'] },
    ],
    drums: { volume: 0.4, bars: times(4, 'k.....t.........', 'k.....t...t.....') },
  },
  boss: {
    bpm: 148,
    tracks: [
      { voice: 'rog', volume: 0.6, bars: [
        ...times(2, 'D4:2 D4:2 Eb4:2 D4:2 F#4:2 D4:2 G4:2 F#4:2', 'Eb4:2 D4:2 C4:2 Eb4:2 D4:8', 'D4:2 D4:2 F#4:2 G4:2 A4:4 Bb4:2 A4:2', 'G4:2 F#4:2 Eb4:2 C4:2 D4:8'),
        'D5:4 Eb5:2 F#5:2 G5:4 F#5:4', 'A5:4 G5:2 F#5:2 Eb5:8', 'F#5:2 Eb5:2 D5:2 C5:2 Bb4:4 C5:4', 'D5:2 C5:2 Bb4:2 A4:2 D5:8',
      ] },
      { voice: 'lutnja', volume: 0.45, bars: strum('D', 'Cm D', 'D Gm', 'Cm D', 'D', 'Cm D', 'D Gm', 'Cm D', 'Gm', 'Eb', 'D Gm', 'Gm D') },
      { voice: 'bas', volume: 0.8, bars: [
        ...times(2, times(8, 'D2:2').join(' '), [...times(4, 'C2:2'), ...times(4, 'D2:2')].join(' '), [...times(4, 'D2:2'), ...times(4, 'G2:2')].join(' '), [...times(4, 'C2:2'), ...times(4, 'D2:2')].join(' ')),
        times(8, 'G2:2').join(' '), times(8, 'Eb2:2').join(' '), [...times(4, 'D2:2'), ...times(4, 'G2:2')].join(' '), [...times(4, 'G2:2'), ...times(4, 'D2:2')].join(' '),
      ] },
    ],
    drums: { volume: 0.8, bars: times(3, 'k.h.s.h.k.h.s.h.', 'k.h.s.hkk.h.s.h.', 'k.h.s.h.k.h.s.h.', 'k.h.s.hkk.s.s.ss') },
  },
};

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Frekvencija tona, npr. "F#5" ili "Eb4"; stanka daje null. */
export function pitch(note: string): number | null {
  if (note === '-') return null;
  const m = /^([A-G])([#b]?)(\d)$/.exec(note);
  if (!m) throw new Error(`Nepoznat ton "${note}".`);
  const semitone = STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((semitone - 69) / 12);
}
export interface Note { at: number; length: number; freq: number }
/** Pretvara taktove u note s vremenom početka u šesnaestinkama. */
export function notesOf(track: Track): Note[] {
  const out: Note[] = [];
  let at = 0;
  for (const bar of track.bars) for (const token of bar.split(' ')) {
    const [name, len] = token.split(':'), length = Number(len), freq = pitch(name);
    if (freq) out.push({ at, length, freq });
    at += length;
  }
  return out;
}
export const songLength = (song: Song) => song.tracks[0].bars.length * 16;
/** Skladba za level prema njegovoj temi. */
export const songFor = (theme: string) => (theme === 'selo' ? 'selo' : ['noc', 'sumrak', 'rim-noc', 'rim-katakombe', 'rim-skladiste', 'brit-skladiste', 'brit-tamnica', 'brit-magla', 'am-tabor'].includes(theme) ? 'noc' : theme === 'sj-spilja' || theme === 'gr-noc' || theme === 'obr-grad' || theme === 'ist-tamnica' ? 'noc' : theme.startsWith('ist-') ? 'istok' : theme.startsWith('obr-') ? 'obrana' : theme.startsWith('gr-') ? 'grcka' : theme.startsWith('sj-') ? 'sjever' : theme.startsWith('grob') || theme.startsWith('noc-') ? 'grobnica' : theme.startsWith('am-') ? 'amerika' : theme.startsWith('brit') ? 'britanija' : theme.startsWith('rim') ? 'rim' : 'egipat');
