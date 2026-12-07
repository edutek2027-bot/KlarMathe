import { describe, expect, it } from "vitest";
import { ggT } from "../mathe/bruch";
import type { Vorlage } from "../inhalt/schema";
import { vorlage as vorlageSchema } from "../inhalt/schema";
import { erzeugeAusVorlage, loeseListe, VorlagenFehler } from "./erzeugen";
import { Zufall } from "./zufall";

const vorlage = (daten: unknown): Vorlage => vorlageSchema.parse(daten);
const hilfen = ["Tipp 1", "Tipp 2"];
const N = 1000;

const vergleichVorlage = vorlage({
  id: "vergleich",
  parameter: {
    a: { art: "bruch", nenner: { min: 2, max: 12 }, kuerzbar: false },
    b: { art: "bruch", nenner: { min: 2, max: 12 }, kuerzbar: false },
  },
  bedingungen: [{ art: "verschiedenerNenner", parameter: ["a", "b"] }, { art: "nichtGleichwertig", parameter: ["a", "b"] }],
  aufgabe: { id: "v", typ: "vergleich", frage: "Vergleiche [[{a}]] und [[{b}]].", hilfen, loesungsweg: "x", links: "{a}", rechts: "{b}" },
});

describe("Zufall", () => {
  it("ist mit gleichem Seed reproduzierbar", () => {
    const a = new Zufall(42), b = new Zufall(42);
    expect([a.naechste(), a.naechste()]).toEqual([b.naechste(), b.naechste()]);
  });
  it("bleibt in den Grenzen und trifft alle Werte", () => {
    const z = new Zufall(1);
    const werte = new Set(Array.from({ length: 2000 }, () => z.ganz(2, 12)));
    expect([...werte].sort((x, y) => x - y)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});

describe(`erzeugeAusVorlage – Regeln werden eingehalten (${N} Aufgaben je Test)`, () => {
  it("Nenner ≤ 12, nicht kürzbar, echte Brüche, verschiedene Nenner", () => {
    for (let seed = 0; seed < N; seed++) {
      const a = erzeugeAusVorlage(vergleichVorlage, seed);
      const { a: x, b: y } = a.kontext! as Record<string, { art: "bruch"; z: number; n: number }>;
      for (const p of [x, y]) {
        expect(p.n).toBeGreaterThanOrEqual(2);
        expect(p.n).toBeLessThanOrEqual(12);
        expect(p.z).toBeGreaterThanOrEqual(1);
        expect(p.z).toBeLessThan(p.n);
        expect(ggT(p.z, p.n)).toBe(1);
      }
      expect(x.n).not.toBe(y.n);
      expect(x.z * y.n).not.toBe(y.z * x.n);
      expect(a.typ === "vergleich" && a.links).toBe(`${x.z}/${x.n}`);
      expect(a.frage).toBe(`Vergleiche [[${x.z}/${x.n}]] und [[${y.z}/${y.n}]].`);
    }
  });

  it("kürzbare Brüche aus einer Nenner-Liste", () => {
    const v = vorlage({
      id: "kuerzen",
      parameter: { a: { art: "bruch", nenner: [4, 6, 8, 9, 10, 12], kuerzbar: true } },
      aufgabe: { id: "k", typ: "zahl", frage: "Kürze {a}.", hilfen, loesungsweg: "x", antwort: "{a.gekuerzt}", format: "gekuerzt" },
    });
    for (let seed = 0; seed < N; seed++) {
      const a = erzeugeAusVorlage(v, seed);
      const p = a.kontext!.a as { z: number; n: number };
      expect([4, 6, 8, 9, 10, 12]).toContain(p.n);
      expect(ggT(p.z, p.n)).toBeGreaterThan(1);
      if (a.typ === "zahl") expect(ggT(...(a.antwort.split("/").map(Number) as [number, number]))).toBe(1);
    }
  });

  it("gleicher Nenner, verschiedene Zähler; ganze Zahl als Faktor", () => {
    const v = vorlage({
      id: "erweitern",
      parameter: {
        a: { art: "bruch", nenner: { min: 2, max: 6 } },
        b: { art: "bruch", nenner: { min: 2, max: 6 } },
        k: { art: "ganz", min: 2, max: 4 },
      },
      bedingungen: [{ art: "gleicherNenner", parameter: ["a", "b"] }, { art: "verschiedenerZaehler", parameter: ["a", "b"] }],
      aufgabe: { id: "e", typ: "zahl", frage: "Erweitere {a} mit {k}.", hilfen, loesungsweg: "x", antwort: "{a}", nenner: "{a.n*k}" },
    });
    for (let seed = 0; seed < N; seed++) {
      const a = erzeugeAusVorlage(v, seed);
      const { a: x, b: y, k } = a.kontext! as any;
      expect(x.n).toBe(y.n);
      expect(x.z).not.toBe(y.z);
      expect(k.wert).toBeGreaterThanOrEqual(2);
      expect(k.wert).toBeLessThanOrEqual(4);
      expect(a.typ === "zahl" && a.nenner).toBe(x.n * k.wert);
    }
  });

  it("Bedingung nichtNull: Rechnungen ergeben nie 0", () => {
    const v = vorlage({
      id: "nn",
      parameter: { a: { art: "ganz", min: -3, max: 3 }, x: { art: "ganz", min: -3, max: 3 } },
      bedingungen: [{ art: "nichtNull", parameter: ["a", "a*x-2"] }],
      aufgabe: { id: "n", typ: "zahl", frage: "y = {a}x {vz: a*x-2}", hilfen, loesungsweg: "x", antwort: "{a}" },
    });
    for (let seed = 0; seed < N; seed++) {
      const { a, x } = erzeugeAusVorlage(v, seed).kontext! as any;
      expect(a.wert).not.toBe(0);
      expect(a.wert * x.wert - 2).not.toBe(0);
    }
  });

  it("Markieren: Teile als Platzhalter werden zur Zahl", () => {
    const v = vorlage({
      id: "markieren",
      parameter: { a: { art: "bruch", nenner: { min: 2, max: 6 } }, k: { art: "ganz", min: 1, max: 2 } },
      aufgabe: { id: "m", typ: "markieren", frage: "Markiere {a}.", hilfen, loesungsweg: "x", ziel: "{a}", modell: "kreis", teile: "{a.n*k}" },
    });
    const a = erzeugeAusVorlage(v, 7);
    expect(a.typ === "markieren" && typeof a.teile).toBe("number");
  });

  it("ist mit gleichem Seed reproduzierbar, mit anderem meist verschieden", () => {
    expect(erzeugeAusVorlage(vergleichVorlage, 5)).toEqual(erzeugeAusVorlage(vergleichVorlage, 5));
    const verschiedene = new Set(Array.from({ length: 50 }, (_, s) => JSON.stringify(erzeugeAusVorlage(vergleichVorlage, s).kontext)));
    expect(verschiedene.size).toBeGreaterThan(40);
  });

  it("meldet unerfüllbare Regeln verständlich", () => {
    const v = vorlage({
      id: "unmoeglich",
      parameter: { a: { art: "bruch", nenner: [2, 3, 5, 7], kuerzbar: true } },
      aufgabe: { id: "u", typ: "zahl", frage: "?", hilfen, loesungsweg: "x", antwort: "{a}" },
    });
    expect(() => erzeugeAusVorlage(v, 1)).toThrow(VorlagenFehler);
    expect(() => erzeugeAusVorlage(v, 1)).toThrow(/zu streng/);
  });
});

describe("loeseListe", () => {
  it("feste Aufgaben bleiben, Vorlagen werden vervielfacht, ohne Wiederholungen", () => {
    const fest = { id: "f", typ: "zahl" as const, frage: "1/2?", hilfen, loesungsweg: "x", antwort: "1/2", format: "beliebig" as const };
    const liste = loeseListe([fest, { vorlage: "vergleich", anzahl: 5, niveau: "standardAHS" }], new Map([["vergleich", vergleichVorlage]]), 99);
    expect(liste).toHaveLength(6);
    expect(liste[0]).toBe(fest);
    expect(new Set(liste.slice(1).map((a) => JSON.stringify(a.kontext))).size).toBe(5);
    expect(liste.slice(1).every((a) => a.niveau === "standardAHS" && a.vorlage === "vergleich")).toBe(true);
    expect(new Set(liste.map((a) => a.id)).size).toBe(6);
  });
});
