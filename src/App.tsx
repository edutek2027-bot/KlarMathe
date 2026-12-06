import { useEffect, useState } from "react";
import { BruchAnimation } from "./komponenten/BruchAnimation";
import { Logo } from "./komponenten/Logo";
import { inhalte } from "./inhalt/laden";
import { ladeFortschritt } from "./lernen/fortschritt";
import { LERNSTAND_NAMEN } from "./lernen/anzeige";
import { alsDatum, faelligAm, istFaellig } from "./lernen/wiederholung";
import { datumLang } from "./lernen/anzeige";
import { Einheit } from "./seiten/Einheit";
import { Lernfortschritt } from "./seiten/Lernfortschritt";
import { Wiederholung } from "./seiten/Wiederholung";
import { formatiereDezimal } from "./mathe/format";
import { Aufgabentypen } from "./seiten/Aufgabentypen";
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
  // scroll to top when the page changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);
  return (
    <div className="seite">
      <header className="kopf">
        <Logo />
        <a href="#/" className="name">KlarMathe</a>
        <a href="#/fortschritt" className="kopf-link">Mein Fortschritt</a>
      </header>

      {hash === "#/probieren" ? (
        <Probierseite />
      ) : hash === "#/aufgabentypen" ? (
        <Aufgabentypen />
      ) : hash === "#/fortschritt" ? (
        <Lernfortschritt />
      ) : hash.startsWith("#/wiederholen/") ? (
        <Wiederholung paketId={decodeURIComponent(hash.slice("#/wiederholen/".length))} />
      ) : hash.startsWith("#/einheit/") ? (
        <Einheit paketId={decodeURIComponent(hash.slice("#/einheit/".length))} />
      ) : (
        <Startseite />
      )}

      <footer className="fuss">
        Deine Daten bleiben auf diesem Gerät. Es wird nichts ins Internet geschickt.
        <br />
        <a href="#/probieren">Testseite: Generator und Antwortprüfung</a>
      </footer>
    </div>
  );
}

// Start page: welcome and the list of units.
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

      {inhalte.fehler.length > 0 && <InhaltsfehlerAnzeige />}

      <HeuteWiederholen />

      <section className="karte einblenden verzoegert-1" aria-labelledby="einheiten-titel">
        <h2 id="einheiten-titel">Deine Lerneinheiten</h2>
        {inhalte.lernpakete.length === 0 ? (
          <div className="einheit">
            <div>
              <div className="einheit-klasse">1. Klasse · Zahlen und Maße</div>
              <div className="einheit-titel">Bruchzahlen darstellen und vergleichen</div>
            </div>
            <button type="button" className="knopf" disabled>
              Bald verfügbar
            </button>
          </div>
        ) : (
          inhalte.lernpakete.map((lp) => {
            const f = ladeFortschritt(lp);
            return (
              <div className="einheit" key={lp.id}>
                <div>
                  <div className="einheit-klasse">
                    {lp.lehrplanBezug.klasse}. Klasse · {lp.lehrplanBezug.kompetenzbereich}
                  </div>
                  <div className="einheit-titel">{lp.titel}</div>
                  {f && (
                    <div className="einheit-stand">
                      Lernstand: <span className={`lernstand lernstand-${f.lernstand}`}>{LERNSTAND_NAMEN[f.lernstand]}</span>
                    </div>
                  )}
                </div>
                <a className="knopf" href={`#/einheit/${encodeURIComponent(lp.id)}`}>
                  {f ? "Weitermachen" : "Starten"}
                </a>
              </div>
            );
          })
        )}
      </section>

      <p className="hinweis einblenden verzoegert-2">
        Beispiel für die österreichische Schreibweise: ein Halb ist{" "}
        <strong>{formatiereDezimal(0.5)}</strong>.
      </p>
    </main>
  );
}

// "Heute wiederholen": units whose repetition is due today (or overdue).
// Hidden until the first test of any unit is done.
function HeuteWiederholen() {
  const geplant = inhalte.lernpakete.flatMap((p) => {
    const f = ladeFortschritt(p);
    const tag = f && faelligAm(f, p.wiederholung.abstaendeTage);
    return f && tag ? [{ p, tag, faellig: istFaellig(f, p.wiederholung.abstaendeTage) }] : [];
  });
  if (geplant.length === 0) return null;
  const heute = geplant.filter((g) => g.faellig);
  const naechste = geplant.filter((g) => !g.faellig).sort((a, b) => a.tag.localeCompare(b.tag))[0];
  return (
    <section className="karte heute einblenden" aria-labelledby="heute-titel">
      <h2 id="heute-titel">Heute wiederholen</h2>
      {heute.length === 0 ? (
        <p>
          Heute ist nichts zu wiederholen. 🎉
          {naechste && <> Nächste Wiederholung: <strong>{datumLang(alsDatum(naechste.tag))}</strong> ({naechste.p.titel}).</>}
        </p>
      ) : (
        <>
          <p className="einleitung">Ein paar Minuten reichen. So vergisst du nichts.</p>
          {heute.map(({ p }) => (
            <div className="einheit" key={p.id}>
              <div>
                <div className="einheit-klasse">{p.lehrplanBezug.klasse}. Klasse</div>
                <div className="einheit-titel">{p.titel}</div>
              </div>
              <a className="knopf" href={`#/wiederholen/${encodeURIComponent(p.id)}`}>Wiederholen</a>
            </div>
          ))}
        </>
      )}
    </section>
  );
}

// Shown only if a content file has errors – helps authors find the problem.
function InhaltsfehlerAnzeige() {
  return (
    <section className="karte meldung meldung-falsch" role="alert">
      <h2>Fehler in den Inhaltsdateien</h2>
      <p>Diese Dateien konnten nicht verwendet werden. Mit „npm run pruefen“ siehst du alle Details.</p>
      {inhalte.fehler.map((f) => (
        <details key={f.datei}>
          <summary>{f.datei} ({f.meldungen.length} Fehler)</summary>
          <ul>
            {f.meldungen.map((m, i) => (
              <li key={i}>
                <code>{m.pfad}</code>: {m.text}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}
