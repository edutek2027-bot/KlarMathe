import { Zahlenstrahl } from "../Zahlenstrahl";

export function ZahlenstrahlEingabe({ von, bis, einteilung, teilstrich, gesperrt, onAenderung }: {
  von: string;
  bis: string;
  einteilung: number;
  teilstrich: number | null;
  gesperrt: boolean;
  onAenderung: (teilstrich: number) => void;
}) {
  return (
    <div className="zahlenstrahl-eingabe">
      <p className="hinweis">Tippe auf den Zahlenstrahl, um den Punkt zu setzen. Mit der Tastatur: ← und →.</p>
      <Zahlenstrahl von={von} bis={bis} einteilung={einteilung} auswahl={teilstrich} onAuswahl={gesperrt ? undefined : onAenderung} />
    </div>
  );
}
