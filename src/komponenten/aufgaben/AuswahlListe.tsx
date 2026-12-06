import type { Bild as BildDaten } from "../../inhalt/schema";
import { Bild } from "../Bild";
import { Text } from "../Text";

interface Option {
  id: string;
  text?: string;
  bild?: BildDaten;
}

export function AuswahlListe({ optionen, gewaehlt, mehrfach, gesperrt, onAenderung }: {
  optionen: Option[];
  gewaehlt: string[];
  mehrfach: boolean;
  gesperrt: boolean;
  onAenderung: (ids: string[]) => void;
}) {
  function umschalten(id: string) {
    if (mehrfach) onAenderung(gewaehlt.includes(id) ? gewaehlt.filter((g) => g !== id) : [...gewaehlt, id]);
    else onAenderung([id]);
  }
  return (
    <div className="auswahl" role={mehrfach ? "group" : "radiogroup"} aria-label="Antwortmöglichkeiten">
      {mehrfach && <p className="hinweis">Es können mehrere Antworten richtig sein.</p>}
      {optionen.map((o) => {
        const an = gewaehlt.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            role={mehrfach ? "checkbox" : "radio"}
            aria-checked={an}
            className={`auswahl-option${an ? " auswahl-gewaehlt" : ""}`}
            disabled={gesperrt}
            onClick={() => umschalten(o.id)}
          >
            <span className={`auswahl-marke${mehrfach ? " auswahl-marke-eckig" : ""}`} aria-hidden="true">{an ? "✓" : ""}</span>
            <span className="auswahl-inhalt">
              {o.bild && <Bild bild={o.bild} groesse="klein" />}
              {o.text && <Text>{o.text}</Text>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
