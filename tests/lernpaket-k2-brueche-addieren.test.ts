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
const lp = pruefeLernpaket(lies("lernpakete/2-klasse/brueche-addieren-subtrahieren.json"), lehrplan).daten as Lernpaket;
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
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS2-ZM-01"]);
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
  const b = (a: KonkreteAufgabe, n: string) => a.kontext![n] as { z: number; n: number };
  const istRichtig = (a: KonkreteAufgabe, text: string) => pruefeAufgabe(a, { typ: "zahl", text }, lp.fehlerkatalog).status !== "falsch";

  it("Nenner mitaddiert", () => {
    for (const a of erzeugt("gleichnamig-plus")) expect(fehler(a, `${g(a, "a") + g(a, "b")}/${2 * g(a, "n")}`)).toBe("nenner-addiert-gleich");
    let n = 0;
    for (const a of erzeugt("ungleichnamig-plus")) {
      const x = b(a, "a"), y = b(a, "b"), t = `${x.z + y.z}/${x.n + y.n}`;
      if (istRichtig(a, t)) continue;
      n++;
      expect(fehler(a, t)).toBe("zaehler-nenner-addiert");
    }
    expect(n).toBeGreaterThan(250);
    for (const a of erzeugt("vielfacher-nenner")) {
      const x = b(a, "a"), k = g(a, "k"), z = g(a, "z");
      expect(fehler(a, `${x.z + z}/${x.n + x.n * k}`)).toBe("zaehler-nenner-addiert-v");
      expect(fehler(a, `${x.z + z}/${x.n * k}`)).toBe("nicht-erweitert");
    }
  });
  it("Rechenzeichen und Ergänzen", () => {
    for (const a of erzeugt("gleichnamig-minus")) expect(fehler(a, `${g(a, "a") + g(a, "b")}/${g(a, "n")}`)).toBe("addiert-statt-subtrahiert");
    for (const a of erzeugt("ungleichnamig-minus")) {
      const x = b(a, "a"), y = b(a, "b");
      expect(fehler(a, `${x.z * y.n + y.z * x.n}/${x.n * y.n}`)).toBe("addiert-ungleich");
    }
    for (const a of erzeugt("ergaenzen")) {
      const x = b(a, "a"), y = b(a, "b");
      expect(fehler(a, `${x.z * y.n + y.z * x.n}/${x.n * y.n}`)).toBe("ergaenzen-addiert");
    }
  });
  it("Erweitern: nur Nenner, Pizza: nur gegessen, gemischt: Ganze vergessen", () => {
    for (const a of erzeugt("erweitern")) {
      const x = b(a, "a");
      expect(fehler(a, `${x.z}/${x.n * g(a, "k")}`)).toBe("nur-nenner-erweitert");
    }
    for (const a of erzeugt("pizza")) {
      const x = b(a, "a"), y = b(a, "b"), t = `${x.z * y.n + y.z * x.n}/${x.n * y.n}`;
      if (!istRichtig(a, t)) expect(fehler(a, t)).toBe("nur-gegessen");
    }
    for (const a of erzeugt("gemischt-plus")) {
      const x = b(a, "a"), y = b(a, "b");
      expect(fehler(a, `${x.z * y.n + y.z * x.n}/${x.n * y.n}`)).toBe("ganze-vergessen");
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
