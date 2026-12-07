import { describe, expect, it } from "vitest";
import { ersetzePlatzhalter, PlatzhalterFehler, type Kontext } from "./platzhalter";

const k: Kontext = {
  a: { art: "bruch", z: 6, n: 8 },
  b: { art: "bruch", z: 1, n: 3 },
  k: { art: "ganz", wert: 3 },
};

describe("Platzhalter", () => {
  it.each([
    ["{a}", "6/8"],
    ["{a.z}", "6"],
    ["{a.n}", "8"],
    ["{a.gekuerzt}", "3/4"],
    ["{a.dezimal}", "0,75"],
    ["{k}", "3"],
    ["{a.n*k}", "24"],
    ["{a.z*k}/{a.n*k}", "18/24"],
    ["{a+b}", "13/12"],
    ["{a*2}", "3/2"],
    ["{(a.z+2)*2}", "16"],
    ["{1-a}", "1/4"],
    ["Vergleiche {a} und {b}.", "Vergleiche 6/8 und 1/3."],
  ])("%s → %s", (text, erwartet) => {
    expect(ersetzePlatzhalter(text, k)).toBe(erwartet);
  });

  it("gemischte Zahl", () => {
    expect(ersetzePlatzhalter("{a.gemischt}", { a: { art: "bruch", z: 7, n: 4 } })).toBe("1 3/4");
  });

  it("meldet unbekannte Parameter und Fehler verständlich", () => {
    expect(() => ersetzePlatzhalter("{c}", k)).toThrow(/Parameter „c“ ist nicht definiert/);
    expect(() => ersetzePlatzhalter("{k.n}", k)).toThrow(/ganze Zahl/);
    expect(() => ersetzePlatzhalter("{b.dezimal}", k)).toThrow(/keine endliche Dezimaldarstellung/);
    expect(() => ersetzePlatzhalter("{a +}", k)).toThrow(PlatzhalterFehler);
    expect(() => ersetzePlatzhalter("{a ? b}", k)).toThrow(PlatzhalterFehler);
  });
});

describe("{gem: …}", () => {
  it("schreibt Rechenergebnisse als gemischte Zahl", () => {
    const k = { a: { art: "bruch" as const, z: 3, n: 4 }, g: { art: "ganz" as const, wert: 2 } };
    expect(ersetzePlatzhalter("{gem: g+a+a}", k)).toBe("3 1/2");
    expect(ersetzePlatzhalter("{gem: a}", k)).toBe("3/4");
    expect(ersetzePlatzhalter("{gem: a+a+a+a}", k)).toBe("3");
  });
});

describe("{neg: …} und {kl: …}", () => {
  it("schreibt negative Zahlen mit echtem Minus, bei kl: in Klammern", () => {
    const k = { a: { art: "ganz" as const, wert: 2 }, b: { art: "ganz" as const, wert: 5 } };
    expect(ersetzePlatzhalter("{neg: a-b}", k)).toBe("−3");
    expect(ersetzePlatzhalter("{kl: a-b}", k)).toBe("(−3)");
    expect(ersetzePlatzhalter("{kl: b-a}", k)).toBe("3");
    expect(ersetzePlatzhalter("{neg: (a-b)/2}", k)).toBe("−1,5");
    expect(ersetzePlatzhalter("{kl: 0-a}", k)).toBe("(−2)");
  });
});

describe("Potenzen: ^ und {hoch: …}", () => {
  const k = { a: { art: "ganz" as const, wert: 3 }, n: { art: "ganz" as const, wert: 4 } };
  it("rechnet Potenzen", () => {
    expect(ersetzePlatzhalter("{a^n}", k)).toBe("81");
    expect(ersetzePlatzhalter("{2*a^2}", k)).toBe("18");
    expect(ersetzePlatzhalter("{-a^2}", k)).toBe("-9");
    expect(ersetzePlatzhalter("{(0-a)^2}", k)).toBe("9");
    expect(ersetzePlatzhalter("{10^(0-2)}", k)).toBe("1/100");
    expect(ersetzePlatzhalter("{2^3^2}", k)).toBe("512");
    expect(ersetzePlatzhalter("{tsd: 10^n}", k)).toBe("10 000");
  });
  it("schreibt Hochzahlen hochgestellt", () => {
    expect(ersetzePlatzhalter("10{hoch: n}", k)).toBe("10⁴");
    expect(ersetzePlatzhalter("10{hoch: 0-n+1}", k)).toBe("10⁻³");
    expect(ersetzePlatzhalter("a{hoch: 12}", k)).toBe("a¹²");
  });
  it("lehnt zu große Hochzahlen ab", () => {
    expect(() => ersetzePlatzhalter("{2^31}", k)).toThrow(PlatzhalterFehler);
  });
});

describe("{vz: …}", () => {
  it("schreibt Rechenzeichen und Betrag", () => {
    const k = { a: { art: "ganz" as const, wert: 2 }, b: { art: "ganz" as const, wert: 5 } };
    expect(ersetzePlatzhalter("3x {vz: a-b} = 0", k)).toBe("3x − 3 = 0");
    expect(ersetzePlatzhalter("3x {vz: b-a} = 0", k)).toBe("3x + 3 = 0");
  });
});

describe("Geldbeträge: {eur: …}", () => {
  const k = { k: { art: "ganz" as const, wert: 2500 }, p: { art: "ganz" as const, wert: 3 } };
  it("zeigt zwei Nachkommastellen und Tausender", () => {
    expect(ersetzePlatzhalter("{eur: k*(100+p)/100}", k)).toBe("2\u00a0575,00");
    expect(ersetzePlatzhalter("{eur: k*((100+p)/100)^2}", k)).toBe("2\u00a0652,25");
    expect(ersetzePlatzhalter("{eur: p/10}", k)).toBe("0,30");
    expect(ersetzePlatzhalter("{eur: 0-k}", k)).toBe("−2\u00a0500,00");
  });
  it("lehnt Bruchteile von Cent ab", () => {
    expect(() => ersetzePlatzhalter("{eur: p/1000}", k)).toThrow();
  });
});
