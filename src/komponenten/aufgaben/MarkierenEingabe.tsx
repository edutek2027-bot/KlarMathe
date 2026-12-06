import { Bruchmodell, type Modellart } from "../Bruchmodell";

export function MarkierenEingabe({ modell, teile, markiert, gesperrt, onAenderung }: {
  modell: Modellart;
  teile: number;
  markiert: boolean[];
  gesperrt: boolean;
  onAenderung: (markiert: boolean[]) => void;
}) {
  const anzahl = markiert.filter(Boolean).length;
  return (
    <div className="markieren">
      <p className="hinweis">Tippe auf die Teile, die du färben möchtest. Nochmal tippen nimmt die Farbe wieder weg.</p>
      <Bruchmodell
        art={modell}
        teile={teile}
        markiert={markiert}
        onUmschalten={gesperrt ? undefined : (i) => onAenderung(markiert.map((m, j) => (j === i ? !m : m)))}
      />
      <p className="markieren-zaehler" aria-live="polite">
        {anzahl} von {teile} Teilen gefärbt
      </p>
    </div>
  );
}
