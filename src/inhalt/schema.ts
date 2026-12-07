// Content schema for KlarMathe. All teaching content lives in JSON files under
// "inhalte/". This file describes what those files must look like.
// Field names are German so that teachers can read the JSON files.
//
// Text fields may use two small markers:
//   **fett**   -> bold text
//   [[3/4]]    -> a nicely typeset fraction
// Inside "vorlagen", placeholders like {a}, {a.z}, {a.n} are allowed (see README).

import { z } from "zod";

// ---------------------------------------------------------------------------
// Grundbausteine
// ---------------------------------------------------------------------------

export const KOMPETENZBEREICHE = [
  "Zahlen und Maße",
  "Variablen und Funktionen",
  "Figuren und Körper",
  "Daten und Zufall",
] as const;

export const HANDLUNGSBEREICHE = [
  "Modellieren und Problemlösen",
  "Operieren",
  "Darstellen und Interpretieren",
  "Vermuten und Begründen",
] as const;

export const NIVEAUS = ["grundlagen", "standard", "standardAHS"] as const;

export const STATUS_WERTE = ["Entwurf", "fertig"] as const;

const text = z.string().trim().min(1, "Dieser Text darf nicht leer sein.");
const id = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]*$/, "Eine ID darf nur Kleinbuchstaben, Ziffern und Bindestriche enthalten (z. B. „vergleich-1“).");
export const kompetenzCode = z
  .string()
  .regex(/^(MS|VS)\d-(ZM|VF|FK|DZ)-\d{2}$/, "Ein Kompetenz-Code sieht so aus: MS1-ZM-04.");

/**
 * A whole number. Inside "vorlagen" it may also be a placeholder text like "{a.n}"
 * or "{a.n*2}"; in normal tasks only real numbers are allowed (checked in validieren.ts).
 */
const ganzOderPlatzhalter = (min: number, max: number) =>
  z.union([
    z.number().int().min(min).max(max),
    z.string().regex(/^\{[^{}]+\}$/, "Hier gehört eine ganze Zahl hin (in Vorlagen auch ein Platzhalter wie „{a.n}“)."),
  ]);

/** A number written as text: "3/4", "0,5", "2", "1 1/2". Checked further in validieren.ts. */
const zahlText = z.string().trim().min(1, "Hier fehlt eine Zahl, z. B. „3/4“ oder „0,5“.");

// ---------------------------------------------------------------------------
// Bilder (Bruchmodelle, Zahlenstrahl)
// ---------------------------------------------------------------------------

const bruchmodell = z.strictObject({
  art: z.enum(["kreis", "streifen", "rechteck"]),
  /** in how many equal parts the model is divided (circles up to 24, rectangles up to 100 = Hundertstel) */
  teile: ganzOderPlatzhalter(1, 100),
  /** how many parts are coloured */
  gefaerbt: ganzOderPlatzhalter(0, 100).default(0),
  beschriftung: z.string().optional(),
});

const zahlenstrahlBild = z.strictObject({
  art: z.literal("zahlenstrahl"),
  von: zahlText.default("0"),
  bis: zahlText.default("1"),
  /** number of equal steps between "von" and "bis" */
  einteilung: ganzOderPlatzhalter(1, 24),
  punkte: z.array(z.strictObject({ wert: zahlText, beschriftung: z.string().optional() })).default([]),
});

/** written addition/subtraction with the numbers aligned at the comma ("Komma unter Komma") */
const rechnungBild = z.strictObject({
  art: z.literal("rechnung"),
  zahlen: z.array(zahlText).min(2, "Eine Rechnung braucht mindestens 2 Zahlen.").max(4, "Höchstens 4 Zahlen."),
  rechenzeichen: z.enum(["+", "−"]),
  /** result below the line; leave out to show an empty line */
  ergebnis: zahlText.optional(),
  beschriftung: z.string().optional(),
});

/** a table of values (Wertetabelle), one row per quantity, e.g. "Anzahl" and "Preis in €"; "☐" marks a gap */
const tabelleBild = z.strictObject({
  art: z.literal("tabelle"),
  zeilen: z
    .array(z.strictObject({ titel: text, werte: z.array(z.string().trim()).min(1).max(8, "Höchstens 8 Werte pro Zeile.") }))
    .min(2, "Eine Tabelle braucht mindestens 2 Zeilen.")
    .max(3, "Höchstens 3 Zeilen."),
  beschriftung: z.string().optional(),
});

/** a coordinate on the grid: a number (0 … 20) or, in templates, a placeholder like "{a}" */
const koordinate = z.union([
  z.number().min(0).max(20),
  z.string().regex(/^\{[^{}]+\}$/, "Hier gehört eine Zahl hin (in Vorlagen auch ein Platzhalter wie „{a}“)."),
]);
const gitterpunkt = z.tuple([koordinate, koordinate]);
/** an angle in degrees (0 … 360), in templates also a placeholder */
const gradWert = z.union([
  z.number().min(0).max(360),
  z.string().regex(/^\{[^{}]+\}$/, "Hier gehört eine Gradzahl hin (in Vorlagen auch ein Platzhalter wie „{w}“)."),
]);
const elementName = z.string().trim().min(1).max(12).optional();

/** geometry on squared paper or in a coordinate system: points, segments, rays, lines, right-angle marks */
const geometrieBild = z.strictObject({
  art: z.literal("geometrie"),
  /** size in squares (Kästchen) */
  breite: z.number().int().min(2).max(16),
  hoehe: z.number().int().min(2).max(12),
  hintergrund: z.enum(["raster", "koordinaten", "leer"]).default("raster"),
  /** with "koordinaten": the square where the axes cross, e.g. [6, 4] shows x from −6 and y from −4.
   *  Element coordinates stay counted in squares from the bottom left corner. */
  ursprung: z.tuple([z.number().int().min(0), z.number().int().min(0)]).optional(),
  elemente: z
    .array(
      z.discriminatedUnion("typ", [
        z.strictObject({
          typ: z.literal("punkt"), bei: gitterpunkt, name: elementName,
          /** where the name is written next to the point */
          namenSeite: z.enum(["oben-rechts", "oben-links", "unten-rechts", "unten-links"]).optional(),
        }),
        z.strictObject({ typ: z.literal("strecke"), von: gitterpunkt, bis: gitterpunkt, name: elementName, endpunkte: z.boolean().default(true), gestrichelt: z.boolean().default(false) }),
        z.strictObject({ typ: z.literal("strahl"), von: gitterpunkt, durch: gitterpunkt, name: elementName }),
        z.strictObject({ typ: z.literal("gerade"), durch: z.tuple([gitterpunkt, gitterpunkt]), name: elementName }),
        /** right-angle mark at "bei" between the directions to "a" and "b" */
        z.strictObject({ typ: z.literal("rechterWinkel"), bei: gitterpunkt, a: gitterpunkt, b: gitterpunkt }),
        /** angle at "bei", measured counter-clockwise from the ray towards "a" to the ray towards "b"; drawn as an arc */
        z.strictObject({ typ: z.literal("winkel"), bei: gitterpunkt, a: gitterpunkt, b: gitterpunkt, name: elementName, schenkel: z.boolean().default(true) }),
        /** angle given in degrees: first leg in direction "start" (0° = to the right), opened counter-clockwise by "grad" */
        z.strictObject({
          typ: z.literal("winkelGrad"), bei: gitterpunkt, grad: gradWert, start: gradWert.default(0),
          laenge: z.number().min(0.5).max(12).default(3), name: elementName, schenkel: z.boolean().default(true),
        }),
        /** protractor (half of a Geodreieck) with an outer and an inner scale, centre at "bei", 0° to the right */
        z.strictObject({ typ: z.literal("winkelmesser"), bei: gitterpunkt, radius: z.number().min(2).max(6).default(3.5) }),
        /** a circle around "mitte"; with "ausschnitt" (degrees) only that sector (from 0° = right, counter-clockwise) is filled */
        z.strictObject({
          typ: z.literal("kreis"), mitte: gitterpunkt, radius: z.number().min(0.5).max(8),
          ausschnitt: z.number().min(1).max(359).optional(), name: elementName,
          /** white inside, e.g. the hole of a ring (draw it after the outer circle) */
          leer: z.boolean().default(false),
        }),
        /** a solid of revolution in oblique view: "mitte" is the centre of the base (sphere: of the sphere);
         *  hidden edges are dashed; rText and hText label radius and height (e.g. "r = 3 cm") */
        z.strictObject({
          typ: z.literal("koerper"), form: z.enum(["zylinder", "kegel", "kugel"]), mitte: gitterpunkt,
          radius: z.number().min(1).max(6), hoehe: z.number().min(1).max(10).optional(),
          rText: elementName, hText: elementName,
        }),
        /** a filled polygon, e.g. a rectangle */
        z.strictObject({ typ: z.literal("vieleck"), punkte: z.array(gitterpunkt).min(3).max(8), name: elementName }),
      ]),
    )
    .min(1)
    .max(24),
  /** what the picture shows, for screen readers (required: the picture carries the task) */
  beschreibung: text,
  beschriftung: z.string().optional(),
});

/** a count in a chart: a whole number (0 … 1000) or, in templates, a placeholder like "{a}" */
const diagrammWert = z.union([
  z.number().int().min(0).max(1000),
  z.string().regex(/^\{[^{}]+\}$/, "Hier gehört eine ganze Zahl hin (in Vorlagen auch ein Platzhalter wie „{a}“)."),
]);

/** data as a tally chart (Strichliste), a column chart (Säulendiagramm), a bar chart (Balkendiagramm)
 *  or a pie chart (Kreisdiagramm: slices in proportion to the values, werteZeigen writes the percentages) */
const diagrammBild = z.strictObject({
  art: z.literal("diagramm"),
  form: z.enum(["strichliste", "saeulen", "balken", "kreis"]),
  kategorien: z
    .array(z.strictObject({ name: z.string().trim().min(1).max(14, "Höchstens 14 Zeichen pro Name."), wert: diagrammWert }))
    .min(2, "Ein Diagramm braucht mindestens 2 Kategorien.")
    .max(7, "Höchstens 7 Kategorien."),
  /** distance between two grid lines of the value axis (default: chosen automatically) */
  skala: z.number().int().min(1).max(500).optional(),
  /** name of the value axis, e.g. "Anzahl der Kinder" */
  achse: z.string().trim().max(30).optional(),
  /** write the number on each column/bar (or next to each tally) */
  werteZeigen: z.boolean().default(false),
  beschriftung: z.string().optional(),
});

/** a value of a boxplot: a number (decimals allowed) or, in templates, a placeholder like "{a}" */
const boxplotWert = z.union([
  z.number().min(0).max(100000),
  z.string().regex(/^\{[^{}]+\}$/, "Hier gehört eine Zahl hin (in Vorlagen auch ein Platzhalter wie „{a}“)."),
]);

/** one or more boxplots above a number axis: werte = minimum, lower quartile, median, upper quartile, maximum */
const boxplotBild = z.strictObject({
  art: z.literal("boxplot"),
  von: z.number().min(0),
  bis: z.number(),
  /** distance between two labelled ticks of the axis */
  schritt: z.number().positive(),
  reihen: z
    .array(z.strictObject({ name: z.string().trim().min(1).max(10).optional(), werte: z.tuple([boxplotWert, boxplotWert, boxplotWert, boxplotWert, boxplotWert]) }))
    .min(1)
    .max(3),
  /** name of the axis, e.g. "Zeit in Sekunden" */
  achse: z.string().trim().max(30).optional(),
  beschriftung: z.string().optional(),
});

export const bild = z.discriminatedUnion("art", [bruchmodell, zahlenstrahlBild, rechnungBild, tabelleBild, geometrieBild, diagrammBild, boxplotBild]);

// ---------------------------------------------------------------------------
// Aufgaben (konkrete Aufgaben mit festen Zahlen)
// ---------------------------------------------------------------------------

const aufgabeBasis = {
  id,
  /** the question text */
  frage: text,
  bilder: z.array(bild).max(4).optional(),
  /** 2–3 graded hints; the last one may describe the way to the solution, never the answer itself */
  hilfen: z.array(text).min(2, "Jede Aufgabe braucht mindestens 2 Hilfen.").max(3, "Höchstens 3 Hilfen pro Aufgabe."),
  /** full worked solution, shown only after the task is finished */
  loesungsweg: text,
  kompetenz: kompetenzCode.optional(),
  handlungsbereich: z.enum(HANDLUNGSBEREICHE).optional(),
  niveau: z.enum(NIVEAUS).optional(),
  /** marks a word problem (Textaufgabe) */
  textaufgabe: z.boolean().optional(),
  /** ids from the Fehlerkatalog that should be checked for this task */
  fehler: z.array(id).optional(),
};

const zahlAufgabe = z.strictObject({
  ...aufgabeBasis,
  typ: z.literal("zahl"),
  antwort: zahlText,
  format: z.enum(["beliebig", "bruch", "gekuerzt", "dezimal", "gemischt"]).default("beliebig"),
  nenner: ganzOderPlatzhalter(1, 1000).optional(),
  /** short text shown after the input field, e.g. "kg" */
  einheit: z.string().optional(),
});

const vergleichAufgabe = z.strictObject({
  ...aufgabeBasis,
  typ: z.literal("vergleich"),
  links: zahlText,
  rechts: zahlText,
});

const auswahlAufgabe = z.strictObject({
  ...aufgabeBasis,
  typ: z.literal("auswahl"),
  optionen: z
    .array(z.strictObject({ id, text: text.optional(), bild: bild.optional() }))
    .min(2, "Eine Auswahl-Aufgabe braucht mindestens 2 Antwortmöglichkeiten.")
    .max(6),
  richtig: z.array(id).min(1, "Gib mindestens eine richtige Antwort an."),
  mehrfach: z.boolean().default(false),
});

const ordnenAufgabe = z.strictObject({
  ...aufgabeBasis,
  typ: z.literal("ordnen"),
  zahlen: z.array(zahlText).min(3, "Zum Ordnen braucht man mindestens 3 Zahlen.").max(6),
  richtung: z.enum(["aufsteigend", "absteigend"]).default("aufsteigend"),
});

const zahlenstrahlAufgabe = z.strictObject({
  ...aufgabeBasis,
  typ: z.literal("zahlenstrahl"),
  ziel: zahlText,
  von: zahlText.default("0"),
  bis: zahlText.default("1"),
  einteilung: ganzOderPlatzhalter(1, 24),
});

const markierenAufgabe = z.strictObject({
  ...aufgabeBasis,
  typ: z.literal("markieren"),
  ziel: zahlText,
  modell: z.enum(["kreis", "streifen", "rechteck"]),
  teile: ganzOderPlatzhalter(1, 24),
});

export const aufgabe = z.discriminatedUnion("typ", [
  zahlAufgabe,
  vergleichAufgabe,
  auswahlAufgabe,
  ordnenAufgabe,
  zahlenstrahlAufgabe,
  markierenAufgabe,
]);

/** In practice lists, a task can also be taken from a template ("vorlage"). */
const vorlagenVerweis = z.strictObject({
  vorlage: id,
  /** how many tasks to generate from this template */
  anzahl: z.number().int().min(1).max(10).default(1),
  niveau: z.enum(NIVEAUS).optional(),
});

export const aufgabenEintrag = z.union([vorlagenVerweis, aufgabe]);

// ---------------------------------------------------------------------------
// Vorlagen (parametrisierte Aufgaben: Zahlen werden jedes Mal neu erzeugt)
// ---------------------------------------------------------------------------

const bereich = z.strictObject({ min: z.number().int(), max: z.number().int() });

const bruchParameter = z.strictObject({
  art: z.literal("bruch"),
  /** possible denominators: a range or a list */
  nenner: z.union([bereich, z.array(z.number().int().min(1)).min(1)]),
  /** numerator range; default 1 … nenner-1 */
  zaehler: bereich.optional(),
  /** true: always reducible, false: never reducible, missing: either */
  kuerzbar: z.boolean().optional(),
  /** true (default): proper fraction < 1 */
  echt: z.boolean().default(true),
});

/** a whole number: from a range (min, max) or from a list (werte), e.g. [10, 100, 1000] */
const ganzParameter = z
  .strictObject({
    art: z.literal("ganz"),
    min: z.number().int().optional(),
    max: z.number().int().optional(),
    werte: z.array(z.number().int()).min(1).optional(),
  })
  .refine((p) => (p.werte ? p.min === undefined && p.max === undefined : p.min !== undefined && p.max !== undefined), {
    message: "Eine ganze Zahl braucht entweder „min“ und „max“ oder eine Liste „werte“.",
  });

/** decimal number with exactly "stellen" decimal places, e.g. 0,35 (the last digit is never 0) */
const dezimalParameter = z.strictObject({
  art: z.literal("dezimal"),
  stellen: z.number().int().min(1, "Mindestens 1 Nachkommastelle.").max(3, "Höchstens 3 Nachkommastellen."),
  /** range of the whole-number part (before the comma); default 0 … 0 */
  ganze: bereich.optional(),
  /** digits after the comma, read as a whole number, e.g. 10 … 99 for 0,10 … 0,99; default all */
  nachkomma: bereich.optional(),
});

/**
 * one entry chosen at random from a list, e.g. a pair of units:
 * { "von": "m", "nach": "cm", "f": 100 } -> {e.von}, {e.nach}, and {e.f} also in calculations
 */
const wahlParameter = z.strictObject({
  art: z.literal("wahl"),
  optionen: z
    .array(z.record(z.string().regex(/^[a-z]+$/, "Feldnamen bestehen nur aus Kleinbuchstaben, z. B. „von“."), z.union([z.string(), z.number().int()])))
    .min(1, "Mindestens 1 Möglichkeit."),
});

const parameter = z.discriminatedUnion("art", [bruchParameter, ganzParameter, dezimalParameter, wahlParameter]);

const bedingung = z.strictObject({
  art: z.enum([
    "verschieden", // values differ
    "nichtGleichwertig", // no two are equal in value
    "gleicherNenner",
    "verschiedenerNenner",
    "gleicherZaehler",
    "verschiedenerZaehler",
    "aufsteigend", // a < b < c … in the order given
    "absteigend", // a > b > c … in the order given
    "gleicheGanze", // same whole-number part (e.g. 0,3 and 0,25)
    "nichtNull", // each entry is a calculation like "b-a*x" that must not be 0 (avoids "+ 0" in equations)
  ]),
  parameter: z.array(z.string()).min(1),
});

export const vorlage = z.strictObject({
  id,
  beschreibung: z.string().optional(),
  parameter: z.record(z.string().regex(/^[a-z]$/, "Parameter heißen a, b, c, …"), parameter),
  bedingungen: z.array(bedingung).default([]),
  /** the task; its texts may contain {a}, {a.z}, {a.n}, … */
  aufgabe,
});

// ---------------------------------------------------------------------------
// Fehlerkatalog
// ---------------------------------------------------------------------------

export const FEHLER_ERKENNUNG = [
  "vergleichNachNenner", // compared only the denominators ("bigger denominator = bigger fraction")
  "vergleichNachZaehler", // compared only the numerators although denominators differ
  "kehrwert", // numerator and denominator swapped
  "bruchstrichAlsKomma", // 1/4 written as 1,4
  "markiertZaehlerStattAnteil", // marked as many parts as the numerator, ignoring the number of parts
  "zahlenstrahlFalscheEinteilung", // counted scale steps as if they were the denominator
  "reihenfolgeNachNenner", // ordered by denominator only
  "reihenfolgeUmgekehrt", // right order, but the wrong direction
  "antwortGleich", // answer equals a given value (field "wert", may use placeholders of the template)
  "vergleichNachLaenge", // decimals: "the longer number is bigger" (0,25 > 0,3; 0,50 > 0,5)
  "vergleichKuerzerGroesser", // decimals: "the shorter number is bigger" (0,3 > 0,35)
  "reihenfolgeNachNachkomma", // decimals ordered by the digits after the comma as whole numbers
  "stellenwertVerschoben", // answer is 10, 100 or 1000 times too big or too small
  "vergleichNachErsterZiffer", // whole numbers: compared digit by digit from the left, ignoring how many digits (9 876 > 12 345)
] as const;

export const fehlerEintrag = z.strictObject({
  id,
  /** for teachers: what the typical mistake is */
  beschreibung: text,
  erkennung: z.strictObject({
    art: z.enum(FEHLER_ERKENNUNG),
    /** only for "antwortGleich": the value (may contain placeholders) */
    wert: z.string().optional(),
  }),
  /** targeted feedback for the student – never reveals the answer */
  rueckmeldung: text,
});

// ---------------------------------------------------------------------------
// Lernpaket (eine Einheit = eine Datei)
// ---------------------------------------------------------------------------

const erklaerAbschnitt = z.strictObject({
  titel: text,
  text,
  bilder: z.array(bild).max(4).optional(),
  /** example from everyday life */
  alltag: z.string().optional(),
});

const musterbeispiel = z.strictObject({
  titel: text,
  aufgabe: text,
  bilder: z.array(bild).max(4).optional(),
  schritte: z
    .array(z.strictObject({ schritt: text, begruendung: text }))
    .min(1, "Ein Musterbeispiel braucht mindestens einen Schritt."),
  ergebnis: text,
});

export const lernpaket = z.strictObject({
  $schema: z.string().optional(),
  id,
  titel: text,
  status: z.enum(STATUS_WERTE),
  version: z.number().int().min(1),
  kurzbeschreibung: text,

  lehrplanBezug: z.strictObject({
    klasse: z.number().int().min(1).max(4),
    kompetenzbereich: z.enum(KOMPETENZBEREICHE),
    kompetenzen: z.array(kompetenzCode).min(1),
    handlungsbereiche: z.array(z.enum(HANDLUNGSBEREICHE)).min(1),
  }),

  vorwissenCheck: z.strictObject({
    einleitung: text,
    aufgaben: z
      .array(aufgabe)
      .min(3, "Der Vorwissen-Check braucht mindestens 3 Aufgaben.")
      .max(5, "Der Vorwissen-Check hat höchstens 5 Aufgaben."),
    /** share of correct answers needed, e.g. 0.6 = 60 % */
    bestehensgrenze: z.number().min(0).max(1),
    beiNichtBestehen: z.strictObject({
      text,
      /** competence codes to revise first */
      empfehlung: z.array(kompetenzCode).min(1),
    }),
  }),

  erklaerung: z.strictObject({
    einleitung: text,
    abschnitte: z.array(erklaerAbschnitt).min(1),
  }),

  musterbeispiele: z
    .array(musterbeispiel)
    .min(2, "Es braucht mindestens 2 Musterbeispiele.")
    .max(3, "Höchstens 3 Musterbeispiele."),

  ueben: z.strictObject({
    grundlagen: z.array(aufgabenEintrag).min(1, "Die Stufe „Grundlagen“ braucht mindestens 1 Aufgabe."),
    standard: z.array(aufgabenEintrag).min(1, "Die Stufe „Standard“ braucht mindestens 1 Aufgabe."),
    standardAHS: z.array(aufgabenEintrag).min(1, "Die Stufe „Standard AHS“ braucht mindestens 1 Aufgabe."),
  }),

  vorlagen: z.array(vorlage).default([]),

  fehlerkatalog: z.array(fehlerEintrag).default([]),

  hausuebung: z.strictObject({
    einleitung: text,
    aufgaben: z.array(aufgabenEintrag).min(3, "Die Hausübung braucht mindestens 3 Aufgaben."),
  }),

  wiederholung: z.strictObject({
    /** after how many days the questions come back, e.g. [1, 3, 7] */
    abstaendeTage: z.array(z.number().int().min(1)).min(1),
    aufgaben: z.array(aufgabenEintrag).min(2, "Die Wiederholung braucht mindestens 2 Aufgaben."),
  }),

  lernzielkontrolle: z.strictObject({
    einleitung: text,
    aufgaben: z
      .array(aufgabenEintrag)
      .min(8, "Die Lernzielkontrolle braucht mindestens 8 Aufgaben.")
      .max(12, "Die Lernzielkontrolle hat höchstens 12 Aufgaben."),
  }),
});

// ---------------------------------------------------------------------------
// Lehrplan-Tabelle
// ---------------------------------------------------------------------------

export const lehrplan = z.strictObject({
  $schema: z.string().optional(),
  schulart: text,
  /** where the official text comes from (RIS) */
  quelle: text,
  hinweis: z.string().optional(),
  kompetenzen: z.array(
    z.strictObject({
      code: kompetenzCode,
      klasse: z.number().int().min(1).max(4),
      kompetenzbereich: z.enum(KOMPETENZBEREICHE),
      /** short working title (not the official text) */
      arbeitstitel: text,
      /** official Lehrplan text, copied from RIS */
      lehrplantext: text,
      voraussetzungen: z.array(kompetenzCode).default([]),
    }),
  ),
});

// ---------------------------------------------------------------------------
// Einstellungen (Notenschlüssel, Lernstand-Regeln)
// ---------------------------------------------------------------------------

export const einstellungen = z.strictObject({
  $schema: z.string().optional(),
  hinweis: z.string().optional(),
  /** minimum share of points for each grade (Richtwert) */
  notenschluessel: z.strictObject({
    "1": z.number().min(0).max(1),
    "2": z.number().min(0).max(1),
    "3": z.number().min(0).max(1),
    "4": z.number().min(0).max(1),
  }),
  lernstand: z.strictObject({
    /** share of correct answers in "Üben" needed for "gefestigt" */
    gefestigtAb: z.number().min(0).max(1),
    /** share in the Lernzielkontrolle needed for "sicher" */
    sicherAb: z.number().min(0).max(1),
    /** "sicher" also needs a correct answer in a later Wiederholung */
    sicherBrauchtWiederholung: z.boolean(),
  }),
  /** share of "Standard AHS" tasks solved for niveau "Standard AHS" */
  standardAhsAb: z.number().min(0).max(1),
});

export type Bild = z.infer<typeof bild>;
export type Aufgabe = z.infer<typeof aufgabe>;
export type AufgabenEintrag = z.infer<typeof aufgabenEintrag>;
export type Vorlage = z.infer<typeof vorlage>;
export type FehlerEintrag = z.infer<typeof fehlerEintrag>;
export type Lernpaket = z.infer<typeof lernpaket>;
export type Lehrplan = z.infer<typeof lehrplan>;
export type Einstellungen = z.infer<typeof einstellungen>;
