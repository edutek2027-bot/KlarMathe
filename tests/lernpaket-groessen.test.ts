// Content tests for the unit "Größen und Maßeinheiten":
// every template is generated many times; correct answers must be accepted
// and the typical mistakes must be recognised.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { erzeugeAusVorlage, type KonkreteAufgabe } from "../src/aufgaben/erzeugen";
import { pruefeAufgabe } from "../src/bewertung/aufgabePruefen";
import type { Antwort } from "../src/bewertung/fehlerkatalog";
import { Bruch } from "../src/mathe/bruch";
import { leseEingabe } from "../src/mathe/eingabe";
import { pruefeLehrplan, pruefeLernpaket } from "../src/inhalt/validieren";
import type { Lehrplan, Lernpaket } from "../src/inhalt/schema";

const INHALTE = join(import.meta.dirname, "..", "inhalte");
const lies = (p: string) => JSON.parse(readFileSync(join(INHALTE, p), "utf8"));
const lehrplan = pruefeLehrplan(lies("lehrplan/mittelschule.json")).daten as Lehrplan;
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/groessen-und-masseinheiten.json"), lehrplan).daten as Lernpaket;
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

it("das Lernpaket ist gültig und zur Prüfung markiert", () => {
  expect(lp).toBeDefined();
  expect(lp.status).toBe("zu prüfen (Lehrkraft)");
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-ZM-07"]);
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
  const fehler = (a: KonkreteAufgabe, text: string) => pruefeAufgabe(a, { typ: "zahl", text }, lp.fehlerkatalog).fehlerId;
  const g = (a: KonkreteAufgabe, n: string) => (a.kontext![n] as { wert: number }).wert;
  const f = (a: KonkreteAufgabe) => Number((a.kontext!.e as { werte: Record<string, unknown> }).werte.f);
  const d = (a: KonkreteAufgabe) => a.kontext!.a as { z: number; n: number };
  const text = (z: number, n = 1) => Bruch.von(z, n).toString(); // exact value; decimals are compared by value
  const dez = (z: number, n: number) => {
    const b = Bruch.von(z, n);
    let s = 0;
    while (!b.mal(wert(String(10 ** s))).istGanz()) s++;
    const ganz = Math.round(b.alsZahl() * 10 ** s);
    return s === 0 ? String(ganz) : `${Math.floor(ganz / 10 ** s)},${String(ganz % 10 ** s).padStart(s, "0")}`;
  };

  it("Einheiten werden richtig eingesetzt", () => {
    for (const a of erzeugt("umrechnen-klein")) {
      if (a.typ !== "zahl") throw new Error();
      expect(a.frage).toMatch(/^Rechne um: \*\*\d+\s(m|cm|dm|km|kg|dag|t|€)\*\* = ☐\s(cm|mm|dm|m|dag|g|kg|Cent)$/);
      expect(a.einheit).toBe(a.frage.split(/☐\s/)[1]);
    }
  });
  it("Richtung verwechselt (dividiert statt multipliziert und umgekehrt)", () => {
    for (const a of erzeugt("umrechnen-klein")) expect(fehler(a, dez(g(a, "k"), f(a)))).toBe("richtung-klein");
    for (const a of erzeugt("umrechnen-gross")) expect(fehler(a, text(g(a, "k") * f(a) * f(a)))).toBe("richtung-gross");
    for (const a of erzeugt("dezimal-klein")) expect(fehler(a, dez(d(a).z, d(a).n * f(a)))).toBe("richtung-klein-dez");
    for (const a of erzeugt("dezimal-gross")) expect(fehler(a, dez(d(a).z * f(a) * f(a), d(a).n))).toBe("richtung-gross-dez");
  });
  it("2,5 m = 25 cm: nur das Komma weggelassen", () => {
    let geprueft = 0;
    for (const a of erzeugt("dezimal-klein")) {
      if (f(a) === 10) continue;
      geprueft++;
      expect(fehler(a, String(d(a).z))).toBe("komma-weg");
    }
    expect(geprueft).toBeGreaterThan(100);
  });
  it("falsche Umrechnungszahl", () => {
    for (const a of erzeugt("umrechnen-klein")) if (f(a) >= 100) expect(fehler(a, text(g(a, "k") * 10))).toBe("umrechnungszahl");
  });
  it("2 m 5 cm = 2,5 m: Null als Platzhalter vergessen", () => {
    let geprueft = 0;
    for (const a of erzeugt("mehrnamig")) {
      const h = g(a, "h");
      if (f(a) === 100 && h >= 10) continue; // then the mistake gives the right answer
      geprueft++;
      expect(fehler(a, `${g(a, "g")},${h}`)).toBe("platzhalter-null");
    }
    expect(geprueft).toBeGreaterThan(100);
  });
  it("Zeit: mit 100 statt 60 gerechnet", () => {
    for (const a of erzeugt("zeit-klein")) expect(fehler(a, text(g(a, "k") * 100))).toBe("zeit-hundert");
    for (const a of erzeugt("zeit-gross")) expect(fehler(a, dez(g(a, "k") * f(a), 100))).toBe("zeit-hundert-gross");
    for (const a of erzeugt("zeit-gemischt")) expect(fehler(a, text(g(a, "g") * 100 + g(a, "m")))).toBe("zeit-hundert-gemischt");
  });
  it("2,35 m + 48 cm ohne Umrechnen", () => {
    for (const a of erzeugt("rechnen-summe")) expect(fehler(a, dez(d(a).z + g(a, "k") * d(a).n, d(a).n))).toBe("ohne-umrechnen");
  });
  it("Antworten mit Einheit und mit Tausender-Leerzeichen werden angenommen", () => {
    for (const a of erzeugt("umrechnen-klein").slice(0, 50)) {
      if (a.typ !== "zahl") throw new Error();
      const mitLeer = a.antwort.replace(/\B(?=(\d{3})+$)/g, " ");
      expect(pruefeAufgabe(a, { typ: "zahl", text: `${mitLeer} ${a.einheit}` }).status).toBe("richtig");
    }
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

  it("Hausübung hat 1–2 oder mehr Textaufgaben", () => {
    expect(lp.hausuebung.aufgaben.filter((e) => !("vorlage" in e) && e.textaufgabe).length).toBeGreaterThanOrEqual(1);
  });
});
