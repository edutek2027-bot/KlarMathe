import { describe, expect, it } from "vitest";
import type { FehlerEintrag } from "../inhalt/schema";
import type { KonkreteAufgabe } from "../aufgaben/erzeugen";
import { pruefeAufgabe } from "./aufgabePruefen";

const basis = { hilfen: ["a", "b"], loesungsweg: "x", frage: "?" };
const fe = (id: string, art: FehlerEintrag["erkennung"]["art"], wert?: string): FehlerEintrag => ({
  id, beschreibung: id, erkennung: { art, ...(wert ? { wert } : {}) }, rueckmeldung: id,
});
const KATALOG = [
  fe("laenger", "vergleichNachLaenge"),
  fe("kuerzer", "vergleichKuerzerGroesser"),
  fe("nachkomma", "reihenfolgeNachNachkomma"),
  fe("stellenwert", "stellenwertVerschoben"),
  fe("abgeschnitten", "antwortGleich", "{a.abschneiden1}"),
];
const vergleich = (links: string, rechts: string): KonkreteAufgabe => ({ ...basis, id: "v", typ: "vergleich", links, rechts });
const ordnen = (zahlen: string[]): KonkreteAufgabe => ({ ...basis, id: "o", typ: "ordnen", zahlen, richtung: "aufsteigend" });
const zahl = (antwort: string, extra: Partial<KonkreteAufgabe> = {}): KonkreteAufgabe =>
  ({ ...basis, id: "z", typ: "zahl", antwort, format: "beliebig", ...extra }) as KonkreteAufgabe;
const id = (a: KonkreteAufgabe, antwort: Parameters<typeof pruefeAufgabe>[1]) => pruefeAufgabe(a, antwort, KATALOG).fehlerId;

describe("Dezimalzahlen vergleichen", () => {
  it("0,3 < 0,25 gewählt: „längere Zahl ist größer“", () => {
    expect(id(vergleich("0,3", "0,25"), { typ: "vergleich", zeichen: "<" })).toBe("laenger");
  });
  it("0,12 > 0,9 gewählt: Nachkommastellen wie ganze Zahlen", () => {
    expect(id(vergleich("0,12", "0,9"), { typ: "vergleich", zeichen: ">" })).toBe("laenger");
  });
  it("0,50 > 0,5 gewählt (Endnull)", () => {
    expect(id(vergleich("0,50", "0,5"), { typ: "vergleich", zeichen: ">" })).toBe("laenger");
  });
  it("0,3 > 0,35 gewählt: „kürzere Zahl ist größer“", () => {
    expect(id(vergleich("0,3", "0,35"), { typ: "vergleich", zeichen: ">" })).toBe("kuerzer");
  });
  it("richtige Antworten und Antworten ohne Muster lösen nichts aus", () => {
    expect(pruefeAufgabe(vergleich("0,3", "0,25"), { typ: "vergleich", zeichen: ">" }, KATALOG).status).toBe("richtig");
    expect(id(vergleich("0,3", "0,25"), { typ: "vergleich", zeichen: "=" })).toBeUndefined();
    // different whole parts: no decimal misconception
    expect(id(vergleich("2,3", "1,25"), { typ: "vergleich", zeichen: "<" })).toBeUndefined();
  });
});

describe("Dezimalzahlen ordnen", () => {
  it("nach den Nachkommastellen geordnet: 0,4 < 0,15 < 0,6 → 0,4; 0,6; 0,15", () => {
    const a = ordnen(["0,4", "0,15", "0,6"]);
    expect(id(a, { typ: "ordnen", reihenfolge: [0, 2, 1] })).toBe("nachkomma");
    expect(pruefeAufgabe(a, { typ: "ordnen", reihenfolge: [1, 0, 2] }, KATALOG).status).toBe("richtig");
  });
});

describe("Stellenwert und Runden", () => {
  it("3/100 als 0,3 geschrieben: Stellenwert verschoben", () => {
    expect(id(zahl("0,03"), { typ: "zahl", text: "0,3" })).toBe("stellenwert");
    expect(id(zahl("0,03"), { typ: "zahl", text: "0,003" })).toBe("stellenwert");
    expect(id(zahl("0,03"), { typ: "zahl", text: "0,04" })).toBeUndefined();
  });
  it("abgeschnitten statt gerundet (0,37 → 0,3 statt 0,4)", () => {
    const a = zahl("0,4", { kontext: { a: { art: "dezimal", z: 37, n: 100, stellen: 2 } } });
    expect(id(a, { typ: "zahl", text: "0,3" })).toBe("abgeschnitten");
  });
});
