// Content checks for the pilot unit that go beyond the schema: every template
// is generated many times and the resulting texts and answers are checked.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { erzeugeAusVorlage, type KonkreteAufgabe } from "../src/aufgaben/erzeugen";
import { pruefeAufgabe } from "../src/bewertung/aufgabePruefen";
import { leseEingabe } from "../src/mathe/eingabe";
import { pruefeLehrplan, pruefeLernpaket } from "../src/inhalt/validieren";
import type { Lehrplan, Lernpaket } from "../src/inhalt/schema";

const INHALTE = join(import.meta.dirname, "..", "inhalte");
const lies = (p: string) => JSON.parse(readFileSync(join(INHALTE, p), "utf8"));
const lehrplan = pruefeLehrplan(lies("lehrplan/mittelschule.json")).daten as Lehrplan;
const lp = pruefeLernpaket(lies("lernpakete/1-klasse/bruchzahlen-darstellen-vergleichen.json"), lehrplan).daten as Lernpaket;
const N = 300;

function alleTexte(a: unknown): string[] {
  if (typeof a === "string") return [a];
  if (Array.isArray(a)) return a.flatMap(alleTexte);
  if (a && typeof a === "object") return Object.entries(a).filter(([k]) => k !== "kontext").flatMap(([, w]) => alleTexte(w));
  return [];
}

it("das Lernpaket ist gültig und zur Prüfung markiert", () => {
  expect(lp).toBeDefined();
  expect(lp.status).toBe("zu prüfen (Lehrkraft)");
});

describe.each(lp?.vorlagen.map((v) => [v.id, v] as const) ?? [])("Vorlage %s", (_, vorlage) => {
  const aufgaben: KonkreteAufgabe[] = Array.from({ length: N }, (_, s) => erzeugeAusVorlage(vorlage, s));

  it("alle Platzhalter werden ersetzt", () => {
    for (const a of aufgaben) for (const t of alleTexte(a)) expect(t).not.toMatch(/[{}]/);
  });

  it("jeder [[Bruch]] im Text ist lesbar", () => {
    for (const a of aufgaben)
      for (const t of alleTexte(a))
        for (const m of t.matchAll(/\[\[([^\]]+)\]\]/g)) expect(leseEingabe(m[1]).ok, `${m[1]} in „${t}“`).toBe(true);
  });

  it("es entstehen verschiedene Aufgaben", () => {
    const verschieden = new Set(aufgaben.map((a) => JSON.stringify(a.kontext)));
    expect(verschieden.size).toBeGreaterThanOrEqual(10);
  });
});

describe("einzelne Vorlagen", () => {
  const vorlage = (id: string) => lp.vorlagen.find((v) => v.id === id)!;

  it("gleichwertig-finden: genau eine Option ist gleichwertig, alle Texte verschieden", () => {
    for (let s = 0; s < N; s++) {
      const a = erzeugeAusVorlage(vorlage("gleichwertig-finden"), s);
      if (a.typ !== "auswahl") throw new Error("Typ");
      const ziel = leseEingabe(a.frage.match(/\[\[([^\]]+)\]\]/)![1]);
      const werte = a.optionen.map((o) => leseEingabe(o.text!.slice(2, -2)));
      const gleich = a.optionen.filter((_, i) => ziel.ok && werte[i].ok && werte[i].wert.gleich(ziel.wert)).map((o) => o.id);
      expect(gleich).toEqual(["richtig"]);
      expect(new Set(a.optionen.map((o) => o.text)).size).toBe(4);
    }
  });

  it("kuerzen: Aufgabe ist immer kürzbar, Antwort ist gekürzt", () => {
    for (let s = 0; s < N; s++) {
      const a = erzeugeAusVorlage(vorlage("kuerzen"), s);
      const p = a.kontext!.a as { z: number; n: number };
      expect(a.typ === "zahl" && pruefeAufgabe(a, { typ: "zahl", text: `${p.z}/${p.n}` }).status).toBe("fast");
    }
  });

  it("erweitern: nur den Nenner zu multiplizieren wird erkannt", () => {
    for (let s = 0; s < 50; s++) {
      const a = erzeugeAusVorlage(vorlage("erweitern"), s);
      const { a: p, k } = a.kontext as any;
      const r = pruefeAufgabe(a, { typ: "zahl", text: `${p.z}/${p.n * k.wert}` }, lp.fehlerkatalog);
      expect(r.fehlerId).toBe("nur-nenner-erweitert");
      expect(pruefeAufgabe(a, { typ: "zahl", text: `${p.z * k.wert}/${p.n * k.wert}` }, lp.fehlerkatalog).status).toBe("richtig");
    }
  });

  it("anteil-ablesen: Teil-Teil-Fehler wird erkannt", () => {
    let getroffen = 0;
    for (let s = 0; s < 100; s++) {
      const a = erzeugeAusVorlage(vorlage("anteil-ablesen"), s);
      const p = a.kontext!.a as { z: number; n: number };
      if (p.n - p.z === p.z || p.z * p.z === p.n * (p.n - p.z)) continue; // ambiguous cases
      const r = pruefeAufgabe(a, { typ: "zahl", text: `${p.z}/${p.n - p.z}` }, lp.fehlerkatalog);
      expect(r.fehlerId).toBe("teil-zu-teil");
      getroffen++;
    }
    expect(getroffen).toBeGreaterThan(50);
  });

  it("vergleich-gleicher-zaehler: Fehlvorstellung „größerer Nenner = größer“ wird erkannt", () => {
    for (let s = 0; s < 100; s++) {
      const a = erzeugeAusVorlage(vorlage("vergleich-gleicher-zaehler"), s);
      if (a.typ !== "vergleich") throw new Error("Typ");
      const [l, r] = [leseEingabe(a.links), leseEingabe(a.rechts)];
      if (!l.ok || !r.ok) throw new Error("lesbar");
      const falsch = l.wert.nenner > r.wert.nenner ? ">" : "<";
      expect(pruefeAufgabe(a, { typ: "vergleich", zeichen: falsch }, lp.fehlerkatalog).fehlerId).toBe("nur-nenner");
    }
  });
});

describe("feste Aufgaben", () => {
  it("die richtigen Antworten der festen Aufgaben werden als richtig erkannt", () => {
    const fest = [
      ...lp.ueben.grundlagen, ...lp.ueben.standard, ...lp.ueben.standardAHS,
      ...lp.hausuebung.aufgaben, ...lp.lernzielkontrolle.aufgaben,
    ].filter((e): e is KonkreteAufgabe => !("vorlage" in e));
    expect(fest.length).toBeGreaterThan(8);
    for (const a of fest) {
      if (a.typ === "zahl") expect(pruefeAufgabe(a, { typ: "zahl", text: a.antwort }).status, a.id).toBe("richtig");
      if (a.typ === "auswahl") expect(pruefeAufgabe(a, { typ: "auswahl", ids: a.richtig }).status, a.id).toBe("richtig");
    }
  });

  it("Lernzielkontrolle: 8–12 Aufgaben, alle drei Niveaus vertreten", () => {
    const niveaus = lp.lernzielkontrolle.aufgaben.map((e) => ("vorlage" in e ? e.niveau : e.niveau));
    expect(niveaus.length).toBeGreaterThanOrEqual(8);
    expect(niveaus.length).toBeLessThanOrEqual(12);
    expect(new Set(niveaus)).toEqual(new Set(["grundlagen", "standard", "standardAHS"]));
  });
});
