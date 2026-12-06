// Content tests for the unit "Variablen als Platzhalter verwenden":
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
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/variablen-als-platzhalter.json"), lehrplan).daten as Lernpaket;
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
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-VF-01"]);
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

  it("Umkehrrechnung verwechselt", () => {
    for (const a of erzeugt("gleichung-plus")) expect(fehler(a, String(g(a, "x") + 2 * g(a, "a")))).toBe("umkehr-plus");
    for (const a of erzeugt("kaestchen-plus")) expect(fehler(a, String(g(a, "x") + 2 * g(a, "a")))).toBe("umkehr-plus-kaestchen");
    for (const a of erzeugt("gleichung-minus")) expect(fehler(a, String(g(a, "x") - 2 * g(a, "a")))).toBe("umkehr-minus");
    for (const a of erzeugt("gleichung-mal")) expect(fehler(a, String(g(a, "x") * g(a, "a") ** 2))).toBe("umkehr-mal");
    for (const a of erzeugt("gleichung-durch")) expect(fehler(a, `${g(a, "q")}/${g(a, "a")}`)).toBe("umkehr-durch");
  });
  it("minus statt durch", () => {
    let geprueft = 0;
    for (const a of erzeugt("gleichung-mal")) {
      const x = g(a, "x"), f = g(a, "a");
      if (x * f - f === x) continue;
      geprueft++;
      expect(fehler(a, String(x * f - f))).toBe("minus-statt-durch");
    }
    expect(geprueft).toBeGreaterThan(200);
  });
  it("Punkt vor Strich und Klammer", () => {
    for (const a of erzeugt("term-einsetzen")) expect(fehler(a, String(g(a, "m") * (g(a, "a") + g(a, "c"))))).toBe("punkt-vor-strich");
    for (const a of erzeugt("term-klammer")) expect(fehler(a, String(g(a, "a") + g(a, "c") * g(a, "m")))).toBe("klammer-ignoriert");
  });
  it("4a als 46 gelesen", () => {
    for (const a of erzeugt("term-ohne-punkt")) expect(fehler(a, String(g(a, "m") * 10 + g(a, "a") + g(a, "c")))).toBe("zusammengeschrieben");
  });
  it("Umfang: a + b bzw. a · b", () => {
    for (const a of erzeugt("formel-umfang")) {
      const x = g(a, "a"), y = g(a, "b");
      expect(fehler(a, String(x + y))).toBe("umfang-halb");
      if (x * y !== 2 * x + 2 * y) expect(fehler(a, String(x * y))).toBe("flaeche-statt-umfang");
    }
  });
  it("Rückwärtsrechnen in falscher Reihenfolge", () => {
    for (const id of ["gleichung-zwei", "zahlenraetsel"]) {
      for (const a of erzeugt(id)) {
        const b = g(a, "m") * g(a, "x") + g(a, "c");
        expect(fehler(a, `${b - g(a, "c") * g(a, "m")}/${g(a, "m")}`), id).toBe("reihenfolge-rueckwaerts");
      }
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
