import { useState } from "react";
import type { KonkreteAufgabe } from "../aufgaben/erzeugen";
import { erzeugeAusVorlage } from "../aufgaben/erzeugen";
import { neuerSeed } from "../aufgaben/zufall";
import { AufgabeKarte } from "../komponenten/aufgaben/AufgabeKarte";
import { Bruchmodell } from "../komponenten/Bruchmodell";
import { Text } from "../komponenten/Text";
import { Zahlenstrahl } from "../komponenten/Zahlenstrahl";
import { fehlerEintrag, vorlage } from "../inhalt/schema";

// Temporary demo page for step 5: all pictures and all task types.
const hilfen = ["Erster Tipp: Lies die Aufgabe noch einmal genau.", "Zweiter Tipp: Zeichne dir ein Bild."];

const KATALOG = [
  fehlerEintrag.parse({ id: "nur-nenner", beschreibung: "-", erkennung: { art: "vergleichNachNenner" },
    rueckmeldung: "Du hast nur die Nenner verglichen. Je größer der Nenner, desto **kleiner** sind die Teile!" }),
  fehlerEintrag.parse({ id: "zaehler-markiert", beschreibung: "-", erkennung: { art: "markiertZaehlerStattAnteil" },
    rueckmeldung: "Achtung: Das Bild hat mehr Teile als der Nenner angibt. Wie viele Teile sind ein Viertel?" }),
  fehlerEintrag.parse({ id: "einteilung", beschreibung: "-", erkennung: { art: "zahlenstrahlFalscheEinteilung" },
    rueckmeldung: "Du hast die Teilstriche gezählt. Wie viele Abschnitte hat die Strecke von 0 bis 1?" }),
  fehlerEintrag.parse({ id: "nach-nenner", beschreibung: "-", erkennung: { art: "reihenfolgeNachNenner" },
    rueckmeldung: "Du hast nach den Nennern geordnet. Schau dir an, wie groß die Teile wirklich sind." }),
  fehlerEintrag.parse({ id: "komma", beschreibung: "-", erkennung: { art: "bruchstrichAlsKomma" },
    rueckmeldung: "Der Bruchstrich ist kein Komma! [[1/4]] heißt „1 geteilt durch 4“." }),
];

const AUFGABEN: KonkreteAufgabe[] = [
  { id: "demo-zahl", typ: "zahl", frage: "Welcher Bruch ist gefärbt? Gib ihn **vollständig gekürzt** an.", hilfen,
    loesungsweg: "6 von 8 Teilen sind gefärbt: [[6/8]]. Kürzen durch 2 ergibt [[3/4]].", antwort: "3/4", format: "gekuerzt",
    bilder: [{ art: "rechteck", teile: 8, gefaerbt: 6 }] },
  { id: "demo-dezimal", typ: "zahl", frage: "Schreib [[1/4]] als Dezimalzahl.", hilfen, loesungsweg: "[[1/4]] = [[25/100]] = 0,25",
    antwort: "1/4", format: "dezimal", fehler: ["komma"] },
  { id: "demo-auswahl", typ: "auswahl", frage: "Welche Bilder zeigen [[1/2]]?", hilfen, loesungsweg: "Bei [[1/2]] ist genau die Hälfte gefärbt.",
    mehrfach: true, richtig: ["a", "c"],
    optionen: [
      { id: "a", bild: { art: "kreis", teile: 4, gefaerbt: 2 } },
      { id: "b", bild: { art: "kreis", teile: 3, gefaerbt: 1 } },
      { id: "c", bild: { art: "streifen", teile: 6, gefaerbt: 3 } },
      { id: "d", bild: { art: "rechteck", teile: 6, gefaerbt: 2 } },
    ] },
  { id: "demo-ordnen", typ: "ordnen", frage: "Ordne die Brüche der Größe nach. Beginne mit dem kleinsten.", hilfen,
    loesungsweg: "Bei gleichem Zähler gilt: größerer Nenner → kleinere Teile. [[1/8]] < [[1/5]] < [[1/3]] < [[1/2]]",
    zahlen: ["1/2", "1/3", "1/5", "1/8"], richtung: "aufsteigend" },
  { id: "demo-strahl", typ: "zahlenstrahl", frage: "Setze den Punkt bei [[3/4]].", hilfen,
    loesungsweg: "Die Strecke von 0 bis 1 ist in 8 Abschnitte geteilt. [[3/4]] = [[6/8]], also 6 Abschnitte nach rechts.",
    ziel: "3/4", von: "0", bis: "1", einteilung: 8 },
  { id: "demo-markieren", typ: "markieren", frage: "Färbe [[3/4]] des Kreises.", hilfen,
    loesungsweg: "Der Kreis hat 8 Teile. [[3/4]] = [[6/8]], also 6 Teile färben.", ziel: "3/4", modell: "kreis", teile: 8 },
];

const VERGLEICH = vorlage.parse({
  id: "v",
  parameter: { a: { art: "bruch", nenner: { min: 2, max: 12 }, kuerzbar: false }, b: { art: "bruch", nenner: { min: 2, max: 12 }, kuerzbar: false } },
  bedingungen: [{ art: "verschiedenerNenner", parameter: ["a", "b"] }, { art: "nichtGleichwertig", parameter: ["a", "b"] }],
  aufgabe: { id: "demo-vergleich", typ: "vergleich", frage: "Setze das richtige Zeichen ein: <, = oder >.", hilfen,
    loesungsweg: "Mach die Nenner gleich (erweitern) und vergleiche dann die Zähler.", links: "{a}", rechts: "{b}" },
});

export function Aufgabentypen() {
  const [vergleichSeed, setVergleichSeed] = useState(neuerSeed);
  const vergleich = erzeugeAusVorlage(VERGLEICH, vergleichSeed);
  const alle = [AUFGABEN[0], vergleich, ...AUFGABEN.slice(1)];

  return (
    <main className="inhalt">
      <p><a href="#/probieren">← Zur Testseite</a></p>
      <h1>Bilder und Aufgabentypen</h1>
      <p className="einleitung">Diese Seite zeigt alle Bausteine. Sie ist nur zum Testen und wird später entfernt.</p>

      <h2>Bruchmodelle</h2>
      <div className="bilder">
        <Bruchmodell art="kreis" teile={4} gefaerbt={3} beschriftung="Kreis: 3/4" />
        <Bruchmodell art="streifen" teile={5} gefaerbt={2} beschriftung="Bruchstreifen: 2/5" />
        <Bruchmodell art="rechteck" teile={12} gefaerbt={5} beschriftung="Rechteck: 5/12" />
      </div>
      <Zahlenstrahl von="0" bis="1" einteilung={4} punkte={[{ wert: "1/4" }, { wert: "3/4" }]} />
      <p><Text>{"Brüche im Text: [[2/3]] ist größer als [[1/2]]; gemischte Zahl [[1 3/4]]; Dezimalzahl 0,75."}</Text></p>

      <h2>Aufgabentypen</h2>
      {alle.map((a) => (
        <AufgabeKarte key={a.id} aufgabe={a} fehlerkatalog={KATALOG}
          onWeiter={a.typ === "vergleich" ? () => setVergleichSeed(neuerSeed()) : undefined} />
      ))}
    </main>
  );
}
