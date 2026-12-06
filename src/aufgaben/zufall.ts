// Seeded random numbers: the same seed always gives the same tasks.
// This makes tasks reproducible (tests, "show the same task again").

export class Zufall {
  private zustand: number;

  constructor(seed: number) {
    this.zustand = seed >>> 0 || 0x9e3779b9;
  }

  /** mulberry32 – small, fast and good enough for task generation */
  naechste(): number {
    this.zustand = (this.zustand + 0x6d2b79f5) >>> 0;
    let t = this.zustand;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** whole number between min and max (both included) */
  ganz(min: number, max: number): number {
    return min + Math.floor(this.naechste() * (max - min + 1));
  }

  waehle<T>(liste: readonly T[]): T {
    return liste[Math.floor(this.naechste() * liste.length)];
  }

  /** returns a shuffled copy */
  mische<T>(liste: readonly T[]): T[] {
    const kopie = [...liste];
    for (let i = kopie.length - 1; i > 0; i--) {
      const j = Math.floor(this.naechste() * (i + 1));
      [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
    }
    return kopie;
  }
}

/** A fresh seed, e.g. for a new practice session. */
export function neuerSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}
