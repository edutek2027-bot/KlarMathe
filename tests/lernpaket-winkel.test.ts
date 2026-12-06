// Content tests for the unit "Winkel":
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
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/winkel.json"), lehrplan).daten as Lernpaket;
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
  expect(lp.lehrplanBezug.kompetenzen).toEqual(["MS1-FK-02"]);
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

describe("Zeichnungen und typische Fehler", () => {
  const erzeugt = (id: string) => Array.from({ length: N }, (_, s) => erzeugeAusVorlage(lp.vorlagen.find((v) => v.id === id)!, s));
  const fehler = (a: KonkreteAufgabe, text: string) => pruefeAufgabe(a, { typ: "zahl", text }, lp.fehlerkatalog).fehlerId;
  const g = (a: KonkreteAufgabe, n: string) => (a.kontext![n] as { wert: number }).wert;
  const art = (w: number) => (w < 90 ? "spitzer" : w === 90 ? "rechter" : w < 180 ? "stumpfer" : w === 180 ? "gestreckter" : "erhabener");

  it("Winkel liegen in der Zeichenfläche, die Winkelart stimmt", () => {
    for (const v of lp.vorlagen) {
      for (const a of erzeugt(v.id)) {
        for (const b of a.bilder ?? []) {
          if (b.art !== "geometrie") continue;
          for (const e of b.elemente) {
            if (e.typ !== "winkelGrad") continue;
            const [x, y, w, st] = [e.bei[0], e.bei[1], e.grad, e.start] as number[];
            for (const r of [st, st + w]) {
              const ex = x + e.laenge * Math.cos((r * Math.PI) / 180), ey = y + e.laenge * Math.sin((r * Math.PI) / 180);
              expect(ex, v.id).toBeGreaterThan(-0.01); expect(ey, v.id).toBeGreaterThan(-0.01);
              expect(ex, v.id).toBeLessThan(b.breite + 0.01); expect(ey, v.id).toBeLessThan(b.hoehe + 0.01);
            }
          }
        }
        if (v.id === "winkelart" && a.typ === "auswahl") {
          const b = a.bilder![0];
          if (b.art !== "geometrie" || b.elemente[0].typ !== "winkelGrad") throw new Error();
          expect(a.optionen.find((o) => o.id === "a")!.text).toContain(art(b.elemente[0].grad as number));
          expect(new Set(a.optionen.map((o) => o.text)).size).toBe(3);
        }
      }
    }
  });
  it("die gezeichneten Winkel ergeben 90°, 180° bzw. 360°", () => {
    const summe = (a: KonkreteAufgabe) => {
      const b = a.bilder![0];
      if (b.art !== "geometrie") throw new Error();
      return b.elemente.filter((e) => e.typ === "winkelGrad" && e.name).reduce((s, e) => s + (e.typ === "winkelGrad" ? (e.grad as number) : 0), 0);
    };
    for (const a of erzeugt("rest-90")) expect(summe(a)).toBe(90);
    for (const a of erzeugt("nebenwinkel")) expect(summe(a)).toBe(180);
    for (const a of erzeugt("vollwinkel")) expect(summe(a)).toBe(360);
  });
  it("typische Fehler", () => {
    for (const a of erzeugt("messen")) if (g(a, "k") !== 18) expect(fehler(a, String(180 - 5 * g(a, "k")))).toBe("falsche-skala");
    for (const a of erzeugt("nebenwinkel")) {
      expect(fehler(a, String(360 - 5 * g(a, "k")))).toBe("voll-statt-gestreckt");
      if (g(a, "k") < 18) expect(fehler(a, String(90 - 5 * g(a, "k")))).toBe("recht-statt-gestreckt");
    }
    for (const a of erzeugt("rest-90")) expect(fehler(a, String(180 - g(a, "k")))).toBe("gestreckt-statt-recht");
    for (const a of erzeugt("vollwinkel")) {
      const s = 10 * g(a, "a") + 10 * g(a, "b");
      if (s !== 180) expect(fehler(a, String(s))).toBe("summe");
      if (s > 180 && s !== 270) expect(fehler(a, String(s - 180))).toBe("gestreckt-statt-voll");
    }
    for (const a of erzeugt("uhr")) expect(fehler(a, String(6 * g(a, "h")))).toBe("minuten-gezaehlt");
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
});
