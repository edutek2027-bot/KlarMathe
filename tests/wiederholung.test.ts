import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pruefeEinstellungen, pruefeLernpaket } from "../src/inhalt/validieren";
import type { Einstellungen, Lernpaket } from "../src/inhalt/schema";
import { fortschrittSchema, ladeFortschritt, neuerFortschritt, schluessel, type Fortschritt, type Protokoll } from "../src/lernen/fortschritt";
import { berechneLernstand, werteTestAus } from "../src/lernen/auswertung";
import {
  faelligAm,
  gewusst,
  haeufigeFehler,
  istFaellig,
  planeNachTest,
  plusTage,
  schliesseWiederholungAb,
  tageZwischen,
  tagText,
} from "../src/lernen/wiederholung";

const INHALTE = join(import.meta.dirname, "..", "inhalte");
const lies = (p: string) => JSON.parse(readFileSync(join(INHALTE, p), "utf8"));
const paket = pruefeLernpaket(lies("lernpakete/1-klasse/bruchzahlen-darstellen-vergleichen.json")).daten as Lernpaket;
const einst = pruefeEinstellungen(lies("einstellungen.json")).daten as Einstellungen;
const ABST = paket.wiederholung.abstaendeTage; // [1, 3, 7, 14]

const p = (richtig: boolean, extra: Partial<Protokoll> = {}): Protokoll => ({
  id: "x", richtig, versuche: 1, hilfen: 0, loesungsweg: false, fehler: [], ...extra,
});
const tag = (t: string) => new Date(`${t}T10:00:00`);
const neu = () => neuerFortschritt(paket, tag("2026-12-01"), () => 1);

function mitLauf(f: Fortschritt, protokolle: Protokoll[]): Fortschritt {
  return { ...f, wiederholungLauf: { seed: 5, protokolle } };
}

describe("Datum", () => {
  it("rechnet mit Kalendertagen, auch über den Monatswechsel", () => {
    expect(tagText(tag("2026-01-31"))).toBe("2026-01-31");
    expect(plusTage("2026-01-31", 1)).toBe("2026-02-01");
    expect(plusTage("2026-12-28", 7)).toBe("2027-01-04");
    expect(tageZwischen("2026-03-28", "2026-03-30")).toBe(2); // Sommerzeit
  });
});

describe("Wiederholung planen", () => {
  it("vor dem ersten Test ist nichts geplant", () => {
    expect(faelligAm(neu(), ABST)).toBeUndefined();
    expect(istFaellig(neu(), ABST, tag("2027-01-01"))).toBe(false);
  });

  it("nach dem Test: am nächsten Tag fällig", () => {
    const f = planeNachTest(neu(), ABST, tag("2026-12-06"));
    expect(faelligAm(f, ABST)).toBe("2026-12-07");
    expect(istFaellig(f, ABST, tag("2026-12-06"))).toBe(false);
    expect(istFaellig(f, ABST, tag("2026-12-07"))).toBe(true);
    expect(istFaellig(f, ABST, tag("2026-12-20"))).toBe(true); // überfällig bleibt fällig
    // a second test does not move the plan
    expect(planeNachTest(f, ABST, tag("2026-12-09")).naechsteWiederholung).toBe("2026-12-07");
  });

  it("ältere Daten ohne Plan: erster Test + 1 Tag", () => {
    const f = neu();
    f.tests.push(werteTestAus([p(true)], 1, einst, tag("2026-12-03")));
    expect(faelligAm(f, ABST)).toBe("2026-12-04");
  });

  it("bestanden: Abstände 1 → 3 → 7 → 14 → 14", () => {
    let f = planeNachTest(neu(), ABST, tag("2026-12-01"));
    const erwartet = ["2026-12-05", "2026-12-12", "2026-12-26", "2027-01-09"];
    let heute = "2026-12-02";
    for (const e of erwartet) {
      f = schliesseWiederholungAb(mitLauf(f, [p(true), p(true), p(true)]), paket, einst, tag(heute));
      expect(f.naechsteWiederholung).toBe(e);
      heute = e;
    }
    f = schliesseWiederholungAb(mitLauf(f, [p(true)]), paket, einst, tag(heute));
    expect(tageZwischen(heute, f.naechsteWiederholung!)).toBe(14);
    expect(f.wiederholungen).toHaveLength(5);
    expect(f.wiederholungStufe).toBe(5);
    expect(f.wiederholungLauf).toBeUndefined();
  });

  it("nicht bestanden: wieder ab dem ersten Abstand", () => {
    let f = { ...planeNachTest(neu(), ABST, tag("2026-12-01")), wiederholungStufe: 3 };
    f = schliesseWiederholungAb(mitLauf(f, [p(true), p(false), p(true, { hilfen: 1 })]), paket, einst, tag("2026-12-10"));
    expect(f.wiederholungStufe).toBe(0);
    expect(f.naechsteWiederholung).toBe("2026-12-11");
    expect(f.wiederholungen[0]).toMatchObject({ gewusst: 1, gesamt: 3, bestanden: false });
    expect(f.wiederholungBestanden).toBe(false);
  });

  it("„gewusst“ heißt: ohne Tipp, ohne Lösungsweg, höchstens 2 Versuche", () => {
    expect(gewusst(p(true, { versuche: 2 }))).toBe(true);
    expect(gewusst(p(true, { versuche: 3 }))).toBe(false);
    expect(gewusst(p(true, { hilfen: 1 }))).toBe(false);
    expect(gewusst(p(true, { loesungsweg: true }))).toBe(false);
  });
});

describe("sicher erst nach bestandener Wiederholung", () => {
  it("Test ≥ 85 % + Wiederholung → sicher", () => {
    let f = neu();
    f.tests.push(werteTestAus(Array.from({ length: 10 }, (_, i) => p(i < 9)), 1, einst, tag("2026-12-01")));
    f = { ...f, lernstand: berechneLernstand(f, einst, true) };
    expect(f.lernstand).toBe("gefestigt");
    f = schliesseWiederholungAb(mitLauf(planeNachTest(f, ABST), [p(true), p(true)]), paket, einst, tag("2026-12-02"));
    expect(berechneLernstand(f, einst, true)).toBe("sicher");
  });
});

describe("häufige Fehler", () => {
  it("zählt Fehler aus Üben, Tests und laufender Wiederholung, den aktuellen Test nur einmal", () => {
    const f = neu();
    f.ergebnisse.grundlagen = [p(false, { fehler: ["nur-nenner"] }), p(true, { fehler: ["nur-nenner", "kehrwert"] })];
    const testP = [p(false, { fehler: ["kehrwert"] })];
    f.ergebnisse.test = testP;
    f.tests.push(werteTestAus(testP, 1, einst));
    f.wiederholungLauf = { seed: 1, protokolle: [p(false, { fehler: ["nur-nenner"] })] };
    expect(haeufigeFehler(f)).toEqual([{ id: "nur-nenner", anzahl: 3 }, { id: "kehrwert", anzahl: 2 }]);
  });
});

describe("alte gespeicherte Daten (Schritt 7) bleiben lesbar", () => {
  it("fehlende neue Felder bekommen Standardwerte", () => {
    const alt = JSON.parse(JSON.stringify(neu()));
    delete alt.wiederholungStufe;
    delete alt.wiederholungen;
    alt.ergebnisse.vorwissen = [{ id: "v", richtig: true, versuche: 1, hilfen: 0, loesungsweg: false }];
    const e = fortschrittSchema.safeParse(alt);
    expect(e.success).toBe(true);
    const speicher = new Map([[schluessel(paket.id), JSON.stringify(alt)]]);
    const f = ladeFortschritt(paket, { getItem: (k) => speicher.get(k) ?? null, setItem: () => {}, removeItem: () => {} })!;
    expect([f.wiederholungStufe, f.wiederholungen, f.ergebnisse.vorwissen[0].fehler]).toEqual([0, [], []]);
  });
});
