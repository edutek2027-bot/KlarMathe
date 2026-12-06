// Spaced repetition ("Wiederholung"): after the test, a short set of tasks
// comes back after 1, 3, 7, 14 … days (from "abstaendeTage" in the unit).
// Passed: the next gap gets longer. Not passed: start again with the first gap.

import type { Einstellungen, Lernpaket } from "../inhalt/schema";
import type { Fortschritt, Protokoll } from "./fortschritt";

/** local calendar day as "YYYY-MM-DD" (no time of day, no time zone trouble) */
export function tagText(d: Date): string {
  const zwei = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
}

export function alsDatum(tag: string): Date {
  const [j, m, t] = tag.split("-").map(Number);
  return new Date(j, m - 1, t);
}

export function plusTage(tag: string, tage: number): string {
  const d = alsDatum(tag);
  d.setDate(d.getDate() + tage);
  return tagText(d);
}

/** whole days from "von" to "bis" (both "YYYY-MM-DD") */
export function tageZwischen(von: string, bis: string): number {
  return Math.round((alsDatum(bis).getTime() - alsDatum(von).getTime()) / 86_400_000);
}

/** known in a repetition: correct, no hint, no worked solution, at most 2 attempts */
export const gewusst = (p: Protokoll) => p.richtig && p.hilfen === 0 && !p.loesungsweg && p.versuche <= 2;

/** gap (in days) for a repetition level; after the last level the last gap repeats */
function abstand(abstaende: readonly number[], stufe: number): number {
  return abstaende[Math.min(stufe, abstaende.length - 1)] ?? 1;
}

/**
 * Day of the next repetition. It is planned when the first test is done.
 * (Older saved data without a plan: first test day + first gap.)
 */
export function faelligAm(f: Fortschritt, abstaende: readonly number[]): string | undefined {
  if (f.naechsteWiederholung) return f.naechsteWiederholung;
  const erster = f.tests[0];
  return erster ? plusTage(tagText(new Date(erster.datum)), abstand(abstaende, 0)) : undefined;
}

export function istFaellig(f: Fortschritt, abstaende: readonly number[], jetzt = new Date()): boolean {
  const tag = faelligAm(f, abstaende);
  return tag !== undefined && tag <= tagText(jetzt);
}

/** call after a test: plans the first repetition if none is planned yet */
export function planeNachTest(f: Fortschritt, abstaende: readonly number[], jetzt = new Date()): Fortschritt {
  if (f.naechsteWiederholung) return f;
  return { ...f, naechsteWiederholung: plusTage(tagText(jetzt), abstand(abstaende, 0)) };
}

/** finishes the running repetition and plans the next one */
export function schliesseWiederholungAb(f: Fortschritt, paket: Lernpaket, einst: Einstellungen, jetzt = new Date()): Fortschritt {
  const protokolle = f.wiederholungLauf?.protokolle ?? [];
  if (protokolle.length === 0) return { ...f, wiederholungLauf: undefined };
  const g = protokolle.filter(gewusst).length;
  const bestanden = g / protokolle.length >= einst.lernstand.gefestigtAb;
  const stufe = bestanden ? f.wiederholungStufe + 1 : 0;
  const heute = tagText(jetzt);
  return {
    ...f,
    wiederholungLauf: undefined,
    wiederholungStufe: stufe,
    naechsteWiederholung: plusTage(heute, abstand(paket.wiederholung.abstaendeTage, stufe)),
    wiederholungBestanden: f.wiederholungBestanden || bestanden,
    wiederholungen: [...f.wiederholungen, { datum: jetzt.toISOString(), gewusst: g, gesamt: protokolle.length, bestanden }],
  };
}

/** most frequent typical mistakes (ids from the Fehlerkatalog), most frequent first */
export function haeufigeFehler(f: Fortschritt, max = 3): { id: string; anzahl: number }[] {
  const alle = [
    // the current test is also stored in "tests" – count it only once
    ...Object.entries(f.ergebnisse).flatMap(([liste, p]) => (liste === "test" ? [] : p)),
    ...f.tests.flatMap((t) => t.protokolle),
    ...(f.wiederholungLauf?.protokolle ?? []),
  ];
  const zaehler = new Map<string, number>();
  for (const p of alle) for (const id of p.fehler) zaehler.set(id, (zaehler.get(id) ?? 0) + 1);
  return [...zaehler].map(([id, anzahl]) => ({ id, anzahl })).sort((a, b) => b.anzahl - a.anzahl).slice(0, max);
}
