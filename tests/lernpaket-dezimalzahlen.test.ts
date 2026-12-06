// Content tests for the unit "Dezimalzahlen darstellen und vergleichen":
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
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/dezimalzahlen-darstellen-vergleichen.json"), lehrplan).daten as Lernpaket;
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

it("das Lernpaket ist gültig und zur Prüfung markiert", () => {
  expect(lp).toBeDefined();
  expect(lp.status).toBe("zu prüfen (Lehrkraft)");
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-ZM-05"]);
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

  it("es entstehen verschiedene Aufgaben (bei Zehnteln gibt es nur 9)", () => {
    expect(new Set(aufgaben.map((a) => JSON.stringify(a.kontext))).size).toBeGreaterThanOrEqual(9);
  });
});

describe("typische Fehler werden erkannt", () => {
  const erzeugt = (id: string) => Array.from({ length: N }, (_, s) => erzeugeAusVorlage(lp.vorlagen.find((v) => v.id === id)!, s));
  const fehler = (a: KonkreteAufgabe, antwort: Antwort) => pruefeAufgabe(a, antwort, lp.fehlerkatalog).fehlerId;

  it("0,3 und 0,25: „längere Zahl ist größer“", () => {
    for (const a of erzeugt("vergleich-laenger-kleiner")) expect(fehler(a, { typ: "vergleich", zeichen: "<" })).toBe("laengere-groesser");
  });
  it("0,35 und 0,3: „kürzere Zahl ist größer“", () => {
    for (const a of erzeugt("vergleich-kuerzer-kleiner")) expect(fehler(a, { typ: "vergleich", zeichen: "<" })).toBe("kuerzere-groesser");
  });
  it("0,40 und 0,4: Endnull", () => {
    for (const a of erzeugt("vergleich-endnull")) expect(fehler(a, { typ: "vergleich", zeichen: ">" })).toBe("laengere-groesser");
  });
  it("Runden: abgeschnitten statt aufgerundet", () => {
    let geprueft = 0;
    for (const a of erzeugt("runden-zehntel")) {
      const p = a.kontext!.a as { z: number };
      if (p.z % 10 < 5) continue; // rounding down = cutting off, no mistake possible
      geprueft++;
      const abgeschnitten = `${Math.floor(p.z / 100)},${Math.floor(p.z / 10) % 10}`;
      expect(fehler(a, { typ: "zahl", text: abgeschnitten })).toBe("abgeschnitten-zehntel");
    }
    expect(geprueft).toBeGreaterThan(50);
  });
  it("Zehnerbruch: Stellenwert verschoben ([[7/100]] = 0,7)", () => {
    for (const a of erzeugt("zehnerbruch-zu-dezimal")) {
      if (a.typ !== "zahl") throw new Error();
      expect(fehler(a, { typ: "zahl", text: wert(a.antwort).mal(wert("10")).toString() })).toBe("stellenwert");
    }
  });
  it("Stellenwert: Zehntelziffer statt Hundertstelziffer", () => {
    for (const a of erzeugt("stellenwert-ziffer")) {
      const z = (a.kontext!.z as { wert: number }).wert;
      expect(fehler(a, { typ: "zahl", text: String(z) })).toBe("ziffer-zehntel");
    }
  });
  it("Ordnen nach den Nachkommastellen wird erkannt (wenn es falsch ist)", () => {
    let geprueft = 0;
    for (const a of erzeugt("ordnen-dezimal")) {
      if (a.typ !== "ordnen") throw new Error();
      const key = (t: string) => Number(t.split(",")[1]);
      const falsch = a.zahlen.map((_, i) => i).sort((x, y) => key(a.zahlen[x]) - key(a.zahlen[y]));
      const r = pruefeAufgabe(a, { typ: "ordnen", reihenfolge: falsch }, lp.fehlerkatalog);
      if (r.status === "richtig") continue;
      geprueft++;
      expect(r.fehlerId).toBe("nach-nachkomma");
    }
    expect(geprueft).toBeGreaterThan(100);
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
