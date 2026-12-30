/**
 * Čuva glatkoću: ako uređaj dulje ne stiže 60 sličica u sekundi, spušta
 * razlučivost za jedan stupanj. Ako to ništa ne ubrza, znači da uređaj sam
 * ograničava prikaz (npr. štednja baterije na 30 sličica), pa se kvaliteta
 * vraća i više ne dira.
 */
export class Quality {
  /** 0 = puna, 1 = snižena, 2 = najniža. */
  level = 0;
  fps = 60;
  private slow = 0;
  private frames = 0;
  private skip = 90;
  private total = 0;
  /** Prosjek prije zadnjeg spuštanja, za usporedbu. */
  private before = 0;
  private settled = false;

  /** Vraća true kad treba promijeniti razlučivost. */
  feed(ms: number): boolean {
    // Prekidi (učitavanje, kartica u pozadini) nisu mjerilo brzine.
    if (ms > 250) { this.rest(); return false; }
    this.fps += (1000 / Math.max(1, ms) - this.fps) * 0.05;
    if (this.skip > 0) { this.skip--; return false; }
    this.frames++;
    this.total += ms;
    if (ms > 21) this.slow++;
    if (this.frames < 150) return false;
    const poor = this.slow / this.frames > 0.4, average = this.total / this.frames;
    this.frames = this.slow = this.total = 0;
    if (this.settled) return false;
    if (this.before && average > this.before * 0.9) {
      this.level--;
      this.settled = true;
      this.rest();
      return true;
    }
    this.before = 0;
    if (!poor || this.level >= 2) return false;
    this.before = average;
    this.level++;
    this.rest();
    return true;
  }
  /** Poziva se na početku levela, dok se još crta teren. */
  rest() { this.skip = 90; this.frames = this.slow = this.total = 0; }
}
