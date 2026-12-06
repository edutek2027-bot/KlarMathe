// Content tests for the unit "Mit Dezimalzahlen rechnen":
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
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/mit-dezimalzahlen-rechnen.json"), lehrplan).daten as Lernpaket;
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
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-ZM-06"]);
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
  const d = (a: KonkreteAufgabe, n: string) => a.kontext![n] as { z: number; n: number };
  const komma = (x: ReturnType<typeof wert>) => x.toString(); // fraction text is read the same way
  const zahlAufgabe = (a: KonkreteAufgabe) => {
    if (a.typ !== "zahl") throw new Error();
    return a;
  };

  it("2,5 + 1,25 = 1,50: rechtsbündig statt Komma unter Komma", () => {
    for (const a of erzeugt("add-verschieden")) {
      const falsch = (d(a, "a").z + d(a, "b").z) / 100;
      expect(fehler(a, String(falsch).replace(".", ","))).toBe("rechtsbuendig");
    }
  });
  it("0,7 + 0,5 = 0,12: Zehntel nicht gebündelt", () => {
    let geprueft = 0;
    for (const a of erzeugt("add-zehntel")) {
      if (g(a, "x") + g(a, "y") < 10) continue;
      geprueft++;
      expect(fehler(a, `${g(a, "g") + g(a, "h")},${g(a, "x") + g(a, "y")}`)).toBe("uebergang");
    }
    expect(geprueft).toBeGreaterThan(100);
  });
  it("5 − 1,35 = 4,35: nur die Ganzen abgezogen", () => {
    for (const a of erzeugt("sub-von-ganz")) {
      expect(fehler(a, `${g(a, "k") - g(a, "g")},${g(a, "x")}${g(a, "y")}`)).toBe("ganze-abgezogen");
    }
  });
  it("2,4 · 3 = 6,12: getrennt multipliziert", () => {
    let geprueft = 0;
    for (const a of erzeugt("mal-natuerlich")) {
      if (g(a, "x") * g(a, "k") < 10) continue;
      geprueft++;
      expect(fehler(a, `${g(a, "g") * g(a, "k")},${g(a, "x") * g(a, "k")}`)).toBe("getrennt-mal");
    }
    expect(geprueft).toBeGreaterThan(100);
  });
  it("2,3 · 1,2 = 2,6: Ganze und Zehntel getrennt multipliziert", () => {
    let geprueft = 0;
    for (const a of erzeugt("mal-dezimal")) {
      const falsch = `${g(a, "g") * g(a, "h")},${g(a, "x") * g(a, "y")}`;
      if (pruefeAufgabe(a, { typ: "zahl", text: falsch }, lp.fehlerkatalog).status === "richtig") continue;
      geprueft++;
      expect(fehler(a, falsch)).toBe("getrennt-dezimal");
    }
    expect(geprueft).toBeGreaterThan(100);
  });
  it("mal 10/100/1000: Null angehängt oder Komma in die falsche Richtung", () => {
    for (const a of erzeugt("mal-stufenzahl")) {
      const p = d(a, "a");
      const f = g(a, "f");
      expect(fehler(a, komma(wert(`${p.z}/${p.n}`)))).toBe("null-angehaengt");
      expect(fehler(a, komma(wert(`${p.z}/${p.n * f}`)))).toBe("richtung-mal");
      if (f >= 100) expect(fehler(a, komma(wert(`${p.z * 10}/${p.n}`)))).toBe("stellenwert");
    }
  });
  it("durch 10/100/1000: Komma in die falsche Richtung", () => {
    for (const a of erzeugt("durch-stufenzahl")) {
      const p = d(a, "a");
      expect(fehler(a, komma(wert(`${p.z * g(a, "f")}/${p.n}`)))).toBe("richtung-durch");
    }
  });
  it("Komma an der falschen Stelle wird erkannt", () => {
    for (const id of ["mal-natuerlich-h", "durch-natuerlich", "durch-natuerlich-h", "add-gleich", "sub-gleich"]) {
      for (const a of erzeugt(id)) {
        expect(fehler(a, komma(wert(zahlAufgabe(a).antwort).mal(wert("10")))), id).toBe("stellenwert");
      }
    }
  });
  it("Überschlag: genau gerechnet bzw. nicht aufgerundet", () => {
    for (const a of erzeugt("ueberschlag-ab")) {
      expect(fehler(a, `${g(a, "g")},${g(a, "x")}`.replace(/.*/, komma(wert(`${(g(a, "g") * 10 + g(a, "x")) * g(a, "k")}/10`))))).toBe("genau-gerechnet");
    }
    for (const a of erzeugt("ueberschlag-auf")) {
      expect(fehler(a, String(g(a, "g") * g(a, "k")))).toBe("ueberschlag-abgeschnitten");
      expect(fehler(a, komma(wert(`${(g(a, "g") * 10 + g(a, "x")) * g(a, "k")}/10`)))).toBe("genau-gerechnet");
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

  it("Rechenschemas: angezeigte Ergebnisse stimmen (wird vom Prüfprogramm kontrolliert)", () => {
    const kaputt = structuredClone(lies("lernpakete/1-klasse/mit-dezimalzahlen-rechnen.json"));
    kaputt.erklaerung.abschnitte[0].bilder[0].ergebnis = "4,85";
    const r = pruefeLernpaket(kaputt, lehrplan);
    expect(r.fehler.some((f) => f.text.includes("Ergebnis der Rechnung stimmt nicht"))).toBe(true);
  });

  it("Hausübung hat 1–2 oder mehr Textaufgaben", () => {
    expect(lp.hausuebung.aufgaben.filter((e) => !("vorlage" in e) && e.textaufgabe).length).toBeGreaterThanOrEqual(1);
  });
});
