import { describe, expect, it } from "vitest";
import { vorlage } from "../inhalt/schema";
import { erzeugeAusVorlage, erzeugeParameter } from "./erzeugen";
import { mitStellen, platzhalterText, type Kontext } from "./platzhalter";
import { Zufall } from "./zufall";

const dez = (z: number, stellen: number) => ({ art: "dezimal" as const, z, n: 10 ** stellen, stellen });

describe("Platzhalter für Dezimalzahlen", () => {
  const k: Kontext = { a: dez(35, 2), b: dez(1205, 3), c: dez(96, 2), d: dez(4, 1), e: { art: "bruch", z: 3, n: 8 } };
  it("schreibt alle Stellen", () => {
    expect(platzhalterText("a", k)).toBe("0,35");
    expect(platzhalterText("b", k)).toBe("1,205");
    expect(platzhalterText("d", k)).toBe("0,4");
    expect(platzhalterText("a.dezimal", k)).toBe("0,35");
  });
  it("Zehnerbruch und gekürzt", () => {
    expect([platzhalterText("a.z", k), platzhalterText("a.n", k)]).toEqual(["35", "100"]);
    expect(platzhalterText("a.gekuerzt", k)).toBe("7/20");
  });
  it("runden (ab 5 aufrunden) und abschneiden", () => {
    expect(platzhalterText("a.runden1", k)).toBe("0,4");
    expect(platzhalterText("a.abschneiden1", k)).toBe("0,3");
    expect(platzhalterText("c.runden1", k)).toBe("1,0");
    expect(platzhalterText("b.runden2", k)).toBe("1,21");
    expect(platzhalterText("b.runden0", k)).toBe("1");
    expect(platzhalterText("e.runden2", k)).toBe("0,38"); // 0,375
  });
  it("Rechnungen als Dezimalzahl", () => {
    expect(platzhalterText("dez: a*10", k)).toBe("3,5");
    expect(platzhalterText("dez: a+d", k)).toBe("0,75");
    expect(platzhalterText("a*10", k)).toBe("7/2");
  });
  it("mitStellen", () => {
    expect(mitStellen(5, 100, 2)).toBe("0,05");
    expect(mitStellen(3, 1, 1)).toBe("3,0");
  });
});

describe("Dezimal-Parameter erzeugen", () => {
  const v = (parameter: object, bedingungen: object[] = []) =>
    vorlage.parse({
      id: "t", parameter, bedingungen,
      aufgabe: { id: "t", typ: "vergleich", frage: "{a} {b}", links: "{a}", rechts: "{b}", hilfen: ["x", "y"], loesungsweg: "z" },
    });

  it("genau die verlangten Stellen, letzte Ziffer nie 0, Bereiche eingehalten", () => {
    const t = v({ a: { art: "dezimal", stellen: 2, ganze: { min: 1, max: 3 }, nachkomma: { min: 10, max: 99 } }, b: { art: "dezimal", stellen: 1 } });
    for (let s = 0; s < 300; s++) {
      const k = erzeugeParameter(t, new Zufall(s));
      const a = k.a as ReturnType<typeof dez>;
      expect(a.n).toBe(100);
      expect(a.z % 10).not.toBe(0);
      expect(Math.floor(a.z / 100)).toBeGreaterThanOrEqual(1);
      expect(Math.floor(a.z / 100)).toBeLessThanOrEqual(3);
      expect(a.z % 100).toBeGreaterThanOrEqual(10);
      expect(platzhalterText("a", k)).toMatch(/^\d,\d\d$/);
      expect(platzhalterText("b", k)).toMatch(/^0,\d$/);
    }
  });

  it("Bedingungen absteigend und gleicheGanze: 0,3 > 0,25 (kürzere Zahl ist größer)", () => {
    const t = v(
      { a: { art: "dezimal", stellen: 1, ganze: { min: 0, max: 2 } }, b: { art: "dezimal", stellen: 2, ganze: { min: 0, max: 2 } } },
      [{ art: "absteigend", parameter: ["a", "b"] }, { art: "gleicheGanze", parameter: ["a", "b"] }],
    );
    for (let s = 0; s < 200; s++) {
      const a = erzeugeAusVorlage(t, s);
      if (a.typ !== "vergleich") throw new Error();
      const [l, r] = [Number(a.links.replace(",", ".")), Number(a.rechts.replace(",", "."))];
      expect(l).toBeGreaterThan(r);
      expect(Math.floor(l)).toBe(Math.floor(r));
    }
  });

  it("aufsteigend mit drei Werten", () => {
    const t = v({ a: { art: "dezimal", stellen: 2 }, b: { art: "dezimal", stellen: 1 }, c: { art: "dezimal", stellen: 2 } }, [{ art: "aufsteigend", parameter: ["a", "b", "c"] }]);
    for (let s = 0; s < 100; s++) {
      const k = erzeugeParameter(t, new Zufall(s));
      const w = ["a", "b", "c"].map((x) => Number(platzhalterText(x, k).replace(",", ".")));
      expect(w[0]).toBeLessThan(w[1]);
      expect(w[1]).toBeLessThan(w[2]);
    }
  });
});
