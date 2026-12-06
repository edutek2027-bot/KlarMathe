// Exact fraction arithmetic (no floating point). A Bruch is always stored
// fully reduced ("gekürzt") with a positive denominator, so two equal values
// always have the same representation: 2/4 and 1/2 are both stored as 1/2.

export class BruchFehler extends Error {}

export function ggT(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

export function kgV(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a / ggT(a, b)) * b);
}

function pruefeGanzzahl(n: number, name: string): void {
  if (!Number.isSafeInteger(n)) {
    throw new BruchFehler(`${name} muss eine ganze Zahl sein (erhalten: ${n}).`);
  }
}

export class Bruch {
  readonly zaehler: number;
  readonly nenner: number;

  private constructor(zaehler: number, nenner: number) {
    this.zaehler = zaehler;
    this.nenner = nenner;
  }

  /** Creates a reduced fraction. Throws if the denominator is 0. */
  static von(zaehler: number, nenner = 1): Bruch {
    pruefeGanzzahl(zaehler, "Zähler");
    pruefeGanzzahl(nenner, "Nenner");
    if (nenner === 0) throw new BruchFehler("Der Nenner darf nicht 0 sein.");
    const vorzeichen = nenner < 0 ? -1 : 1;
    const t = ggT(zaehler, nenner) || 1;
    // "+ 0" turns -0 into 0
    return new Bruch((vorzeichen * zaehler) / t + 0, (vorzeichen * nenner) / t);
  }

  static ganz(n: number): Bruch {
    return Bruch.von(n, 1);
  }

  plus(b: Bruch): Bruch {
    const n = kgV(this.nenner, b.nenner);
    return Bruch.von(this.zaehler * (n / this.nenner) + b.zaehler * (n / b.nenner), n);
  }

  minus(b: Bruch): Bruch {
    return this.plus(Bruch.von(-b.zaehler, b.nenner));
  }

  mal(b: Bruch): Bruch {
    // cross-reduce first to keep numbers small
    const g1 = ggT(this.zaehler, b.nenner) || 1;
    const g2 = ggT(b.zaehler, this.nenner) || 1;
    return Bruch.von(
      (this.zaehler / g1) * (b.zaehler / g2),
      (this.nenner / g2) * (b.nenner / g1),
    );
  }

  durch(b: Bruch): Bruch {
    if (b.zaehler === 0) throw new BruchFehler("Durch 0 kann man nicht dividieren.");
    return this.mal(Bruch.von(b.nenner, b.zaehler));
  }

  /** -1 if this < b, 0 if equal, 1 if this > b */
  vergleiche(b: Bruch): -1 | 0 | 1 {
    const d = this.zaehler * b.nenner - b.zaehler * this.nenner;
    return d < 0 ? -1 : d > 0 ? 1 : 0;
  }

  gleich(b: Bruch): boolean {
    return this.zaehler === b.zaehler && this.nenner === b.nenner;
  }

  istGanz(): boolean {
    return this.nenner === 1;
  }

  /** Approximate value – only for drawing (e.g. on the Zahlenstrahl), never for checking. */
  alsZahl(): number {
    return this.zaehler / this.nenner;
  }

  /** True if the value has a finite decimal representation (denominator only has factors 2 and 5). */
  hatEndlicheDezimaldarstellung(): boolean {
    let n = this.nenner;
    while (n % 2 === 0) n /= 2;
    while (n % 5 === 0) n /= 5;
    return n === 1;
  }

  /** Same value with a given denominator (erweitern), or null if not possible. */
  mitNenner(neuerNenner: number): { zaehler: number; nenner: number } | null {
    if (!Number.isSafeInteger(neuerNenner) || neuerNenner <= 0) return null;
    if (neuerNenner % this.nenner !== 0) return null;
    return { zaehler: this.zaehler * (neuerNenner / this.nenner), nenner: neuerNenner };
  }

  toString(): string {
    return this.istGanz() ? String(this.zaehler) : `${this.zaehler}/${this.nenner}`;
  }
}

/** Checks whether the fraction zaehler/nenner (as written) can still be reduced. */
export function istKuerzbar(zaehler: number, nenner: number): boolean {
  return ggT(zaehler, nenner) > 1;
}
