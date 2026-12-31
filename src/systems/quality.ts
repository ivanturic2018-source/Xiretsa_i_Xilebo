/** Najniži stupanj: grublja slika, ali najmanje posla za uređaj. */
export const LOWEST = 3;
/**
 * Čuva glatkoću: čim uređaj ne stiže oko 48 sličica u sekundi, spušta
 * razlučivost za stupanj, sve do najnižeg. Ako prikaz stoji na 30 sličica i
 * spuštanje ništa ne ubrza, uređaj ga sam ograničava (štednja baterije), pa se
 * dalje ne spušta. Sporije od toga uvijek se nastavlja spuštati.
 */
export class Quality {
  fps = 60;
  private frames = 0;
  private skip = 40;
  private total = 0;
  /** Prosjek prije zadnjeg spuštanja, za usporedbu. */
  private before = 0;
  private settled = false;

  /** 0 = puna (računalo), 1 = početna na mobitelu, 2 = snižena, 3 = najniža. */
  constructor(public level = 0) {}

  /** Vraća true kad treba promijeniti razlučivost. */
  feed(ms: number): boolean {
    // Prekidi (učitavanje, kartica u pozadini) nisu mjerilo brzine.
    if (ms > 250) { this.rest(); return false; }
    this.fps += (1000 / Math.max(1, ms) - this.fps) * 0.05;
    if (this.skip > 0) { this.skip--; return false; }
    this.frames++;
    this.total += ms;
    // Oko sekunde i pol; na sporom uređaju ne čeka se dulje od toga.
    if (this.total < 1500) return false;
    const average = this.total / this.frames;
    this.frames = this.total = 0;
    if (this.before && average > 30 && average < 36 && average > this.before * 0.92) this.settled = true;
    this.before = average;
    if (average < 21 || this.level >= LOWEST || (this.settled && average < 36)) return false;
    this.level++;
    this.rest();
    return true;
  }
  /** Poziva se na početku levela, dok se još crta teren. */
  rest() { this.skip = 40; this.frames = this.total = 0; }
}
