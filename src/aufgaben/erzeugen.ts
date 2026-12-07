// Turns templates ("vorlagen") into concrete tasks with fresh numbers,
// following the rules of the template (denominator range, reducible or not, …).

import { ggT } from "../mathe/bruch";
import { leseEingabe } from "../mathe/eingabe";
import type { Aufgabe, AufgabenEintrag, Vorlage } from "../inhalt/schema";
import { ersetzeUeberall, rechne, type Kontext, type Parameterwert } from "./platzhalter";
import { Zufall } from "./zufall";

export class VorlagenFehler extends Error {}

/** A task ready to be shown: no placeholders left. */
export type KonkreteAufgabe = Aufgabe & {
  /** generated parameter values (only for tasks from templates) */
  kontext?: Kontext;
  /** id of the template it was made from */
  vorlage?: string;
};

const MAX_VERSUCHE = 2000;

type BruchParameter = Extract<Vorlage["parameter"][string], { art: "bruch" }>;
type DezimalParameter = Extract<Vorlage["parameter"][string], { art: "dezimal" }>;

function erzeugeDezimal(p: DezimalParameter, zufall: Zufall): Parameterwert | null {
  const n = 10 ** p.stellen;
  const g = zufall.ganz(p.ganze?.min ?? 0, p.ganze?.max ?? 0);
  const min = Math.max(1, p.nachkomma?.min ?? 1);
  const max = Math.min(n - 1, p.nachkomma?.max ?? n - 1);
  if (min > max) return null;
  const r = zufall.ganz(min, max);
  if (r % 10 === 0) return null; // the last digit must not be 0 (0,30 would have only 1 real place)
  return { art: "dezimal", z: g * n + r, n, stellen: p.stellen };
}

function erzeugeBruch(p: BruchParameter, zufall: Zufall): Parameterwert | null {
  const n = Array.isArray(p.nenner) ? zufall.waehle(p.nenner) : zufall.ganz(p.nenner.min, p.nenner.max);
  let min = p.zaehler?.min ?? 1;
  let max = p.zaehler?.max ?? (p.echt ? n - 1 : 2 * n);
  if (p.echt) max = Math.min(max, n - 1);
  min = Math.max(min, 0);
  if (min > max) return null;
  const z = zufall.ganz(min, max);
  if (p.kuerzbar === true && ggT(z, n) <= 1) return null;
  if (p.kuerzbar === false && ggT(z, n) > 1) return null;
  return { art: "bruch", z, n };
}

function paare<T>(liste: T[]): [T, T][] {
  const ergebnis: [T, T][] = [];
  for (let i = 0; i < liste.length; i++) for (let j = i + 1; j < liste.length; j++) ergebnis.push([liste[i], liste[j]]);
  return ergebnis;
}

function wert(p: Parameterwert): [number, number] {
  if (p.art === "wahl") throw new VorlagenFehler("Mit Auswahl-Parametern geht nur die Bedingung „verschieden“.");
  return p.art === "ganz" ? [p.wert, 1] : [p.z, p.n];
}

function bedingungErfuellt(b: Vorlage["bedingungen"][number], kontext: Kontext, vorlageId: string): boolean {
  if (b.art === "nichtNull") return b.parameter.every((a) => rechne(a, kontext).zaehler !== 0);
  const werte = b.parameter.map((name) => {
    const p = kontext[name];
    if (!p) throw new VorlagenFehler(`Vorlage „${vorlageId}“: Parameter „${name}“ ist nicht definiert.`);
    return p;
  });
  const brueche = () =>
    werte.map((p) => {
      if (p.art !== "bruch") {
        throw new VorlagenFehler(`Vorlage „${vorlageId}“: Die Bedingung „${b.art}“ gilt nur für Brüche.`);
      }
      return p;
    });
  switch (b.art) {
    case "verschieden":
      if (werte.some((p) => p.art === "wahl")) return paare(werte).every(([x, y]) => JSON.stringify(x) !== JSON.stringify(y));
      return paare(werte).every(([x, y]) => wert(x)[0] !== wert(y)[0] || wert(x)[1] !== wert(y)[1]);
    case "nichtGleichwertig":
      return paare(werte).every(([x, y]) => wert(x)[0] * wert(y)[1] !== wert(y)[0] * wert(x)[1]);
    case "gleicherNenner":
      return paare(brueche()).every(([x, y]) => x.n === y.n);
    case "verschiedenerNenner":
      return paare(brueche()).every(([x, y]) => x.n !== y.n);
    case "gleicherZaehler":
      return paare(brueche()).every(([x, y]) => x.z === y.z);
    case "verschiedenerZaehler":
      return paare(brueche()).every(([x, y]) => x.z !== y.z);
    case "aufsteigend":
    case "absteigend": {
      const f = b.art === "aufsteigend" ? 1 : -1;
      return werte.every((p, i) => {
        if (i === 0) return true;
        const [[z1, n1], [z2, n2]] = [wert(werte[i - 1]), wert(p)];
        return (z2 * n1 - z1 * n2) * f > 0;
      });
    }
    case "gleicheGanze": {
      const ganze = werte.map((p) => Math.floor(wert(p)[0] / wert(p)[1]));
      return ganze.every((g) => g === ganze[0]);
    }
  }
}

/** Generates parameter values that satisfy all rules of the template. */
export function erzeugeParameter(vorlage: Vorlage, zufall: Zufall): Kontext {
  for (let versuch = 0; versuch < MAX_VERSUCHE; versuch++) {
    const kontext: Kontext = {};
    let ok = true;
    for (const [name, p] of Object.entries(vorlage.parameter)) {
      const w =
        p.art === "ganz"
          ? ({ art: "ganz", wert: p.werte ? zufall.waehle(p.werte) : zufall.ganz(p.min!, p.max!) } as const)
          : p.art === "dezimal"
            ? erzeugeDezimal(p, zufall)
            : p.art === "wahl"
              ? ({ art: "wahl", werte: zufall.waehle(p.optionen) } as const)
              : erzeugeBruch(p, zufall);
      if (!w) {
        ok = false;
        break;
      }
      kontext[name] = w;
    }
    if (ok && vorlage.bedingungen.every((b) => bedingungErfuellt(b, kontext, vorlage.id))) return kontext;
  }
  throw new VorlagenFehler(
    `Vorlage „${vorlage.id}“: Nach ${MAX_VERSUCHE} Versuchen wurden keine passenden Zahlen gefunden. ` +
      "Sind die Regeln (Bereiche, „kuerzbar“, Bedingungen) vielleicht zu streng oder widersprüchlich?",
  );
}

function alsGanzzahl(w: unknown, feld: string, vorlageId: string, minimum = 1): number {
  const n = typeof w === "number" ? w : Number(w);
  if (!Number.isSafeInteger(n) || n < minimum) {
    throw new VorlagenFehler(`Vorlage „${vorlageId}“: „${feld}“ ergibt „${String(w)}“ – erwartet ist eine ganze Zahl ≥ ${minimum}.`);
  }
  return n;
}

/** a grid coordinate from a template ("{a+1}" -> number, also fractions like "7/2") */
function alsKoordinate(w: unknown, feld: string, vorlageId: string, max = 20): number {
  const e = typeof w === "number" ? null : leseEingabe(String(w));
  const n = typeof w === "number" ? w : e?.ok ? e.wert.alsZahl() : NaN;
  if (!Number.isFinite(n) || n < 0 || n > max) {
    throw new VorlagenFehler(`Vorlage „${vorlageId}“: „${feld}“ ergibt „${String(w)}“ – erwartet ist eine Zahl von 0 bis ${max}.`);
  }
  return n;
}

/** Fills in the template and returns a concrete task. Same seed = same task. */
export function erzeugeAusVorlage(vorlage: Vorlage, seed: number): KonkreteAufgabe {
  const zufall = new Zufall(seed);
  const kontext = erzeugeParameter(vorlage, zufall);
  let aufgabe: KonkreteAufgabe;
  try {
    aufgabe = ersetzeUeberall(vorlage.aufgabe, kontext) as KonkreteAufgabe;
  } catch (e) {
    throw new VorlagenFehler(`Vorlage „${vorlage.id}“: ${e instanceof Error ? e.message : String(e)}`);
  }

  // numeric fields may have been placeholders – make them numbers
  if (aufgabe.typ === "zahl" && aufgabe.nenner !== undefined) aufgabe.nenner = alsGanzzahl(aufgabe.nenner, "nenner", vorlage.id);
  if (aufgabe.typ === "markieren") aufgabe.teile = alsGanzzahl(aufgabe.teile, "teile", vorlage.id);
  if (aufgabe.typ === "zahlenstrahl") aufgabe.einteilung = alsGanzzahl(aufgabe.einteilung, "einteilung", vorlage.id);

  // numbers in pictures (e.g. "teile": "{a.n}")
  const bilder = [...(aufgabe.bilder ?? []), ...(aufgabe.typ === "auswahl" ? aufgabe.optionen.flatMap((o) => (o.bild ? [o.bild] : [])) : [])];
  for (const b of bilder) {
    if (b.art === "zahlenstrahl") b.einteilung = alsGanzzahl(b.einteilung, "einteilung", vorlage.id);
    else if (b.art === "geometrie") {
      const k = (v: number | string, feld: string) => alsKoordinate(v, feld, vorlage.id);
      for (const e of b.elemente) {
        if (e.typ === "punkt") e.bei = [k(e.bei[0], "bei"), k(e.bei[1], "bei")];
        if (e.typ === "strecke") { e.von = [k(e.von[0], "von"), k(e.von[1], "von")]; e.bis = [k(e.bis[0], "bis"), k(e.bis[1], "bis")]; }
        if (e.typ === "strahl") { e.von = [k(e.von[0], "von"), k(e.von[1], "von")]; e.durch = [k(e.durch[0], "durch"), k(e.durch[1], "durch")]; }
        if (e.typ === "gerade") e.durch = [[k(e.durch[0][0], "durch"), k(e.durch[0][1], "durch")], [k(e.durch[1][0], "durch"), k(e.durch[1][1], "durch")]];
        if (e.typ === "winkelGrad") {
          e.bei = [k(e.bei[0], "bei"), k(e.bei[1], "bei")];
          e.grad = alsKoordinate(e.grad, "grad", vorlage.id, 360);
          e.start = alsKoordinate(e.start, "start", vorlage.id, 360);
        }
        if (e.typ === "winkelmesser") e.bei = [k(e.bei[0], "bei"), k(e.bei[1], "bei")];
        if (e.typ === "koerper") e.mitte = [k(e.mitte[0], "mitte"), k(e.mitte[1], "mitte")];
        if (e.typ === "kreis") e.mitte = [k(e.mitte[0], "mitte"), k(e.mitte[1], "mitte")];
        if (e.typ === "vieleck") e.punkte = e.punkte.map((q) => [k(q[0], "punkte"), k(q[1], "punkte")] as [number, number]);
        if (e.typ === "rechterWinkel" || e.typ === "winkel") { e.bei = [k(e.bei[0], "bei"), k(e.bei[1], "bei")]; e.a = [k(e.a[0], "a"), k(e.a[1], "a")]; e.b = [k(e.b[0], "b"), k(e.b[1], "b")]; }
      }
    } else if (b.art === "diagramm") {
      for (const k of b.kategorien) k.wert = alsGanzzahl(k.wert, "wert", vorlage.id, 0);
    } else if (b.art === "boxplot") {
      for (const r of b.reihen) r.werte = r.werte.map((w) => alsKoordinate(w, "werte", vorlage.id, 100000)) as typeof r.werte;
    } else if (b.art !== "rechnung" && b.art !== "tabelle") {
      b.teile = alsGanzzahl(b.teile, "teile", vorlage.id);
      b.gefaerbt = alsGanzzahl(b.gefaerbt, "gefaerbt", vorlage.id, 0);
    }
  }

  aufgabe.id = `${vorlage.aufgabe.id}~${(seed >>> 0).toString(36)}`;
  aufgabe.kontext = kontext;
  aufgabe.vorlage = vorlage.id;
  return aufgabe;
}

/**
 * Resolves one entry of a task list: a fixed task stays as it is, a template
 * reference gives "anzahl" different generated tasks.
 */
export function loeseEintrag(
  eintrag: AufgabenEintrag,
  vorlagen: ReadonlyMap<string, Vorlage>,
  zufall: Zufall,
): KonkreteAufgabe[] {
  if (!("vorlage" in eintrag)) return [eintrag];
  const vorlage = vorlagen.get(eintrag.vorlage);
  if (!vorlage) throw new VorlagenFehler(`Die Vorlage „${eintrag.vorlage}“ gibt es nicht.`);

  const ergebnis: KonkreteAufgabe[] = [];
  const gesehen = new Set<string>();
  for (let versuch = 0; ergebnis.length < eintrag.anzahl && versuch < eintrag.anzahl * 20; versuch++) {
    const a = erzeugeAusVorlage(vorlage, zufall.ganz(0, 2 ** 32 - 1));
    const schluessel = JSON.stringify(a.kontext);
    if (gesehen.has(schluessel)) continue; // no identical task twice in a row
    gesehen.add(schluessel);
    if (eintrag.niveau) a.niveau = eintrag.niveau;
    ergebnis.push(a);
  }
  return ergebnis;
}

/** Resolves a whole list (e.g. "ueben.standard"). */
export function loeseListe(
  eintraege: readonly AufgabenEintrag[],
  vorlagen: ReadonlyMap<string, Vorlage>,
  seed: number,
): KonkreteAufgabe[] {
  const zufall = new Zufall(seed);
  return eintraege.flatMap((e) => loeseEintrag(e, vorlagen, zufall));
}

/** Reads a number field of a concrete task (e.g. "3/4" or "0,5"). */
export function zahlVon(text: string) {
  const e = leseEingabe(text);
  if (!e.ok) throw new VorlagenFehler(`„${text}“ ist keine lesbare Zahl.`);
  return e;
}
