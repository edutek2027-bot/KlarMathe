import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pruefeEinstellungen, pruefeLernpaket } from "../src/inhalt/validieren";
import type { Einstellungen, Lernpaket } from "../src/inhalt/schema";
import {
  ladeFortschritt,
  neuerFortschritt,
  schluessel,
  speichereFortschritt,
  zuPhase,
  type Ablage,
  type Protokoll,
} from "../src/lernen/fortschritt";
import { erzeugeListen } from "../src/lernen/listen";
import {
  berechneLernstand,
  leistungsniveau,
  naechsteWiederholung,
  note,
  sicherNachWiederholung,
  sofortGeloest,
  werteTestAus,
} from "../src/lernen/auswertung";

const INHALTE = join(import.meta.dirname, "..", "inhalte");
const lies = (p: string) => JSON.parse(readFileSync(join(INHALTE, p), "utf8"));
const paket = pruefeLernpaket(lies("lernpakete/1-klasse/bruchzahlen-darstellen-vergleichen.json")).daten as Lernpaket;
const einst = pruefeEinstellungen(lies("einstellungen.json")).daten as Einstellungen;

class Speicher implements Ablage {
  daten = new Map<string, string>();
  getItem = (k: string) => this.daten.get(k) ?? null;
  setItem = (k: string, v: string) => void this.daten.set(k, v);
  removeItem = (k: string) => void this.daten.delete(k);
}

let n = 0;
const seeds = () => 1000 + n++;
const p = (richtig: boolean, niveau?: Protokoll["niveau"], extra: Partial<Protokoll> = {}): Protokoll => ({
  id: `a${n++}`, niveau, richtig, versuche: 1, hilfen: 0, loesungsweg: false, ...extra,
});

describe("Note (Richtwert)", () => {
  it("folgt dem Notenschlüssel aus den Einstellungen", () => {
    expect(note(1, einst)).toBe(1);
    expect(note(0.89, einst)).toBe(1);
    expect(note(0.88, einst)).toBe(2);
    expect(note(0.76, einst)).toBe(2);
    expect(note(0.63, einst)).toBe(3);
    expect(note(0.5, einst)).toBe(4);
    expect(note(0.49, einst)).toBe(5);
  });
});

describe("Leistungsniveau", () => {
  const test = (g: boolean[], s: boolean[], a: boolean[]) => [
    ...g.map((r) => p(r, "grundlagen")), ...s.map((r) => p(r, "standard")), ...a.map((r) => p(r, "standardAHS")),
  ];
  it("Standard AHS bei bestandenem Test und genug AHS-Aufgaben", () => {
    expect(leistungsniveau(test([true, true, true], [true, true, true], [true, true, false]), einst)).toBe("standardAHS");
  });
  it("Standard, wenn die AHS-Aufgaben nicht reichen", () => {
    expect(leistungsniveau(test([true, true, true], [true, true, true], [false, false, true]), einst)).toBe("standard");
  });
  it("Grundlagen, wenn nur die Grundlagen sitzen", () => {
    expect(leistungsniveau(test([true, true, true], [false, false, false], [false, false, false]), einst)).toBe("grundlagen");
  });
  it("noch nicht erreicht", () => {
    expect(leistungsniveau(test([true, false, false], [false, false, false], [false, false, false]), einst)).toBe("nochNichtErreicht");
  });
  it("Testauswertung zählt richtig", () => {
    const t = werteTestAus(test([true, true], [true, false], [false]), 7, einst);
    expect([t.richtig, t.gesamt, t.note]).toEqual([3, 5, 4]);
  });
});

describe("Lernstand", () => {
  it("Vorwissen zählt nur ohne Tipp im ersten Versuch", () => {
    expect(sofortGeloest(p(true))).toBe(true);
    expect(sofortGeloest(p(true, undefined, { versuche: 2 }))).toBe(false);
    expect(sofortGeloest(p(true, undefined, { hilfen: 1 }))).toBe(false);
  });

  it("begonnen → gefestigt nach dem Üben → sicher erst nach der Wiederholung", () => {
    let f = neuerFortschritt(paket, new Date(), seeds);
    expect(berechneLernstand(f, einst, false)).toBe("begonnen");
    f.ergebnisse.grundlagen = [p(true), p(true), p(true, undefined, { hilfen: 2 })];
    f.ergebnisse.standard = [p(true), p(false), p(true, undefined, { loesungsweg: true })];
    // 4 of 6 solved = 67 % < 70 %
    expect(berechneLernstand(f, einst, true)).toBe("begonnen");
    f.ergebnisse.standard.push(p(true), p(true));
    f = { ...f, lernstand: berechneLernstand(f, einst, true) };
    expect(f.lernstand).toBe("gefestigt");

    f.tests.push(werteTestAus(Array.from({ length: 10 }, (_, i) => p(i < 9)), 1, einst));
    expect(berechneLernstand(f, einst, true)).toBe("gefestigt");
    expect(sicherNachWiederholung(f, einst)).toBe(true);
    f.wiederholungBestanden = true;
    expect(berechneLernstand(f, einst, true)).toBe("sicher");
  });

  it("geht nie zurück", () => {
    const f = { ...neuerFortschritt(paket, new Date(), seeds), lernstand: "gefestigt" as const };
    expect(berechneLernstand(f, einst, false)).toBe("gefestigt");
  });

  it("nächste Wiederholung nach dem ersten Abstand", () => {
    const f = neuerFortschritt(paket, new Date(), seeds);
    expect(naechsteWiederholung(f, [1, 3])).toBeUndefined();
    f.tests.push({ ...werteTestAus([p(true)], 1, einst, new Date(2026, 0, 30, 10)), });
    expect(naechsteWiederholung(f, [1, 3])!.getDate()).toBe(31);
  });
});

describe("Aufgabenlisten", () => {
  it("gleiche Seeds geben gleiche Aufgaben, und jede Übungsaufgabe hat ein Niveau", () => {
    const f = neuerFortschritt(paket, new Date(), seeds);
    const a = erzeugeListen(paket, f.seeds);
    const b = erzeugeListen(paket, f.seeds);
    expect(a.test.map((x) => x.id)).toEqual(b.test.map((x) => x.id));
    expect(a.test.length).toBe(paket.lernzielkontrolle.aufgaben.length);
    for (const l of ["grundlagen", "standard", "standardAHS"] as const) {
      expect(a[l].length).toBeGreaterThan(0);
      expect(a[l].every((x) => x.niveau)).toBe(true);
    }
    expect(a.test.every((x) => x.niveau)).toBe(true);
  });
});

describe("Speichern", () => {
  it("speichert und lädt den Fortschritt", () => {
    const s = new Speicher();
    const f = zuPhase(neuerFortschritt(paket, new Date(), seeds), "beispiele");
    f.ergebnisse.vorwissen.push(p(true));
    expect(speichereFortschritt(f, s)).toBe(true);
    const g = ladeFortschritt(paket, s)!;
    expect(g.phase).toBe("beispiele");
    expect(g.weitestePhase).toBe("beispiele");
    expect(g.ergebnisse.vorwissen).toHaveLength(1);
    expect(g.seeds).toEqual(f.seeds);
  });

  it("zurück zu einer früheren Seite vergisst die weiteste Seite nicht", () => {
    const f = zuPhase(zuPhase(neuerFortschritt(paket, new Date(), seeds), "standard"), "erklaerung");
    expect([f.phase, f.weitestePhase]).toEqual(["erklaerung", "standard"]);
  });

  it("kaputte oder fremde Daten werden ignoriert", () => {
    const s = new Speicher();
    s.setItem(schluessel(paket.id), "{kaputt");
    expect(ladeFortschritt(paket, s)).toBeUndefined();
    s.setItem(schluessel(paket.id), JSON.stringify({ version: 1, paketId: paket.id }));
    expect(ladeFortschritt(paket, s)).toBeUndefined();
  });

  it("neue Inhaltsversion: von vorne, aber Tests und Lernstand bleiben", () => {
    const s = new Speicher();
    const f = { ...zuPhase(neuerFortschritt(paket, new Date(), seeds), "test"), lernstand: "gefestigt" as const };
    f.tests.push(werteTestAus([p(true)], 1, einst));
    speichereFortschritt(f, s);
    const g = ladeFortschritt({ ...paket, version: paket.version + 1 }, s)!;
    expect([g.phase, g.lernstand, g.tests.length]).toEqual(["vorwissen", "gefestigt", 1]);
  });

  it("ohne Speicher (z. B. blockiert) läuft alles weiter", () => {
    const kaputt: Ablage = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("voll"); }, removeItem: () => {} };
    expect(ladeFortschritt(paket, kaputt)).toBeUndefined();
    expect(speichereFortschritt(neuerFortschritt(paket), kaputt)).toBe(false);
  });
});
