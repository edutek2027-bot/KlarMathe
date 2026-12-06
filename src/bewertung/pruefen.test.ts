import { describe, expect, it } from "vitest";
import { pruefeAufgabe } from "./aufgabePruefen";
import { Bruch } from "../mathe/bruch";
import {
  MELDUNGEN,
  pruefeAuswahl,
  pruefeMarkierung,
  pruefeReihenfolge,
  pruefeVergleich,
  pruefeZahl,
  pruefeZahlenstrahl,
} from "./pruefen";

const b = Bruch.von;

describe("pruefeZahl – Gleichwertigkeit (Format: beliebig)", () => {
  it.each(["1/2", "2/4", "0,5", "0.5", ",5", "4/8", "50/100"])("%s ist richtig für 1/2", (eingabe) => {
    expect(pruefeZahl(eingabe, { wert: b(1, 2) }).status).toBe("richtig");
  });
  it.each(["1/3", "0,4", "2/3", "1"])("%s ist falsch für 1/2", (eingabe) => {
    expect(pruefeZahl(eingabe, { wert: b(1, 2) }).status).toBe("falsch");
  });
  it("gemischte Zahl und unechter Bruch sind gleichwertig", () => {
    expect(pruefeZahl("1 1/2", { wert: b(3, 2) }).status).toBe("richtig");
    expect(pruefeZahl("1,5", { wert: b(3, 2) }).status).toBe("richtig");
  });
  it("unlesbare Eingabe zählt nicht als Fehler", () => {
    const r = pruefeZahl("drei Viertel", { wert: b(3, 4) });
    expect(r.status).toBe("ungueltig");
  });
  it("gibt beim Punkt einen Hinweis auf das österreichische Komma", () => {
    expect(pruefeZahl("0.5", { wert: b(1, 2) }).hinweis).toBe(MELDUNGEN.punktStattKomma);
    expect(pruefeZahl("0,5", { wert: b(1, 2) }).hinweis).toBeUndefined();
  });
  it("verrät bei falscher Antwort nie die Lösung", () => {
    const r = pruefeZahl("2/3", { wert: b(3, 4) });
    expect(r.meldung).not.toMatch(/3\/4|0,75/);
  });
});

describe("pruefeZahl – geforderte Form", () => {
  it("gekürzt: ungekürzter Bruch ist 'fast'", () => {
    expect(pruefeZahl("3/4", { wert: b(3, 4), format: "gekuerzt" }).status).toBe("richtig");
    const r = pruefeZahl("6/8", { wert: b(3, 4), format: "gekuerzt" });
    expect(r.status).toBe("fast");
    expect(r.meldung).toBe(MELDUNGEN.nichtGekuerzt);
    expect(pruefeZahl("0,75", { wert: b(3, 4), format: "gekuerzt" }).status).toBe("fast");
    expect(pruefeZahl("4/2", { wert: b(2), format: "gekuerzt" }).status).toBe("fast");
    expect(pruefeZahl("2", { wert: b(2), format: "gekuerzt" }).status).toBe("richtig");
  });
  it("bruch: Dezimalzahl ist 'fast', ungekürzt ist ok", () => {
    expect(pruefeZahl("0,75", { wert: b(3, 4), format: "bruch" }).status).toBe("fast");
    expect(pruefeZahl("6/8", { wert: b(3, 4), format: "bruch" }).status).toBe("richtig");
  });
  it("dezimal: Bruch ist 'fast'", () => {
    expect(pruefeZahl("0,75", { wert: b(3, 4), format: "dezimal" }).status).toBe("richtig");
    expect(pruefeZahl("3/4", { wert: b(3, 4), format: "dezimal" }).status).toBe("fast");
  });
  it("gemischt: unechter Bruch ist 'fast'", () => {
    expect(pruefeZahl("1 3/4", { wert: b(7, 4), format: "gemischt" }).status).toBe("richtig");
    expect(pruefeZahl("7/4", { wert: b(7, 4), format: "gemischt" }).status).toBe("fast");
    expect(pruefeZahl("3/4", { wert: b(3, 4), format: "gemischt" }).status).toBe("richtig");
  });
  it("vorgegebener Nenner (Erweitern)", () => {
    expect(pruefeZahl("9/12", { wert: b(3, 4), nenner: 12 }).status).toBe("richtig");
    const r = pruefeZahl("3/4", { wert: b(3, 4), nenner: 12 });
    expect(r.status).toBe("fast");
    expect(r.meldung).toBe(MELDUNGEN.andererNenner(12));
    expect(pruefeZahl("8/12", { wert: b(3, 4), nenner: 12 }).status).toBe("falsch");
  });
});

describe("pruefeVergleich", () => {
  it("prüft <, > und =", () => {
    expect(pruefeVergleich("<", b(2, 3), b(3, 4)).status).toBe("richtig");
    expect(pruefeVergleich(">", b(2, 3), b(3, 4)).status).toBe("falsch");
    expect(pruefeVergleich("=", b(2, 4), b(1, 2)).status).toBe("richtig");
    expect(pruefeVergleich(null, b(1, 2), b(1, 3)).status).toBe("ungueltig");
  });
});

describe("pruefeAuswahl", () => {
  it("eine richtige Antwort", () => {
    expect(pruefeAuswahl(["b"], ["b"]).status).toBe("richtig");
    expect(pruefeAuswahl(["a"], ["b"]).status).toBe("falsch");
    expect(pruefeAuswahl([], ["b"]).status).toBe("ungueltig");
  });
  it("mehrere richtige Antworten", () => {
    expect(pruefeAuswahl(["c", "a"], ["a", "c"]).status).toBe("richtig");
    expect(pruefeAuswahl(["a"], ["a", "c"]).meldung).toBe(MELDUNGEN.auswahlTeilweise);
    expect(pruefeAuswahl(["a", "b", "c"], ["a", "c"]).status).toBe("falsch");
  });
});

describe("pruefeReihenfolge", () => {
  it("aufsteigend", () => {
    expect(pruefeReihenfolge([b(1, 4), b(1, 2), b(3, 4)], 3).status).toBe("richtig");
    expect(pruefeReihenfolge([b(1, 2), b(1, 4), b(3, 4)], 3).status).toBe("falsch");
  });
  it("absteigend", () => {
    expect(pruefeReihenfolge([b(3, 4), b(1, 2), b(1, 4)], 3, "absteigend").status).toBe("richtig");
  });
  it("gleichwertige Brüche dürfen in beliebiger Reihenfolge stehen", () => {
    expect(pruefeReihenfolge([b(1, 4), b(2, 4), b(1, 2)], 3).status).toBe("richtig");
    expect(pruefeReihenfolge([b(1, 4), b(1, 2), b(2, 4)], 3).status).toBe("richtig");
  });
  it("unvollständig", () => {
    expect(pruefeReihenfolge([b(1, 4)], 3).status).toBe("ungueltig");
  });
});

describe("pruefeZahlenstrahl", () => {
  it("akzeptiert Punkte innerhalb der Toleranz", () => {
    expect(pruefeZahlenstrahl(0.74, b(3, 4), 0.03).status).toBe("richtig");
    expect(pruefeZahlenstrahl(0.7, b(3, 4), 0.03).status).toBe("falsch");
    expect(pruefeZahlenstrahl(null, b(3, 4), 0.03).status).toBe("ungueltig");
  });
});

describe("pruefeMarkierung", () => {
  it("6 von 8 Teilen markiert ist richtig für 3/4", () => {
    expect(pruefeMarkierung(6, 8, b(3, 4)).status).toBe("richtig");
    expect(pruefeMarkierung(3, 4, b(3, 4)).status).toBe("richtig");
    expect(pruefeMarkierung(5, 8, b(3, 4)).status).toBe("falsch");
    expect(pruefeMarkierung(0, 8, b(3, 4)).status).toBe("ungueltig");
  });
});

describe("Antwort mit Einheit", () => {
  const a = { id: "x", typ: "zahl", frage: "3 m = ☐ cm", antwort: "300", einheit: "cm", format: "beliebig", hilfen: ["a", "b"], loesungsweg: "c" } as const;
  it("„300 cm“ und „300cm“ werden angenommen, „300 m“ nicht", () => {
    expect(pruefeAufgabe(a as never, { typ: "zahl", text: "300 cm" }).status).toBe("richtig");
    expect(pruefeAufgabe(a as never, { typ: "zahl", text: "300cm" }).status).toBe("richtig");
    expect(pruefeAufgabe(a as never, { typ: "zahl", text: "300 m" }).status).not.toBe("richtig");
  });
});
