import { describe, expect, it } from "vitest";
import type { FehlerEintrag } from "../inhalt/schema";
import type { KonkreteAufgabe } from "../aufgaben/erzeugen";
import { pruefeAufgabe } from "./aufgabePruefen";
import { leseEingabe } from "../mathe/eingabe";
import { ersetzePlatzhalter, PlatzhalterFehler } from "../aufgaben/platzhalter";

const basis = { hilfen: ["a", "b"], loesungsweg: "x", frage: "?" };
const KATALOG: FehlerEintrag[] = [
  { id: "erste", beschreibung: "x", erkennung: { art: "vergleichNachErsterZiffer" }, rueckmeldung: "x" },
];
const vergleich = (links: string, rechts: string): KonkreteAufgabe => ({ ...basis, id: "v", typ: "vergleich", links, rechts });
const id = (a: KonkreteAufgabe, zeichen: "<" | ">" | "=") => pruefeAufgabe(a, { typ: "vergleich", zeichen }, KATALOG).fehlerId;

describe("Natürliche Zahlen vergleichen", () => {
  it("9 876 > 12 345 gewählt: nur die erste Ziffer verglichen", () => {
    expect(id(vergleich("9 876", "12 345"), ">")).toBe("erste");
    expect(id(vergleich("45 000", "6 999"), "<")).toBe("erste");
  });
  it("richtige Antworten und gleich lange Zahlen lösen nichts aus", () => {
    expect(pruefeAufgabe(vergleich("9 876", "12 345"), { typ: "vergleich", zeichen: "<" }, KATALOG).status).toBe("richtig");
    expect(id(vergleich("5 432", "5 423"), "<")).toBeUndefined();
    // first digit leads to the right answer anyway: no pattern
    expect(id(vergleich("1 234", "56 789"), ">")).toBeUndefined();
  });
});

describe("Tausendertrennung", () => {
  const k = { a: { art: "ganz" as const, wert: 1234567 }, b: { art: "ganz" as const, wert: 987 }, c: { art: "bruch" as const, z: 1, n: 2 } };
  it.each([
    ["{tsd: a}", "1 234 567"],
    ["{tsd: b}", "987"],
    ["{tsd: a+b*10}", "1 244 437"],
    ["{tsd: 1000}", "1 000"],
  ])("%s → %s", (t, e) => expect(ersetzePlatzhalter(t, k)).toBe(e));
  it("nur für ganze Zahlen", () => expect(() => ersetzePlatzhalter("{tsd: c}", k)).toThrow(PlatzhalterFehler));
  it("so geschriebene Zahlen sind als Eingabe lesbar", () => {
    const e = leseEingabe("1 234 567");
    expect(e.ok && e.wert.alsZahl()).toBe(1234567);
  });
});
