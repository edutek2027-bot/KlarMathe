// Content tests for the unit "Teiler und Vielfache":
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
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/teiler-und-vielfache.json"), lehrplan).daten as Lernpaket;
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
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-ZM-03"]);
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

const ggT = (x: number, y: number): number => (y === 0 ? x : ggT(y, x % y));

describe("Mathematik in den Vorlagen stimmt", () => {
  const erzeugt = (id: string) => Array.from({ length: N }, (_, s) => erzeugeAusVorlage(lp.vorlagen.find((v) => v.id === id)!, s));
  const zahlen = (a: KonkreteAufgabe) => (a.typ === "zahl" ? a.frage.replace(/ /g, "").match(/\d+/g)!.map(Number) : []);
  const optionWert = (a: KonkreteAufgabe, id: string) =>
    a.typ === "auswahl" ? Number(a.optionen.find((o) => o.id === id)!.text!.replace(/\s/g, "")) : NaN;

  it("Teilbarkeit: genau die richtigen Optionen sind teilbar", () => {
    for (const [id, t] of [["teilbar-3", 3], ["teilbar-9", 9], ["teilbar-4", 4]] as const) {
      for (const a of erzeugt(id)) {
        if (a.typ !== "auswahl") throw new Error();
        for (const o of a.optionen) expect(optionWert(a, o.id) % t === 0, `${id} ${o.text}`).toBe(a.richtig.includes(o.id));
        expect(new Set(a.optionen.map((o) => o.text)).size).toBe(4);
      }
    }
  });
  it("Primzahl: genau eine Option ist prim", () => {
    const prim = (n: number) => n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((d) => n % d !== 0);
    for (const a of erzeugt("primzahl")) {
      if (a.typ !== "auswahl") throw new Error();
      for (const o of a.optionen) expect(prim(optionWert(a, o.id)), o.text).toBe(a.richtig.includes(o.id));
    }
  });
  it("ggT und kgV stimmen", () => {
    for (const id of ["ggt", "baender"]) {
      for (const a of erzeugt(id)) {
        if (a.typ !== "zahl") throw new Error();
        const [x, y] = zahlen(a).slice(-2);
        expect(Number(a.antwort), a.frage).toBe(ggT(x, y));
      }
    }
    for (const id of ["kgv", "bus"]) {
      for (const a of erzeugt(id)) {
        if (a.typ !== "zahl") throw new Error();
        const z = zahlen(a);
        const [x, y] = id === "bus" ? [z[0], z[1]] : z.slice(-2);
        expect(Number(a.antwort), a.frage).toBe((x * y) / ggT(x, y));
      }
    }
  });
});

describe("typische Fehler werden erkannt", () => {
  const erzeugt = (id: string) => Array.from({ length: N }, (_, s) => erzeugeAusVorlage(lp.vorlagen.find((v) => v.id === id)!, s));
  const fehler = (a: KonkreteAufgabe, text: string) => pruefeAufgabe(a, { typ: "zahl", text }, lp.fehlerkatalog).fehlerId;
  const g = (a: KonkreteAufgabe, n: string) => (a.kontext![n] as { wert: number }).wert;
  const feld = (a: KonkreteAufgabe, n: string, f: string) => (a.kontext![n] as { werte: Record<string, number> }).werte[f];

  it("Vielfache und Teiler", () => {
    for (const a of erzeugt("vielfaches")) expect(fehler(a, String(g(a, "k") + g(a, "n")))).toBe("vielfaches-addiert");
    for (const a of erzeugt("teiler-anzahl")) expect(fehler(a, String(feld(a, "e", "anzahl") - 2))).toBe("eins-und-selbst");
  });
  it("ggT und kgV verwechselt", () => {
    for (const id of ["ggt", "baender"]) {
      for (const a of erzeugt(id)) expect(fehler(a, String(feld(a, "e", "a") * feld(a, "e", "b") * g(a, "g")))).toBe("kgv-statt-ggt");
    }
    for (const id of ["kgv", "bus"]) {
      for (const a of erzeugt(id)) {
        const x = feld(a, "e", "a") * g(a, "g"), y = feld(a, "e", "b") * g(a, "g");
        expect(fehler(a, String(x * y))).toBe("produkt");
        expect(fehler(a, String(g(a, "g")))).toBe("ggt-statt-kgv");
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
});
