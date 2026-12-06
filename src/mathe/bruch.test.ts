import { describe, expect, it } from "vitest";
import { Bruch, BruchFehler, ggT, istKuerzbar, kgV } from "./bruch";

const b = Bruch.von;

describe("ggT und kgV", () => {
  it("berechnet den größten gemeinsamen Teiler", () => {
    expect(ggT(12, 18)).toBe(6);
    expect(ggT(7, 5)).toBe(1);
    expect(ggT(-8, 12)).toBe(4);
    expect(ggT(0, 5)).toBe(5);
  });
  it("berechnet das kleinste gemeinsame Vielfache", () => {
    expect(kgV(4, 6)).toBe(12);
    expect(kgV(3, 5)).toBe(15);
  });
});

describe("Bruch.von", () => {
  it("kürzt automatisch", () => {
    expect(b(2, 4).toString()).toBe("1/2");
    expect(b(12, 8).toString()).toBe("3/2");
    expect(b(6, 3).toString()).toBe("2");
  });
  it("hat immer einen positiven Nenner", () => {
    expect(b(1, -2).toString()).toBe("-1/2");
    expect(b(-1, -2).toString()).toBe("1/2");
  });
  it("macht aus 0/5 die Zahl 0 (auch ohne -0)", () => {
    const n = b(0, -5);
    expect(n.zaehler).toBe(0);
    expect(Object.is(n.zaehler, -0)).toBe(false);
    expect(n.nenner).toBe(1);
  });
  it("lehnt Nenner 0 und Kommazahlen ab", () => {
    expect(() => b(1, 0)).toThrow(BruchFehler);
    expect(() => b(1.5, 2)).toThrow(BruchFehler);
  });
});

describe("Gleichwertigkeit", () => {
  it("erkennt gleichwertige Brüche", () => {
    expect(b(1, 2).gleich(b(2, 4))).toBe(true);
    expect(b(3, 4).gleich(b(9, 12))).toBe(true);
    expect(b(2, 3).gleich(b(3, 4))).toBe(false);
  });
});

describe("Rechnen", () => {
  it("addiert und subtrahiert", () => {
    expect(b(1, 4).plus(b(1, 6)).toString()).toBe("5/12");
    expect(b(3, 4).minus(b(1, 4)).toString()).toBe("1/2");
    expect(b(1, 3).minus(b(1, 2)).toString()).toBe("-1/6");
  });
  it("multipliziert und dividiert", () => {
    expect(b(2, 3).mal(b(3, 4)).toString()).toBe("1/2");
    expect(b(3, 4).durch(b(3, 8)).toString()).toBe("2");
    expect(() => b(1, 2).durch(b(0))).toThrow(BruchFehler);
  });
});

describe("Vergleichen", () => {
  it("vergleicht Brüche mit verschiedenen Nennern", () => {
    expect(b(2, 3).vergleiche(b(3, 4))).toBe(-1);
    expect(b(5, 8).vergleiche(b(3, 5))).toBe(1);
    expect(b(4, 6).vergleiche(b(2, 3))).toBe(0);
  });
  it("Stammbrüche: größerer Nenner = kleinerer Bruch", () => {
    expect(b(1, 8).vergleiche(b(1, 5))).toBe(-1);
  });
});

describe("Hilfsfunktionen", () => {
  it("erkennt endliche Dezimaldarstellung", () => {
    expect(b(3, 4).hatEndlicheDezimaldarstellung()).toBe(true);
    expect(b(7, 20).hatEndlicheDezimaldarstellung()).toBe(true);
    expect(b(1, 3).hatEndlicheDezimaldarstellung()).toBe(false);
  });
  it("erweitert auf einen gewünschten Nenner", () => {
    expect(b(3, 4).mitNenner(12)).toEqual({ zaehler: 9, nenner: 12 });
    expect(b(3, 4).mitNenner(10)).toBeNull();
  });
  it("erkennt kürzbare Schreibweisen", () => {
    expect(istKuerzbar(6, 8)).toBe(true);
    expect(istKuerzbar(5, 8)).toBe(false);
  });
});
