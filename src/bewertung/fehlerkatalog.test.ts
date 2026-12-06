import { describe, expect, it } from "vitest";
import type { FehlerEintrag } from "../inhalt/schema";
import type { KonkreteAufgabe } from "../aufgaben/erzeugen";
import { pruefeAufgabe } from "./aufgabePruefen";
import { MELDUNGEN } from "./pruefen";

const basis = { hilfen: ["a", "b"], loesungsweg: "x", frage: "?" };
const fe = (id: string, art: FehlerEintrag["erkennung"]["art"], wert?: string): FehlerEintrag => ({
  id, beschreibung: id, erkennung: { art, ...(wert ? { wert } : {}) }, rueckmeldung: `Rückmeldung ${id}`,
});
const KATALOG: FehlerEintrag[] = [
  fe("nur-nenner", "vergleichNachNenner"),
  fe("nur-zaehler", "vergleichNachZaehler"),
  fe("kehrwert", "kehrwert"),
  fe("komma", "bruchstrichAlsKomma"),
  fe("zaehler-markiert", "markiertZaehlerStattAnteil"),
  fe("einteilung", "zahlenstrahlFalscheEinteilung"),
  fe("nach-nenner", "reihenfolgeNachNenner"),
  fe("umgekehrt", "reihenfolgeUmgekehrt"),
  fe("plus-eins", "antwortGleich", "{a+1}"),
];

const vergleich = (links: string, rechts: string): KonkreteAufgabe => ({ ...basis, id: "v", typ: "vergleich", links, rechts });
const zahl = (antwort: string, extra: Partial<KonkreteAufgabe> = {}): KonkreteAufgabe =>
  ({ ...basis, id: "z", typ: "zahl", antwort, format: "beliebig", ...extra }) as KonkreteAufgabe;

describe("Vergleichen", () => {
  it("1/3 > 1/5, aber Schüler wählt < (größerer Nenner = größer)", () => {
    const r = pruefeAufgabe(vergleich("1/3", "1/5"), { typ: "vergleich", zeichen: "<" }, KATALOG);
    expect(r).toMatchObject({ status: "falsch", fehlerId: "nur-nenner", meldung: "Rückmeldung nur-nenner" });
  });
  it("1/3 = 1/5 gewählt: nur Zähler verglichen", () => {
    expect(pruefeAufgabe(vergleich("1/3", "1/5"), { typ: "vergleich", zeichen: "=" }, KATALOG).fehlerId).toBe("nur-zaehler");
  });
  it("passen zwei Fehler, gewinnt der erste im Katalog", () => {
    // 2/3 < 3/5 fits both: 2 < 3 (numerators) and 3 < 5 (denominators)
    expect(pruefeAufgabe(vergleich("2/3", "3/5"), { typ: "vergleich", zeichen: "<" }, KATALOG).fehlerId).toBe("nur-nenner");
    const umgedreht = [KATALOG[1], KATALOG[0]];
    expect(pruefeAufgabe(vergleich("2/3", "3/5"), { typ: "vergleich", zeichen: "<" }, umgedreht).fehlerId).toBe("nur-zaehler");
  });
  it("richtige Antwort löst keinen Fehler aus", () => {
    const r = pruefeAufgabe(vergleich("1/3", "1/5"), { typ: "vergleich", zeichen: ">" }, KATALOG);
    expect(r).toEqual({ status: "richtig", meldung: MELDUNGEN.richtig });
  });
  it("nur die bei der Aufgabe angegebenen Fehler werden geprüft", () => {
    const a = { ...vergleich("1/3", "1/5"), fehler: ["kehrwert"] };
    const r = pruefeAufgabe(a, { typ: "vergleich", zeichen: "<" }, KATALOG);
    expect(r).toEqual({ status: "falsch", meldung: MELDUNGEN.falsch });
  });
});

describe("Zahl eingeben", () => {
  it("Kehrwert: 4/3 statt 3/4", () => {
    expect(pruefeAufgabe(zahl("3/4"), { typ: "zahl", text: "4/3" }, KATALOG).fehlerId).toBe("kehrwert");
  });
  it("Bruchstrich als Komma: 1,4 statt 0,25", () => {
    expect(pruefeAufgabe(zahl("1/4"), { typ: "zahl", text: "1,4" }, KATALOG).fehlerId).toBe("komma");
    expect(pruefeAufgabe(zahl("1/4"), { typ: "zahl", text: "1.4" }, KATALOG).fehlerId).toBe("komma");
  });
  it("antwortGleich mit Platzhalter aus der Vorlage", () => {
    const a = zahl("3/4", { kontext: { a: { art: "bruch", z: 3, n: 4 } } });
    expect(pruefeAufgabe(a, { typ: "zahl", text: "7/4" }, KATALOG).fehlerId).toBe("plus-eins");
  });
  it("unbekannter Fehler bleibt allgemeine Rückmeldung", () => {
    expect(pruefeAufgabe(zahl("3/4"), { typ: "zahl", text: "2/3" }, KATALOG)).toEqual({ status: "falsch", meldung: MELDUNGEN.falsch });
  });
  it("„fast richtig“ wird nicht als Fehler behandelt", () => {
    expect(pruefeAufgabe(zahl("3/4", { format: "gekuerzt" }), { typ: "zahl", text: "6/8" }, KATALOG).status).toBe("fast");
  });
});

describe("Markieren", () => {
  const a: KonkreteAufgabe = { ...basis, id: "m", typ: "markieren", ziel: "3/4", modell: "kreis", teile: 8 };
  it("3 von 8 Teilen markiert statt 6", () => {
    expect(pruefeAufgabe(a, { typ: "markieren", markiert: 3 }, KATALOG).fehlerId).toBe("zaehler-markiert");
  });
  it("6 von 8 ist richtig", () => {
    expect(pruefeAufgabe(a, { typ: "markieren", markiert: 6 }, KATALOG).status).toBe("richtig");
  });
});

describe("Zahlenstrahl", () => {
  const a: KonkreteAufgabe = { ...basis, id: "s", typ: "zahlenstrahl", ziel: "3/4", von: "0", bis: "1", einteilung: 8 };
  it("bei 3/8 statt 3/4 (Teilstriche gezählt)", () => {
    expect(pruefeAufgabe(a, { typ: "zahlenstrahl", position: 0.375 }, KATALOG).fehlerId).toBe("einteilung");
  });
  it("Toleranz: ein Viertel eines Teilstrichs", () => {
    expect(pruefeAufgabe(a, { typ: "zahlenstrahl", position: 0.76 }, KATALOG).status).toBe("richtig");
    expect(pruefeAufgabe(a, { typ: "zahlenstrahl", position: 0.8 }, KATALOG).status).toBe("falsch");
  });
});

describe("Ordnen", () => {
  const a: KonkreteAufgabe = { ...basis, id: "o", typ: "ordnen", zahlen: ["1/2", "1/3", "1/6"], richtung: "aufsteigend" };
  it("nach Nennern sortiert (1/2, 1/3, 1/6)", () => {
    expect(pruefeAufgabe(a, { typ: "ordnen", reihenfolge: [0, 1, 2] }, KATALOG).fehlerId).toBe("nach-nenner");
  });
  it("richtig: 1/6, 1/3, 1/2", () => {
    expect(pruefeAufgabe(a, { typ: "ordnen", reihenfolge: [2, 1, 0] }, KATALOG).status).toBe("richtig");
  });
  it("umgekehrt (wenn nicht nach Nenner erklärbar)", () => {
    const b: KonkreteAufgabe = { ...basis, id: "o2", typ: "ordnen", zahlen: ["2/3", "1/4", "3/8"], richtung: "aufsteigend" };
    // 2/3 > 3/8 > 1/4 is descending; denominators 3, 8, 4 are not sorted
    expect(pruefeAufgabe(b, { typ: "ordnen", reihenfolge: [0, 2, 1] }, KATALOG).fehlerId).toBe("umgekehrt");
  });
  it("unvollständige oder doppelte Reihenfolge ist ungültig", () => {
    expect(pruefeAufgabe(a, { typ: "ordnen", reihenfolge: [0, 0, 1] }, KATALOG).status).toBe("ungueltig");
  });
});

describe("Auswahl", () => {
  it("prüft über die Auswahl-IDs", () => {
    const a: KonkreteAufgabe = { ...basis, id: "a", typ: "auswahl", optionen: [{ id: "x", text: "1/2" }, { id: "y", text: "1/3" }], richtig: ["x"], mehrfach: false };
    expect(pruefeAufgabe(a, { typ: "auswahl", ids: ["x"] }).status).toBe("richtig");
    expect(pruefeAufgabe(a, { typ: "auswahl", ids: ["y"] }).status).toBe("falsch");
  });
});

it("falscher Antworttyp ist ein Programmfehler", () => {
  expect(() => pruefeAufgabe(zahl("1/2"), { typ: "markieren", markiert: 1 })).toThrow(/passt nicht/);
});
