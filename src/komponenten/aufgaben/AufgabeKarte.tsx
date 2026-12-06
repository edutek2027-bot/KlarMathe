import { useCallback, useMemo, useState } from "react";
import type { KonkreteAufgabe } from "../../aufgaben/erzeugen";
import { Zufall } from "../../aufgaben/zufall";
import { pruefeAufgabe } from "../../bewertung/aufgabePruefen";
import type { Antwort } from "../../bewertung/fehlerkatalog";
import type { Bewertung } from "../../bewertung/typen";
import type { FehlerEintrag } from "../../inhalt/schema";
import { leseEingabe } from "../../mathe/eingabe";
import { Bilder } from "../Bild";
import { Text } from "../Text";
import { teilstrichWert } from "../Zahlenstrahl";
import { AuswahlListe } from "./AuswahlListe";
import { MarkierenEingabe } from "./MarkierenEingabe";
import { OrdnenListe } from "./OrdnenListe";
import { VergleichWahl } from "./VergleichWahl";
import { ZahlEingabe } from "./ZahlEingabe";
import { ZahlenstrahlEingabe } from "./ZahlenstrahlEingabe";

/** whole-number answers (e.g. "x = 47", "300 cm") get a single input field */
function istGanzzahlig(antwort: string): boolean {
  const e = leseEingabe(antwort);
  return e.ok && e.form === "ganz";
}

// One task on screen: question, pictures, answer input, "Prüfen",
// feedback (with Fehlerkatalog), graded hints ("Tipp") and – only at the end –
// the worked solution. The answer itself is never shown directly.

export interface Aufgabenergebnis {
  richtig: boolean;
  versuche: number;
  hilfenGenutzt: number;
  loesungswegGesehen: boolean;
  /** ids of typical mistakes (Fehlerkatalog) recognised in the attempts */
  fehler: string[];
}

interface Props {
  aufgabe: KonkreteAufgabe;
  fehlerkatalog?: readonly FehlerEintrag[];
  /** called once when the task is solved (or given up) */
  onErgebnis?: (e: Aufgabenergebnis) => void;
  onWeiter?: () => void;
  /** test mode: no hints, no right/wrong feedback, one attempt */
  testmodus?: boolean;
}

const STATUS_TITEL: Record<Bewertung["status"], string> = {
  richtig: "Richtig!",
  fast: "Fast!",
  falsch: "Noch nicht.",
  ungueltig: "Hoppla.",
};

function hash(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** sorted order of positions (to avoid starting with the solved order) */
function istGeordnet(a: Extract<KonkreteAufgabe, { typ: "ordnen" }>, reihenfolge: number[]): boolean {
  const w = reihenfolge.map((i) => {
    const e = leseEingabe(a.zahlen[i]);
    return e.ok ? e.wert.alsZahl() : 0;
  });
  const f = a.richtung === "aufsteigend" ? 1 : -1;
  return w.every((x, i) => i === 0 || (x - w[i - 1]) * f >= 0);
}

function startAntwort(a: KonkreteAufgabe, zufall: Zufall): Antwort {
  switch (a.typ) {
    case "zahl":
      return { typ: "zahl", text: "" };
    case "vergleich":
      return { typ: "vergleich", zeichen: null };
    case "auswahl":
      return { typ: "auswahl", ids: [] };
    case "ordnen": {
      const start = a.zahlen.map((_, i) => i);
      let r = zufall.mische(start);
      for (let i = 0; i < 20 && istGeordnet(a, r); i++) r = zufall.mische(start);
      return { typ: "ordnen", reihenfolge: r };
    }
    case "zahlenstrahl":
      return { typ: "zahlenstrahl", position: null };
    case "markieren":
      return { typ: "markieren", markiert: 0 };
  }
}

export function AufgabeKarte({ aufgabe, fehlerkatalog = [], onErgebnis, onWeiter, testmodus = false }: Props) {
  const zufall = useMemo(() => new Zufall(hash(aufgabe.id)), [aufgabe.id]);
  const [antwort, setAntwort] = useState<Antwort>(() => startAntwort(aufgabe, zufall));
  const optionen = useMemo(() => (aufgabe.typ === "auswahl" ? zufall.mische(aufgabe.optionen) : []), [aufgabe, zufall]);
  const [markiert, setMarkiert] = useState<boolean[]>(() => (aufgabe.typ === "markieren" ? Array(Number(aufgabe.teile)).fill(false) : []));
  const [teilstrich, setTeilstrich] = useState<number | null>(null);

  const [bewertung, setBewertung] = useState<Bewertung | null>(null);
  const [versuche, setVersuche] = useState(0);
  const [hilfen, setHilfen] = useState(0);
  const [loesungsweg, setLoesungsweg] = useState(false);
  const [fertig, setFertig] = useState(false);
  const [fehler, setFehler] = useState<string[]>([]);

  // stable callback: the number input reports every change from an effect
  const zahlGeaendert = useCallback((text: string) => {
    setAntwort({ typ: "zahl", text });
    setBewertung((b) => (b && b.status !== "richtig" ? null : b));
  }, []);

  const leer =
    (antwort.typ === "zahl" && antwort.text === "") ||
    (antwort.typ === "vergleich" && antwort.zeichen === null) ||
    (antwort.typ === "auswahl" && antwort.ids.length === 0) ||
    (antwort.typ === "zahlenstrahl" && antwort.position === null) ||
    (antwort.typ === "markieren" && antwort.markiert === 0);

  function abschliessen(richtig: boolean, v: number, lw = loesungsweg, f = fehler) {
    setFertig(true);
    onErgebnis?.({ richtig, versuche: v, hilfenGenutzt: hilfen, loesungswegGesehen: lw, fehler: f });
  }

  function pruefen() {
    if (fertig || leer) return;
    const b = pruefeAufgabe(aufgabe, antwort, fehlerkatalog);
    if (b.status === "ungueltig") {
      setBewertung(b);
      return;
    }
    const v = versuche + 1;
    setVersuche(v);
    const f = b.fehlerId && !fehler.includes(b.fehlerId) ? [...fehler, b.fehlerId] : fehler;
    setFehler(f);
    if (testmodus) {
      // in the test the result is shown only at the end
      abschliessen(b.status === "richtig", v, loesungsweg, f);
      return;
    }
    setBewertung(b);
    if (b.status === "richtig") abschliessen(true, v, loesungsweg, f);
  }

  function aufgeben() {
    setLoesungsweg(true);
    if (!fertig) abschliessen(false, versuche, true);
  }

  // input changes reset the old feedback (but keep the attempt count)
  function geaendert<T>(setzen: (w: T) => void) {
    return (w: T) => {
      setzen(w);
      if (bewertung && bewertung.status !== "richtig") setBewertung(null);
    };
  }

  const gesperrt = fertig;
  const alleHilfenGesehen = hilfen >= aufgabe.hilfen.length;
  const loesungswegErlaubt = !testmodus && !fertig && versuche >= 2 && alleHilfenGesehen;

  return (
    <article className="aufgabe karte" aria-labelledby={`frage-${aufgabe.id}`}>
      <div id={`frage-${aufgabe.id}`} className="aufgabe-frage">
        <Text als="p">{aufgabe.frage}</Text>
      </div>
      <Bilder bilder={aufgabe.bilder} />

      <div className="aufgabe-eingabe">
        {aufgabe.typ === "zahl" && (
          <ZahlEingabe format={aufgabe.format} einheit={aufgabe.einheit} ganzzahlig={istGanzzahlig(aufgabe.antwort)} gesperrt={gesperrt}
            onAenderung={zahlGeaendert} onAbschicken={pruefen} />
        )}
        {aufgabe.typ === "vergleich" && antwort.typ === "vergleich" && (
          <VergleichWahl links={aufgabe.links} rechts={aufgabe.rechts} zeichen={antwort.zeichen} gesperrt={gesperrt}
            onWahl={geaendert((zeichen) => setAntwort({ typ: "vergleich", zeichen }))} />
        )}
        {aufgabe.typ === "auswahl" && antwort.typ === "auswahl" && (
          <AuswahlListe optionen={optionen} gewaehlt={antwort.ids} mehrfach={aufgabe.mehrfach} gesperrt={gesperrt}
            onAenderung={geaendert((ids: string[]) => setAntwort({ typ: "auswahl", ids }))} />
        )}
        {aufgabe.typ === "ordnen" && antwort.typ === "ordnen" && (
          <OrdnenListe zahlen={aufgabe.zahlen} reihenfolge={antwort.reihenfolge} richtung={aufgabe.richtung} gesperrt={gesperrt}
            onAenderung={geaendert((reihenfolge: number[]) => setAntwort({ typ: "ordnen", reihenfolge }))} />
        )}
        {aufgabe.typ === "zahlenstrahl" && (
          <ZahlenstrahlEingabe von={aufgabe.von} bis={aufgabe.bis} einteilung={Number(aufgabe.einteilung)} teilstrich={teilstrich}
            gesperrt={gesperrt}
            onAenderung={geaendert((t: number) => {
              setTeilstrich(t);
              setAntwort({ typ: "zahlenstrahl", position: teilstrichWert(aufgabe.von, aufgabe.bis, Number(aufgabe.einteilung), t) });
            })} />
        )}
        {aufgabe.typ === "markieren" && (
          <MarkierenEingabe modell={aufgabe.modell} teile={Number(aufgabe.teile)} markiert={markiert} gesperrt={gesperrt}
            onAenderung={geaendert((m: boolean[]) => {
              setMarkiert(m);
              setAntwort({ typ: "markieren", markiert: m.filter(Boolean).length });
            })} />
        )}
      </div>

      <div aria-live="polite">
        {testmodus && fertig && (
          <div className="meldung meldung-neutral" role="status">
            Deine Antwort ist gespeichert.
          </div>
        )}
        {bewertung && !(testmodus && fertig) && (
          <div className={`meldung meldung-${bewertung.status}`} role="status">
            <strong>{STATUS_TITEL[bewertung.status]}</strong> <Text>{bewertung.meldung}</Text>
            {bewertung.hinweis && <div className="meldung-hinweis">{bewertung.hinweis}</div>}
          </div>
        )}
      </div>

      {!testmodus && hilfen > 0 && (
        <ol className="hilfen" aria-label="Tipps">
          {aufgabe.hilfen.slice(0, hilfen).map((h, i) => (
            <li key={i} className="hilfe">
              <span className="hilfe-titel">Tipp {i + 1}</span> <Text>{h}</Text>
            </li>
          ))}
        </ol>
      )}

      {loesungsweg && (
        <div className="loesungsweg">
          <h3>Lösungsweg</h3>
          <Text als="p">{aufgabe.loesungsweg}</Text>
        </div>
      )}

      <div className="aufgabe-knoepfe">
        {!fertig && (
          <button type="button" className="knopf" onClick={pruefen} disabled={leer}>
            {testmodus ? "Antwort abgeben" : "Prüfen"}
          </button>
        )}
        {!testmodus && !fertig && !alleHilfenGesehen && (
          <button type="button" className="knopf knopf-zweit" onClick={() => setHilfen(hilfen + 1)}>
            {hilfen === 0 ? "Tipp anzeigen" : `Noch ein Tipp (${hilfen + 1} von ${aufgabe.hilfen.length})`}
          </button>
        )}
        {loesungswegErlaubt && (
          <button type="button" className="knopf knopf-zweit" onClick={aufgeben}>
            Lösungsweg ansehen
          </button>
        )}
        {fertig && !testmodus && !loesungsweg && (
          <button type="button" className="knopf knopf-zweit" onClick={() => setLoesungsweg(true)}>
            Lösungsweg ansehen
          </button>
        )}
        {fertig && onWeiter && (
          <button type="button" className="knopf" onClick={onWeiter}>
            Weiter
          </button>
        )}
      </div>
    </article>
  );
}
