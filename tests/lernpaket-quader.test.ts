// Content tests for the unit "Zuordnungen in Tabellen darstellen":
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
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/quader-und-wuerfel.json"), lehrplan).daten as Lernpaket;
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
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-FK-04"]);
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

  it("Kanten, Schichten, addiert statt multipliziert", () => {
    for (const a of erzeugt("kanten-summe")) {
      const s = g(a, "a") + g(a, "b") + g(a, "c");
      expect(fehler(a, String(s))).toBe("nur-drei-kanten");
      expect(fehler(a, String(2 * s))).toBe("nur-acht-kanten");
    }
    for (const a of erzeugt("volumen-wuerfelchen")) {
      const x = g(a, "a"), y = g(a, "b"), z = g(a, "c");
      expect(fehler(a, String(x + y + z))).toBe("addiert");
      if (x * y !== x + y + z) expect(fehler(a, String(x * y))).toBe("nur-eine-schicht");
    }
  });
  it("Volumen und Oberfläche verwechselt", () => {
    for (const a of erzeugt("volumen-quader")) {
      const x = g(a, "a"), y = 2 * g(a, "t"), z = g(a, "c");
      if (x + y + z !== x * y * z) expect(fehler(a, String(x + y + z))).toBe("addiert-quader");
      if (2 * (x * y + x * z + y * z) !== x * y * z) expect(fehler(a, String(2 * (x * y + x * z + y * z)))).toBe("oberflaeche-statt-volumen");
    }
    for (const a of erzeugt("oberflaeche-quader")) {
      const x = g(a, "a"), y = 2 * g(a, "t"), z = g(a, "c");
      expect(fehler(a, String(x * y + x * z + y * z))).toBe("nur-drei-flaechen");
      if (2 * (x * y + x * z + y * z) !== x * y * z && x * y + x * z + y * z !== x * y * z) expect(fehler(a, String(x * y * z))).toBe("volumen-statt-oberflaeche");
    }
  });
  it("Würfel", () => {
    for (const a of erzeugt("wuerfel-volumen")) {
      const x = g(a, "a");
      if (x !== 3) expect(fehler(a, String(3 * x))).toBe("wuerfel-3a");
      expect(fehler(a, String(x * x))).toBe(x === 3 ? "wuerfel-3a" : "wuerfel-flaeche");
      if (x !== 6) expect(fehler(a, String(6 * x * x))).toBe("wuerfel-oberflaeche");
    }
    for (const a of erzeugt("wuerfel-oberflaeche")) {
      const x = g(a, "a");
      expect(fehler(a, String(4 * x * x))).toBe("vier-flaechen");
      expect(fehler(a, String(x * x))).toBe("eine-flaeche");
    }
    for (const a of erzeugt("wuerfel-aus-kanten")) expect(fehler(a, String(g(a, "a")))).toBe("kante-mal-drei");
  });
  it("Raummaße: 1000 statt 100 oder 10", () => {
    for (const a of erzeugt("raummasse")) {
      const x = g(a, "x");
      expect(fehler(a, String(100 * x))).toBe("faktor-100");
      expect(fehler(a, String(10 * x))).toBe("faktor-10");
    }
    for (const a of erzeugt("aquarium")) {
      const v = g(a, "a") * g(a, "b") * g(a, "c");
      expect(fehler(a, String(1000 * v))).toBe("in-cm3");
      expect(fehler(a, String(10 * v))).toBe("durch-100");
    }
  });
  it("Höhe aus dem Volumen", () => {
    for (const a of erzeugt("hoehe-aus-volumen")) {
      const x = g(a, "a"), y = g(a, "b"), z = g(a, "c");
      expect(fehler(a, String(y * z))).toBe("nur-durch-a");
      expect(fehler(a, String(x * z))).toBe("nur-durch-b");
    }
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

  it("Hausübung hat 1–2 oder mehr Textaufgaben", () => {
    expect(lp.hausuebung.aufgaben.filter((e) => !("vorlage" in e) && e.textaufgabe).length).toBeGreaterThanOrEqual(1);
  });
});
