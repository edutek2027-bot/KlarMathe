import { describe, expect, it } from "vitest";
import { formatiereDezimal } from "./format";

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
