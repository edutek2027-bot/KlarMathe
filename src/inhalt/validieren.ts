// Validates content files and produces clear German error messages.
// Two levels:
//   1. structure (schema.ts): are all fields there, with the right type?
//   2. content checks: do references exist, can numbers be read, are ids unique …
// "fehler" make the file unusable; "hinweise" are reminders (e.g. "PRÜFEN" texts).

import { z } from "zod";
import { Bruch } from "../mathe/bruch";
import { leseEingabe } from "../mathe/eingabe";
import { erzeugeAusVorlage } from "../aufgaben/erzeugen";
import {
  einstellungen as einstellungenSchema,
  lehrplan as lehrplanSchema,
  lernpaket as lernpaketSchema,
  type Aufgabe,
  type AufgabenEintrag,
  type Bild,
  type Einstellungen,
  type Lehrplan,
  type Lernpaket,
  type Vorlage,
} from "./schema";

z.config(z.locales.de());

export interface Meldung {
  /** where in the file, e.g. "ueben.standard[2].hilfen" */
  pfad: string;
  text: string;
}

export interface Pruefergebnis<T> {
  daten?: T;
  fehler: Meldung[];
  hinweise: Meldung[];
}

// ---------------------------------------------------------------------------
// Formatting of schema errors
// ---------------------------------------------------------------------------

type Pfad = readonly PropertyKey[];

export function pfadText(pfad: Pfad): string {
  let s = "";
  for (const teil of pfad) {
    if (typeof teil === "number") s += `[${teil}]`;
    else s += (s ? "." : "") + String(teil);
  }
  return s || "(ganze Datei)";
}

function wertBei(daten: unknown, pfad: Pfad): unknown {
  let aktuell = daten;
  for (const teil of pfad) {
    if (aktuell === null || typeof aktuell !== "object") return undefined;
    aktuell = (aktuell as Record<PropertyKey, unknown>)[teil as string];
  }
  return aktuell;
}

/** Adds the id of the nearest task/entry, so teachers find the place quickly. */
function mitId(daten: unknown, pfad: Pfad): string {
  for (let i = pfad.length; i > 0; i--) {
    const w = wertBei(daten, pfad.slice(0, i));
    if (w && typeof w === "object" && !Array.isArray(w) && typeof (w as { id?: unknown }).id === "string") {
      return `${pfadText(pfad)} (bei ID „${(w as { id: string }).id}“)`;
    }
  }
  return pfadText(pfad);
}

const TYPNAMEN: Record<string, string> = {
  string: "Text in Anführungszeichen",
  number: "Zahl",
  int: "ganze Zahl",
  boolean: "true oder false",
  array: "Liste [ … ]",
  object: "Objekt { … }",
};

function uebersetze(issue: z.core.$ZodIssue, daten: unknown, basis: Pfad, ausgabe: Meldung[]): void {
  const pfad = [...basis, ...issue.path];
  const ort = mitId(daten, pfad);

  switch (issue.code) {
    case "invalid_type": {
      const vorhanden = wertBei(daten, pfad);
      if (vorhanden === undefined) {
        const feld = String(pfad[pfad.length - 1] ?? "");
        ausgabe.push({ pfad: ort, text: `Pflichtfeld „${feld}“ fehlt.` });
      } else {
        ausgabe.push({ pfad: ort, text: `Falscher Typ: erwartet ${TYPNAMEN[issue.expected] ?? issue.expected}.` });
      }
      return;
    }
    case "unrecognized_keys":
      ausgabe.push({
        pfad: ort,
        text: `Unbekanntes Feld ${issue.keys.map((k) => `„${k}“`).join(", ")}. Vielleicht ein Tippfehler?`,
      });
      return;
    case "invalid_union": {
      const u = issue as z.core.$ZodIssueInvalidUnion & { note?: string; discriminator?: string; options?: unknown[] };
      if (u.note === "No matching discriminator") {
        ausgabe.push({
          pfad: mitId(daten, pfad.slice(0, -1)),
          text: `„${u.discriminator}“ fehlt oder ist unbekannt. Erlaubt: ${(u.options ?? []).join(", ")}.`,
        });
        return;
      }
      // task list entries: either a template reference ({"vorlage": …}) or a task
      const wert = wertBei(daten, pfad);
      const istVerweis = !!wert && typeof wert === "object" && "vorlage" in (wert as object);
      const zweig = u.errors.length === 2 ? u.errors[istVerweis ? 0 : 1] : u.errors[0];
      if (zweig && zweig.length > 0) {
        for (const unter of zweig) uebersetze(unter, daten, pfad, ausgabe);
      } else {
        ausgabe.push({ pfad: ort, text: "Ungültiger Eintrag." });
      }
      return;
    }
    default:
      ausgabe.push({ pfad: ort, text: issue.message });
  }
}

function strukturPruefen<T>(schema: z.ZodType<T>, daten: unknown): Pruefergebnis<T> {
  const r = schema.safeParse(daten);
  if (r.success) return { daten: r.data, fehler: [], hinweise: [] };
  const fehler: Meldung[] = [];
  for (const issue of r.error.issues) uebersetze(issue, daten, [], fehler);
  return { fehler, hinweise: [] };
}

// ---------------------------------------------------------------------------
// JSON reading with line numbers
// ---------------------------------------------------------------------------

export function leseJson(inhalt: string): { daten?: unknown; fehler?: Meldung } {
  try {
    return { daten: JSON.parse(inhalt) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const zeile = msg.match(/line (\d+) column (\d+)/);
    const ort = zeile ? `Zeile ${zeile[1]}, Spalte ${zeile[2]}` : "(Datei)";
    return {
      fehler: {
        pfad: ort,
        text:
          "Die Datei ist kein gültiges JSON. Häufige Ursachen: ein Komma zu viel vor } oder ], " +
          "ein fehlendes Komma zwischen zwei Einträgen, oder fehlende Anführungszeichen. " +
          `(Technische Meldung: ${msg})`,
      },
    };
  }
}

// ---------------------------------------------------------------------------
// Lehrplan
// ---------------------------------------------------------------------------

export function pruefeLehrplan(daten: unknown): Pruefergebnis<Lehrplan> {
  const ergebnis = strukturPruefen(lehrplanSchema, daten);
  const lp = ergebnis.daten;
  if (!lp) return ergebnis;

  const codes = new Set<string>();
  let offen = 0;
  lp.kompetenzen.forEach((k, i) => {
    const pfad = `kompetenzen[${i}] (${k.code})`;
    if (codes.has(k.code)) ergebnis.fehler.push({ pfad, text: `Der Code ${k.code} kommt doppelt vor.` });
    codes.add(k.code);
    if (!k.code.startsWith(`MS${k.klasse}-`) && !k.code.startsWith("VS")) {
      ergebnis.fehler.push({ pfad, text: `Code ${k.code} passt nicht zur Klasse ${k.klasse}.` });
    }
    if (k.lehrplantext.startsWith("PRÜFEN")) offen++;
  });
  lp.kompetenzen.forEach((k, i) => {
    for (const v of k.voraussetzungen) {
      if (!codes.has(v)) {
        ergebnis.fehler.push({ pfad: `kompetenzen[${i}] (${k.code})`, text: `Voraussetzung ${v} gibt es in der Tabelle nicht.` });
      }
      if (v === k.code) {
        ergebnis.fehler.push({ pfad: `kompetenzen[${i}] (${k.code})`, text: "Eine Kompetenz kann nicht ihre eigene Voraussetzung sein." });
      }
    }
  });
  if (offen > 0) {
    ergebnis.hinweise.push({
      pfad: "kompetenzen",
      text: `Bei ${offen} von ${lp.kompetenzen.length} Kompetenzen fehlt noch der offizielle Lehrplantext aus dem RIS („PRÜFEN“).`,
    });
  }
  if (ergebnis.fehler.length) delete ergebnis.daten;
  return ergebnis;
}

// ---------------------------------------------------------------------------
// Einstellungen
// ---------------------------------------------------------------------------

export function pruefeEinstellungen(daten: unknown): Pruefergebnis<Einstellungen> {
  const ergebnis = strukturPruefen(einstellungenSchema, daten);
  const e = ergebnis.daten;
  if (!e) return ergebnis;
  const n = e.notenschluessel;
  if (!(n["1"] > n["2"] && n["2"] > n["3"] && n["3"] > n["4"])) {
    ergebnis.fehler.push({
      pfad: "notenschluessel",
      text: "Die Grenzen müssen von Note 1 bis Note 4 kleiner werden (z. B. 0,89 > 0,76 > 0,63 > 0,5).",
    });
  }
  if (ergebnis.fehler.length) delete ergebnis.daten;
  return ergebnis;
}

// ---------------------------------------------------------------------------
// Lernpaket
// ---------------------------------------------------------------------------

const PLATZHALTER = /\{([^{}]*)\}/g;
/** how many example tasks are generated from each template during the check */
const VORLAGEN_PROBEN = 30;

function kurz(a: Aufgabe): string {
  return a.frage.length > 60 ? a.frage.slice(0, 57) + "…" : a.frage;
}

function istVerweis(e: AufgabenEintrag): e is Extract<AufgabenEintrag, { vorlage: string }> {
  return "vorlage" in e;
}

/** All number fields of a task, with their path, for the "can this be read" check. */
function zahlFelder(a: Aufgabe): [string, string][] {
  const felder: [string, string][] = [];
  switch (a.typ) {
    case "zahl":
      felder.push(["antwort", a.antwort]);
      break;
    case "vergleich":
      felder.push(["links", a.links], ["rechts", a.rechts]);
      break;
    case "ordnen":
      a.zahlen.forEach((z, i) => felder.push([`zahlen[${i}]`, z]));
      break;
    case "zahlenstrahl":
      felder.push(["ziel", a.ziel], ["von", a.von], ["bis", a.bis]);
      break;
    case "markieren":
      felder.push(["ziel", a.ziel]);
      break;
    case "auswahl":
      break;
  }
  (a.bilder ?? []).forEach((b, i) => felder.push(...bildZahlen(b, `bilder[${i}]`)));
  if (a.typ === "auswahl") a.optionen.forEach((o, i) => o.bild && felder.push(...bildZahlen(o.bild, `optionen[${i}].bild`)));
  return felder;
}

function bildZahlen(b: Bild, pfad: string): [string, string][] {
  if (b.art === "rechnung") {
    return [...b.zahlen.map((z, i): [string, string] => [`${pfad}.zahlen[${i}]`, z]), ...(b.ergebnis ? [[`${pfad}.ergebnis`, b.ergebnis] as [string, string]] : [])];
  }
  if (b.art !== "zahlenstrahl") return [];
  return [[`${pfad}.von`, b.von], [`${pfad}.bis`, b.bis], ...b.punkte.map((p, i): [string, string] => [`${pfad}.punkte[${i}].wert`, p.wert])];
}

function alleTexte(wert: unknown, pfad: string, aus: [string, string][] = []): [string, string][] {
  if (typeof wert === "string") aus.push([pfad, wert]);
  else if (Array.isArray(wert)) wert.forEach((w, i) => alleTexte(w, `${pfad}[${i}]`, aus));
  else if (wert && typeof wert === "object") {
    for (const [k, w] of Object.entries(wert)) alleTexte(w, pfad ? `${pfad}.${k}` : k, aus);
  }
  return aus;
}

function lies(text: string): Bruch | null {
  const e = leseEingabe(text);
  return e.ok ? e.wert : null;
}

export function pruefeLernpaket(daten: unknown, lehrplan?: Lehrplan): Pruefergebnis<Lernpaket> {
  const ergebnis = strukturPruefen(lernpaketSchema, daten);
  const lp = ergebnis.daten;
  if (!lp) return ergebnis;

  const fehler = (pfad: string, text: string) => ergebnis.fehler.push({ pfad, text });
  const hinweis = (pfad: string, text: string) => ergebnis.hinweise.push({ pfad, text });

  /** table of values: all rows have the same number of values */
  const pruefeTabelle = (b: Extract<Bild, { art: "tabelle" }>, pfad: string) => {
    const n = b.zeilen[0].werte.length;
    b.zeilen.forEach((z, i) => {
      if (z.werte.length !== n) fehler(`${pfad}.zeilen[${i}]`, `Alle Zeilen der Tabelle brauchen gleich viele Werte (die erste hat ${n}).`);
    });
  };

  /** chart: names differ, the grid of the value axis stays readable */
  const pruefeDiagramm = (b: Extract<Bild, { art: "diagramm" }>, pfad: string) => {
    const namen = b.kategorien.map((k) => k.name);
    if (new Set(namen).size !== namen.length) fehler(pfad, "Zwei Kategorien des Diagramms haben denselben Namen.");
    const werte = b.kategorien.map((k) => k.wert).filter((w): w is number => typeof w === "number");
    if (b.skala && werte.length && Math.max(...werte) / b.skala > 20) {
      fehler(`${pfad}.skala`, `Bei der Skala ${b.skala} hätte das Diagramm mehr als 20 Linien. Wähle eine größere Skala.`);
    }
    if (b.form === "kreis" && werte.length === b.kategorien.length && werte.every((w) => w === 0)) fehler(pfad, "Ein Kreisdiagramm braucht mindestens einen Wert größer als 0.");
    if (b.form === "strichliste" && werte.some((w) => w > 60)) fehler(pfad, "Eine Strichliste mit mehr als 60 Strichen ist nicht mehr zählbar.");
  };

  /** boxplot: five values in order, all on the axis; a readable number of ticks */
  const pruefeBoxplot = (b: Extract<Bild, { art: "boxplot" }>, pfad: string) => {
    if (b.bis <= b.von) fehler(`${pfad}.bis`, "„bis“ muss größer als „von“ sein.");
    else if ((b.bis - b.von) / b.schritt > 20) fehler(`${pfad}.schritt`, "Mehr als 20 Teilstriche – wähle einen größeren „schritt“.");
    else if (Math.abs(Math.round((b.bis - b.von) / b.schritt) - (b.bis - b.von) / b.schritt) > 1e-9) fehler(`${pfad}.schritt`, "„bis − von“ muss ein Vielfaches von „schritt“ sein.");
    b.reihen.forEach((r, i) => {
      const w = r.werte.filter((x): x is number => typeof x === "number");
      if (w.length < 5) return;
      if (w.some((x, j) => j > 0 && x < w[j - 1])) fehler(`${pfad}.reihen[${i}].werte`, "Die Werte müssen geordnet sein: Minimum ≤ unteres Quartil ≤ Median ≤ oberes Quartil ≤ Maximum.");
      if (w[0] < b.von || w[4] > b.bis) fehler(`${pfad}.reihen[${i}].werte`, `Die Werte liegen nicht alle zwischen ${b.von} und ${b.bis}.`);
    });
    if (b.reihen.length > 1 && b.reihen.some((r) => !r.name)) fehler(`${pfad}.reihen`, "Bei mehreren Boxplots braucht jeder einen Namen.");
  };

  /** geometry: everything inside the drawing area, no zero-length segments or lines */
  const pruefeGeometrie = (b: Extract<Bild, { art: "geometrie" }>, pfad: string) => {
    const zahl = (v: number | string) => (typeof v === "number" ? v : null);
    const drin = (p: readonly [number | string, number | string], feld: string) => {
      const [x, y] = [zahl(p[0]), zahl(p[1])];
      if ((x !== null && x > b.breite) || (y !== null && y > b.hoehe)) {
        fehler(`${pfad}.${feld}`, `Der Punkt (${p[0]}|${p[1]}) liegt außerhalb der Zeichenfläche (${b.breite} × ${b.hoehe} Kästchen).`);
      }
    };
    if (b.ursprung && (b.ursprung[0] > b.breite || b.ursprung[1] > b.hoehe)) {
      fehler(`${pfad}.ursprung`, "Der Ursprung liegt außerhalb der Zeichenfläche.");
    }
    if (b.ursprung && b.hintergrund !== "koordinaten") fehler(`${pfad}.ursprung`, "Einen Ursprung gibt es nur beim Hintergrund „koordinaten“.");
    const gleich = (p: readonly [number | string, number | string], q: readonly [number | string, number | string]) =>
      zahl(p[0]) !== null && p[0] === q[0] && p[1] === q[1];
    b.elemente.forEach((e, i) => {
      const ort = `elemente[${i}]`;
      if (e.typ === "punkt") drin(e.bei, `${ort}.bei`);
      if (e.typ === "strecke") {
        drin(e.von, `${ort}.von`); drin(e.bis, `${ort}.bis`);
        if (gleich(e.von, e.bis)) fehler(`${pfad}.${ort}`, "Anfang und Ende der Strecke sind gleich.");
      }
      if (e.typ === "strahl") {
        drin(e.von, `${ort}.von`); drin(e.durch, `${ort}.durch`);
        if (gleich(e.von, e.durch)) fehler(`${pfad}.${ort}`, "Ein Strahl braucht zwei verschiedene Punkte.");
      }
      if (e.typ === "gerade") {
        drin(e.durch[0], `${ort}.durch[0]`); drin(e.durch[1], `${ort}.durch[1]`);
        if (gleich(e.durch[0], e.durch[1])) fehler(`${pfad}.${ort}`, "Eine Gerade braucht zwei verschiedene Punkte.");
      }
      if (e.typ === "rechterWinkel" || e.typ === "winkel") { drin(e.bei, `${ort}.bei`); drin(e.a, `${ort}.a`); drin(e.b, `${ort}.b`); }
      if (e.typ === "winkelmesser") drin(e.bei, `${ort}.bei`);
      if (e.typ === "winkelGrad") {
        drin(e.bei, `${ort}.bei`);
        const [x, y, g, st] = [e.bei[0], e.bei[1], e.grad, e.start].map(zahl);
        if (x !== null && y !== null && g !== null && st !== null) {
          for (const w of [st, st + g]) {
            const ex = x + e.laenge * Math.cos((w * Math.PI) / 180), ey = y + e.laenge * Math.sin((w * Math.PI) / 180);
            if (ex < -0.01 || ey < -0.01 || ex > b.breite + 0.01 || ey > b.hoehe + 0.01) {
              fehler(`${pfad}.${ort}`, `Ein Schenkel des Winkels ragt aus der Zeichenfläche hinaus. Mach „laenge“ kleiner oder die Zeichenfläche größer.`);
              break;
            }
          }
        }
      }
      if (e.typ === "vieleck") e.punkte.forEach((q, j) => drin(q, `${ort}.punkte[${j}]`));
      if (e.typ === "koerper") {
        const [x, y] = e.mitte.map(zahl);
        const kugel = e.form === "kugel";
        if (!kugel && e.hoehe === undefined) fehler(`${pfad}.${ort}`, `Ein ${e.form === "kegel" ? "Kegel" : "Zylinder"} braucht eine „hoehe“.`);
        if (kugel && e.hoehe !== undefined) fehler(`${pfad}.${ort}`, "Eine Kugel hat keine „hoehe“.");
        const unten = kugel ? e.radius : e.radius * 0.3;
        const oben = kugel ? e.radius : (e.hoehe ?? 0) + (e.form === "zylinder" ? e.radius * 0.3 : 0);
        if (x !== null && y !== null && (x - e.radius < -0.01 || y - unten < -0.01 || x + e.radius > b.breite + 0.01 || y + oben > b.hoehe + 0.01)) {
          fehler(`${pfad}.${ort}`, `Der Körper ragt aus der Zeichenfläche hinaus. Mach ihn kleiner oder die Zeichenfläche größer.`);
        }
      }
      if (e.typ === "kreis") {
        drin(e.mitte, `${ort}.mitte`);
        const [x, y] = e.mitte.map(zahl);
        if (x !== null && y !== null && (x - e.radius < -0.01 || y - e.radius < -0.01 || x + e.radius > b.breite + 0.01 || y + e.radius > b.hoehe + 0.01)) {
          fehler(`${pfad}.${ort}`, `Der Kreis ragt aus der Zeichenfläche hinaus. Mach „radius“ kleiner oder die Zeichenfläche größer.`);
        }
      }
    });
  };

  /** written calculation: numbers readable, shown result correct */
  const pruefeRechnung = (b: Extract<Bild, { art: "rechnung" }>, pfad: string) => {
    if ([...b.zahlen, b.ergebnis ?? ""].some((z) => z.includes("{"))) return; // template, checked after generation
    const zahlen = b.zahlen.map(lies);
    zahlen.forEach((z, i) => z || fehler(`${pfad}.zahlen[${i}]`, `„${b.zahlen[i]}“ ist keine lesbare Zahl.`));
    const ergebnis = b.ergebnis ? lies(b.ergebnis) : null;
    if (b.ergebnis && !ergebnis) fehler(`${pfad}.ergebnis`, `„${b.ergebnis}“ ist keine lesbare Zahl.`);
    if (ergebnis && zahlen.every((z) => z)) {
      const soll = zahlen.slice(1).reduce<Bruch>((s, z) => (b.rechenzeichen === "+" ? s.plus(z!) : s.minus(z!)), zahlen[0]!);
      if (!soll.gleich(ergebnis)) fehler(`${pfad}.ergebnis`, `Das Ergebnis der Rechnung stimmt nicht: richtig wäre ${soll.toString()}.`);
    }
  };

  // --- Status -------------------------------------------------------------
  if (lp.status === "Entwurf") hinweis("status", "Status: Entwurf. Die Einheit ist noch nicht fertig.");

  // --- Lehrplan references -------------------------------------------------
  const lehrplanCodes = new Map(lehrplan?.kompetenzen.map((k) => [k.code, k]) ?? []);
  const pruefeCode = (pfad: string, code: string) => {
    if (lehrplan && !lehrplanCodes.has(code)) fehler(pfad, `Kompetenz ${code} gibt es in der Lehrplan-Tabelle nicht.`);
  };
  lp.lehrplanBezug.kompetenzen.forEach((c, i) => {
    pruefeCode(`lehrplanBezug.kompetenzen[${i}]`, c);
    const k = lehrplanCodes.get(c);
    if (k && k.klasse !== lp.lehrplanBezug.klasse) {
      fehler(`lehrplanBezug.kompetenzen[${i}]`, `Kompetenz ${c} gehört zur ${k.klasse}. Klasse, das Lernpaket zur ${lp.lehrplanBezug.klasse}. Klasse.`);
    }
    if (k && k.kompetenzbereich !== lp.lehrplanBezug.kompetenzbereich) {
      fehler(`lehrplanBezug.kompetenzen[${i}]`, `Kompetenz ${c} gehört zum Bereich „${k.kompetenzbereich}“, nicht zu „${lp.lehrplanBezug.kompetenzbereich}“.`);
    }
  });
  lp.vorwissenCheck.beiNichtBestehen.empfehlung.forEach((c, i) => pruefeCode(`vorwissenCheck.beiNichtBestehen.empfehlung[${i}]`, c));

  // --- ids -----------------------------------------------------------------
  const vorlagen = new Map<string, Vorlage>();
  lp.vorlagen.forEach((v, i) => {
    if (vorlagen.has(v.id)) fehler(`vorlagen[${i}]`, `Die Vorlagen-ID „${v.id}“ kommt doppelt vor.`);
    vorlagen.set(v.id, v);
  });
  const fehlerIds = new Set<string>();
  lp.fehlerkatalog.forEach((f, i) => {
    if (fehlerIds.has(f.id)) fehler(`fehlerkatalog[${i}]`, `Die Fehler-ID „${f.id}“ kommt doppelt vor.`);
    fehlerIds.add(f.id);
    if (f.erkennung.art === "antwortGleich" && !f.erkennung.wert) {
      fehler(`fehlerkatalog[${i}].erkennung`, "Bei „antwortGleich“ muss ein „wert“ angegeben werden.");
    }
  });

  const aufgabenIds = new Map<string, string>();
  /**
   * modus "normal": a fixed task; "vorlage": the task inside a template (may contain
   * placeholders); "erzeugt": a task generated from a template (only content checks).
   */
  const pruefeAufgabe = (a: Aufgabe, pfad: string, modus: "normal" | "vorlage" | "erzeugt") => {
    const inVorlage = modus === "vorlage";
    const ort = modus === "erzeugt" ? pfad : `${pfad} (bei ID „${a.id}“)`;
    if (modus !== "erzeugt") {
      if (aufgabenIds.has(a.id)) fehler(ort, `Die Aufgaben-ID „${a.id}“ kommt doppelt vor (auch in ${aufgabenIds.get(a.id)}).`);
      aufgabenIds.set(a.id, pfad);
      if (a.kompetenz) pruefeCode(`${ort}.kompetenz`, a.kompetenz);
      (a.fehler ?? []).forEach((f, i) => {
        if (!fehlerIds.has(f)) fehler(`${ort}.fehler[${i}]`, `Den Fehler „${f}“ gibt es im Fehlerkatalog nicht.`);
      });
    }
    if (modus === "normal") {
      const platzhalterFelder: [string, unknown][] = [
        ["nenner", a.typ === "zahl" ? a.nenner : undefined],
        ["teile", a.typ === "markieren" ? a.teile : undefined],
        ["einteilung", a.typ === "zahlenstrahl" ? a.einteilung : undefined],
      ];
      for (const [feld, w] of platzhalterFelder) {
        if (typeof w === "string") fehler(`${ort}.${feld}`, `Platzhalter wie „${w}“ sind nur in Vorlagen erlaubt. Hier gehört eine Zahl hin.`);
      }
      for (const [feld, t] of alleTexte(a, "")) {
        if (/\{[^{}]*\}/.test(t)) fehler(`${ort}.${feld}`, `Platzhalter wie „{a}“ sind nur in Vorlagen erlaubt.`);
      }
    }

    // numbers must be readable (in templates only if they contain no placeholder)
    const zahlen = new Map<string, Bruch>();
    for (const [feld, wert] of zahlFelder(a)) {
      if (inVorlage && wert.includes("{")) continue;
      const b = lies(wert);
      if (!b) fehler(`${ort}.${feld}`, `„${wert}“ ist keine lesbare Zahl. Schreib z. B. 3/4, 0,5 oder 2.`);
      else zahlen.set(feld, b);
    }

    const alleBilder: [string, Bild][] = [
      ...(a.bilder ?? []).map((b, i): [string, Bild] => [`bilder[${i}]`, b]),
      ...(a.typ === "auswahl" ? a.optionen.flatMap((o, i): [string, Bild][] => (o.bild ? [[`optionen[${i}].bild`, o.bild]] : [])) : []),
    ];
    if (modus === "normal") {
      for (const [feld, b] of alleBilder) {
        const werte =
          b.art === "zahlenstrahl" ? [b.einteilung]
          : b.art === "geometrie"
            ? b.elemente.flatMap((e) => [...Object.values(e).filter(Array.isArray).flat(3), ...(e.typ === "winkelGrad" ? [e.grad, e.start] : [])])
          : b.art === "diagramm" ? b.kategorien.map((k) => k.wert)
          : b.art === "boxplot" ? b.reihen.flatMap((r) => r.werte)
          : b.art === "rechnung" || b.art === "tabelle" ? [] : [b.teile, b.gefaerbt];
        if (werte.some((w) => typeof w === "string")) fehler(`${ort}.${feld}`, "Platzhalter wie „{a.n}“ sind nur in Vorlagen erlaubt. Hier gehört eine Zahl hin.");
      }
    }
    for (const [feld, b] of alleBilder) {
      if (b.art === "rechnung") {
        pruefeRechnung(b, `${ort}.${feld}`);
        continue;
      }
      if (b.art === "tabelle") {
        pruefeTabelle(b, `${ort}.${feld}`);
        continue;
      }
      if (b.art === "geometrie") {
        pruefeGeometrie(b, `${ort}.${feld}`);
        continue;
      }
      if (b.art === "diagramm") {
        pruefeDiagramm(b, `${ort}.${feld}`);
        continue;
      }
      if (b.art === "boxplot") {
        pruefeBoxplot(b, `${ort}.${feld}`);
        continue;
      }
      if (b.art === "zahlenstrahl") continue;
      const teile = Number(b.teile);
      if (Number.isFinite(teile) && typeof b.gefaerbt === "number" && b.gefaerbt > teile) {
        fehler(`${ort}.${feld}`, `Es können nicht ${b.gefaerbt} von ${teile} Teilen gefärbt sein.`);
      }
      if (Number.isFinite(teile) && teile > 24 && b.art !== "rechteck") {
        fehler(`${ort}.${feld}`, `Mehr als 24 Teile gehen nur beim Rechteck (z. B. 100 Teile als Hundertstel-Quadrat), nicht beim ${b.art === "kreis" ? "Kreis" : "Streifen"}.`);
      }
    }

    switch (a.typ) {
      case "auswahl": {
        const optIds = new Set<string>();
        a.optionen.forEach((o, i) => {
          if (optIds.has(o.id)) fehler(`${ort}.optionen[${i}]`, `Die Antwort-ID „${o.id}“ kommt doppelt vor.`);
          optIds.add(o.id);
          if (!o.text && !o.bild) fehler(`${ort}.optionen[${i}]`, "Eine Antwortmöglichkeit braucht einen Text oder ein Bild.");
        });
        a.richtig.forEach((r, i) => {
          if (!optIds.has(r)) fehler(`${ort}.richtig[${i}]`, `„${r}“ ist keine der Antwortmöglichkeiten.`);
        });
        if (!a.mehrfach && a.richtig.length > 1) {
          fehler(`${ort}.richtig`, "Mehrere richtige Antworten sind nur mit „mehrfach“: true erlaubt.");
        }
        break;
      }
      case "markieren": {
        const ziel = zahlen.get("ziel");
        if (typeof a.teile !== "number") break;
        if (ziel && (ziel.vergleiche(Bruch.ganz(1)) > 0 || ziel.zaehler < 0)) {
          fehler(`${ort}.ziel`, "Man kann höchstens das ganze Bild markieren (Ziel zwischen 0 und 1).");
        } else if (ziel && (a.teile * ziel.zaehler) % ziel.nenner !== 0) {
          fehler(`${ort}.teile`, `${a.ziel} kann man in einem Bild mit ${a.teile} Teilen nicht genau markieren.`);
        }
        break;
      }
      case "zahlenstrahl": {
        const [ziel, von, bis] = [zahlen.get("ziel"), zahlen.get("von"), zahlen.get("bis")];
        if (von && bis && von.vergleiche(bis) >= 0) fehler(`${ort}.bis`, "„bis“ muss größer als „von“ sein.");
        else if (ziel && von && bis && (ziel.vergleiche(von) < 0 || ziel.vergleiche(bis) > 0)) {
          fehler(`${ort}.ziel`, `${a.ziel} liegt nicht zwischen ${a.von} und ${a.bis}.`);
        }
        else if (ziel && von && bis && typeof a.einteilung === "number") {
          // the point snaps to scale marks, so the target must be on one of them
          const schritte = ziel.minus(von).mal(Bruch.ganz(a.einteilung)).durch(bis.minus(von));
          if (!schritte.istGanz()) {
            fehler(`${ort}.einteilung`, `${a.ziel} liegt auf keinem Teilstrich (Einteilung ${a.einteilung}). Wähle z. B. eine Einteilung, die ein Vielfaches des Nenners ist.`);
          }
        }
        break;
      }
      case "zahl": {
        const antwort = zahlen.get("antwort");
        if (antwort && typeof a.nenner === "number" && !antwort.mitNenner(a.nenner)) {
          fehler(`${ort}.nenner`, `${a.antwort} lässt sich nicht mit dem Nenner ${a.nenner} schreiben.`);
        }
        if (antwort && a.format === "dezimal" && !antwort.hatEndlicheDezimaldarstellung()) {
          fehler(`${ort}.format`, `${a.antwort} hat keine endliche Dezimaldarstellung.`);
        }
        break;
      }
      default:
        break;
    }
  };

  const pruefeEintrag = (e: AufgabenEintrag, pfad: string) => {
    if (istVerweis(e)) {
      if (!vorlagen.has(e.vorlage)) fehler(`${pfad}.vorlage`, `Die Vorlage „${e.vorlage}“ gibt es nicht (siehe „vorlagen“).`);
    } else {
      pruefeAufgabe(e, pfad, "normal");
    }
  };

  // --- templates -----------------------------------------------------------
  lp.vorlagen.forEach((v, i) => {
    const pfad = `vorlagen[${i}] (bei ID „${v.id}“)`;
    const fehlerVorher = ergebnis.fehler.length;
    for (const [name, p] of Object.entries(v.parameter)) {
      if (p.art === "ganz" && p.min! > p.max!) fehler(`${pfad}.parameter.${name}`, "„min“ ist größer als „max“.");
      if (p.art === "wahl") {
        const felder = Object.keys(p.optionen[0]).sort().join(", ");
        p.optionen.forEach((o, j) => {
          if (Object.keys(o).sort().join(", ") !== felder) {
            fehler(`${pfad}.parameter.${name}.optionen[${j}]`, `Alle Möglichkeiten brauchen dieselben Felder (${felder}).`);
          }
        });
      }
      if (p.art === "bruch") {
        if (!Array.isArray(p.nenner) && (p.nenner.min > p.nenner.max || p.nenner.min < 1)) {
          fehler(`${pfad}.parameter.${name}.nenner`, "Der Nenner-Bereich ist ungültig (min ≥ 1 und min ≤ max).");
        }
        if (p.zaehler && p.zaehler.min > p.zaehler.max) fehler(`${pfad}.parameter.${name}.zaehler`, "„min“ ist größer als „max“.");
      }
      if (p.art === "dezimal") {
        if (p.ganze && (p.ganze.min > p.ganze.max || p.ganze.min < 0)) {
          fehler(`${pfad}.parameter.${name}.ganze`, "Der Bereich ist ungültig (min ≥ 0 und min ≤ max).");
        }
        const n = 10 ** p.stellen;
        if (p.nachkomma && (p.nachkomma.min > p.nachkomma.max || p.nachkomma.min < 1 || p.nachkomma.max > n - 1)) {
          fehler(`${pfad}.parameter.${name}.nachkomma`, `Der Bereich ist ungültig: Bei ${p.stellen} Nachkommastelle(n) geht er von 1 bis ${n - 1}.`);
        }
      }
    }
    v.bedingungen.forEach((b, j) => {
      if (b.art === "nichtNull") {
        for (const a of b.parameter) {
          for (const n of a.match(/(?<![.\w])[a-z](?![\w])/g) ?? []) {
            if (!(n in v.parameter)) fehler(`${pfad}.bedingungen[${j}]`, `In „${a}“: Parameter „${n}“ ist nicht definiert.`);
          }
        }
        return;
      }
      if (b.parameter.length < 2) fehler(`${pfad}.bedingungen[${j}]`, `Die Bedingung „${b.art}“ braucht mindestens zwei Parameter.`);
      b.parameter.forEach((name) => {
        if (!(name in v.parameter)) fehler(`${pfad}.bedingungen[${j}]`, `Parameter „${name}“ ist nicht definiert.`);
      });
    });
    for (const [ort, t] of alleTexte(v.aufgabe, "aufgabe")) {
      for (const m of t.matchAll(PLATZHALTER)) {
        const namen = m[1].match(/(?<![.\w])[a-z](?![\w])/g) ?? [];
        if (namen.length === 0) fehler(`${pfad}.${ort}`, `Platzhalter „{${m[1]}}“ ist ungültig.`);
        for (const n of namen) {
          if (!(n in v.parameter)) fehler(`${pfad}.${ort}`, `Platzhalter „{${m[1]}}“: Parameter „${n}“ ist nicht definiert.`);
        }
      }
    }
    pruefeAufgabe(v.aufgabe, `${pfad}.aufgabe`, "vorlage");

    // try the template (only if it has no errors so far): generate some tasks
    // and check them like normal tasks
    if (ergebnis.fehler.length === fehlerVorher) {
      for (let seed = 1; seed <= VORLAGEN_PROBEN; seed++) {
        try {
          const erzeugt = erzeugeAusVorlage(v, seed);
          const anzahl = ergebnis.fehler.length;
          pruefeAufgabe(erzeugt, `${pfad} → erzeugte Aufgabe „${kurz(erzeugt)}“`, "erzeugt");
          if (ergebnis.fehler.length > anzahl) break; // one example is enough
        } catch (e) {
          fehler(pfad, e instanceof Error ? e.message : String(e));
          break;
        }
      }
    }
  });

  // --- pictures in explanations and worked examples --------------------------
  lp.erklaerung.abschnitte.forEach((ab, i) =>
    ab.bilder?.forEach((b, j) => {
      if (b.art === "rechnung") pruefeRechnung(b, `erklaerung.abschnitte[${i}].bilder[${j}]`);
      if (b.art === "tabelle") pruefeTabelle(b, `erklaerung.abschnitte[${i}].bilder[${j}]`);
      if (b.art === "geometrie") pruefeGeometrie(b, `erklaerung.abschnitte[${i}].bilder[${j}]`);
      if (b.art === "diagramm") pruefeDiagramm(b, `erklaerung.abschnitte[${i}].bilder[${j}]`);
      if (b.art === "boxplot") pruefeBoxplot(b, `erklaerung.abschnitte[${i}].bilder[${j}]`);
    }),
  );
  lp.musterbeispiele.forEach((m, i) =>
    m.bilder?.forEach((b, j) => {
      if (b.art === "rechnung") pruefeRechnung(b, `musterbeispiele[${i}].bilder[${j}]`);
      if (b.art === "tabelle") pruefeTabelle(b, `musterbeispiele[${i}].bilder[${j}]`);
      if (b.art === "geometrie") pruefeGeometrie(b, `musterbeispiele[${i}].bilder[${j}]`);
      if (b.art === "diagramm") pruefeDiagramm(b, `musterbeispiele[${i}].bilder[${j}]`);
      if (b.art === "boxplot") pruefeBoxplot(b, `musterbeispiele[${i}].bilder[${j}]`);
    }),
  );

  // --- all task lists ------------------------------------------------------
  lp.vorwissenCheck.aufgaben.forEach((a, i) => pruefeAufgabe(a, `vorwissenCheck.aufgaben[${i}]`, "normal"));
  for (const stufe of ["grundlagen", "standard", "standardAHS"] as const) {
    lp.ueben[stufe].forEach((e, i) => pruefeEintrag(e, `ueben.${stufe}[${i}]`));
  }
  lp.hausuebung.aufgaben.forEach((e, i) => pruefeEintrag(e, `hausuebung.aufgaben[${i}]`));
  lp.wiederholung.aufgaben.forEach((e, i) => pruefeEintrag(e, `wiederholung.aufgaben[${i}]`));
  lp.lernzielkontrolle.aufgaben.forEach((e, i) => pruefeEintrag(e, `lernzielkontrolle.aufgaben[${i}]`));

  const aufgabeVon = (e: AufgabenEintrag): Aufgabe | undefined => (istVerweis(e) ? vorlagen.get(e.vorlage)?.aufgabe : e);

  // Hausübung: at least one word problem
  if (!lp.hausuebung.aufgaben.some((e) => aufgabeVon(e)?.textaufgabe)) {
    fehler("hausuebung.aufgaben", "Die Hausübung braucht mindestens 1 Textaufgabe („textaufgabe“: true).");
  }

  // Lernzielkontrolle: each task needs a level and a competence for the evaluation
  const einzigeKompetenz = lp.lehrplanBezug.kompetenzen.length === 1;
  let ahs = 0;
  lp.lernzielkontrolle.aufgaben.forEach((e, i) => {
    const a = aufgabeVon(e);
    if (!a) return;
    const niveau = (istVerweis(e) ? e.niveau : undefined) ?? a.niveau;
    if (!niveau) fehler(`lernzielkontrolle.aufgaben[${i}]`, "In der Lernzielkontrolle braucht jede Aufgabe ein „niveau“ (grundlagen, standard oder standardAHS).");
    if (niveau === "standardAHS") ahs++;
    if (!a.kompetenz && !einzigeKompetenz) {
      fehler(`lernzielkontrolle.aufgaben[${i}]`, "Das Lernpaket hat mehrere Kompetenzen: Gib bei jeder Testaufgabe die „kompetenz“ an.");
    }
  });
  if (ahs === 0) hinweis("lernzielkontrolle", "Es gibt keine Aufgabe auf Niveau „standardAHS“. Dann kann dieses Niveau im Test nicht erreicht werden.");

  if (ergebnis.fehler.length) delete ergebnis.daten;
  return ergebnis;
}
