// Recognises typical mistakes from the pattern of a wrong answer, so that the
// student gets targeted feedback (e.g. "Du hast nur die Nenner verglichen").

import { Bruch } from "../mathe/bruch";
import { leseEingabe } from "../mathe/eingabe";
import type { FehlerEintrag } from "../inhalt/schema";
import type { KonkreteAufgabe } from "../aufgaben/erzeugen";
import { ersetzePlatzhalter } from "../aufgaben/platzhalter";
import type { Vergleichszeichen } from "./pruefen";

/** The student's answer, one shape per task type. */
export type Antwort =
  | { typ: "zahl"; text: string }
  | { typ: "vergleich"; zeichen: Vergleichszeichen | null }
  | { typ: "auswahl"; ids: string[] }
  /** positions in aufgabe.zahlen, in the order the student arranged them */
  | { typ: "ordnen"; reihenfolge: number[] }
  | { typ: "zahlenstrahl"; position: number | null }
  | { typ: "markieren"; markiert: number };

/** A number field as written (e.g. 6/8 stays 6/8) and its value. */
export function geschrieben(text: string): { z: number; n: number; wert: Bruch } {
  const e = leseEingabe(text);
  if (!e.ok) throw new Error(`„${text}“ ist keine lesbare Zahl.`);
  const g = e.geschrieben ?? { zaehler: e.wert.zaehler, nenner: e.wert.nenner };
  return { z: g.zaehler, n: g.nenner, wert: e.wert };
}

function zeichenFuer(a: number, b: number): Vergleichszeichen {
  return a < b ? "<" : a > b ? ">" : "=";
}

/** Tolerance on the number line: a quarter of one scale step. */
export function zahlenstrahlToleranz(a: Extract<KonkreteAufgabe, { typ: "zahlenstrahl" }>): number {
  const breite = geschrieben(a.bis).wert.minus(geschrieben(a.von).wert).alsZahl();
  return breite / Number(a.einteilung) / 4;
}

/** a decimal as written, e.g. "0,35" -> { ganze: 0, nach: "35" }; null for other numbers */
function dezimalGeschrieben(text: string): { ganze: number; nach: string } | null {
  const m = text.trim().replace(".", ",").match(/^(\d*),(\d+)$/);
  return m ? { ganze: Number(m[1] || "0"), nach: m[2] } : null;
}

/** the digits of a whole number as written ("12 345" -> "12345"); null for other numbers */
function ziffernGanz(text: string): string | null {
  const t = text.replace(/\s/g, "");
  return /^\d+$/.test(t) ? t : null;
}

/** both sides are decimals with the same whole part, but different numbers of decimal places */
function dezimalPaar(a: KonkreteAufgabe) {
  if (a.typ !== "vergleich") return null;
  const [l, r] = [dezimalGeschrieben(a.links), dezimalGeschrieben(a.rechts)];
  if (!l || !r || l.ganze !== r.ganze || l.nach.length === r.nach.length) return null;
  return { l, r };
}

type Erkenner = (aufgabe: KonkreteAufgabe, antwort: Antwort, eintrag: FehlerEintrag) => boolean;

const ERKENNER: Record<FehlerEintrag["erkennung"]["art"], Erkenner> = {
  vergleichNachNenner(a, antwort) {
    if (a.typ !== "vergleich" || antwort.typ !== "vergleich" || !antwort.zeichen) return false;
    const [l, r] = [geschrieben(a.links), geschrieben(a.rechts)];
    // misconception: "the bigger the denominator, the bigger the fraction"
    return l.n !== r.n && antwort.zeichen === zeichenFuer(l.n, r.n);
  },

  vergleichNachZaehler(a, antwort) {
    if (a.typ !== "vergleich" || antwort.typ !== "vergleich" || !antwort.zeichen) return false;
    const [l, r] = [geschrieben(a.links), geschrieben(a.rechts)];
    return l.n !== r.n && antwort.zeichen === zeichenFuer(l.z, r.z);
  },

  kehrwert(a, antwort) {
    if (a.typ !== "zahl" || antwort.typ !== "zahl") return false;
    const e = leseEingabe(antwort.text);
    const richtig = geschrieben(a.antwort).wert;
    if (!e.ok || richtig.zaehler === 0 || Math.abs(richtig.zaehler) === richtig.nenner) return false;
    return e.wert.gleich(Bruch.von(richtig.nenner, richtig.zaehler));
  },

  bruchstrichAlsKomma(a, antwort) {
    if (a.typ !== "zahl" || antwort.typ !== "zahl") return false;
    const e = leseEingabe(antwort.text);
    if (!e.ok || e.form !== "dezimal") return false;
    const text = antwort.text.replace(/\s+/g, "").replace(".", ",");
    const richtig = geschrieben(a.antwort);
    const kandidaten = [`${richtig.wert.zaehler},${richtig.wert.nenner}`, `${richtig.z},${richtig.n}`];
    // also the fraction given in the task text via template, e.g. {a} = 1/4 -> "1,4"
    for (const p of Object.values(a.kontext ?? {})) if (p.art === "bruch") kandidaten.push(`${p.z},${p.n}`);
    return kandidaten.includes(text);
  },

  markiertZaehlerStattAnteil(a, antwort) {
    if (a.typ !== "markieren" || antwort.typ !== "markieren") return false;
    const ziel = geschrieben(a.ziel);
    return Number(a.teile) !== ziel.n && antwort.markiert === ziel.z;
  },

  zahlenstrahlFalscheEinteilung(a, antwort) {
    if (a.typ !== "zahlenstrahl" || antwort.typ !== "zahlenstrahl" || antwort.position === null) return false;
    const ziel = geschrieben(a.ziel);
    const einteilung = Number(a.einteilung);
    if (einteilung === ziel.n) return false;
    const von = geschrieben(a.von).wert.alsZahl();
    const bis = geschrieben(a.bis).wert.alsZahl();
    // counted "z" scale steps, as if each step were 1/n
    const falschePosition = von + (ziel.z * (bis - von)) / einteilung;
    return Math.abs(antwort.position - falschePosition) <= zahlenstrahlToleranz(a);
  },

  reihenfolgeNachNenner(a, antwort) {
    if (a.typ !== "ordnen" || antwort.typ !== "ordnen") return false;
    const nenner = antwort.reihenfolge.map((i) => geschrieben(a.zahlen[i]).n);
    if (new Set(nenner).size < 2) return false;
    const faktor = a.richtung === "aufsteigend" ? 1 : -1;
    return nenner.every((n, i) => i === 0 || (n - nenner[i - 1]) * faktor >= 0);
  },

  reihenfolgeUmgekehrt(a, antwort) {
    if (a.typ !== "ordnen" || antwort.typ !== "ordnen") return false;
    const werte = antwort.reihenfolge.map((i) => geschrieben(a.zahlen[i]).wert);
    const faktor = a.richtung === "aufsteigend" ? -1 : 1; // opposite direction
    return werte.every((w, i) => i === 0 || w.vergleiche(werte[i - 1]) * faktor >= 0);
  },

  vergleichNachLaenge(a, antwort) {
    const p = dezimalPaar(a);
    if (!p || antwort.typ !== "vergleich" || !antwort.zeichen) return false;
    // digits after the comma compared like whole numbers: 25 > 3, 50 > 5
    return antwort.zeichen === zeichenFuer(Number(p.l.nach), Number(p.r.nach));
  },

  vergleichNachErsterZiffer(a, antwort) {
    if (a.typ !== "vergleich" || antwort.typ !== "vergleich" || !antwort.zeichen) return false;
    const [l, r] = [ziffernGanz(a.links), ziffernGanz(a.rechts)];
    if (!l || !r || l.length === r.length) return false;
    // read like words in a dictionary: the first different digit decides
    const lexikon = l < r ? "<" : l > r ? ">" : "=";
    return lexikon !== zeichenFuer(Number(l), Number(r)) && antwort.zeichen === lexikon;
  },

  vergleichKuerzerGroesser(a, antwort) {
    const p = dezimalPaar(a);
    if (!p || antwort.typ !== "vergleich" || !antwort.zeichen) return false;
    return antwort.zeichen === (p.l.nach.length < p.r.nach.length ? ">" : "<");
  },

  reihenfolgeNachNachkomma(a, antwort) {
    if (a.typ !== "ordnen" || antwort.typ !== "ordnen") return false;
    const d = antwort.reihenfolge.map((i) => dezimalGeschrieben(a.zahlen[i]));
    if (d.some((x) => !x) || new Set(d.map((x) => x!.nach.length)).size < 2) return false;
    const schluessel = d.map((x) => x!.ganze * 1e6 + Number(x!.nach));
    const faktor = a.richtung === "aufsteigend" ? 1 : -1;
    return schluessel.every((k, i) => i === 0 || (k - schluessel[i - 1]) * faktor >= 0);
  },

  stellenwertVerschoben(a, antwort) {
    if (a.typ !== "zahl" || antwort.typ !== "zahl") return false;
    const e = leseEingabe(antwort.text);
    const richtig = geschrieben(a.antwort).wert;
    if (!e.ok || richtig.zaehler === 0) return false;
    return [10, 100, 1000].some((f) => e.wert.gleich(richtig.mal(Bruch.ganz(f))) || e.wert.gleich(richtig.durch(Bruch.ganz(f))));
  },

  antwortGleich(a, antwort, eintrag) {
    if (a.typ !== "zahl" || antwort.typ !== "zahl" || !eintrag.erkennung.wert) return false;
    const e = leseEingabe(antwort.text);
    if (!e.ok) return false;
    let soll: string;
    try {
      soll = ersetzePlatzhalter(eintrag.erkennung.wert, a.kontext ?? {});
    } catch {
      return false; // placeholder does not fit this task
    }
    const w = leseEingabe(soll);
    return w.ok && e.wert.gleich(w.wert);
  },
};

/**
 * Finds the first matching typical mistake for a wrong answer.
 * Only the entries listed in aufgabe.fehler are tried (or all, if none are listed).
 */
export function erkenneFehler(
  aufgabe: KonkreteAufgabe,
  antwort: Antwort,
  katalog: readonly FehlerEintrag[],
): FehlerEintrag | undefined {
  const kandidaten = aufgabe.fehler ? katalog.filter((f) => aufgabe.fehler!.includes(f.id)) : katalog;
  return kandidaten.find((f) => ERKENNER[f.erkennung.art](aufgabe, antwort, f));
}
