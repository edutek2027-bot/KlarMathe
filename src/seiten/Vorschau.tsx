// Preview for teachers (not linked for students): shows every part of a unit
// at once, every task can be tried out, and the worked solution and hints
// can be opened. Templates get new numbers with one click.
// Address: #/vorschau

import { useMemo, useState, type ReactNode } from "react";
import { loeseListe, type KonkreteAufgabe } from "../aufgaben/erzeugen";
import { neuerSeed } from "../aufgaben/zufall";
import { Bilder } from "../komponenten/Bild";
import { Text } from "../komponenten/Text";
import { AufgabeKarte } from "../komponenten/aufgaben/AufgabeKarte";
import { inhalte } from "../inhalt/laden";
import type { AufgabenEintrag, Lernpaket } from "../inhalt/schema";
import { NIVEAU_NAMEN } from "../lernen/auswertung";

export function Vorschau() {
  const pakete = inhalte.lernpakete;
  const [id, setId] = useState(pakete[0]?.id ?? "");
  const paket = pakete.find((p) => p.id === id);
  return (
    <main className="inhalt vorschau">
      <a href="#/" className="zurueck-link">← Übersicht</a>
      <h1>Vorschau für Lehrkräfte</h1>
      <p className="einleitung">
        Hier sehen Sie alle Teile einer Lerneinheit auf einer Seite. Jede Aufgabe kann ausprobiert werden.
        Aufgaben aus Vorlagen bekommen mit „Neue Zahlen“ neue Werte. Diese Seite ist für Schüler:innen nicht verlinkt.
      </p>
      {pakete.length > 1 && (
        <label className="formular">
          Lerneinheit:{" "}
          <select value={id} onChange={(e) => setId(e.target.value)}>
            {pakete.map((p) => <option key={p.id} value={p.id}>{p.lehrplanBezug.klasse}. Klasse – {p.titel}</option>)}
          </select>
        </label>
      )}
      {paket ? <PaketVorschau key={paket.id} paket={paket} /> : <p>Keine Lerneinheit vorhanden.</p>}
    </main>
  );
}

function PaketVorschau({ paket }: { paket: Lernpaket }) {
  const kompetenzen = paket.lehrplanBezug.kompetenzen.map((code) => {
    const k = inhalte.lehrplan?.kompetenzen.find((x) => x.code === code);
    return { code, titel: k?.arbeitstitel ?? "", text: k?.lehrplantext ?? "" };
  });
  return (
    <>
      <section className="karte">
        <h2>{paket.titel}</h2>
        <p>
          <span className={`status-marke${paket.status === "geprüft" ? " status-geprueft" : ""}`}>Status: {paket.status}</span>{" "}
          · Version {paket.version} · Datei-ID <code>{paket.id}</code>
        </p>
        <Text als="p">{paket.kurzbeschreibung}</Text>
        <h3>Lehrplan-Bezug</h3>
        <ul>
          <li>{paket.lehrplanBezug.klasse}. Klasse, {paket.lehrplanBezug.kompetenzbereich}</li>
          {kompetenzen.map((k) => (
            <li key={k.code}><strong>{k.code}</strong> {k.titel}{k.text.startsWith("PRÜFEN") && <span className="hinweis"> – Lehrplantext fehlt noch (RIS)</span>}</li>
          ))}
          <li>Handlungsbereiche: {paket.lehrplanBezug.handlungsbereiche.join(", ")}</li>
        </ul>
      </section>

      <Abschnitt titel={`Vorwissen-Check (bestanden ab ${Math.round(paket.vorwissenCheck.bestehensgrenze * 100)} %)`}>
        <Text als="p">{paket.vorwissenCheck.einleitung}</Text>
        <AufgabenListe paket={paket} eintraege={paket.vorwissenCheck.aufgaben} />
      </Abschnitt>

      <Abschnitt titel="Erklärung">
        <Text als="p">{paket.erklaerung.einleitung}</Text>
        {paket.erklaerung.abschnitte.map((a, i) => (
          <article key={i} className="karte erklaerung">
            <h3>{i + 1}. {a.titel}</h3>
            <Text als="div">{a.text}</Text>
            <Bilder bilder={a.bilder} />
            {a.alltag && <aside className="alltag"><strong>Im Alltag:</strong> <Text>{a.alltag}</Text></aside>}
          </article>
        ))}
      </Abschnitt>

      <Abschnitt titel="Musterbeispiele">
        {paket.musterbeispiele.map((b, i) => (
          <article key={i} className="karte erklaerung">
            <h3>{i + 1}. {b.titel}</h3>
            <Text als="p">{b.aufgabe}</Text>
            <Bilder bilder={b.bilder} />
            <ol className="schritte">
              {b.schritte.map((s, k) => (
                <li key={k}><Text als="div">{s.schritt}</Text><div className="begruendung"><Text>{s.begruendung}</Text></div></li>
              ))}
            </ol>
            <p><strong>Ergebnis:</strong> <Text>{b.ergebnis}</Text></p>
          </article>
        ))}
      </Abschnitt>

      {(["grundlagen", "standard", "standardAHS"] as const).map((n) => (
        <Abschnitt key={n} titel={`Üben – ${NIVEAU_NAMEN[n]}`}>
          <AufgabenListe paket={paket} eintraege={paket.ueben[n]} />
        </Abschnitt>
      ))}

      <Abschnitt titel="Hausübung">
        <Text als="p">{paket.hausuebung.einleitung}</Text>
        <AufgabenListe paket={paket} eintraege={paket.hausuebung.aufgaben} />
      </Abschnitt>

      <Abschnitt titel={`Wiederholung (nach ${paket.wiederholung.abstaendeTage.join(", ")} Tagen)`}>
        <AufgabenListe paket={paket} eintraege={paket.wiederholung.aufgaben} />
      </Abschnitt>

      <Abschnitt titel="Lernzielkontrolle">
        <Text als="p">{paket.lernzielkontrolle.einleitung}</Text>
        <AufgabenListe paket={paket} eintraege={paket.lernzielkontrolle.aufgaben} test />
      </Abschnitt>

      <Abschnitt titel={`Fehlerkatalog (${paket.fehlerkatalog.length} typische Fehler)`}>
        <ul className="fehler-liste">
          {paket.fehlerkatalog.map((e) => (
            <li key={e.id}>
              <strong>{e.beschreibung}</strong> <code className="hinweis">{e.id}</code>
              <div>Rückmeldung an die Schüler:innen: <Text>{e.rueckmeldung}</Text></div>
            </li>
          ))}
        </ul>
      </Abschnitt>
    </>
  );
}

function Abschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <details className="vorschau-abschnitt" open>
      <summary><h2>{titel}</h2></summary>
      {children}
    </details>
  );
}

/** all tasks of a list; templates give one example each, "Neue Zahlen" makes a new one */
function AufgabenListe({ paket, eintraege, test = false }: { paket: Lernpaket; eintraege: readonly AufgabenEintrag[]; test?: boolean }) {
  const [seed, setSeed] = useState(neuerSeed);
  const vorlagen = useMemo(() => new Map(paket.vorlagen.map((v) => [v.id, v])), [paket]);
  const aufgaben = useMemo(() => loeseListe(eintraege, vorlagen, seed), [eintraege, vorlagen, seed]);
  const ausVorlage = eintraege.filter((e) => "vorlage" in e).length;
  return (
    <>
      <p className="hinweis">
        {aufgaben.length} Aufgaben{ausVorlage > 0 && `, davon ${aufgaben.filter((a) => a.vorlage).length} aus Vorlagen`}
        {test && " · im Test: keine Tipps, ein Versuch, Rückmeldung erst am Ende"}
      </p>
      {ausVorlage > 0 && (
        <button type="button" className="knopf knopf-zweit" onClick={() => setSeed(neuerSeed())}>Neue Zahlen für diesen Abschnitt</button>
      )}
      {aufgaben.map((a, i) => <VorschauAufgabe key={`${seed}-${i}`} nr={i + 1} aufgabe={a} paket={paket} />)}
    </>
  );
}

function VorschauAufgabe({ nr, aufgabe, paket }: { nr: number; aufgabe: KonkreteAufgabe; paket: Lernpaket }) {
  const [runde, setRunde] = useState(0);
  const info = [
    aufgabe.vorlage ? `Vorlage „${aufgabe.vorlage}“` : `ID „${aufgabe.id}“`,
    aufgabe.typ,
    aufgabe.niveau && NIVEAU_NAMEN[aufgabe.niveau],
    aufgabe.textaufgabe && "Textaufgabe",
    aufgabe.kompetenz,
  ].filter(Boolean);
  return (
    <div className="vorschau-aufgabe">
      <div className="vorschau-info">
        <strong>Aufgabe {nr}</strong> · {info.join(" · ")}
        <button type="button" className="link-knopf vorschau-reset" onClick={() => setRunde(runde + 1)}>Zurücksetzen</button>
      </div>
      <AufgabeKarte key={runde} aufgabe={aufgabe} fehlerkatalog={paket.fehlerkatalog} />
      <details className="vorschau-loesung">
        <summary>Lösungsweg und Tipps (für Lehrkräfte)</summary>
        <p><strong>Lösungsweg:</strong> <Text>{aufgabe.loesungsweg}</Text></p>
        <ol>{aufgabe.hilfen.map((h, i) => <li key={i}><Text>{h}</Text></li>)}</ol>
        {aufgabe.fehler?.length ? <p className="hinweis">Geprüfte typische Fehler: {aufgabe.fehler.join(", ")}</p> : null}
      </details>
    </div>
  );
}
