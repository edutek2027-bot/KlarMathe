import { useMemo, useState } from "react";
import { erzeugeAusVorlage, type KonkreteAufgabe } from "../aufgaben/erzeugen";
import { neuerSeed } from "../aufgaben/zufall";
import { pruefeAufgabe } from "../bewertung/aufgabePruefen";
import type { Vergleichszeichen } from "../bewertung/pruefen";
import type { Bewertung } from "../bewertung/typen";
import { fehlerEintrag, vorlage } from "../inhalt/schema";

// Temporary demo for step 4: a template generates new comparison tasks,
// wrong answers are matched against a small Fehlerkatalog.
const DEMO_VORLAGE = vorlage.parse({
  id: "vergleich-demo",
  parameter: {
    a: { art: "bruch", nenner: { min: 2, max: 12 }, kuerzbar: false },
    b: { art: "bruch", nenner: { min: 2, max: 12 }, kuerzbar: false },
  },
  bedingungen: [
    { art: "verschiedenerNenner", parameter: ["a", "b"] },
    { art: "nichtGleichwertig", parameter: ["a", "b"] },
  ],
  aufgabe: {
    id: "vergleich-demo",
    typ: "vergleich",
    frage: "Vergleiche {a} und {b}.",
    hilfen: ["Schau dir zuerst die Nenner an.", "Erweitere beide Brüche auf denselben Nenner."],
    loesungsweg: "Gleichnamig machen, dann die Zähler vergleichen.",
    links: "{a}",
    rechts: "{b}",
  },
});

const DEMO_FEHLER = [
  fehlerEintrag.parse({
    id: "nur-nenner",
    beschreibung: "Größerer Nenner = größerer Bruch",
    erkennung: { art: "vergleichNachNenner" },
    rueckmeldung:
      "Du hast nur die Nenner verglichen. Achtung: Je größer der Nenner, desto kleiner sind die Teile! Schau dir die Bruchstreifen an.",
  }),
  fehlerEintrag.parse({
    id: "nur-zaehler",
    beschreibung: "Nur Zähler verglichen",
    erkennung: { art: "vergleichNachZaehler" },
    rueckmeldung: "Du hast nur die Zähler verglichen. Die Teile sind aber verschieden groß – mach die Nenner zuerst gleich.",
  }),
];

const STATUS_TEXT: Record<Bewertung["status"], string> = {
  richtig: "✔ Richtig",
  fast: "Fast richtig",
  falsch: "✘ Falsch",
  ungueltig: "Nicht lesbar",
};

export function GeneratorDemo() {
  const [seed, setSeed] = useState(neuerSeed);
  const aufgabe = useMemo(() => erzeugeAusVorlage(DEMO_VORLAGE, seed), [seed]) as Extract<KonkreteAufgabe, { typ: "vergleich" }>;
  const [ergebnis, setErgebnis] = useState<Bewertung | null>(null);

  function waehle(zeichen: Vergleichszeichen) {
    setErgebnis(pruefeAufgabe(aufgabe, { typ: "vergleich", zeichen }, DEMO_FEHLER));
  }

  return (
    <section className="karte formular" aria-labelledby="generator-titel">
      <h2 id="generator-titel">Aufgaben-Generator</h2>
      <p className="hinweis">
        Regeln: Nenner 2 bis 12, nicht kürzbar, verschiedene Nenner. Jede neue Aufgabe hat neue Zahlen.
        Probier auch absichtlich falsche Antworten aus.
      </p>
      <p className="demo-frage">
        {aufgabe.links} <span aria-hidden="true">☐</span> {aufgabe.rechts}
      </p>
      <div className="zeichen-knoepfe" role="group" aria-label="Vergleichszeichen wählen">
        {(["<", "=", ">"] as const).map((z) => (
          <button key={z} type="button" className="knopf" onClick={() => waehle(z)}>
            {z}
          </button>
        ))}
      </div>
      {ergebnis && (
        <div className={`meldung meldung-${ergebnis.status}`} role="status">
          <strong>{STATUS_TEXT[ergebnis.status]}</strong> – {ergebnis.meldung}
        </div>
      )}
      <button type="button" className="knopf knopf-zweit" onClick={() => { setSeed(neuerSeed()); setErgebnis(null); }}>
        Neue Aufgabe
      </button>
    </section>
  );
}
