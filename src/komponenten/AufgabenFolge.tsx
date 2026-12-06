import { useRef, useState, type ReactNode } from "react";
import type { KonkreteAufgabe } from "../aufgaben/erzeugen";
import type { FehlerEintrag } from "../inhalt/schema";
import type { Protokoll } from "../lernen/fortschritt";
import { AufgabeKarte, type Aufgabenergebnis } from "./aufgaben/AufgabeKarte";
import { Text } from "./Text";
import { useFokusBeiWechsel } from "./fokus";

// A list of tasks, one after the other, with a progress bar.
// Used for Vorwissen, Üben, Hausübung, Lernzielkontrolle and Wiederholung.

export function zuProtokoll(a: KonkreteAufgabe, e: Aufgabenergebnis): Protokoll {
  return {
    id: a.id, niveau: a.niveau, richtig: e.richtig, versuche: e.versuche,
    hilfen: e.hilfenGenutzt, loesungsweg: e.loesungswegGesehen, fehler: e.fehler,
  };
}

interface Props {
  titel: string;
  einleitung: string;
  /** how many tasks are already done (saved) – the list continues there */
  erledigt: number;
  aufgaben: KonkreteAufgabe[];
  katalog: readonly FehlerEintrag[];
  onProtokoll: (p: Protokoll) => void;
  /** shown when all tasks are done */
  ende: ReactNode;
  zusatz?: ReactNode;
  testmodus?: boolean;
}

export function AufgabenFolge({ titel, einleitung, erledigt, aufgaben, katalog, onProtokoll, ende, zusatz, testmodus }: Props) {
  // the task on screen; it moves on only when the student presses "Weiter"
  const [aktuell, setAktuell] = useState(erledigt);
  const aufgabe = aufgaben[aktuell];
  const bereich = useRef<HTMLDivElement>(null);
  useFokusBeiWechsel(aktuell, () => bereich.current);

  return (
    <section aria-labelledby="phase-titel">
      <h2 id="phase-titel" className="phase-titel">{titel}</h2>
      {aktuell === 0 && <p className="einleitung"><Text>{einleitung}</Text></p>}
      <div ref={bereich} className="fokus-bereich">
      {aufgabe ? (
        <>
          <Fortschrittsbalken aktuell={aktuell + 1} gesamt={aufgaben.length} />
          <AufgabeKarte key={`${aktuell}-${aufgabe.id}`} aufgabe={aufgabe} fehlerkatalog={katalog} testmodus={testmodus}
            onErgebnis={(e) => onProtokoll(zuProtokoll(aufgabe, e))}
            onWeiter={() => setAktuell(Math.max(aktuell + 1, erledigt))} />
          {zusatz && <div className="aufgabe-knoepfe">{zusatz}</div>}
        </>
      ) : (
        ende
      )}
      </div>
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
