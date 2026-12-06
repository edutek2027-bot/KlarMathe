import { describe, expect, it } from "vitest";
import { Bruch } from "./bruch";
import { leseEingabe, MELDUNG_LEER, MELDUNG_NENNER_NULL, MELDUNG_UNVERSTAENDLICH } from "./eingabe";

function wert(text: string): string {
  const e = leseEingabe(text);
  if (!e.ok) throw new Error(`nicht lesbar: ${text} (${e.meldung})`);
  return e.wert.toString();
}

describe("leseEingabe – gültige Eingaben", () => {
  it.each([
    ["3", "3"],
    ["-2", "-2"],
    ["3/4", "3/4"],
    ["3 / 4", "3/4"],
    ["  6/8 ", "3/4"],
    ["3:4", "3/4"],
    ["1 1/2", "3/2"],
    ["-2 3/4", "-11/4"],
    ["0,5", "1/2"],
    [",5", "1/2"],
    ["0.5", "1/2"],
    ["1,25", "5/4"],
    ["0,125", "1/8"],
    ["−3/4", "-3/4"], // typographic minus
    ["3⁄4", "3/4"], // fraction slash
    ["- 1/2", "-1/2"],
  ])("%s → %s", (eingabe, erwartet) => {
    expect(wert(eingabe)).toBe(erwartet);
  });

  it("merkt sich die Schreibweise (ungekürzt)", () => {
    const e = leseEingabe("6/8");
    expect(e.ok && e.form).toBe("bruch");
    expect(e.ok && e.geschrieben).toEqual({ zaehler: 6, nenner: 8 });
  });

  it("merkt sich, dass ein Punkt statt Komma verwendet wurde", () => {
    const e1 = leseEingabe("0.5");
    const e2 = leseEingabe("0,5");
    expect(e1.ok && e1.punktStattKomma).toBe(true);
    expect(e2.ok && e2.punktStattKomma).toBe(false);
  });
});

describe("leseEingabe – ungültige Eingaben mit verständlicher Meldung", () => {
  it("leere Eingabe", () => {
    expect(leseEingabe("   ")).toEqual({ ok: false, meldung: MELDUNG_LEER });
  });
  it("Nenner 0", () => {
    expect(leseEingabe("3/0")).toEqual({ ok: false, meldung: MELDUNG_NENNER_NULL });
    expect(leseEingabe("1 1/0")).toEqual({ ok: false, meldung: MELDUNG_NENNER_NULL });
  });
  it.each(["abc", "3/", "/4", "3//4", "1,2,3", "3/4/5", "1/2 + 1/4", "x"])("unverständlich: %s", (t) => {
    expect(leseEingabe(t)).toEqual({ ok: false, meldung: MELDUNG_UNVERSTAENDLICH });
  });
  it("gemischte Zahl mit unechtem Bruch wird erklärt", () => {
    const e = leseEingabe("1 3/2");
    expect(e.ok).toBe(false);
    expect(!e.ok && e.meldung).toMatch(/gemischten Zahl/);
  });
  it("zu lange Zahlen", () => {
    expect(leseEingabe("12345678901/2").ok).toBe(false);
  });
});

describe("Tausender mit Leerzeichen", () => {
  it("3 600 und 12 000,5", () => {
    const a = leseEingabe("3 600");
    expect(a.ok && a.wert.gleich(Bruch.ganz(3600))).toBe(true);
    const b = leseEingabe("12 000,5");
    expect(b.ok && b.wert.gleich(Bruch.von(24001, 2))).toBe(true);
  });
  it("gemischte Zahlen bleiben gemischte Zahlen", () => {
    const c = leseEingabe("1 1/2");
    expect(c.ok && c.form).toBe("gemischt");
    expect(leseEingabe("3 60").ok).toBe(false);
  });
});
