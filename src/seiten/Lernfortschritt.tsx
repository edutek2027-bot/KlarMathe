// Progress page for students and parents: status of every unit, practice,
// test results, repetitions and frequent mistakes. Everything comes from
// this device only.

import { useState } from "react";
import { inhalte } from "../inhalt/laden";
import type { Lernpaket } from "../inhalt/schema";
import { datumKurz, datumLang, datumZahl, LERNSTAND_ERKLAERUNG, LERNSTAND_NAMEN, prozent } from "../lernen/anzeige";
import { geloest, NIVEAU_NAMEN, NOTEN_NAMEN } from "../lernen/auswertung";
import { ladeAlle, LERNSTAENDE, loescheFortschritt, type Fortschritt, type Phase } from "../lernen/fortschritt";
import { alsDatum, faelligAm, haeufigeFehler, istFaellig } from "../lernen/wiederholung";

const PHASEN_NAMEN: Record<Phase, string> = {
  vorwissen: "Vorwissen-Check",
  erklaerung: "Erklärung",
  beispiele: "Musterbeispiele",
  grundlagen: "Üben – Grundlagen",
  standard: "Üben – Standard",
  standardAHS: "Üben – Standard AHS",
  hausuebung: "Hausübung",
  test: "Lernzielkontrolle",
  ergebnis: "Ergebnis",
};

export function Lernfortschritt() {
  const pakete = inhalte.lernpakete;
  const [alle, setAlle] = useState(() => ladeAlle(pakete));
  const begonnen = pakete.filter((p) => alle.has(p.id));
  const offen = pakete.filter((p) => !alle.has(p.id));
  const sicher = begonnen.filter((p) => alle.get(p.id)!.lernstand === "sicher").length;
  const faellig = begonnen.filter((p) => istFaellig(alle.get(p.id)!, p.wiederholung.abstaendeTage)).length;
  const geloesteAufgaben = [...alle.values()].reduce(
    (n, f) => n + Object.entries(f.ergebnisse).reduce((m, [liste, ps]) => m + (liste === "test" ? 0 : ps.filter(geloest).length), 0),
    0,
  );

  function loeschen() {
    if (!window.confirm("Wirklich alle Lerndaten auf diesem Gerät löschen? Das kann nicht rückgängig gemacht werden.")) return;
    for (const p of pakete) loescheFortschritt(p.id);
    setAlle(ladeAlle(pakete));
  }

  return (
    <main className="inhalt">
      <a href="#/" className="zurueck-link nicht-drucken">← Übersicht</a>
      <h1>Lernfortschritt</h1>
      <p className="einleitung">Für dich und deine Eltern: So weit bist du. Die Daten sind nur auf diesem Gerät gespeichert.</p>

      <div className="ergebnis-werte">
        <div className="wert-kachel"><span className="wert-titel">Einheiten begonnen</span><span className="wert-gross">{begonnen.length}</span><span>von {pakete.length}</span></div>
        <div className="wert-kachel"><span className="wert-titel">Sicher</span><span className="wert-gross">{sicher}</span><span>Einheiten</span></div>
        <div className="wert-kachel"><span className="wert-titel">Geübt</span><span className="wert-gross">{geloesteAufgaben}</span><span>Aufgaben gelöst</span></div>
        <div className="wert-kachel"><span className="wert-titel">Heute wiederholen</span><span className="wert-gross">{faellig}</span><span>Einheiten</span></div>
      </div>

      <section className="karte" aria-labelledby="legende">
        <h2 id="legende">Was bedeutet der Lernstand?</h2>
        <ul className="legende">
          {LERNSTAENDE.map((l) => (
            <li key={l}><span className={`lernstand lernstand-${l}`}>{LERNSTAND_NAMEN[l]}</span> {LERNSTAND_ERKLAERUNG[l]}</li>
          ))}
        </ul>
        <p className="hinweis">Die Note ist immer nur ein <strong>Richtwert</strong>. Die echte Note gibt die Lehrkraft.</p>
      </section>

      {begonnen.length === 0 && (
        <div className="karte"><p>Noch keine Lerneinheit begonnen. Auf der Übersicht kannst du starten.</p></div>
      )}
      {begonnen.map((p) => <EinheitFortschritt key={p.id} paket={p} f={alle.get(p.id)!} />)}

      {offen.length > 0 && (
        <section className="karte">
          <h2>Noch nicht begonnen</h2>
          <ul>{offen.map((p) => <li key={p.id}>{p.lehrplanBezug.klasse}. Klasse: {p.titel}</li>)}</ul>
        </section>
      )}

      <div className="aufgabe-knoepfe nicht-drucken">
        <button type="button" className="knopf knopf-zweit" onClick={() => window.print()}>Drucken</button>
        {begonnen.length > 0 && (
          <button type="button" className="knopf knopf-zweit knopf-gefahr" onClick={loeschen}>Alle Lerndaten löschen</button>
        )}
      </div>
    </main>
  );
}

function EinheitFortschritt({ paket, f }: { paket: Lernpaket; f: Fortschritt }) {
  const abstaende = paket.wiederholung.abstaendeTage;
  const naechste = faelligAm(f, abstaende);
  const fehler = haeufigeFehler(f);
  const uebung = (["grundlagen", "standard", "standardAHS", "hausuebung"] as const).map((l) => ({
    titel: l === "hausuebung" ? "Hausübung" : NIVEAU_NAMEN[l],
    liste: f.ergebnisse[l],
  }));

  return (
    <section className="karte fortschritt-einheit" aria-labelledby={`fe-${paket.id}`}>
      <div className="einheit-klasse">{paket.lehrplanBezug.klasse}. Klasse · {paket.lehrplanBezug.kompetenzbereich}</div>
      <h2 id={`fe-${paket.id}`}>{paket.titel}</h2>
      <p>
        Lernstand: <span className={`lernstand lernstand-${f.lernstand}`}>{LERNSTAND_NAMEN[f.lernstand]}</span>
        {" · "}Begonnen am {datumKurz(new Date(f.begonnen))}
      </p>
      <p>
        Gerade bei: <strong>{PHASEN_NAMEN[f.phase]}</strong>{" "}
        <a className="nicht-drucken" href={`#/einheit/${encodeURIComponent(paket.id)}`}>Weitermachen</a>
      </p>

      <h3>Üben</h3>
      <div className="tabelle-rahmen"><table className="tabelle">
        <thead><tr><th scope="col">Stufe</th><th scope="col">Gelöst</th></tr></thead>
        <tbody>
          {uebung.map(({ titel, liste }) => (
            <tr key={titel}>
              <th scope="row">{titel}</th>
              <td>{liste.length === 0 ? "–" : `${liste.filter(geloest).length} von ${liste.length}`}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <p className="hinweis">„Gelöst“ heißt: richtig, ohne den Lösungsweg anzusehen (Tipps sind erlaubt).</p>

      <h3>Lernzielkontrolle</h3>
      {f.tests.length === 0 ? (
        <p>Noch kein Test gemacht.</p>
      ) : (
        <div className="tabelle-rahmen"><table className="tabelle">
          <thead><tr><th scope="col">Datum</th><th scope="col">Ergebnis</th><th scope="col">Note*</th><th scope="col">Niveau</th></tr></thead>
          <tbody>
            {f.tests.map((t, i) => (
              <tr key={i}>
                <td>{datumZahl(new Date(t.datum))}</td>
                <td>{t.richtig}/{t.gesamt} ({prozent(t.anteil)})</td>
                <td>{t.note} <span className="hinweis">({NOTEN_NAMEN[t.note as 1 | 2 | 3 | 4 | 5]})</span></td>
                <td>{NIVEAU_NAMEN[t.niveau]}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      {f.tests.length > 0 && <p className="hinweis">* Note nur als Richtwert</p>}

      <h3>Wiederholung</h3>
      {!naechste ? (
        <p>Startet nach dem ersten Test.</p>
      ) : (
        <>
          <p>
            {istFaellig(f, abstaende) ? (
              <><strong>Heute fällig.</strong> <a className="nicht-drucken" href={`#/wiederholen/${encodeURIComponent(paket.id)}`}>Jetzt wiederholen</a></>
            ) : (
              <>Nächste Wiederholung: <strong>{datumLang(alsDatum(naechste))}</strong></>
            )}
          </p>
          {f.wiederholungen.length > 0 && (
            <ul className="wiederholung-liste">
              {f.wiederholungen.slice(-5).map((w, i) => (
                <li key={i}>
                  <span aria-hidden="true">{w.bestanden ? "✓" : "↻"}</span> {datumZahl(new Date(w.datum))}: {w.gewusst} von {w.gesamt} gewusst
                  {w.bestanden ? "" : " (wird bald wiederholt)"}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {fehler.length > 0 && (
        <>
          <h3>Darauf achten</h3>
          <p className="hinweis">Diese typischen Fehler sind öfter vorgekommen:</p>
          <ul>
            {fehler.map(({ id, anzahl }) => {
              const e = paket.fehlerkatalog.find((x) => x.id === id);
              return <li key={id}>{e?.beschreibung ?? id} <span className="hinweis">({anzahl}×)</span></li>;
            })}
          </ul>
        </>
      )}
    </section>
  );
}
