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
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/zuordnungen-in-tabellen.json"), lehrplan).daten as Lernpaket;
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
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-VF-02"]);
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

  it("Tabelle ergänzen: nächste Spalte bzw. addiert", () => {
    for (const a of erzeugt("tabelle-ergaenzen")) {
      const n = g(a, "n"), p = g(a, "p");
      expect(fehler(a, String(4 * p))).toBe("naechste-spalte");
      if (n + p !== 4 * p) expect(fehler(a, String(n + p))).toBe("addiert");
    }
  });
  it("Einzelpreis: Unterschied bzw. abgeschrieben", () => {
    for (const a of erzeugt("tabelle-einzelpreis")) {
      const n = g(a, "n"), m = g(a, "m"), p = g(a, "p");
      expect(fehler(a, String((m - n) * p))).toBe("differenz");
      if (m - n !== n) expect(fehler(a, String(n * p))).toBe("abgeschrieben");
    }
  });
  it("Regeln", () => {
    for (const a of erzeugt("regel-mal")) expect(fehler(a, String(2 * g(a, "k")))).toBe("erste-zahl");
    for (const a of erzeugt("regel-plus")) expect(fehler(a, String((1 + g(a, "c")) * g(a, "a")))).toBe("mal-statt-plus");
    for (const a of erzeugt("regel-anwenden")) expect(fehler(a, String(g(a, "m") * (g(a, "a") + g(a, "c"))))).toBe("punkt-vor-strich");
  });
  it("Zeit statt Weg und additiver Fehler beim Schluss über die Einheit", () => {
    for (const a of erzeugt("zeit-weg")) expect(fehler(a, String(g(a, "t") * feld(a, "e", "v")))).toBe("abgeschrieben-weg");
    for (const a of erzeugt("dreisatz")) {
      const x = g(a, "a"), b = g(a, "b"), p = g(a, "p");
      expect(fehler(a, String(x * p + b - x))).toBe("gleicher-unterschied");
    }
  });
  it("Komma verschoben bei Preisen mit Cent", () => {
    for (const a of erzeugt("dezimal-preis")) {
      if (a.typ !== "zahl") continue;
      const falsch = wert(a.antwort).mal(wert("10")).alsZahl().toString().replace(".", ",");
      expect(fehler(a, falsch)).toBe("komma");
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

  it("Tabellen: jede Zeile hat gleich viele Werte", () => {
    for (const v of lp.vorlagen) {
      for (const a of Array.from({ length: 20 }, (_, s) => erzeugeAusVorlage(v, s))) {
        for (const b of a.bilder ?? []) if (b.art === "tabelle") expect(new Set(b.zeilen.map((z) => z.werte.length)).size).toBe(1);
      }
    }
  });
});
