import { describe, expect, it } from "vitest";
import { Bruch } from "./bruch";
import { bruchAlsDezimal, formatiereDezimal, formatiereGemischt } from "./format";

describe("formatiereDezimal", () => {
  it("verwendet das Dezimalkomma", () => {
    expect(formatiereDezimal(0.5)).toBe("0,5");
    expect(formatiereDezimal(2.25)).toBe("2,25");
  });
  it("lässt ganze Zahlen ohne Komma", () => {
    expect(formatiereDezimal(3)).toBe("3");
  });
  it("rundet auf höchstens 4 Nachkommastellen", () => {
    expect(formatiereDezimal(1 / 3)).toBe("0,3333");
  });
});

describe("formatiereGemischt", () => {
  it("schreibt unechte Brüche als gemischte Zahl", () => {
    expect(formatiereGemischt(Bruch.von(3, 2))).toBe("1 1/2");
    expect(formatiereGemischt(Bruch.von(-11, 4))).toBe("-2 3/4");
    expect(formatiereGemischt(Bruch.von(3, 4))).toBe("3/4");
    expect(formatiereGemischt(Bruch.von(8, 4))).toBe("2");
  });
});

describe("bruchAlsDezimal", () => {
  it("rechnet exakt mit Dezimalkomma", () => {
    expect(bruchAlsDezimal(Bruch.von(3, 4))).toBe("0,75");
    expect(bruchAlsDezimal(Bruch.von(1, 8))).toBe("0,125");
    expect(bruchAlsDezimal(Bruch.von(-5, 2))).toBe("-2,5");
    expect(bruchAlsDezimal(Bruch.von(4, 2))).toBe("2");
  });
  it("liefert null bei unendlichen Dezimalzahlen", () => {
    expect(bruchAlsDezimal(Bruch.von(1, 3))).toBeNull();
  });
});
