// Content tests for the unit "Mit natürlichen Zahlen rechnen":
// every template is generated many times; correct answers must be accepted
// and the typical mistakes must be recognised.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { erzeugeAusVorlage, type KonkreteAufgabe } from "../src/aufgaben/erzeugen";
import { pruefeAufgabe } from "../src/bewertung/aufgabePruefen";
import type { Antwort } from "../src/bewertung/fehlerkatalog";
import { leseEingabe } from "../src/mathe/eingabe";
import { pruefeLehrplan, pruefeLernpaket } from "../src/inhalt/validieren";
import type { Lehrplan, Lernpaket } from "../src/inhalt/schema";

const INHALTE = join(import.meta.dirname, "..", "inhalte");
const lies = (p: string) => JSON.parse(readFileSync(join(INHALTE, p), "utf8"));
const lehrplan = pruefeLehrplan(lies("lehrplan/mittelschule.json")).daten as Lehrplan;
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/mit-natuerlichen-zahlen-rechnen.json"), lehrplan).daten as Lernpaket;
const N = 300;
const wert = (t: string) => {
  const e = leseEingabe(t);
  if (!e.ok) throw new Error(`nicht lesbar: ${t}`);
  return e.wert;
};

function alleTexte(a: unknown): string[] {
  if (typeof a === "string") return [a];
  if (Array.isArray(a)) return a.flatMap(alleTexte);
  if (a && typeof a === "object") return Object.entries(a).filter(([k]) => k !== "kontext").flatMap(([, w]) => alleTexte(w));
  return [];
}

/** the correct answer of any task */
function richtigeAntwort(a: KonkreteAufgabe): Antwort {
  switch (a.typ) {
    case "zahl":
      return { typ: "zahl", text: a.antwort };
    case "vergleich": {
      const v = wert(a.links).vergleiche(wert(a.rechts));
      return { typ: "vergleich", zeichen: v < 0 ? "<" : v > 0 ? ">" : "=" };
    }
    case "auswahl":
      return { typ: "auswahl", ids: a.richtig };
    case "ordnen": {
      const f = a.richtung === "aufsteigend" ? 1 : -1;
      const r = a.zahlen.map((_, i) => i).sort((x, y) => wert(a.zahlen[x]).vergleiche(wert(a.zahlen[y])) * f);
      return { typ: "ordnen", reihenfolge: r };
    }
    case "zahlenstrahl":
      return { typ: "zahlenstrahl", position: wert(a.ziel).alsZahl() };
    case "markieren":
      return { typ: "markieren", markiert: wert(a.ziel).mal(wert(String(a.teile))).alsZahl() };
  }
}

it("das Lernpaket ist gültig und fertig", () => {
  expect(lp).toBeDefined();
  expect(lp.status).toBe("fertig");
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-ZM-02"]);
});

describe.each(lp?.vorlagen.map((v) => [v.id, v] as const) ?? [])("Vorlage %s", (_, vorlage) => {
  const aufgaben: KonkreteAufgabe[] = Array.from({ length: N }, (_, s) => erzeugeAusVorlage(vorlage, s));

  it("alle Platzhalter werden ersetzt und alle Zahlen im Text sind lesbar", () => {
    for (const a of aufgaben) {
      for (const t of alleTexte(a)) {
        expect(t).not.toMatch(/[{}]/);
        for (const m of t.matchAll(/\[\[([^\]]+)\]\]/g)) expect(leseEingabe(m[1]).ok, m[1]).toBe(true);
      }
    }
  });

  it("die richtige Antwort wird immer als richtig erkannt", () => {
    for (const a of aufgaben) expect(pruefeAufgabe(a, richtigeAntwort(a), lp.fehlerkatalog).status, a.id).toBe("richtig");
  });

  it("es entstehen verschiedene Aufgaben", () => {
    expect(new Set(aufgaben.map((a) => JSON.stringify(a.kontext))).size).toBeGreaterThanOrEqual(20);
  });
});

describe("typische Fehler werden erkannt", () => {
  const erzeugt = (id: string) => Array.from({ length: N }, (_, s) => erzeugeAusVorlage(lp.vorlagen.find((v) => v.id === id)!, s));
  const fehler = (a: KonkreteAufgabe, text: string) => pruefeAufgabe(a, { typ: "zahl", text }, lp.fehlerkatalog).fehlerId;
  const g = (a: KonkreteAufgabe, n: string) => (a.kontext![n] as { wert: number }).wert;
  const feld = (a: KonkreteAufgabe, n: string, f: string) => (a.kontext![n] as { werte: Record<string, number> }).werte[f];
  const loesung = (a: KonkreteAufgabe) => (a.typ === "zahl" ? wert(a.antwort).alsZahl() : NaN);

  it("schriftlich addieren und subtrahieren", () => {
    for (const a of erzeugt("addieren")) expect(fehler(a, String(loesung(a) - 10))).toBe("uebertrag-vergessen");
    let beide = 0;
    for (const a of erzeugt("subtrahieren")) {
      const d = 5 + g(a, "y") - g(a, "x");
      expect(fehler(a, String(loesung(a) + 2 * d))).toBe("kleiner-minus-groesser");
      if (d === 5) { beide++; continue; }
      expect(fehler(a, String(loesung(a) + 10))).toBe("borgen-vergessen");
    }
    expect(beide).toBeLessThan(N / 3);
  });
  it("schriftliche Rechnung im Bild stimmt mit der Aufgabe überein", () => {
    for (const id of ["addieren", "subtrahieren"]) {
      for (const a of erzeugt(id)) {
        const b = a.bilder![0];
        if (b.art !== "rechnung") throw new Error();
        const [x, y] = b.zahlen.map((z) => wert(z).alsZahl());
        expect(b.rechenzeichen === "+" ? x + y : x - y).toBe(loesung(a));
      }
    }
  });
  it("multiplizieren und dividieren", () => {
    for (const a of erzeugt("mal-zweistellig")) {
      expect(fehler(a, String(g(a, "a") * (g(a, "t") + g(a, "u"))))).toBe("nicht-eingerueckt");
      expect(fehler(a, String(loesung(a) * 10))).toBe("stellenwert");
    }
    for (const a of erzeugt("mal-nullen")) expect(fehler(a, String(loesung(a) / 10))).toBe("stellenwert");
    for (const a of erzeugt("dividieren-null")) expect(fehler(a, String(10 * g(a, "h") + g(a, "u")))).toBe("null-im-ergebnis");
    for (const a of erzeugt("dividieren-rest")) expect(fehler(a, String(g(a, "q")))).toBe("rest-ganze-zahl");
  });
  it("Vorrangregeln, geschicktes Rechnen, Textaufgabe", () => {
    for (const a of erzeugt("punkt-vor-strich")) expect(fehler(a, String((g(a, "a") + g(a, "b")) * g(a, "c")))).toBe("punkt-vor-strich");
    for (const a of erzeugt("klammer-minus")) expect(fehler(a, String(g(a, "a") - g(a, "b") - g(a, "c")))).toBe("klammer-ignoriert");
    for (const a of erzeugt("geschickt-99")) expect(fehler(a, String(g(a, "m") * 100 - feld(a, "e", "k")))).toBe("nur-zahl-korrigiert");
    for (const a of erzeugt("ausflug")) expect(fehler(a, String(g(a, "k") * g(a, "p")))).toBe("nur-eingesammelt");
  });
});

describe("feste Aufgaben und Aufbau", () => {
  it("die richtigen Antworten der festen Aufgaben werden als richtig erkannt", () => {
    const fest = [
      ...lp.vorwissenCheck.aufgaben, ...lp.ueben.grundlagen, ...lp.ueben.standard, ...lp.ueben.standardAHS,
      ...lp.hausuebung.aufgaben, ...lp.lernzielkontrolle.aufgaben,
    ].filter((e): e is KonkreteAufgabe => !("vorlage" in e));
    expect(fest.length).toBeGreaterThan(10);
    for (const a of fest) expect(pruefeAufgabe(a, richtigeAntwort(a)).status, a.id).toBe("richtig");
  });

  it("Lernzielkontrolle: 8–12 Aufgaben, alle drei Niveaus vertreten", () => {
    const niveaus = lp.lernzielkontrolle.aufgaben.map((e) => e.niveau);
    expect(niveaus.length).toBeGreaterThanOrEqual(8);
    expect(niveaus.length).toBeLessThanOrEqual(12);
    expect(new Set(niveaus)).toEqual(new Set(["grundlagen", "standard", "standardAHS"]));
  });

  it("große Zahlen im Text haben Tausenderlücken (außer in schriftlichen Rechnungen)", () => {
    for (const v of lp.vorlagen) {
      for (const a of Array.from({ length: 30 }, (_, s) => erzeugeAusVorlage(v, s))) {
        for (const t of alleTexte({ ...a, bilder: undefined })) expect(t, v.id).not.toMatch(/\d{5}/);
      }
    }
  });
});
