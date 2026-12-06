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
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/rechteck-und-quadrat.json"), lehrplan).daten as Lernpaket;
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
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-FK-03"]);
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

  it("Umfang und Flächeninhalt verwechselt, nur zwei Seiten", () => {
    for (const id of ["flaeche-kaestchen", "flaeche-rechteck"]) for (const a of erzeugt(id)) {
      const x = g(a, "a"), y = g(a, "b");
      if (2 * x + 2 * y !== x * y) expect(fehler(a, String(2 * x + 2 * y)), id).toBe("umfang-statt-flaeche");
      expect(fehler(a, String(x + y)), id).toBe("nur-addiert");
    }
    for (const id of ["umfang-kaestchen", "umfang-rechteck"]) for (const a of erzeugt(id)) {
      const x = g(a, "a"), y = g(a, "b");
      if (2 * x + 2 * y !== x * y) expect(fehler(a, String(x * y)), id).toBe("flaeche-statt-umfang");
      expect(fehler(a, String(x + y)), id).toBe("nur-addiert");
    }
  });
  it("Quadrat", () => {
    for (const a of erzeugt("quadrat")) {
      const x = g(a, "a");
      if (x !== 4) expect(fehler(a, String(4 * x))).toBe("quadrat-umfang");
      if (x !== 2) expect(fehler(a, String(2 * x))).toBe("quadrat-mal-2");
    }
    for (const a of erzeugt("quadrat-umfang")) {
      const x = g(a, "a");
      if (x !== 4) expect(fehler(a, String(x * x))).toBe("quadrat-flaeche-statt-umfang");
      expect(fehler(a, String(2 * x))).toBe("quadrat-zwei-seiten");
    }
  });
  it("Flächenmaße: Umrechnungszahl 10 bzw. falsche Richtung", () => {
    for (const a of erzeugt("umrechnen")) {
      const x = g(a, "x");
      expect(fehler(a, String(10 * x))).toBe("faktor-10");
      expect(fehler(a, String(x / 100).replace(".", ","))).toBe("falsche-richtung");
    }
  });
  it("fehlende Seite, L-Form, Zaun", () => {
    for (const a of erzeugt("seite-aus-flaeche")) {
      const x = g(a, "a"), y = g(a, "b");
      if (x * y - x !== y) expect(fehler(a, String(x * y - x))).toBe("minus-statt-durch");
    }
    for (const a of erzeugt("seite-aus-umfang")) {
      const x = g(a, "a"), y = g(a, "b");
      expect(fehler(a, String(2 * y))).toBe("nicht-halbiert");
      expect(fehler(a, String(x + 2 * y))).toBe("nur-eine-seite-abgezogen");
    }
    for (const a of erzeugt("l-form")) expect(fehler(a, String(g(a, "w") * g(a, "h")))).toBe("ecke-vergessen");
    for (const a of erzeugt("zaun")) {
      const x = g(a, "a"), y = g(a, "b");
      expect(fehler(a, String(2 * x + 2 * y))).toBe("tor-vergessen");
      expect(fehler(a, String(x * y))).toBe("zaun-flaeche");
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
