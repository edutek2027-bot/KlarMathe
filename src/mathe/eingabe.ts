// Reads what a student typed and turns it into an exact value.
// Accepted forms (Austrian conventions):
//   ganze Zahl      "3", "-2"
//   Bruch           "3/4", "3 / 4", "3:4" (":" is the Austrian division sign)
//   gemischte Zahl  "1 1/2", "-2 3/4"
//   Dezimalzahl     "0,5", ",5", "1,25" (a dot "0.5" is accepted too)
//   große Zahlen    "3 600" (space between groups of three digits)
// The parser also keeps the numbers exactly as typed (e.g. 2/4 stays 2/4),
// so that the checker can tell whether a fraction was reduced.

import { Bruch } from "./bruch";

export type Eingabeform = "ganz" | "bruch" | "gemischt" | "dezimal";

export interface GueltigeEingabe {
  ok: true;
  wert: Bruch;
  form: Eingabeform;
  /** Numerator/denominator exactly as typed (only for form "bruch"). */
  geschrieben?: { zaehler: number; nenner: number };
  /** True if a decimal point "." was used instead of the Austrian comma. */
  punktStattKomma: boolean;
}

export interface UngueltigeEingabe {
  ok: false;
  meldung: string;
}

export type Eingabe = GueltigeEingabe | UngueltigeEingabe;

const MAX_LAENGE = 30;
const MAX_STELLEN = 9;

export const MELDUNG_UNVERSTAENDLICH =
  "Diese Eingabe verstehe ich nicht. Schreib zum Beispiel 3/4, 1 1/2 oder 0,75.";
export const MELDUNG_LEER = "Du hast noch nichts eingegeben.";
export const MELDUNG_NENNER_NULL = "Der Nenner darf nicht 0 sein.";
export const MELDUNG_ZU_GROSS = "Diese Zahl ist zu lang. Überprüfe deine Eingabe.";

function ungueltig(meldung: string): UngueltigeEingabe {
  return { ok: false, meldung };
}

/** Normalises typographic variants: minus signs, fraction slash, spaces. */
function normalisiere(text: string): string {
  return text
    .replace(/[−‒–—]/g, "-") // different minus/dash characters
    .replace(/[⁄∕÷]/g, "/") // fraction slash, division slash, ÷
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*([/:])\s*/g, "$1") // "3 / 4" -> "3/4"
    .replace(/^([+-])\s+/, "$1"); // "- 3/4" -> "-3/4"
}

function zahl(ziffern: string): number | null {
  if (ziffern.length > MAX_STELLEN) return null;
  return Number(ziffern);
}

export function leseEingabe(roh: string): Eingabe {
  if (roh.length > MAX_LAENGE * 2) return ungueltig(MELDUNG_ZU_GROSS);
  const text = normalisiere(roh);
  if (text === "") return ungueltig(MELDUNG_LEER);
  if (text.length > MAX_LAENGE) return ungueltig(MELDUNG_ZU_GROSS);

  let m: RegExpMatchArray | null;

  // thousands separated by spaces, as usual in Austria: "3 600", "12 000,5"
  if (/^[+-]?\d{1,3}( \d{3})+([,.]\d+)?$/.test(text)) return leseEingabe(text.replace(/ /g, ""));

  // ganze Zahl
  if ((m = text.match(/^([+-]?)(\d+)$/))) {
    const n = zahl(m[2]);
    if (n === null) return ungueltig(MELDUNG_ZU_GROSS);
    return { ok: true, wert: Bruch.ganz(m[1] === "-" ? -n : n), form: "ganz", punktStattKomma: false };
  }

  // Bruch "3/4" or "3:4"
  if ((m = text.match(/^([+-]?)(\d+)[/:](\d+)$/))) {
    const z = zahl(m[2]);
    const n = zahl(m[3]);
    if (z === null || n === null) return ungueltig(MELDUNG_ZU_GROSS);
    if (n === 0) return ungueltig(MELDUNG_NENNER_NULL);
    const zaehler = m[1] === "-" ? -z : z;
    return {
      ok: true,
      wert: Bruch.von(zaehler, n),
      form: "bruch",
      geschrieben: { zaehler, nenner: n },
      punktStattKomma: false,
    };
  }

  // gemischte Zahl "1 1/2"
  if ((m = text.match(/^([+-]?)(\d+) (\d+)\/(\d+)$/))) {
    const g = zahl(m[2]);
    const z = zahl(m[3]);
    const n = zahl(m[4]);
    if (g === null || z === null || n === null) return ungueltig(MELDUNG_ZU_GROSS);
    if (n === 0) return ungueltig(MELDUNG_NENNER_NULL);
    if (z >= n) {
      return ungueltig(
        "Bei einer gemischten Zahl muss der Bruch kleiner als 1 sein, z. B. 1 1/2. " +
          "Schreib den Bruch sonst ohne ganze Zahl, z. B. 3/2.",
      );
    }
    const betrag = Bruch.ganz(g).plus(Bruch.von(z, n));
    const wert = m[1] === "-" ? Bruch.ganz(0).minus(betrag) : betrag;
    return { ok: true, wert, form: "gemischt", punktStattKomma: false };
  }

  // Dezimalzahl "0,5", ",5", "0.5"
  if ((m = text.match(/^([+-]?)(\d*)([,.])(\d+)$/))) {
    const ganzTeil = m[2] === "" ? "0" : m[2];
    if (ganzTeil.length + m[4].length > MAX_STELLEN) return ungueltig(MELDUNG_ZU_GROSS);
    const nenner = 10 ** m[4].length;
    const betrag = Number(ganzTeil) * nenner + Number(m[4]);
    return {
      ok: true,
      wert: Bruch.von(m[1] === "-" ? -betrag : betrag, nenner),
      form: "dezimal",
      punktStattKomma: m[3] === ".",
    };
  }

  return ungueltig(MELDUNG_UNVERSTAENDLICH);
}
