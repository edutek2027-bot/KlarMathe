import { useState } from "react";
import { pruefeZahl, type Antwortformat } from "../bewertung/pruefen";
import type { Bewertung } from "../bewertung/typen";
import { leseEingabe } from "../mathe/eingabe";
import { GeneratorDemo } from "./GeneratorDemo";

// Temporary test page for step 2: try out the answer checker in the browser.
const FORMATE: { wert: Antwortformat; text: string }[] = [
  { wert: "beliebig", text: "beliebig (Bruch oder Dezimalzahl)" },
  { wert: "gekuerzt", text: "vollständig gekürzter Bruch" },
  { wert: "bruch", text: "Bruch (auch ungekürzt)" },
  { wert: "dezimal", text: "Dezimalzahl" },
  { wert: "gemischt", text: "gemischte Zahl" },
];

const STATUS_TEXT: Record<Bewertung["status"], string> = {
  richtig: "✔ Richtig",
  fast: "Fast richtig",
  falsch: "✘ Falsch",
  ungueltig: "Nicht lesbar",
};

export function Probierseite() {
  const [loesung, setLoesung] = useState("3/4");
  const [format, setFormat] = useState<Antwortformat>("beliebig");
  const [antwort, setAntwort] = useState("");
  const [ergebnis, setErgebnis] = useState<Bewertung | null>(null);

  const loesungGelesen = leseEingabe(loesung);

  function pruefen(e: React.FormEvent) {
    e.preventDefault();
    if (!loesungGelesen.ok) return;
    setErgebnis(pruefeZahl(antwort, { wert: loesungGelesen.wert, format }));
  }

  return (
    <main className="inhalt">
      <p><a href="#/">← Zur Startseite</a></p>
      <h1>Testseite</h1>
      <p className="einleitung">
        Hier kannst du ausprobieren, wie KlarMathe Aufgaben erzeugt und Antworten prüft.
        Diese Seite ist nur zum Testen und wird später entfernt.
      </p>

      <p>
        <a href="#/aufgabentypen">→ Bilder und alle Aufgabentypen ausprobieren</a>
      </p>

      <GeneratorDemo />

      <h2>Antwortprüfung</h2>

      <form className="karte formular" onSubmit={pruefen}>
        <label>
          Richtige Lösung
          <input value={loesung} onChange={(e) => { setLoesung(e.target.value); setErgebnis(null); }} />
        </label>
        {!loesungGelesen.ok && <p className="meldung meldung-falsch">{loesungGelesen.meldung}</p>}

        <label>
          Verlangte Form
          <select value={format} onChange={(e) => { setFormat(e.target.value as Antwortformat); setErgebnis(null); }}>
            {FORMATE.map((f) => <option key={f.wert} value={f.wert}>{f.text}</option>)}
          </select>
        </label>

        <label>
          Antwort der Schülerin / des Schülers
          <input value={antwort} placeholder="z. B. 6/8 oder 0,75"
            onChange={(e) => { setAntwort(e.target.value); setErgebnis(null); }} />
        </label>

        <button type="submit" className="knopf" disabled={!loesungGelesen.ok}>Prüfen</button>

        {ergebnis && (
          <div className={`meldung meldung-${ergebnis.status}`} role="status">
            <strong>{STATUS_TEXT[ergebnis.status]}</strong> – {ergebnis.meldung}
            {ergebnis.hinweis && <div>{ergebnis.hinweis}</div>}
          </div>
        )}
      </form>

      <p className="hinweis">
        Ideen zum Ausprobieren: Lösung 1/2 – Antworten 2/4, 0,5, 0.5, ,5, 1/3, drei.
        Lösung 3/4 mit Form „gekürzt“ – Antwort 6/8. Lösung 7/4 mit Form „gemischte Zahl“ – Antworten 7/4 und 1 3/4.
      </p>
    </main>
  );
}
