import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  leseJson,
  pruefeEinstellungen,
  pruefeLehrplan,
  pruefeLernpaket,
  type Pruefergebnis,
} from "../src/inhalt/validieren";
import type { Lehrplan } from "../src/inhalt/schema";
import { gueltigesLernpaket } from "./fixtures/lernpaket";

const INHALTE = join(import.meta.dirname, "..", "inhalte");
const lies = (pfad: string) => JSON.parse(readFileSync(join(INHALTE, pfad), "utf8"));
const lehrplan = pruefeLehrplan(lies("lehrplan/mittelschule.json")).daten as Lehrplan;

function texte(e: Pruefergebnis<unknown>): string {
  return e.fehler.map((f) => `${f.pfad}: ${f.text}`).join("\n");
}

/** Validates a modified copy of the valid package. */
function mitAenderung(aendern: (lp: Record<string, any>) => void) {
  const lp = gueltigesLernpaket();
  aendern(lp);
  return pruefeLernpaket(lp, lehrplan);
}

describe("echte Inhaltsdateien", () => {
  it("die Lehrplan-Tabelle ist gültig", () => {
    const e = pruefeLehrplan(lies("lehrplan/mittelschule.json"));
    expect(texte(e)).toBe("");
    expect(e.hinweise[0].text).toMatch(/RIS/);
  });
  it("die Einstellungen sind gültig", () => {
    expect(texte(pruefeEinstellungen(lies("einstellungen.json")))).toBe("");
  });
  it("alle Lernpakete sind gültig", () => {
    const ordner = join(INHALTE, "lernpakete");
    const dateien = readdirSync(ordner, { recursive: true }).map(String).filter((d) => d.endsWith(".json"));
    for (const d of dateien) {
      const e = pruefeLernpaket(JSON.parse(readFileSync(join(ordner, d), "utf8")), lehrplan);
      expect(texte(e), d).toBe("");
    }
  });
});

describe("gültiges Beispiel-Lernpaket", () => {
  it("hat keine Fehler und keinen Hinweis zum Status", () => {
    const e = pruefeLernpaket(gueltigesLernpaket(), lehrplan);
    expect(texte(e)).toBe("");
    expect(e.daten?.id).toBe("test-paket");
    expect(e.hinweise.map((h) => h.pfad)).not.toContain("status");
  });
  it("ein Entwurf bekommt einen Hinweis", () => {
    const lp = gueltigesLernpaket();
    lp.status = "Entwurf";
    expect(pruefeLernpaket(lp, lehrplan).hinweise.map((h) => h.pfad)).toContain("status");
  });
});

describe("Strukturfehler – verständliche Meldungen", () => {
  it("fehlendes Pflichtfeld", () => {
    expect(texte(mitAenderung((lp) => delete lp.titel))).toBe("titel: Pflichtfeld „titel“ fehlt.");
  });
  it("Tippfehler im Feldnamen", () => {
    const t = texte(mitAenderung((lp) => (lp.titell = "x")));
    expect(t).toMatch(/Unbekanntes Feld „titell“/);
  });
  it("zu wenige Hilfen – mit Aufgaben-ID", () => {
    const t = texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].hilfen = ["nur einer"])));
    expect(t).toBe("ueben.grundlagen[0].hilfen (bei ID „g-1“): Jede Aufgabe braucht mindestens 2 Hilfen.");
  });
  it("unbekannter Aufgabentyp", () => {
    const t = texte(mitAenderung((lp) => (lp.ueben.standard[0].typ = "vergleichen")));
    expect(t).toMatch(/ueben\.standard\[0\] \(bei ID „s-1“\): „typ“ fehlt oder ist unbekannt\. Erlaubt: zahl, vergleich/);
  });
  it("falscher Status", () => {
    expect(texte(mitAenderung((lp) => (lp.status = "geprüft")))).toMatch(/^status: /);
  });
  it("falscher Typ", () => {
    expect(texte(mitAenderung((lp) => (lp.version = "eins")))).toBe("version: Falscher Typ: erwartet Zahl.");
  });
  it("zu wenige Testaufgaben", () => {
    const t = texte(mitAenderung((lp) => lp.lernzielkontrolle.aufgaben.splice(0, 2)));
    expect(t).toMatch(/mindestens 8 Aufgaben/);
  });
  it("Vorwissen-Check mit 6 Aufgaben ist zu viel", () => {
    const t = texte(mitAenderung((lp) => lp.vorwissenCheck.aufgaben.push(...lp.wiederholung.aufgaben.map((a: any) => ({ ...a, id: a.id + "x" })), { ...lp.hausuebung.aufgaben[0], id: "q" })));
    expect(t).toMatch(/höchstens 5 Aufgaben/);
  });
  it("ungültige ID", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].id = "Aufgabe 1")))).toMatch(/Kleinbuchstaben/);
  });
});

describe("inhaltliche Prüfungen", () => {
  it("unbekannte Kompetenz", () => {
    expect(texte(mitAenderung((lp) => (lp.lehrplanBezug.kompetenzen = ["MS1-ZM-99"])))).toMatch(/MS1-ZM-99 gibt es in der Lehrplan-Tabelle nicht/);
  });
  it("Kompetenz aus falscher Klasse / falschem Bereich", () => {
    expect(texte(mitAenderung((lp) => (lp.lehrplanBezug.kompetenzen = ["MS1-FK-01"])))).toMatch(/Bereich „Figuren und Körper“/);
  });
  it("unlesbare Zahl", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].antwort = "drei Viertel")))).toMatch(/„drei Viertel“ ist keine lesbare Zahl/);
  });
  it("doppelte Aufgaben-ID", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[1].id = "g-1")))).toMatch(/„g-1“ kommt doppelt vor/);
  });
  it("unbekannte Vorlage", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.standard[1].vorlage = "gibt-es-nicht")))).toMatch(/Vorlage „gibt-es-nicht“ gibt es nicht/);
  });
  it("unbekannter Fehler-Verweis", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.standard[0].fehler = ["xyz"])))).toMatch(/Fehler „xyz“ gibt es im Fehlerkatalog nicht/);
  });
  it("Auswahl: richtige Antwort ist keine Option", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.standardAHS[1].richtig = ["a", "z"])))).toMatch(/„z“ ist keine der Antwortmöglichkeiten/);
  });
  it("Auswahl: mehrere richtige ohne mehrfach", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.standardAHS[1].mehrfach = false)))).toMatch(/nur mit „mehrfach“/);
  });
  it("Markieren: Ziel nicht darstellbar", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[1].teile = 6)))).toMatch(/3\/4 kann man in einem Bild mit 6 Teilen nicht genau markieren/);
  });
  it("Zahlenstrahl: Ziel außerhalb", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.standardAHS[2].ziel = "3/2")))).toMatch(/liegt nicht zwischen 0 und 1/);
  });
  it("Zahlenstrahl: Ziel liegt auf keinem Teilstrich", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.standardAHS[2].ziel = "1/3")))).toMatch(/1\/3 liegt auf keinem Teilstrich/);
  });
  it("Bild: mehr gefärbt als Teile", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [{ art: "streifen", teile: 4, gefaerbt: 5 }])))).toMatch(/nicht 5 von 4 Teilen/);
  });
  it("Koordinatensystem: Ursprung außerhalb oder ohne Achsen", () => {
    const bild = (u: number[], hintergrund = "koordinaten") => ({ art: "geometrie", breite: 8, hoehe: 6, hintergrund, ursprung: u, beschreibung: "Achsen", elemente: [{ typ: "punkt", bei: [1, 1] }] });
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [bild([4, 3])])))).toBe("");
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [bild([9, 3])])))).toMatch(/Ursprung liegt außerhalb/);
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [bild([4, 3], "raster")])))).toMatch(/nur beim Hintergrund/);
  });
  it("Boxplot: Werte ungeordnet, außerhalb der Achse, zu viele Teilstriche", () => {
    const box = (werte: number[], extra = {}) => ({ art: "boxplot", von: 0, bis: 20, schritt: 2, reihen: [{ werte }], ...extra });
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [box([1, 3, 5, 7, 9])])))).toBe("");
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [box([1, 6, 5, 7, 9])])))).toMatch(/geordnet/);
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [box([1, 3, 5, 7, 25])])))).toMatch(/zwischen 0 und 20/);
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [box([1, 3, 5, 7, 9], { schritt: 0.5 })])))).toMatch(/Mehr als 20/);
  });
  it("Kreisdiagramm: nur Nullen", () => {
    const kreis = { art: "diagramm", form: "kreis", kategorien: [{ name: "A", wert: 0 }, { name: "B", wert: 0 }] };
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].bilder = [kreis])))).toMatch(/größer als 0/);
  });
  it("Vorlage: unbekannter Platzhalter", () => {
    expect(texte(mitAenderung((lp) => (lp.vorlagen[0].aufgabe.frage = "Vergleiche {a} und {c}.")))).toMatch(/Parameter „c“ ist nicht definiert/);
  });
  it("Hausübung ohne Textaufgabe", () => {
    expect(texte(mitAenderung((lp) => delete lp.hausuebung.aufgaben[1].textaufgabe))).toMatch(/mindestens 1 Textaufgabe/);
  });
  it("Testaufgabe ohne Niveau", () => {
    expect(texte(mitAenderung((lp) => delete lp.lernzielkontrolle.aufgaben[0].niveau))).toMatch(/braucht jede Aufgabe ein „niveau“/);
  });
  it("Hinweis, wenn kein Standard-AHS-Niveau im Test", () => {
    const e = mitAenderung((lp) => lp.lernzielkontrolle.aufgaben.forEach((a: any) => (a.niveau = "standard")));
    expect(texte(e)).toBe("");
    expect(e.hinweise.some((h) => /standardAHS/.test(h.text))).toBe(true);
  });
});

describe("JSON-Syntaxfehler", () => {
  it("meldet Zeile und Spalte", () => {
    const r = leseJson('{\n  "id": "x",\n}');
    expect(r.fehler?.pfad).toBe("Zeile 3, Spalte 1");
    expect(r.fehler?.text).toMatch(/Komma zu viel/);
  });
});

describe("Lehrplan und Einstellungen", () => {
  it("doppelter Code und unbekannte Voraussetzung", () => {
    const lp = lies("lehrplan/mittelschule.json");
    lp.kompetenzen[1].code = lp.kompetenzen[0].code;
    lp.kompetenzen[2].voraussetzungen = ["MS1-ZM-77"];
    const t = texte(pruefeLehrplan(lp));
    expect(t).toMatch(/kommt doppelt vor/);
    expect(t).toMatch(/MS1-ZM-77 gibt es in der Tabelle nicht/);
  });
  it("Notenschlüssel muss absteigen", () => {
    const e = lies("einstellungen.json");
    e.notenschluessel["2"] = 0.95;
    expect(texte(pruefeEinstellungen(e))).toMatch(/kleiner werden/);
  });
});

describe("schema/-Dateien", () => {
  it("sind aktuell (sonst: npm run schema)", async () => {
    const { z } = await import("zod");
    const { lernpaket, lehrplan: lp, einstellungen } = await import("../src/inhalt/schema");
    for (const [name, schema] of Object.entries({ lernpaket, lehrplan: lp, einstellungen })) {
      const erwartet = JSON.stringify(z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }), null, 2) + "\n";
      const datei = readFileSync(join(INHALTE, "..", "schema", `${name}.schema.json`), "utf8");
      expect(datei, `${name}.schema.json ist veraltet – bitte „npm run schema“ ausführen`).toBe(erwartet);
    }
  });
});

describe("Vorlagen werden beim Prüfen ausprobiert", () => {
  it("unerfüllbare Regeln", () => {
    const t = texte(mitAenderung((lp) => (lp.vorlagen[0].parameter.a = { art: "bruch", nenner: [2, 3], kuerzbar: true })));
    expect(t).toMatch(/vorlagen\[0\] \(bei ID „vergleich-zufall“\): .*zu streng/);
  });
  it("erzeugte Aufgabe ist inhaltlich falsch (Markieren nicht möglich)", () => {
    const t = texte(mitAenderung((lp) => {
      lp.vorlagen.push({
        id: "markieren-zufall",
        parameter: { a: { art: "bruch", nenner: { min: 2, max: 6 } } },
        aufgabe: { id: "mz", typ: "markieren", frage: "Markiere {a}.", hilfen: ["1", "2"], loesungsweg: "x", ziel: "{a}", modell: "kreis", teile: 5 },
      });
    }));
    expect(t).toMatch(/erzeugte Aufgabe „Markiere .*“.*nicht genau markieren/);
  });
  it("Platzhalter in normalen Aufgaben sind verboten", () => {
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[0].frage = "Was ist {a}?")))).toMatch(/nur in Vorlagen erlaubt/);
    expect(texte(mitAenderung((lp) => (lp.ueben.grundlagen[1].teile = "{a.n}")))).toMatch(/nur in Vorlagen erlaubt/);
  });
});
