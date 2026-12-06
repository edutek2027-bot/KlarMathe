// Evaluation: grade (only a Richtwert), Leistungsniveau and Lernstand.
// All limits come from inhalte/einstellungen.json, so a teacher can change them.

import type { Einstellungen } from "../inhalt/schema";
import { LERNSTAENDE, type Fortschritt, type Leistungsniveau, type Lernstand, type Protokoll, type Testergebnis } from "./fortschritt";

/** solved in practice: correct, without looking at the worked solution (hints are fine) */
export const geloest = (p: Protokoll) => p.richtig && !p.loesungsweg;

/** solved straight away: first attempt, no hints (used for the Vorwissen-Check) */
export const sofortGeloest = (p: Protokoll) => p.richtig && p.versuche <= 1 && p.hilfen === 0 && !p.loesungsweg;

export function anteil(protokolle: readonly Protokoll[], zaehlt: (p: Protokoll) => boolean = geloest): number {
  return protokolle.length === 0 ? 0 : protokolle.filter(zaehlt).length / protokolle.length;
}

/** Austrian grades 1–5 from the share of points */
export function note(a: number, e: Einstellungen): 1 | 2 | 3 | 4 | 5 {
  const s = e.notenschluessel;
  if (a >= s["1"]) return 1;
  if (a >= s["2"]) return 2;
  if (a >= s["3"]) return 3;
  if (a >= s["4"]) return 4;
  return 5;
}

export const NOTEN_NAMEN = { 1: "Sehr gut", 2: "Gut", 3: "Befriedigend", 4: "Genügend", 5: "Nicht genügend" } as const;

export const NIVEAU_NAMEN: Record<Leistungsniveau, string> = {
  nochNichtErreicht: "Noch nicht erreicht",
  grundlagen: "Grundlagen",
  standard: "Standard",
  standardAHS: "Standard AHS",
};

/**
 * Leistungsniveau from the Lernzielkontrolle:
 * - Standard AHS: test passed (grade 4 or better) and enough "standardAHS" tasks solved
 * - Standard:     test passed
 * - Grundlagen:   at least the "grundlagen" tasks are passed
 */
export function leistungsniveau(protokolle: readonly Protokoll[], e: Einstellungen): Leistungsniveau {
  const grenze = e.notenschluessel["4"];
  const richtig = (p: Protokoll) => p.richtig;
  const ahs = protokolle.filter((p) => p.niveau === "standardAHS");
  const grund = protokolle.filter((p) => p.niveau === "grundlagen");
  if (anteil(protokolle, richtig) >= grenze) {
    return ahs.length > 0 && anteil(ahs, richtig) >= e.standardAhsAb ? "standardAHS" : "standard";
  }
  return grund.length > 0 && anteil(grund, richtig) >= grenze ? "grundlagen" : "nochNichtErreicht";
}

export function werteTestAus(protokolle: readonly Protokoll[], seed: number, e: Einstellungen, jetzt = new Date()): Testergebnis {
  const richtig = protokolle.filter((p) => p.richtig).length;
  const gesamt = Math.max(1, protokolle.length);
  const a = richtig / gesamt;
  return { datum: jetzt.toISOString(), seed, protokolle: [...protokolle], richtig, gesamt, anteil: a, note: note(a, e), niveau: leistungsniveau(protokolle, e) };
}

export function besterTest(f: Fortschritt): Testergebnis | undefined {
  return f.tests.reduce<Testergebnis | undefined>((best, t) => (!best || t.anteil > best.anteil ? t : best), undefined);
}

/** share solved in Üben (all levels) and Hausübung */
export function uebungsAnteil(f: Fortschritt): number {
  const { grundlagen, standard, standardAHS, hausuebung } = f.ergebnisse;
  return anteil([...grundlagen, ...standard, ...standardAHS, ...hausuebung]);
}

/**
 * begonnen  – the unit was started
 * gefestigt – Üben (Grundlagen + Standard) done with enough solved tasks,
 *             or the test reached that share
 * sicher    – test share ≥ sicherAb (and, if required, a later repetition solved)
 * The status never goes down.
 */
export function berechneLernstand(f: Fortschritt, e: Einstellungen, uebenFertig: boolean): Lernstand {
  const l = e.lernstand;
  const test = besterTest(f)?.anteil ?? 0;
  let neu: Lernstand = "begonnen";
  if ((uebenFertig && uebungsAnteil(f) >= l.gefestigtAb) || test >= l.gefestigtAb) neu = "gefestigt";
  if (test >= l.sicherAb && (!l.sicherBrauchtWiederholung || f.wiederholungBestanden)) neu = "sicher";
  return LERNSTAENDE.indexOf(neu) > LERNSTAENDE.indexOf(f.lernstand) ? neu : f.lernstand;
}

/** true if the test result would be "sicher" and only the repetition is missing */
export function sicherNachWiederholung(f: Fortschritt, e: Einstellungen): boolean {
  return f.lernstand !== "sicher" && e.lernstand.sicherBrauchtWiederholung && (besterTest(f)?.anteil ?? 0) >= e.lernstand.sicherAb;
}

/** date of the first repetition after the last test */
export function naechsteWiederholung(f: Fortschritt, abstaendeTage: readonly number[]): Date | undefined {
  const letzter = f.tests.at(-1);
  if (!letzter || abstaendeTage.length === 0) return undefined;
  const d = new Date(letzter.datum);
  d.setDate(d.getDate() + abstaendeTage[0]);
  return d;
}
