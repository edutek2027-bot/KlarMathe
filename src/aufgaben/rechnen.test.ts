// Code parts added for the unit "Mit Dezimalzahlen rechnen":
// whole-number parameters from a list and the written-calculation picture.
import { describe, expect, it } from "vitest";
import { bild, vorlage } from "../inhalt/schema";
import { rechnungBeschreibung } from "../komponenten/Rechnung";
import { erzeugeAusVorlage, erzeugeParameter } from "./erzeugen";
import { platzhalterText, type Kontext } from "./platzhalter";
import { Zufall } from "./zufall";

describe("ganze Zahl aus einer Liste („werte“)", () => {
  const v = vorlage.parse({
    id: "stufe",
    parameter: { f: { art: "ganz", werte: [10, 100, 1000] } },
    aufgabe: { id: "stufe-a", typ: "zahl", frage: "{f}", antwort: "{f}", hilfen: ["a", "b"], loesungsweg: "c" },
  });
  it("nimmt nur Werte aus der Liste, alle kommen vor", () => {
    const gesehen = new Set<number>();
    for (let s = 0; s < 200; s++) {
      const p = erzeugeParameter(v, new Zufall(s)).f as { wert: number };
      expect([10, 100, 1000]).toContain(p.wert);
      gesehen.add(p.wert);
    }
    expect(gesehen.size).toBe(3);
  });
  it("entweder min/max oder werte", () => {
    const p = (x: object) => vorlage.safeParse({ ...v, parameter: { f: { art: "ganz", ...x } } }).success;
    expect(p({ min: 1, max: 3 })).toBe(true);
    expect(p({ werte: [2, 4] })).toBe(true);
    expect(p({})).toBe(false);
    expect(p({ min: 1 })).toBe(false);
    expect(p({ min: 1, max: 3, werte: [2] })).toBe(false);
  });
});

describe("Bild „rechnung“", () => {
  it("wird im Schema angenommen", () => {
    expect(bild.safeParse({ art: "rechnung", zahlen: ["3,5", "1,25"], rechenzeichen: "+", ergebnis: "4,75" }).success).toBe(true);
    expect(bild.safeParse({ art: "rechnung", zahlen: ["3,5"], rechenzeichen: "+" }).success).toBe(false);
    expect(bild.safeParse({ art: "rechnung", zahlen: ["3,5", "1"], rechenzeichen: "·" }).success).toBe(false);
  });
  it("Beschreibung für Screenreader", () => {
    expect(rechnungBeschreibung({ zahlen: ["5", "2,35"], rechenzeichen: "−", ergebnis: "2,65" })).toBe(
      "Schriftliche Rechnung, Komma unter Komma: 5 minus 2,35 gleich 2,65",
    );
  });
});

describe("Auswahl-Parameter („wahl“)", () => {
  const v = vorlage.parse({
    id: "einheiten",
    parameter: {
      e: { art: "wahl", optionen: [{ von: "m", nach: "cm", f: 100 }, { von: "kg", nach: "g", f: 1000 }] },
      k: { art: "ganz", min: 2, max: 9 },
    },
    aufgabe: { id: "einheiten-a", typ: "zahl", frage: "{k} {e.von} = ☐ {e.nach}", antwort: "{k*e.f}", einheit: "{e.nach}", hilfen: ["a", "b"], loesungsweg: "{dez: k/e.f}" },
  });
  it("Felder als Text und Zahlenfelder in Rechnungen", () => {
    for (let s = 0; s < 50; s++) {
      const a = erzeugeAusVorlage(v, s);
      if (a.typ !== "zahl") throw new Error();
      const k = (a.kontext!.k as { wert: number }).wert;
      const m = a.frage.match(/^(\d) (m|kg) = ☐ (cm|g)$/);
      expect(m).not.toBeNull();
      expect(a.antwort).toBe(String(m![2] === "m" ? k * 100 : k * 1000));
      expect(a.einheit).toBe(m![3]);
    }
  });
  it("klare Fehlermeldungen", () => {
    const k: Kontext = { e: { art: "wahl", werte: { von: "m", f: 100 } } };
    expect(() => platzhalterText("e", k)).toThrow(/Feld/);
    expect(() => platzhalterText("e.bis", k)).toThrow(/kein Feld/);
    expect(() => platzhalterText("e.von*2", k)).toThrow(/keine Zahl/);
    expect(platzhalterText("e.f*3", k)).toBe("300");
  });
});
