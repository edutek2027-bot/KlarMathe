// Content tests for the unit "Natürliche Zahlen darstellen und ordnen":
// every template is generated many times; correct answers must be accepted
// and the typical mistakes must be recognised.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { erzeugeAusVorlage, type KonkreteAufgabe } from "../src/aufgaben/erzeugen";
import { pruefeAufgabe } from "../src/bewertung/aufgabePruefen";
import type { Antwort } from "../src/bewertung/fehlerkatalog";
import { leseEingabe } from "../src/mathe/eingabe";
import { pruefeLehrplan, pruefeLernpaket } from "../src/inhalt/validieren";
import type { Lehrplan, Lernpaket } from "../src/inhalt/schema";

const INHALTE = join(import.meta.dirname, "..", "inhalte");
const lies = (p: string) => JSON.parse(readFileSync(join(INHALTE, p), "utf8"));
const lehrplan = pruefeLehrplan(lies("lehrplan/mittelschule.json")).daten as Lehrplan;
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/natuerliche-zahlen-darstellen-ordnen.json"), lehrplan).daten as Lernpaket;
const N = 300;
const wert = (t: string) => {
  const e = leseEingabe(t);
  if (!e.ok) throw new Error(`nicht lesbar: ${t}`);
  return e.wert;
};

function alleTexte(a: unknown): string[] {
  if (typeof a === "string") return [a];
  if (Array.isArray(a)) return a.flatMap(alleTexte);
  if (a && typeof a === "object") return Object.entries(a).filter(([k]) => k !== "kontext").flatMap(([, w]) => alleTexte(w));
  return [];
}

/** the correct answer of any task */
function richtigeAntwort(a: KonkreteAufgabe): Antwort {
  switch (a.typ) {
    case "zahl":
      return { typ: "zahl", text: a.antwort };
    case "vergleich": {
      const v = wert(a.links).vergleiche(wert(a.rechts));
      return { typ: "vergleich", zeichen: v < 0 ? "<" : v > 0 ? ">" : "=" };
    }
    case "auswahl":
      return { typ: "auswahl", ids: a.richtig };
    case "ordnen": {
      const f = a.richtung === "aufsteigend" ? 1 : -1;
      const r = a.zahlen.map((_, i) => i).sort((x, y) => wert(a.zahlen[x]).vergleiche(wert(a.zahlen[y])) * f);
      return { typ: "ordnen", reihenfolge: r };
    }
    case "zahlenstrahl":
      return { typ: "zahlenstrahl", position: wert(a.ziel).alsZahl() };
    case "markieren":
      return { typ: "markieren", markiert: wert(a.ziel).mal(wert(String(a.teile))).alsZahl() };
  }
}

it("das Lernpaket ist gültig und fertig", () => {
  expect(lp).toBeDefined();
  expect(lp.status).toBe("fertig");
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-ZM-01"]);
});

describe.each(lp?.vorlagen.map((v) => [v.id, v] as const) ?? [])("Vorlage %s", (_, vorlage) => {
  const aufgaben: KonkreteAufgabe[] = Array.from({ length: N }, (_, s) => erzeugeAusVorlage(vorlage, s));

  it("alle Platzhalter werden ersetzt und alle Zahlen im Text sind lesbar", () => {
    for (const a of aufgaben) {
      for (const t of alleTexte(a)) {
        expect(t).not.toMatch(/[{}]/);
        for (const m of t.matchAll(/\[\[([^\]]+)\]\]/g)) expect(leseEingabe(m[1]).ok, m[1]).toBe(true);
      }
    }
  });

  it("die richtige Antwort wird immer als richtig erkannt", () => {
    for (const a of aufgaben) expect(pruefeAufgabe(a, richtigeAntwort(a), lp.fehlerkatalog).status, a.id).toBe("richtig");
  });

  it("es entstehen verschiedene Aufgaben", () => {
    expect(new Set(aufgaben.map((a) => JSON.stringify(a.kontext))).size).toBeGreaterThanOrEqual(20);
  });
});

describe("typische Fehler werden erkannt", () => {
  const erzeugt = (id: string) => Array.from({ length: N }, (_, s) => erzeugeAusVorlage(lp.vorlagen.find((v) => v.id === id)!, s));
  const fehler = (a: KonkreteAufgabe, antwort: string | Antwort) =>
    pruefeAufgabe(a, typeof antwort === "string" ? { typ: "zahl", text: antwort } : antwort, lp.fehlerkatalog).fehlerId;
  const g = (a: KonkreteAufgabe, n: string) => (a.kontext![n] as { wert: number }).wert;
  const feld = (a: KonkreteAufgabe, n: string, f: string) => (a.kontext![n] as { werte: Record<string, number> }).werte[f];

  it("Stellen verwechselt", () => {
    for (const a of erzeugt("ziffer-stelle")) {
      expect(fehler(a, String(g(a, "c")))).toBe("stelle-hunderter");
      expect(fehler(a, String(g(a, "a")))).toBe("stelle-von-links");
    }
    for (const a of erzeugt("wert-ziffer")) {
      expect(fehler(a, String(g(a, "b")))).toBe("ziffer-statt-wert");
      expect(fehler(a, String(g(a, "b") * 100))).toBe("stellenwert");
    }
  });
  it("Null vergessen und Teile falsch geordnet", () => {
    for (const a of erzeugt("zahl-aus-tafel")) expect(fehler(a, String(1000 * g(a, "a") + 100 * g(a, "c") + 10 * g(a, "d") + g(a, "e")))).toBe("null-vergessen");
    for (const a of erzeugt("zahl-aus-teilen")) {
      expect(fehler(a, String(100 * g(a, "e") + 10 * g(a, "a") + g(a, "c")))).toBe("teile-hintereinander");
      expect(fehler(a, String(100 * g(a, "a") + 10 * g(a, "c") + g(a, "e")))).toBe("null-vergessen-teile");
    }
  });
  it("Vorgänger und Nachfolger", () => {
    for (const a of erzeugt("nachfolger")) expect(fehler(a, String(10000 * g(a, "a") + 1000 * g(a, "b") + 998))).toBe("vorgaenger-statt-nachfolger");
    for (const a of erzeugt("vorgaenger")) {
      const n = 10000 * g(a, "a") + 1000 * g(a, "b");
      expect(fehler(a, String(n + 1))).toBe("nachfolger-statt-vorgaenger");
      expect(fehler(a, String(n - 1000))).toBe("nur-tausender-kleiner");
    }
  });
  it("nur die erste Ziffer verglichen", () => {
    for (const a of erzeugt("vergleich-laenge")) {
      if (a.typ !== "vergleich") throw new Error();
      const richtig = wert(a.links).vergleiche(wert(a.rechts)) < 0 ? "<" : ">";
      expect(fehler(a, { typ: "vergleich", zeichen: richtig === "<" ? ">" : "<" })).toBe("erste-ziffer");
    }
  });
  it("Ordnen in der falschen Richtung", () => {
    for (const a of erzeugt("ordnen")) {
      const r = richtigeAntwort(a) as Extract<Antwort, { typ: "ordnen" }>;
      expect(fehler(a, { typ: "ordnen", reihenfolge: [...r.reihenfolge].reverse() })).toBe("umgekehrt");
    }
  });
  it("Zahlenstrahl: Abschnitt als 10 gezählt", () => {
    for (const a of erzeugt("zahlenstrahl-ablesen")) expect(fehler(a, String(10 * g(a, "k")))).toBe("abschnitt-zehn");
  });
  it("Rundungsfehler", () => {
    for (const a of erzeugt("runden-ab")) {
      const b = 1000 * g(a, "a") + 100 * g(a, "h");
      expect(fehler(a, String(b + 100))).toBe("falsch-aufgerundet");
      expect(fehler(a, String(b + 10 * g(a, "z")))).toBe("auf-zehner");
    }
    for (const a of erzeugt("runden-auf")) {
      const b = 1000 * g(a, "a") + 100 * g(a, "h");
      expect(fehler(a, String(b))).toBe("abgeschnitten");
      expect(fehler(a, String(b + 10 * g(a, "z")))).toBe("auf-zehner-auf");
    }
    for (const a of erzeugt("runden-tausender-uebertrag")) {
      const q = g(a, "q");
      expect(fehler(a, String(10000 * q + 9000))).toBe("abgeschnitten-tausender");
      expect(fehler(a, String(100000 * q + 10000))).toBe("uebertrag-vergessen");
    }
  });
  it("römische Zahlen: alles addiert", () => {
    for (const a of erzeugt("roemisch-lesen")) expect(fehler(a, String(feld(a, "e", "f")))).toBe("roemisch-addiert");
  });
});

describe("feste Aufgaben und Aufbau", () => {
  it("die richtigen Antworten der festen Aufgaben werden als richtig erkannt", () => {
    const fest = [
      ...lp.vorwissenCheck.aufgaben, ...lp.ueben.grundlagen, ...lp.ueben.standard, ...lp.ueben.standardAHS,
      ...lp.hausuebung.aufgaben, ...lp.lernzielkontrolle.aufgaben,
    ].filter((e): e is KonkreteAufgabe => !("vorlage" in e));
    expect(fest.length).toBeGreaterThan(10);
    for (const a of fest) expect(pruefeAufgabe(a, richtigeAntwort(a)).status, a.id).toBe("richtig");
  });

  it("Lernzielkontrolle: 8–12 Aufgaben, alle drei Niveaus vertreten", () => {
    const niveaus = lp.lernzielkontrolle.aufgaben.map((e) => e.niveau);
    expect(niveaus.length).toBeGreaterThanOrEqual(8);
    expect(niveaus.length).toBeLessThanOrEqual(12);
    expect(new Set(niveaus)).toEqual(new Set(["grundlagen", "standard", "standardAHS"]));
  });

  it("große Zahlen sind mit Tausenderlücken geschrieben, die nicht umbrechen", () => {
    const texte = JSON.stringify(lp);
    expect(texte).not.toMatch(/\d \d{3}(?!\d)/);
    for (const v of lp.vorlagen) {
      for (const a of Array.from({ length: 30 }, (_, s) => erzeugeAusVorlage(v, s))) {
        for (const t of alleTexte(a)) expect(t, v.id).not.toMatch(/\d{5}/);
      }
    }
  });

  it("römische Zahlzeichen in der Liste stimmen", () => {
    const W: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    const lies = (r: string) => [...r].reduce((s, c, i) => s + (W[c] < (W[r[i + 1]] ?? 0) ? -W[c] : W[c]), 0);
    const addiert = (r: string) => [...r].reduce((s, c) => s + W[c], 0);
    const v = lp.vorlagen.find((x) => x.id === "roemisch-lesen")!.parameter.e as { optionen: Record<string, string | number>[] };
    for (const o of v.optionen) {
      expect(lies(o.r as string), String(o.r)).toBe(o.z);
      expect(addiert(o.r as string), String(o.r)).toBe(o.f);
      expect(lies(o.s as string), String(o.s)).toBe(o.f);
      expect(lies(o.t as string), String(o.t)).not.toBe(o.z);
    }
  });
});
