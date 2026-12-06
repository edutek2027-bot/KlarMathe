import { Bruch } from "./bruch";

// Austrian number formatting: decimal comma (0,5), no thousands separator
// for small numbers used in school (Mittelschule).
export function formatiereDezimal(zahl: number, maxNachkommastellen = 4): string {
  const gerundet = Number(zahl.toFixed(maxNachkommastellen));
  return String(gerundet).replace(".", ",");
}

/** "3/4", "-1/2", "5" */
export function formatiereBruch(b: Bruch): string {
  return b.toString();
}

/** Mixed number in Austrian school style: "1 1/2", "-2 3/4", "3/4", "2". */
export function formatiereGemischt(b: Bruch): string {
  if (b.istGanz()) return String(b.zaehler);
  const vorzeichen = b.zaehler < 0 ? "-" : "";
  const z = Math.abs(b.zaehler);
  const ganze = Math.floor(z / b.nenner);
  const rest = z % b.nenner;
  return ganze === 0 ? `${vorzeichen}${rest}/${b.nenner}` : `${vorzeichen}${ganze} ${rest}/${b.nenner}`;
}

/**
 * Exact decimal with comma, e.g. 3/4 -> "0,75". Returns null if the decimal
 * would be infinite (e.g. 1/3) or longer than maxStellen digits.
 */
export function bruchAlsDezimal(b: Bruch, maxStellen = 6): string | null {
  if (!b.hatEndlicheDezimaldarstellung()) return null;
  const vorzeichen = b.zaehler < 0 ? "-" : "";
  let rest = Math.abs(b.zaehler);
  const ganze = Math.floor(rest / b.nenner);
  rest %= b.nenner;
  let stellen = "";
  while (rest !== 0) {
    if (stellen.length >= maxStellen) return null;
    rest *= 10;
    stellen += String(Math.floor(rest / b.nenner));
    rest %= b.nenner;
  }
  return stellen ? `${vorzeichen}${ganze},${stellen}` : `${vorzeichen}${ganze}`;
}
