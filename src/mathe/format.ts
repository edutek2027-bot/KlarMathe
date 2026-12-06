// Austrian number formatting: decimal comma (0,5), no thousands separator
// for small numbers used in school (Mittelschule).
export function formatiereDezimal(zahl: number, maxNachkommastellen = 4): string {
  const gerundet = Number(zahl.toFixed(maxNachkommastellen));
  return String(gerundet).replace(".", ",");
}
