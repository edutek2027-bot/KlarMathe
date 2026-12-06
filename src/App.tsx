import { BruchAnimation } from "./komponenten/BruchAnimation";
import { Logo } from "./komponenten/Logo";
import { formatiereDezimal } from "./mathe/format";

// Start page (step 1): placeholder. Unit selection follows later.
export function App() {
  return (
    <div className="seite">
      <header className="kopf">
        <Logo />
        <span className="name">KlarMathe</span>
      </header>

      <main className="inhalt">
        <section className="held einblenden">
          <div className="held-text">
            <h1>Servus! Willkommen bei KlarMathe.</h1>
            <p className="einleitung">
              Hier lernst du Mathematik Schritt für Schritt – so, als hättest du
              Nachhilfe. Du bekommst Erklärungen, Übungen, Tipps und am Ende einen
              kurzen Test.
            </p>
          </div>
          <BruchAnimation />
        </section>

        <section className="karte einblenden verzoegert-1" aria-labelledby="einheiten-titel">
          <h2 id="einheiten-titel">Deine Lerneinheiten</h2>
          <div className="einheit">
            <div>
              <div className="einheit-klasse">1. Klasse · Zahlen und Maße</div>
              <div className="einheit-titel">Bruchzahlen darstellen und vergleichen</div>
            </div>
            <button type="button" className="knopf" disabled>
              Bald verfügbar
            </button>
          </div>
        </section>

        <p className="hinweis einblenden verzoegert-2">
          Beispiel für die österreichische Schreibweise: ein Halb ist{" "}
          <strong>{formatiereDezimal(0.5)}</strong>.
        </p>
      </main>

      <footer className="fuss">
        Deine Daten bleiben auf diesem Gerät. Es wird nichts ins Internet geschickt.
      </footer>
    </div>
  );
}
