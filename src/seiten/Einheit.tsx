// The student flow of one unit:
// Vorwissen → Erklärung → Musterbeispiele → Üben (3 Stufen) → Hausübung
// → Lernzielkontrolle → Ergebnis. Progress is saved on this device after every task.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { KonkreteAufgabe } from "../aufgaben/erzeugen";
import { neuerSeed } from "../aufgaben/zufall";
import { Bilder } from "../komponenten/Bild";
import { Text } from "../komponenten/Text";
import { AufgabeKarte, type Aufgabenergebnis } from "../komponenten/aufgaben/AufgabeKarte";
import { inhalte } from "../inhalt/laden";
import type { Einstellungen, Lernpaket } from "../inhalt/schema";
import {
  anteil,
  berechneLernstand,
  geloest,
  NIVEAU_NAMEN,
  naechsteWiederholung,
  NOTEN_NAMEN,
  sicherNachWiederholung,
  sofortGeloest,
  werteTestAus,
} from "../lernen/auswertung";
import {
  ladeFortschritt,
  naechstePhase,
  neuerFortschritt,
  phasenIndex,
  speichereFortschritt,
  zuPhase,
  type Fortschritt,
  type Lernstand,
  type Liste,
  type Phase,
  type Protokoll,
} from "../lernen/fortschritt";
import { erzeugeListen, type Aufgabenlisten } from "../lernen/listen";

// Fallback, if einstellungen.json is missing or broken (shown as error on the start page)
const STANDARD_EINSTELLUNGEN: Einstellungen = {
  notenschluessel: { "1": 0.89, "2": 0.76, "3": 0.63, "4": 0.5 },
  lernstand: { gefestigtAb: 0.7, sicherAb: 0.85, sicherBrauchtWiederholung: true },
  standardAhsAb: 0.6,
};

export const LERNSTAND_NAMEN: Record<Lernstand, string> = {
  begonnen: "begonnen",
  gefestigt: "gefestigt",
  sicher: "sicher",
};

/** the steps shown in the progress bar (the three Üben levels are one step) */
const SCHRITTE: { titel: string; phasen: Phase[] }[] = [
  { titel: "Vorwissen", phasen: ["vorwissen"] },
  { titel: "Erklärung", phasen: ["erklaerung"] },
  { titel: "Beispiele", phasen: ["beispiele"] },
  { titel: "Üben", phasen: ["grundlagen", "standard", "standardAHS"] },
  { titel: "Hausübung", phasen: ["hausuebung"] },
  { titel: "Test", phasen: ["test"] },
  { titel: "Ergebnis", phasen: ["ergebnis"] },
];

const STUFEN: Record<"grundlagen" | "standard" | "standardAHS", { titel: string; text: string }> = {
  grundlagen: { titel: "Üben – Grundlagen", text: "Wir beginnen mit einfachen Aufgaben. Nutze ruhig die Tipps." },
  standard: { titel: "Üben – Standard", text: "Jetzt wird es etwas schwieriger. Das ist das Niveau, das in der Schularbeit verlangt wird." },
  standardAHS: { titel: "Üben – Standard AHS", text: "Diese Aufgaben sind für alle, die mehr wollen. Du kannst sie auch überspringen." },
};

/** question text for the result list, with the numbers that are only shown as buttons in the task */
function kurzfrage(a: KonkreteAufgabe): string {
  const bruch = (z: string) => (z.includes("/") ? `[[${z}]]` : z);
  if (a.typ === "vergleich") return `${a.frage} ${bruch(a.links)} ☐ ${bruch(a.rechts)}`;
  if (a.typ === "ordnen") return `${a.frage} ${a.zahlen.map(bruch).join("; ")}`;
  return a.frage;
}

const datum = (d: Date) => d.toLocaleDateString("de-AT", { weekday: "long", day: "numeric", month: "long" });
const prozent = (a: number) => `${Math.round(a * 100)} %`;

function zuProtokoll(a: KonkreteAufgabe, e: Aufgabenergebnis): Protokoll {
  return { id: a.id, niveau: a.niveau, richtig: e.richtig, versuche: e.versuche, hilfen: e.hilfenGenutzt, loesungsweg: e.loesungswegGesehen };
}

export function Einheit({ paketId }: { paketId: string }) {
  const paket = inhalte.lernpakete.find((p) => p.id === paketId);
  if (!paket) {
    return (
      <main className="inhalt">
        <div className="karte">
          <h1>Diese Lerneinheit gibt es nicht.</h1>
          <a className="knopf" href="#/">Zur Übersicht</a>
        </div>
      </main>
    );
  }
  return <EinheitAblauf key={paket.id} paket={paket} />;
}

function EinheitAblauf({ paket }: { paket: Lernpaket }) {
  const einst = inhalte.einstellungen ?? STANDARD_EINSTELLUNGEN;
  const [f, setF] = useState<Fortschritt>(() => ladeFortschritt(paket) ?? neuerFortschritt(paket));
  const listen = useMemo(() => erzeugeListen(paket, f.seeds), [paket, f.seeds]);

  // save after every change
  useEffect(() => {
    speichereFortschritt(f);
  }, [f]);
  // new screen: start at the top
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [f.phase]);

  const aendern = (fn: (alt: Fortschritt) => Fortschritt) =>
    setF((alt) => {
      const neu = fn(alt);
      return { ...neu, lernstand: berechneLernstand(neu, einst, phasenIndex(neu.weitestePhase) > phasenIndex("standard")) };
    });
  const gehe = (phase: Phase) => aendern((alt) => zuPhase(alt, phase));
  const weiter = () => gehe(naechstePhase(f.phase));
  const protokolliere = (liste: Liste) => (p: Protokoll) =>
    aendern((alt) => ({ ...alt, ergebnisse: { ...alt.ergebnisse, [liste]: [...alt.ergebnisse[liste], p] } }));
  const neueRunde = (liste: Liste) =>
    aendern((alt) => ({ ...alt, seeds: { ...alt.seeds, [liste]: neuerSeed() }, ergebnisse: { ...alt.ergebnisse, [liste]: [] } }));

  function testAbschliessen() {
    aendern((alt) => {
      const ergebnis = werteTestAus(alt.ergebnisse.test, alt.seeds.test, einst);
      return zuPhase({ ...alt, tests: [...alt.tests, ergebnis] }, "ergebnis");
    });
  }

  function testWiederholen() {
    aendern((alt) =>
      zuPhase({ ...alt, seeds: { ...alt.seeds, test: neuerSeed() }, ergebnisse: { ...alt.ergebnisse, test: [] } }, "test"),
    );
  }

  let inhalt: ReactNode;
  switch (f.phase) {
    case "vorwissen":
      inhalt = (
        <AufgabenPhase titel="Vorwissen-Check" einleitung={paket.vorwissenCheck.einleitung} liste="vorwissen" f={f}
          aufgaben={listen.vorwissen} katalog={paket.fehlerkatalog} onProtokoll={protokolliere("vorwissen")}
          ende={<VorwissenEnde paket={paket} protokolle={f.ergebnisse.vorwissen} onWeiter={weiter} />} />
      );
      break;
    case "erklaerung":
      inhalt = <ErklaerungPhase paket={paket} onWeiter={weiter} />;
      break;
    case "beispiele":
      inhalt = <BeispielePhase paket={paket} onWeiter={weiter} />;
      break;
    case "grundlagen":
    case "standard":
    case "standardAHS": {
      const stufe = f.phase;
      inhalt = (
        <AufgabenPhase key={stufe + f.seeds[stufe]} titel={STUFEN[stufe].titel} einleitung={STUFEN[stufe].text} liste={stufe} f={f}
          aufgaben={listen[stufe]} katalog={paket.fehlerkatalog} onProtokoll={protokolliere(stufe)}
          zusatz={stufe === "standardAHS" && f.ergebnisse.standardAHS.length === 0 && (
            <button type="button" className="knopf knopf-zweit" onClick={weiter}>Überspringen und zur Hausübung</button>
          )}
          ende={<UebenEnde protokolle={f.ergebnisse[stufe]} onNochmal={() => neueRunde(stufe)} onWeiter={weiter}
            weiterText={stufe === "standardAHS" ? "Weiter zur Hausübung" : "Weiter zur nächsten Stufe"} />} />
      );
      break;
    }
    case "hausuebung":
      inhalt = (
        <AufgabenPhase key={"hue" + f.seeds.hausuebung} titel="Hausübung" einleitung={paket.hausuebung.einleitung} liste="hausuebung" f={f}
          aufgaben={listen.hausuebung} katalog={paket.fehlerkatalog} onProtokoll={protokolliere("hausuebung")}
          ende={<UebenEnde protokolle={f.ergebnisse.hausuebung} onNochmal={() => neueRunde("hausuebung")} onWeiter={weiter}
            weiterText="Weiter zum Test" />} />
      );
      break;
    case "test":
      inhalt = <TestPhase key={"test" + f.seeds.test} paket={paket} f={f} listen={listen}
        onProtokoll={protokolliere("test")} onFertig={testAbschliessen} />;
      break;
    case "ergebnis":
      inhalt = <ErgebnisPhase paket={paket} f={f} einst={einst}
        onTestWiederholen={testWiederholen} onGehe={gehe} onNeu={() => setF(neuerFortschrittMitVerlauf(paket, f))} />;
      break;
  }

  return (
    <main className="inhalt">
      <div className="einheit-kopf">
        <a href="#/" className="zurueck-link">← Übersicht</a>
        <div className="einheit-klasse">{paket.lehrplanBezug.klasse}. Klasse · {paket.lehrplanBezug.kompetenzbereich}</div>
        <h1 className="einheit-h1">{paket.titel}</h1>
      </div>
      <Schrittleiste f={f} onGehe={gehe} />
      {inhalt}
    </main>
  );
}

/** start over, but keep the test history and the reached status */
function neuerFortschrittMitVerlauf(paket: Lernpaket, alt: Fortschritt): Fortschritt {
  return { ...neuerFortschritt(paket), tests: alt.tests, lernstand: alt.lernstand, wiederholungBestanden: alt.wiederholungBestanden, begonnen: alt.begonnen };
}

// ---------------------------------------------------------------------------
// Fortschrittsleiste
// ---------------------------------------------------------------------------

function Schrittleiste({ f, onGehe }: { f: Fortschritt; onGehe: (p: Phase) => void }) {
  const weiteste = phasenIndex(f.weitestePhase);
  const nr = SCHRITTE.findIndex((s) => s.phasen.includes(f.phase));
  return (
    <nav aria-label="Schritte der Lerneinheit" className="schritt-nav">
      <ol className="schrittleiste">
        {SCHRITTE.map((s, i) => {
          const ziel = s.phasen.find((p) => p === f.phase) ?? [...s.phasen].reverse().find((p) => phasenIndex(p) <= weiteste) ?? s.phasen[0];
          const erreichbar = phasenIndex(s.phasen[0]) <= weiteste && (s.titel !== "Ergebnis" || f.tests.length > 0);
          const aktuell = s.phasen.includes(f.phase);
          const erledigt = !aktuell && phasenIndex(s.phasen[s.phasen.length - 1]) < weiteste;
          return (
            <li key={s.titel} className={`schritt${aktuell ? " schritt-aktuell" : ""}${erledigt ? " schritt-erledigt" : ""}`}>
              <button type="button" disabled={!erreichbar || aktuell} aria-current={aktuell ? "step" : undefined} onClick={() => onGehe(ziel)}>
                <span className="schritt-nr" aria-hidden="true">{erledigt ? "✓" : i + 1}</span>
                <span className="schritt-titel">{s.titel}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="schritt-info" aria-hidden="true">Schritt {nr + 1} von {SCHRITTE.length}: <strong>{SCHRITTE[nr].titel}</strong></p>
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Aufgaben nacheinander (Vorwissen, Üben, Hausübung, Test)
// ---------------------------------------------------------------------------

interface AufgabenPhaseProps {
  titel: string;
  einleitung: string;
  liste: Liste;
  f: Fortschritt;
  aufgaben: KonkreteAufgabe[];
  katalog: Lernpaket["fehlerkatalog"];
  onProtokoll: (p: Protokoll) => void;
  /** shown when all tasks are done */
  ende: ReactNode;
  zusatz?: ReactNode;
  testmodus?: boolean;
}

function AufgabenPhase({ titel, einleitung, liste, f, aufgaben, katalog, onProtokoll, ende, zusatz, testmodus }: AufgabenPhaseProps) {
  const erledigt = f.ergebnisse[liste].length;
  // the task on screen; it moves on only when the student presses "Weiter"
  const [aktuell, setAktuell] = useState(erledigt);
  const aufgabe = aufgaben[aktuell];

  return (
    <section aria-labelledby="phase-titel">
      <h2 id="phase-titel" className="phase-titel">{titel}</h2>
      {aktuell === 0 && <p className="einleitung"><Text>{einleitung}</Text></p>}
      {aufgabe ? (
        <>
          <Fortschrittsbalken aktuell={aktuell + 1} gesamt={aufgaben.length} />
          <AufgabeKarte key={`${liste}-${aktuell}-${aufgabe.id}`} aufgabe={aufgabe} fehlerkatalog={katalog} testmodus={testmodus}
            onErgebnis={(e) => onProtokoll(zuProtokoll(aufgabe, e))}
            onWeiter={() => setAktuell(Math.max(aktuell + 1, erledigt))} />
          {zusatz && <div className="aufgabe-knoepfe">{zusatz}</div>}
        </>
      ) : (
        ende
      )}
    </section>
  );
}

function Fortschrittsbalken({ aktuell, gesamt }: { aktuell: number; gesamt: number }) {
  return (
    <div className="balken-zeile">
      <span>Aufgabe {aktuell} von {gesamt}</span>
      <progress className="balken" max={gesamt} value={aktuell - 1} aria-label={`Aufgabe ${aktuell} von ${gesamt}`} />
    </div>
  );
}

function VorwissenEnde({ paket, protokolle, onWeiter }: { paket: Lernpaket; protokolle: Protokoll[]; onWeiter: () => void }) {
  const a = anteil(protokolle, sofortGeloest);
  const bestanden = a >= paket.vorwissenCheck.bestehensgrenze;
  const kompetenzen = paket.vorwissenCheck.beiNichtBestehen.empfehlung.map(
    (code) => inhalte.lehrplan?.kompetenzen.find((k) => k.code === code)?.arbeitstitel ?? code,
  );
  return (
    <div className="karte">
      <p className="zahl-gross">{protokolle.filter(sofortGeloest).length} von {protokolle.length} sofort gelöst</p>
      {bestanden ? (
        <p>Sehr gut, du bringst das nötige Vorwissen mit. Jetzt geht es los mit den Brüchen!</p>
      ) : (
        <div className="meldung meldung-fast">
          <Text als="p">{paket.vorwissenCheck.beiNichtBestehen.text}</Text>
          <p>Zum Wiederholen: {kompetenzen.join(", ")}</p>
        </div>
      )}
      <div className="aufgabe-knoepfe">
        <button type="button" className="knopf" onClick={onWeiter}>{bestanden ? "Weiter zur Erklärung" : "Trotzdem weiter zur Erklärung"}</button>
      </div>
    </div>
  );
}

function UebenEnde({ protokolle, onNochmal, onWeiter, weiterText }: { protokolle: Protokoll[]; onNochmal: () => void; onWeiter: () => void; weiterText: string }) {
  const gut = protokolle.filter(geloest).length;
  const a = anteil(protokolle);
  return (
    <div className="karte">
      <p className="zahl-gross">Geschafft! {gut} von {protokolle.length} gelöst</p>
      <p>
        {protokolle.length === 0
          ? "Diese Stufe hast du übersprungen."
          : a >= 0.8
            ? "Das sitzt schon richtig gut."
            : a >= 0.5
              ? "Ein guter Anfang. Mit ein paar Aufgaben mehr wird es noch sicherer."
              : "Das war nicht einfach. Übe ruhig noch eine Runde – mit den Tipps."}
      </p>
      <div className="aufgabe-knoepfe">
        <button type="button" className="knopf" onClick={onWeiter}>{weiterText}</button>
        <button type="button" className="knopf knopf-zweit" onClick={onNochmal}>Noch eine Runde mit neuen Zahlen</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Erklärung und Musterbeispiele
// ---------------------------------------------------------------------------

function ErklaerungPhase({ paket, onWeiter }: { paket: Lernpaket; onWeiter: () => void }) {
  const abschnitte = paket.erklaerung.abschnitte;
  const [i, setI] = useState(0);
  const a = abschnitte[i];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [i]);
  return (
    <section aria-labelledby="phase-titel">
      <h2 id="phase-titel" className="phase-titel">Erklärung</h2>
      {i === 0 && <p className="einleitung"><Text>{paket.erklaerung.einleitung}</Text></p>}
      <div className="balken-zeile">
        <span>Teil {i + 1} von {abschnitte.length}</span>
        <progress className="balken" max={abschnitte.length} value={i + 1} aria-label={`Teil ${i + 1} von ${abschnitte.length}`} />
      </div>
      <article className="karte erklaerung">
        <h3>{a.titel}</h3>
        <Text als="div">{a.text}</Text>
        <Bilder bilder={a.bilder} />
        {a.alltag && (
          <aside className="alltag">
            <strong>Im Alltag:</strong> <Text>{a.alltag}</Text>
          </aside>
        )}
      </article>
      <div className="aufgabe-knoepfe">
        {i > 0 && <button type="button" className="knopf knopf-zweit" onClick={() => setI(i - 1)}>Zurück</button>}
        {i < abschnitte.length - 1 ? (
          <button type="button" className="knopf" onClick={() => setI(i + 1)}>Weiter</button>
        ) : (
          <button type="button" className="knopf" onClick={onWeiter}>Weiter zu den Musterbeispielen</button>
        )}
      </div>
    </section>
  );
}

function BeispielePhase({ paket, onWeiter }: { paket: Lernpaket; onWeiter: () => void }) {
  const beispiele = paket.musterbeispiele;
  const [i, setI] = useState(0);
  const [schritte, setSchritte] = useState(0);
  const b = beispiele[i];
  const alleSchritte = schritte >= b.schritte.length;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [i]);
  return (
    <section aria-labelledby="phase-titel">
      <h2 id="phase-titel" className="phase-titel">Musterbeispiel {i + 1} von {beispiele.length}</h2>
      <article className="karte erklaerung">
        <h3>{b.titel}</h3>
        <Text als="p">{b.aufgabe}</Text>
        <Bilder bilder={b.bilder} />
        <ol className="schritte" aria-live="polite">
          {b.schritte.slice(0, schritte).map((s, k) => (
            <li key={k} className="einblenden">
              <Text als="div">{s.schritt}</Text>
              <div className="begruendung"><Text>{s.begruendung}</Text></div>
            </li>
          ))}
        </ol>
        {alleSchritte && (
          <div className="meldung meldung-richtig einblenden">
            <strong>Ergebnis:</strong> <Text>{b.ergebnis}</Text>
          </div>
        )}
      </article>
      <div className="aufgabe-knoepfe">
        {!alleSchritte ? (
          <button type="button" className="knopf" onClick={() => setSchritte(schritte + 1)}>
            {schritte === 0 ? "Ersten Schritt zeigen" : "Nächster Schritt"}
          </button>
        ) : i < beispiele.length - 1 ? (
          <button type="button" className="knopf" onClick={() => { setI(i + 1); setSchritte(0); }}>Nächstes Beispiel</button>
        ) : (
          <button type="button" className="knopf" onClick={onWeiter}>Jetzt selbst üben</button>
        )}
        {!alleSchritte && schritte > 0 && (
          <button type="button" className="knopf knopf-zweit" onClick={() => setSchritte(b.schritte.length)}>Alle Schritte zeigen</button>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Lernzielkontrolle
// ---------------------------------------------------------------------------

function TestPhase({ paket, f, listen, onProtokoll, onFertig }: {
  paket: Lernpaket; f: Fortschritt; listen: Aufgabenlisten; onProtokoll: (p: Protokoll) => void; onFertig: () => void;
}) {
  const [gestartet, setGestartet] = useState(f.ergebnisse.test.length > 0);
  if (!gestartet) {
    return (
      <section className="karte" aria-labelledby="phase-titel">
        <h2 id="phase-titel" className="phase-titel">Lernzielkontrolle</h2>
        <Text als="p">{paket.lernzielkontrolle.einleitung}</Text>
        <ul>
          <li>{listen.test.length} Aufgaben</li>
          <li>Keine Tipps – du hast bei jeder Aufgabe <strong>einen</strong> Versuch.</li>
          <li>Ob du richtig liegst, siehst du am Ende.</li>
          <li>Du kannst zwischendurch aufhören. Deine Antworten bleiben gespeichert.</li>
        </ul>
        <div className="aufgabe-knoepfe">
          <button type="button" className="knopf" onClick={() => setGestartet(true)}>Test starten</button>
        </div>
      </section>
    );
  }
  return (
    <AufgabenPhase titel="Lernzielkontrolle" einleitung="Lies jede Aufgabe genau. Viel Erfolg!" liste="test" f={f}
      aufgaben={listen.test} katalog={paket.fehlerkatalog} onProtokoll={onProtokoll} testmodus
      ende={
        <div className="karte">
          <p className="zahl-gross">Alle Aufgaben abgegeben.</p>
          <p>Super, dass du durchgehalten hast!</p>
          <div className="aufgabe-knoepfe">
            <button type="button" className="knopf" onClick={onFertig}>Ergebnis ansehen</button>
          </div>
        </div>
      } />
  );
}

// ---------------------------------------------------------------------------
// Ergebnis
// ---------------------------------------------------------------------------

const LERNSTAND_TEXT: Record<Lernstand, string> = {
  begonnen: "Du hast mit dem Thema angefangen. Übe weiter, dann wird es sicherer.",
  gefestigt: "Du kannst das Thema schon gut. Mit Wiederholungen wird es ganz sicher.",
  sicher: "Du beherrschst das Thema sicher. Toll!",
};

const NIVEAU_TEXT = {
  nochNichtErreicht: "Die Grundlagen sitzen noch nicht. Schau dir die Erklärung noch einmal an und übe die Grundlagen.",
  grundlagen: "Bei den Grundlagen-Aufgaben warst du schon erfolgreich. Als Nächstes: die Standard-Aufgaben üben.",
  standard: "Du erreichst das Standard-Niveau, das in der Schule verlangt wird.",
  standardAHS: "Du löst auch schwierigere Aufgaben – das entspricht dem Standard-AHS-Niveau.",
} as const;

function ErgebnisPhase({ paket, f, einst, onTestWiederholen, onGehe, onNeu }: {
  paket: Lernpaket; f: Fortschritt; einst: Einstellungen;
  onTestWiederholen: () => void; onGehe: (p: Phase) => void; onNeu: () => void;
}) {
  const t = f.tests.at(-1);
  // regenerate the test tasks of this result (same seed = same tasks)
  const aufgaben = useMemo(() => (t ? erzeugeListen(paket, { ...f.seeds, test: t.seed }).test : []), [paket, f.seeds, t]);
  const [offen, setOffen] = useState<number | null>(null);
  if (!t) return null;
  const wiederholung = naechsteWiederholung(f, paket.wiederholung.abstaendeTage);
  const proNiveau = (["grundlagen", "standard", "standardAHS"] as const)
    .map((n) => ({ n, liste: t.protokolle.filter((p) => p.niveau === n) }))
    .filter((x) => x.liste.length > 0);

  return (
    <section aria-labelledby="phase-titel">
      <h2 id="phase-titel" className="phase-titel">Dein Ergebnis</h2>

      <div className="karte ergebnis-kopf">
        <p className="zahl-gross">{t.richtig} von {t.gesamt} Aufgaben richtig ({prozent(t.anteil)})</p>
        <div className="ergebnis-werte">
          <div className="wert-kachel">
            <span className="wert-titel">Note (Richtwert)</span>
            <span className="wert-gross">{t.note}</span>
            <span>{NOTEN_NAMEN[t.note as 1 | 2 | 3 | 4 | 5]}</span>
          </div>
          <div className="wert-kachel">
            <span className="wert-titel">Leistungsniveau</span>
            <span className="wert-mittel">{NIVEAU_NAMEN[t.niveau]}</span>
          </div>
          <div className="wert-kachel">
            <span className="wert-titel">Lernstand</span>
            <span className={`lernstand lernstand-${f.lernstand}`}>{LERNSTAND_NAMEN[f.lernstand]}</span>
          </div>
        </div>
        <p className="hinweis">Die Note ist nur ein Richtwert. Die echte Note gibt deine Lehrkraft.</p>
        <p>{NIVEAU_TEXT[t.niveau]}</p>
        <p>{LERNSTAND_TEXT[f.lernstand]}</p>
        {sicherNachWiederholung(f, einst) && (
          <p className="meldung meldung-richtig">Fast geschafft: Wenn du auch die nächste Wiederholung schaffst, ist das Thema <strong>sicher</strong>.</p>
        )}
        {wiederholung && (
          <p><strong>Nächste Wiederholung:</strong> {datum(wiederholung)}. Kurze Wiederholungen helfen, dass du nichts vergisst.</p>
        )}
      </div>

      <div className="karte">
        <h3>Nach Niveau</h3>
        <ul className="niveau-liste">
          {proNiveau.map(({ n, liste }) => (
            <li key={n}>
              <span>{NIVEAU_NAMEN[n]}</span>
              <span>{liste.filter((p) => p.richtig).length} von {liste.length}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="karte">
        <h3>Deine Aufgaben</h3>
        <ol className="test-liste">
          {t.protokolle.map((p, i) => {
            const a = aufgaben[i];
            return (
              <li key={i} className={p.richtig ? "test-richtig" : "test-falsch"}>
                <div className="test-zeile">
                  <span className="test-marke" aria-hidden="true">{p.richtig ? "✓" : "✗"}</span>
                  <span className="sr-only">{p.richtig ? "richtig" : "falsch"}: </span>
                  <span className="test-frage">{a ? <Text>{kurzfrage(a)}</Text> : `Aufgabe ${i + 1}`}</span>
                </div>
                {a && (
                  <button type="button" className="link-knopf" aria-expanded={offen === i} onClick={() => setOffen(offen === i ? null : i)}>
                    {offen === i ? "Lösungsweg schließen" : "Lösungsweg ansehen"}
                  </button>
                )}
                {a && offen === i && (
                  <div className="loesungsweg">
                    <Bilder bilder={a.bilder} />
                    <Text als="p">{a.loesungsweg}</Text>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="aufgabe-knoepfe">
        <button type="button" className="knopf" onClick={onTestWiederholen}>Test mit neuen Zahlen wiederholen</button>
        <button type="button" className="knopf knopf-zweit" onClick={() => onGehe("erklaerung")}>Erklärung ansehen</button>
        <button type="button" className="knopf knopf-zweit" onClick={() => onGehe("standard")}>Weiter üben</button>
        <a className="knopf knopf-zweit" href="#/">Zur Übersicht</a>
      </div>
      <p className="hinweis">
        <button type="button" className="link-knopf" onClick={() => {
          if (window.confirm("Die Einheit von vorne beginnen? Deine Testergebnisse bleiben gespeichert.")) onNeu();
        }}>Einheit von vorne beginnen</button>
      </p>
    </section>
  );
}
