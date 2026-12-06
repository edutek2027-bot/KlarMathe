// "Wiederholung": a short set of tasks after 1, 3, 7, 14 … days, so that
// nothing is forgotten. New numbers every time.

import { useEffect, useMemo, useState } from "react";
import { loeseListe } from "../aufgaben/erzeugen";
import { neuerSeed } from "../aufgaben/zufall";
import { AufgabenFolge } from "../komponenten/AufgabenFolge";
import { inhalte } from "../inhalt/laden";
import type { Lernpaket } from "../inhalt/schema";
import { datumLang, LERNSTAND_NAMEN } from "../lernen/anzeige";
import { berechneLernstand } from "../lernen/auswertung";
import { STANDARD_EINSTELLUNGEN } from "../lernen/einstellungen";
import { ladeFortschritt, phasenIndex, speichereFortschritt, type Fortschritt, type Protokoll } from "../lernen/fortschritt";
import { alsDatum, faelligAm, istFaellig, schliesseWiederholungAb } from "../lernen/wiederholung";

export function Wiederholung({ paketId }: { paketId: string }) {
  const paket = inhalte.lernpakete.find((p) => p.id === paketId);
  const f = paket && ladeFortschritt(paket);
  if (!paket || !f || !faelligAm(f, paket.wiederholung.abstaendeTage)) {
    return (
      <main className="inhalt">
        <div className="karte">
          <h1>Noch keine Wiederholung</h1>
          <p>Wiederholungen gibt es, sobald du in einer Lerneinheit die Lernzielkontrolle (den Test) gemacht hast.</p>
          <a className="knopf" href="#/">Zur Übersicht</a>
        </div>
      </main>
    );
  }
  return <WiederholungAblauf key={paket.id} paket={paket} start={f} />;
}

function WiederholungAblauf({ paket, start }: { paket: Lernpaket; start: Fortschritt }) {
  const einst = inhalte.einstellungen ?? STANDARD_EINSTELLUNGEN;
  const abstaende = paket.wiederholung.abstaendeTage;
  const [f, setF] = useState(start);
  const [fertig, setFertig] = useState(false);
  const lauf = f.wiederholungLauf;
  const aufgaben = useMemo(
    () => (lauf ? loeseListe(paket.wiederholung.aufgaben, new Map(paket.vorlagen.map((v) => [v.id, v])), lauf.seed) : []),
    [paket, lauf?.seed],
  );

  useEffect(() => {
    speichereFortschritt(f);
  }, [f]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [fertig]);

  const starten = () => setF((alt) => ({ ...alt, wiederholungLauf: { seed: neuerSeed(), protokolle: [] } }));
  const protokolliere = (p: Protokoll) =>
    setF((alt) => (alt.wiederholungLauf ? { ...alt, wiederholungLauf: { ...alt.wiederholungLauf, protokolle: [...alt.wiederholungLauf.protokolle, p] } } : alt));
  function abschliessen() {
    setF((alt) => {
      const neu = schliesseWiederholungAb(alt, paket, einst);
      return { ...neu, lernstand: berechneLernstand(neu, einst, phasenIndex(neu.weitestePhase) > phasenIndex("standard")) };
    });
    setFertig(true);
  }

  const kopf = (
    <div className="einheit-kopf">
      <a href="#/" className="zurueck-link">← Übersicht</a>
      <div className="einheit-klasse">Wiederholung</div>
      <h1 className="einheit-h1">{paket.titel}</h1>
    </div>
  );

  // finished: show the result of this repetition
  if (fertig) {
    const e = f.wiederholungen.at(-1)!;
    const naechste = faelligAm(f, abstaende);
    return (
      <main className="inhalt">
        {kopf}
        <section className="karte">
          <h2>{e.bestanden ? "Super, das sitzt!" : "Gut, dass du wiederholt hast."}</h2>
          <p className="zahl-gross">{e.gewusst} von {e.gesamt} gewusst</p>
          <p>
            {e.bestanden
              ? "Die nächste Wiederholung kommt in einem größeren Abstand."
              : "Wir wiederholen bald noch einmal. So bleibt das Wissen sicher im Kopf."}
          </p>
          {naechste && <p><strong>Nächste Wiederholung:</strong> {datumLang(alsDatum(naechste))}</p>}
          <p>Lernstand: <span className={`lernstand lernstand-${f.lernstand}`}>{LERNSTAND_NAMEN[f.lernstand]}</span></p>
          <div className="aufgabe-knoepfe">
            <a className="knopf" href="#/">Zur Übersicht</a>
            <a className="knopf knopf-zweit" href={`#/einheit/${encodeURIComponent(paket.id)}`}>Zur Lerneinheit</a>
          </div>
        </section>
      </main>
    );
  }

  // not due today
  if (!lauf && !istFaellig(f, abstaende)) {
    const naechste = faelligAm(f, abstaende)!;
    return (
      <main className="inhalt">
        {kopf}
        <section className="karte">
          <h2>Heute ist hier nichts zu wiederholen.</h2>
          <p><strong>Nächste Wiederholung:</strong> {datumLang(alsDatum(naechste))}</p>
          <p>Wiederholungen wirken am besten mit Pausen dazwischen. Bis dahin kannst du in der Lerneinheit weiter üben.</p>
          <div className="aufgabe-knoepfe">
            <a className="knopf" href="#/">Zur Übersicht</a>
            <a className="knopf knopf-zweit" href={`#/einheit/${encodeURIComponent(paket.id)}`}>Zur Lerneinheit</a>
          </div>
        </section>
      </main>
    );
  }

  if (!lauf) {
    return (
      <main className="inhalt">
        {kopf}
        <section className="karte">
          <h2>Kurz wiederholen</h2>
          <p>{paket.wiederholung.aufgaben.reduce((n, e) => n + ("vorlage" in e ? e.anzahl : 1), 0)} Aufgaben mit neuen Zahlen. Das dauert nur ein paar Minuten.</p>
          <p>Versuche es zuerst <strong>ohne Tipp</strong>. Wenn du einen Tipp brauchst, ist das kein Problem – dann wiederholen wir das Thema bald noch einmal.</p>
          <div className="aufgabe-knoepfe">
            <button type="button" className="knopf" onClick={starten}>Wiederholung starten</button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="inhalt">
      {kopf}
      <AufgabenFolge key={lauf.seed} titel="Wiederholung" einleitung="Versuche es zuerst ohne Tipp."
        erledigt={lauf.protokolle.length} aufgaben={aufgaben} katalog={paket.fehlerkatalog} onProtokoll={protokolliere}
        ende={
          <div className="karte">
            <p className="zahl-gross">Alle Aufgaben erledigt.</p>
            <div className="aufgabe-knoepfe">
              <button type="button" className="knopf" onClick={abschliessen}>Ergebnis ansehen</button>
            </div>
          </div>
        } />
    </main>
  );
}
