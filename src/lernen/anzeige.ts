// Small display helpers shared by several pages (Austrian German).

import type { Lernstand } from "./fortschritt";

/** "Montag, 7. Dezember" */
export const datumLang = (d: Date) => d.toLocaleDateString("de-AT", { weekday: "long", day: "numeric", month: "long" });
/** "7. Jänner 2027" */
export const datumKurz = (d: Date) => d.toLocaleDateString("de-AT", { day: "numeric", month: "long", year: "numeric" });
export const prozent = (a: number) => `${Math.round(a * 100)} %`;

export const LERNSTAND_NAMEN: Record<Lernstand, string> = {
  begonnen: "begonnen",
  gefestigt: "gefestigt",
  sicher: "sicher",
};

export const LERNSTAND_ERKLAERUNG: Record<Lernstand, string> = {
  begonnen: "Das Thema wurde angefangen.",
  gefestigt: "Die Übungen gelingen meistens.",
  sicher: "Test sehr gut und eine spätere Wiederholung geschafft.",
};

/** "6.12.2026" – for tables */
export const datumZahl = (d: Date) => d.toLocaleDateString("de-AT");
