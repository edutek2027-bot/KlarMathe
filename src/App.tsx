import { useEffect, useState } from "react";
import { BruchAnimation } from "./komponenten/BruchAnimation";
import { Logo } from "./komponenten/Logo";
import { formatiereDezimal } from "./mathe/format";
import { Probierseite } from "./seiten/Probierseite";

function useHash(): string {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const neu = () => setHash(window.location.hash);
    window.addEventListener("hashchange", neu);
    return () => window.removeEventListener("hashchange", neu);
  }, []);
  return hash;
}

export function App() {
  const hash = useHash();
  return (
    <div className="seite">
      <header className="kopf">
        <Logo />
        <span className="name">KlarMathe</span>
      </header>

      {hash === "#/probieren" ? <Probierseite /> : <Startseite />}

      <footer className="fuss">
        Deine Daten bleiben auf diesem Gerät. Es wird nichts ins Internet geschickt.
        <br />
        <a href="#/probieren">Testseite: Antwortprüfung</a>
      </footer>
    </div>
  );
}

// Start page: placeholder. Unit selection follows later.
function Startseite() {
  return (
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
  );
}
